/**
 * 簡化零件幾何產生器（只在 Node 端產生 .glb 時使用）。
 * 座標：單位 mm，Y 軸朝上（機芯厚度方向），齒輪在 XZ 平面上。
 */
import * as THREE from 'three';

/** 把 2D 形狀沿 Y 軸擠出，底面在 y0、頂面在 y0 + h */
export function extrudeY(shape: THREE.Shape, y0: number, h: number, curveSegments = 24) {
  const g = new THREE.ExtrudeGeometry(shape, { depth: h, bevelEnabled: false, curveSegments });
  // ExtrudeGeometry 沿 +Z 擠出，形狀在 XY；轉成形狀在 XZ、往 +Y 擠出
  g.rotateX(-Math.PI / 2);
  g.translate(0, y0, 0);
  return g;
}

function circlePath(r: number, segments = 64, reverse = false) {
  const p = new THREE.Path();
  for (let i = 0; i <= segments; i++) {
    const a = ((reverse ? -1 : 1) * i * Math.PI * 2) / segments;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) p.moveTo(x, y);
    else p.lineTo(x, y);
  }
  return p;
}

/**
 * 簡化齒輪輪廓（梯形齒）
 * @param teeth 齒數
 * @param pitchR 節圓半徑
 */
export function gearShape(teeth: number, pitchR: number, opts: { holeR?: number; spokes?: number } = {}) {
  const module = (2 * pitchR) / teeth;
  const outerR = pitchR + module * 0.9;
  const rootR = Math.max(pitchR - module * 1.1, pitchR * 0.6);
  const shape = new THREE.Shape();
  const step = (Math.PI * 2) / teeth;
  for (let i = 0; i < teeth; i++) {
    const a = i * step;
    const pts: [number, number][] = [
      [rootR, a],
      [rootR, a + step * 0.12],
      [outerR, a + step * 0.3],
      [outerR, a + step * 0.48],
      [rootR, a + step * 0.66],
    ];
    pts.forEach(([r, ang], j) => {
      const x = Math.cos(ang) * r;
      const y = Math.sin(ang) * r;
      if (i === 0 && j === 0) shape.moveTo(x, y);
      else shape.lineTo(x, y);
    });
  }
  shape.closePath();

  // 輪輻：在輪圈與輪轂之間挖出扇形窗
  const spokes = opts.spokes ?? 0;
  if (spokes > 0 && pitchR > 2.5) {
    const rimIn = rootR - Math.max(0.35, pitchR * 0.1);
    const hubOut = Math.max(0.9, pitchR * 0.22);
    const spokeHalf = Math.max(0.18, pitchR * 0.035) / hubOut; // 角度
    for (let s = 0; s < spokes; s++) {
      const a0 = (s * Math.PI * 2) / spokes + spokeHalf * 1.6;
      const a1 = ((s + 1) * Math.PI * 2) / spokes - spokeHalf * 1.6;
      const hole = new THREE.Path();
      const n = 16;
      for (let i = 0; i <= n; i++) {
        const a = a0 + ((a1 - a0) * i) / n;
        const x = Math.cos(a) * rimIn;
        const y = Math.sin(a) * rimIn;
        if (i === 0) hole.moveTo(x, y);
        else hole.lineTo(x, y);
      }
      for (let i = n; i >= 0; i--) {
        const a = a0 + ((a1 - a0) * i) / n;
        hole.lineTo(Math.cos(a) * hubOut * 1.3, Math.sin(a) * hubOut * 1.3);
      }
      shape.holes.push(hole);
    }
  }
  if (opts.holeR) shape.holes.push(circlePath(opts.holeR, 24, true));
  return shape;
}

/** 擒縱輪：瑞士槓桿式的「鞋形」尖齒 */
export function escapeWheelShape(teeth: number, outerR: number) {
  const rootR = outerR * 0.72;
  const shape = new THREE.Shape();
  const step = (Math.PI * 2) / teeth;
  for (let i = 0; i < teeth; i++) {
    const a = i * step;
    const pts: [number, number][] = [
      [rootR, a],
      [outerR, a + step * 0.28],
      [outerR * 0.97, a + step * 0.42],
      [rootR, a + step * 0.55],
    ];
    pts.forEach(([r, ang], j) => {
      const x = Math.cos(ang) * r;
      const y = Math.sin(ang) * r;
      if (i === 0 && j === 0) shape.moveTo(x, y);
      else shape.lineTo(x, y);
    });
  }
  shape.closePath();
  // 四個窗
  const hubR = outerR * 0.2;
  const rimIn = rootR * 0.86;
  for (let s = 0; s < 4; s++) {
    const a0 = (s * Math.PI) / 2 + 0.25;
    const a1 = ((s + 1) * Math.PI) / 2 - 0.25;
    const hole = new THREE.Path();
    const n = 12;
    for (let i = 0; i <= n; i++) {
      const a = a0 + ((a1 - a0) * i) / n;
      if (i === 0) hole.moveTo(Math.cos(a) * rimIn, Math.sin(a) * rimIn);
      else hole.lineTo(Math.cos(a) * rimIn, Math.sin(a) * rimIn);
    }
    for (let i = n; i >= 0; i--) {
      const a = a0 + ((a1 - a0) * i) / n;
      hole.lineTo(Math.cos(a) * hubR * 1.6, Math.sin(a) * hubR * 1.6);
    }
    shape.holes.push(hole);
  }
  return shape;
}

/** 圓柱（軸、發條盒、寶石座） */
export function cylinderY(r: number, y0: number, h: number, segments = 48) {
  const g = new THREE.CylinderGeometry(r, r, h, segments);
  g.translate(0, y0 + h / 2, 0);
  return g;
}

/** 圓環（擺輪輪圈） */
export function ringY(outerR: number, innerR: number, y0: number, h: number) {
  const s = new THREE.Shape();
  s.absarc(0, 0, outerR, 0, Math.PI * 2, false);
  s.holes.push(circlePath(innerR, 96, true));
  return extrudeY(s, y0, h, 96);
}

/** 游絲：平面阿基米德螺線，做成細長的擠出條 */
export function hairspringY(r0: number, r1: number, turns: number, y0: number, h: number, width = 0.06) {
  const n = Math.round(turns * 64);
  const inner: [number, number][] = [];
  const outer: [number, number][] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const a = t * turns * Math.PI * 2;
    const r = r0 + (r1 - r0) * t;
    inner.push([Math.cos(a) * (r - width / 2), Math.sin(a) * (r - width / 2)]);
    outer.push([Math.cos(a) * (r + width / 2), Math.sin(a) * (r + width / 2)]);
  }
  const s = new THREE.Shape();
  inner.forEach(([x, y], i) => (i === 0 ? s.moveTo(x, y) : s.lineTo(x, y)));
  for (let i = outer.length - 1; i >= 0; i--) s.lineTo(outer[i][0], outer[i][1]);
  s.closePath();
  return extrudeY(s, y0, h, 4);
}

/** 圍繞多個圓的凸包形狀（用來做夾板） */
export function hullShape(circles: { x: number; z: number; r: number }[]) {
  const pts: [number, number][] = [];
  for (const c of circles) {
    for (let i = 0; i < 48; i++) {
      const a = (i / 48) * Math.PI * 2;
      // 注意：shape 的 y 會在 extrudeY 轉成 -z
      pts.push([c.x + Math.cos(a) * c.r, -c.z + Math.sin(a) * c.r]);
    }
  }
  pts.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cross = (o: number[], a: number[], b: number[]) =>
    (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lower: [number, number][] = [];
  for (const p of pts) {
    while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], p) <= 0) lower.pop();
    lower.push(p);
  }
  const upper: [number, number][] = [];
  for (let i = pts.length - 1; i >= 0; i--) {
    const p = pts[i];
    while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], p) <= 0) upper.pop();
    upper.push(p);
  }
  const hull = lower.slice(0, -1).concat(upper.slice(0, -1));
  const s = new THREE.Shape();
  hull.forEach(([x, y], i) => (i === 0 ? s.moveTo(x, y) : s.lineTo(x, y)));
  s.closePath();
  return s;
}

export function addCircleHole(shape: THREE.Shape, x: number, z: number, r: number) {
  const p = new THREE.Path();
  for (let i = 0; i <= 32; i++) {
    const a = (-i / 32) * Math.PI * 2;
    const px = x + Math.cos(a) * r;
    const py = -z + Math.sin(a) * r;
    if (i === 0) p.moveTo(px, py);
    else p.lineTo(px, py);
  }
  shape.holes.push(p);
}

/**
 * 擠出並分成「頂／底面」與「側面（含倒角）」兩組，方便給不同材質：
 * 頂面做日內瓦波紋等表面處理，側面與倒角做鏡面拋光。
 * bevel > 0 時邊緣做倒角（anglage），外形尺寸不變。
 */
export function extrudeYSplit(shape: THREE.Shape, y0: number, h: number, curveSegments = 24, bevel = 0) {
  const b = Math.min(bevel, h / 3);
  const g = new THREE.ExtrudeGeometry(shape, {
    depth: h - 2 * b,
    curveSegments,
    bevelEnabled: b > 0,
    bevelThickness: b,
    bevelSize: b,
    bevelOffset: -b,
    bevelSegments: 2,
  });
  g.rotateX(-Math.PI / 2);
  g.translate(0, y0 + b, 0);
  const pick = (groupIndex: number) => {
    const out = new THREE.BufferGeometry();
    const grp = g.groups.filter((gr) => gr.materialIndex === groupIndex);
    for (const name of ['position', 'normal']) {
      const src = g.getAttribute(name) as THREE.BufferAttribute;
      const arr: number[] = [];
      for (const gr of grp) for (let i = gr.start; i < gr.start + gr.count; i++) arr.push(src.getX(i), src.getY(i), src.getZ(i));
      out.setAttribute(name, new THREE.Float32BufferAttribute(arr, 3));
    }
    return out;
  };
  const caps = pick(0);
  const sides = pick(1);
  g.dispose();
  return { caps, sides };
}

/** 一字槽螺絲頭：兩個半圓柱中間留一道槽，下面墊一層完整圓盤 */
export function screwHeadY(r: number, y0: number, h: number, angle = 0) {
  const slot = r * 0.22;
  const half = (sign: number) => {
    const s = new THREE.Shape();
    const t = Math.acos(slot / r);
    const n = 16;
    for (let i = 0; i <= n; i++) {
      const a = -t + (2 * t * i) / n;
      const x = Math.cos(a) * r * sign;
      const y = Math.sin(a) * r;
      if (i === 0) s.moveTo(x, y);
      else s.lineTo(x, y);
    }
    s.closePath();
    return s;
  };
  const base = cylinderY(r, y0, h * 0.45, 24);
  const parts = [half(1), half(-1)].map((s) => extrudeY(s, y0 + h * 0.45, h * 0.55, 16));
  const out = [base, ...parts];
  out.forEach((g) => g.rotateY(angle));
  return out;
}

/** 軸承寶石：中央有孔、表面微凸的紅寶石（車削體） */
export function jewelY(r: number, y0: number) {
  const hole = r * 0.22;
  const pts = [
    new THREE.Vector2(hole, y0),
    new THREE.Vector2(r, y0),
    new THREE.Vector2(r, y0 + 0.03),
    new THREE.Vector2(r * 0.7, y0 + 0.07),
    new THREE.Vector2(hole * 1.6, y0 + 0.085),
    new THREE.Vector2(hole, y0 + 0.06),
    new THREE.Vector2(hole, y0),
  ];
  const g = new THREE.LatheGeometry(pts, 32);
  return g.toNonIndexed();
}
