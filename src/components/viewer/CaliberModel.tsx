import { useEffect, useMemo, useRef } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import type { CaliberData, CaliberPart } from '../../types/caliber';
import { dracoPath, modelUrl } from '../../lib/loadCaliber';
import type { TrainKinematics } from '../../lib/kinematics';
import { balanceAngle, escapeWheelAngle, palletAngle, type EscapementParams } from '../../lib/escapement';
import { useViewerStore } from '../../store/viewerStore';
import { createFinishMaterial } from '../../lib/finishes';

interface PartRuntime {
  part: CaliberPart;
  node: THREE.Object3D;
  basePosition: THREE.Vector3;
  baseQuaternion: THREE.Quaternion;
  /** 爆炸 100% 時在 parent 座標系的位移 */
  explodeOffset: THREE.Vector3;
  axis: THREE.Vector3;
  materials: THREE.MeshStandardMaterial[];
}

const HIGHLIGHT = new THREE.Color('#ffb347');
const HOVER = new THREE.Color('#7fb7ff');
const tmpQ = new THREE.Quaternion();

/** 從被點到的 mesh 往上找，直到找到 data.json 裡描述的零件 node */
function findPartName(obj: THREE.Object3D | null, names: Set<string>): string | null {
  while (obj) {
    if (names.has(obj.name)) return obj.name;
    obj = obj.parent;
  }
  return null;
}

interface Props {
  data: CaliberData;
  kinematics: TrainKinematics;
}

export function CaliberModel({ data, kinematics }: Props) {
  const gltf = useGLTF(modelUrl(data.id), dracoPath);
  // 模型單位 → mm
  const scale = data.modelScale ?? 1;
  const quality = useViewerStore((s) => s.quality);

  // 複製場景與材質，讓每個零件可以獨立高亮、半透明
  const { root, parts, partNames } = useMemo(() => {
    const root = gltf.scene.clone(true);
    root.updateMatrixWorld(true);
    const partNames = new Set(data.parts.map((p) => p.meshName));
    const parts = new Map<string, PartRuntime>();
    const rootInv = new THREE.Matrix4().copy(root.matrixWorld).invert();

    for (const part of data.parts) {
      const node = root.getObjectByName(part.meshName);
      if (!node) {
        console.warn(`[caliber] model.glb 裡找不到 node「${part.meshName}」`);
        continue;
      }
      // 方向（模型座標）→ parent 的本地座標
      const dir = new THREE.Vector3(...part.explode.direction).normalize();
      if (node.parent) {
        const parentToRoot = new THREE.Matrix4().multiplyMatrices(rootInv, node.parent.matrixWorld);
        const rootToParent = parentToRoot.clone().invert();
        dir.transformDirection(rootToParent);
      }
      const explodeOffset = dir.multiplyScalar(part.explode.distance / scale);

      const materials: THREE.MeshStandardMaterial[] = [];
      node.traverse((o) => {
        const mesh = o as THREE.Mesh;
        if (!mesh.isMesh) return;
        const cloneMat = (m: THREE.Material) => {
          // finish_ 材質換成對應的表面處理，其餘複製一份
          const c = createFinishMaterial(m, quality);
          c.userData.baseOpacity = c.opacity;
          c.userData.baseTransparent = c.transparent;
          c.userData.baseEmissive = c.emissive?.clone() ?? new THREE.Color(0);
          materials.push(c);
          return c;
        };
        mesh.material = Array.isArray(mesh.material) ? mesh.material.map(cloneMat) : cloneMat(mesh.material);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
      });

      parts.set(part.meshName, {
        part,
        node,
        basePosition: node.position.clone(),
        baseQuaternion: node.quaternion.clone(),
        explodeOffset,
        axis: new THREE.Vector3(...(part.motion.axis ?? [0, 1, 0])).normalize(),
        materials,
      });
    }
    return { root, parts, partNames };
  }, [gltf.scene, data, scale, quality]);

  // 釋放複製出來的材質
  useEffect(
    () => () => {
      parts.forEach((p) => p.materials.forEach((m) => m.dispose()));
    },
    [parts],
  );

  // ---- 擒縱機構參數 ----
  const escParams = useMemo<EscapementParams>(() => {
    const balance = data.parts.find((p) => p.motion.type === 'balance');
    const pallet = data.parts.find((p) => p.motion.type === 'pallet');
    const escape = data.parts.find((p) => p.motion.type === 'escape');
    return {
      balanceHz: kinematics.balanceHz,
      amplitudeDeg: balance?.motion.amplitudeDeg ?? 270,
      liftDeg: pallet?.motion.liftDeg ?? 10,
      // 齒數未知時擒縱輪不轉（見下方 escape 分支），這裡的值不會被使用
      escapeTeeth: escape?.teeth?.wheel ?? 1,
    };
  }, [data, kinematics]);

  // ---- 每一幀：爆炸位移、運轉、材質狀態 ----
  const simTime = useRef(0);
  const explodeNow = useRef(0);
  /** 自動盤的示意擺動用實際時間，不受倍率影響 */
  const rotorTime = useRef(0);

  useFrame((_, delta) => {
    const { explode, running, speed, selected, hovered, transparent } = useViewerStore.getState();
    const dt = Math.min(delta, 0.1);

    explodeNow.current = THREE.MathUtils.damp(explodeNow.current, explode, 8, dt);
    if (Math.abs(explodeNow.current - explode) < 1e-4) explodeNow.current = explode;
    if (running) {
      simTime.current += dt * speed;
      rotorTime.current += dt;
    }
    const t = simTime.current;

    for (const [name, rt] of parts) {
      // 位移
      rt.node.position.copy(rt.basePosition).addScaledVector(rt.explodeOffset, explodeNow.current);

      // 轉動
      const motion = rt.part.motion.type;
      let angle = 0;
      if (motion === 'rotate') {
        const s = kinematics.speeds[name];
        if (s?.rps) angle = s.sign * Math.PI * 2 * s.rps * t;
      } else if (motion === 'escape') {
        const s = kinematics.speeds[name];
        if (s?.rps) angle = s.sign * escapeWheelAngle(t, escParams);
      } else if (motion === 'pallet') {
        angle = palletAngle(t, escParams);
      } else if (motion === 'balance') {
        angle = balanceAngle(t, escParams);
      } else if (motion === 'rotor') {
        // 示意：緩慢來回擺動，偶爾轉過大角度
        const rt2 = rotorTime.current;
        angle = 1.4 * Math.sin(rt2 * 0.9) + 0.8 * Math.sin(rt2 * 0.37 + 1);
      }
      tmpQ.setFromAxisAngle(rt.axis, angle);
      rt.node.quaternion.copy(rt.baseQuaternion).multiply(tmpQ);

      // 材質：高亮與半透明
      const isSel = selected === name;
      const isHover = !isSel && hovered === name;
      const isClear = !!transparent[name];
      for (const m of rt.materials) {
        if (isSel) {
          m.emissive.copy(HIGHLIGHT);
          m.emissiveIntensity = 0.55;
        } else if (isHover) {
          m.emissive.copy(HOVER);
          m.emissiveIntensity = 0.35;
        } else {
          m.emissive.copy(m.userData.baseEmissive);
          m.emissiveIntensity = 1;
        }
        const wantTransparent = isClear || m.userData.baseTransparent;
        if (m.transparent !== wantTransparent) {
          m.transparent = wantTransparent;
          m.needsUpdate = true;
        }
        m.opacity = isClear ? 0.18 : m.userData.baseOpacity;
        m.depthWrite = !isClear;
      }
    }
  });

  // ---- 點選 ----
  const onClick = (e: ThreeEvent<MouseEvent>) => {
    if (e.delta > 6) return; // 拖曳旋轉不算點選
    const name = findPartName(e.object, partNames);
    if (!name) return;
    // 半透明的零件讓點擊穿透到後面的零件
    if (useViewerStore.getState().transparent[name]) return;
    e.stopPropagation();
    const { selected, select } = useViewerStore.getState();
    select(selected === name ? null : name);
  };

  const onPointerMove = (e: ThreeEvent<PointerEvent>) => {
    if (e.pointerType !== 'mouse') return;
    const name = findPartName(e.object, partNames);
    if (!name || useViewerStore.getState().transparent[name]) return;
    e.stopPropagation();
    if (useViewerStore.getState().hovered !== name) useViewerStore.getState().hover(name);
    document.body.style.cursor = 'pointer';
  };

  const onPointerOut = () => {
    useViewerStore.getState().hover(null);
    document.body.style.cursor = '';
  };

  return (
    <group scale={scale}>
      <primitive object={root} onClick={onClick} onPointerMove={onPointerMove} onPointerOut={onPointerOut} />
    </group>
  );
}
