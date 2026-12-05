/**
 * 產生簡化的示意機芯 model.glb（由 scripts/generate-models.ts 呼叫）
 *
 *   npm run generate:models            # 全部
 *   npm run generate:models eta-2824   # 只產生一款
 *
 * 約定（與 README 的命名規則相同）：
 * - 單位 mm，Y 軸朝上；錶盤在 -Y 側，觀看機芯背面（夾板面）時從 +Y 往下看
 * - 每個零件是一個以 meshName 命名的 node，原點放在旋轉軸心，轉軸為本地 Y 軸
 *
 * 注意：示意模型裡「齒數未知」的齒輪（發條盒、中心輪小齒、四輪、擒縱輪小齒）
 * 只是為了畫出外觀，用的是視覺佔位齒數，並不代表真實數值。
 * 真正的齒數以 data.json 為準。
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Document, NodeIO, type Material, type Node } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { draco, weld } from '@gltf-transform/functions';
import draco3d from 'draco3dgltf';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import {
  addCircleHole,
  cylinderY,
  escapeWheelShape,
  extrudeY,
  extrudeYSplit,
  gearShape,
  jewelY,
  screwHeadY,
  hairspringY,
  hullShape,
  ringY,
} from './gear-geometry';

export interface ModelConfig {
  /** 機芯 id（= 資料夾名稱） */
  id: string;
  /** 機芯直徑 mm：示意佈局以 36.6 mm 設計，會等比例縮放到這個直徑 */
  diameterMm: number;
  /** 整個佈局繞 Y 軸旋轉的角度，讓不同型號看起來不一樣 */
  rotationDeg?: number;
  /** 自動上鍊：加上自動盤（rotor） */
  automatic?: boolean;
  /**
   * 夾板材質：rhodium = 鍍銠（瑞士常見，偏冷的銀白色）；
   * german-silver = 德國銀（Glashütte 常見，偏暖的淡金色），寶石用金套筒加螺絲固定
   */
  plate?: 'rhodium' | 'german-silver';
  /**
   * 擺輪夾板手工雕花（例如朗格）。數字 = 亂數種子：
   * 手刻的每一片都不同，種子不同，花葉的位置與捲曲就不同
   */
  engravedCockSeed?: number;
}

interface PartData {
  meshName: string;
  teeth?: { wheel?: number | null; pinion?: number | null };
}

export async function buildCaliberModel(cfg: ModelConfig, data: { parts: PartData[] }, outPath: string) {
// ---------------------------------------------------------------------------
// 齒數：已查證的值從 data.json 讀；未知的用視覺佔位值
// ---------------------------------------------------------------------------
const teethOf = (name: string) => data.parts.find((p) => p.meshName === name)?.teeth ?? {};
const VISUAL_PLACEHOLDER = {
  barrelWheel: 72, centerWheel: 80, centerPinion: 10, thirdWheel: 60, thirdPinion: 10,
  fourthWheel: 80, fourthPinion: 8, escapeWheel: 15, escapePinion: 8,
};
const T = {
  barrelWheel: teethOf('barrel').wheel ?? VISUAL_PLACEHOLDER.barrelWheel,
  centerWheel: teethOf('center_wheel').wheel ?? VISUAL_PLACEHOLDER.centerWheel,
  centerPinion: teethOf('center_wheel').pinion ?? VISUAL_PLACEHOLDER.centerPinion,
  thirdWheel: teethOf('third_wheel').wheel ?? VISUAL_PLACEHOLDER.thirdWheel,
  thirdPinion: teethOf('third_wheel').pinion ?? VISUAL_PLACEHOLDER.thirdPinion,
  fourthWheel: teethOf('fourth_wheel').wheel ?? VISUAL_PLACEHOLDER.fourthWheel,
  fourthPinion: teethOf('fourth_wheel').pinion ?? VISUAL_PLACEHOLDER.fourthPinion,
  escapeWheel: teethOf('escape_wheel').wheel ?? VISUAL_PLACEHOLDER.escapeWheel,
  escapePinion: teethOf('escape_wheel').pinion ?? VISUAL_PLACEHOLDER.escapePinion,
};

// 佈局以 36.6 mm 設計，最後整體縮放（XZ）並旋轉到目標直徑
const BASE_DIAMETER = 36.6;
const XF = new THREE.Matrix4()
  .makeRotationY(((cfg.rotationDeg ?? 0) * Math.PI) / 180)
  .multiply(new THREE.Matrix4().makeScale(cfg.diameterMm / BASE_DIAMETER, 1, cfg.diameterMm / BASE_DIAMETER));

// ---------------------------------------------------------------------------
// 佈局（XZ 平面，從 +Y 俯視）：依咬合中心距一路排下去
// ---------------------------------------------------------------------------
type V2 = { x: number; z: number };
const polar = (from: V2, deg: number, d: number): V2 => ({
  x: from.x + Math.cos((deg * Math.PI) / 180) * d,
  z: from.z + Math.sin((deg * Math.PI) / 180) * d,
});
const dist = (a: V2, b: V2) => Math.hypot(a.x - b.x, a.z - b.z);

const RADIUS = BASE_DIAMETER / 2;

// 各咬合的模數（mm），讓中心距 = 模數 ×（齒數和）/ 2
const m0 = 0.234; // 發條盒 → 中心輪小齒
const m1 = 0.15; // 中心輪 → 三輪小齒
const m2 = 0.15; // 三輪 → 四輪小齒
const m3 = 0.12; // 四輪 → 擒縱輪小齒

const C: V2 = { x: 0, z: 0 };
const B = polar(C, 225, (m0 * (T.barrelWheel + T.centerPinion)) / 2);
const Th = polar(C, 20, (m1 * (T.centerWheel + T.thirdPinion)) / 2);
const F = polar(Th, 80, (m2 * (T.thirdWheel + T.fourthPinion)) / 2);
const E = polar(F, 160, (m3 * (T.fourthWheel + T.escapePinion)) / 2);
const P = polar(E, 170, 3.6); // 擒縱叉軸心
const Bal = polar(P, 200, 4.2); // 擺輪軸心

const R = {
  barrel: (m0 * T.barrelWheel) / 2,
  centerPinion: (m0 * T.centerPinion) / 2,
  center: (m1 * T.centerWheel) / 2,
  thirdPinion: (m1 * T.thirdPinion) / 2,
  third: (m2 * T.thirdWheel) / 2,
  fourthPinion: (m2 * T.fourthPinion) / 2,
  fourth: (m3 * T.fourthWheel) / 2,
  escapePinion: (m3 * T.escapePinion) / 2,
  escape: 2.9,
  balance: 5.0,
};

// 高度（Y，mm）：主夾板 0–1.2，夾板 4.0–4.5
const Y = {
  plateTop: 1.2,
  bridge: 4.0,
  bridgeH: 0.5,
};

// ---------------------------------------------------------------------------
// glTF 文件
// ---------------------------------------------------------------------------
const doc = new Document();
const buffer = doc.createBuffer();
const scene = doc.createScene('caliber');

const mat = (name: string, color: string, metallic: number, roughness: number): Material => {
  const c = new THREE.Color(color).convertSRGBToLinear();
  return doc
    .createMaterial(name)
    .setBaseColorFactor([c.r, c.g, c.b, 1])
    .setMetallicFactor(metallic)
    .setRoughnessFactor(roughness);
};
// 材質名稱以 finish_ 開頭：檢視器會依名稱換成對應的表面處理（見 src/lib/finishes.ts），
// 其他 glTF 檢視器則直接使用這裡的基本顏色。
const germanSilver = cfg.plate === 'german-silver';
const plateColor = germanSilver ? '#d8ccb0' : '#cfd3d8';
const M = {
  brass: mat('finish_gold', '#d4ab5f', 1, 0.32),
  gilt: mat('finish_gold', '#e3c27a', 1, 0.3),
  steel: mat('finish_steel_polished', '#b4bcc6', 1, 0.18),
  blued: mat('finish_blued', '#12308c', 1, 0.2),
  plate: mat('finish_plate_perlage', plateColor, 1, 0.4),
  bridge: mat('finish_bridge_geneva', plateColor, 1, 0.3),
  bevel: mat('finish_bevel_polished', plateColor, 1, 0.08),
  ruby: mat('finish_ruby', '#9e0a2c', 0, 0.05),
  chaton: mat('finish_gold_polished', '#e8c97e', 1, 0.12),
};

function toPrimitiveGeometry(geoms: THREE.BufferGeometry[]) {
  const clean = geoms.map((g) => {
    const ng = g.index ? g.toNonIndexed() : g.clone();
    ng.deleteAttribute('uv');
    if (!ng.getAttribute('normal')) ng.computeVertexNormals();
    return ng;
  });
  return mergeGeometries(clean, false)!;
}

/**
 * 平面 UV：直接用機芯座標（mm）的 X、Z。所有夾板共用同一個座標，
 * 日內瓦波紋才會像真的一樣連續橫跨不同夾板。
 */
function planarUV(g: THREE.BufferGeometry) {
  const pos = g.getAttribute('position');
  const uv = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    uv[i * 2] = pos.getX(i);
    uv[i * 2 + 1] = -pos.getZ(i);
  }
  return uv;
}

/** 在 parent 底下加一個 mesh 子 node */
function addMesh(
  parent: Node,
  name: string,
  material: Material,
  geoms: THREE.BufferGeometry[],
  opts: { uv?: boolean; uvFn?: (x: number, z: number) => [number, number] } = {},
) {
  const g = toPrimitiveGeometry(geoms);
  // 自訂 UV 用佈局座標（XF 之前）計算
  let customUV: Float32Array | null = null;
  if (opts.uvFn) {
    const p = g.getAttribute('position');
    customUV = new Float32Array(p.count * 2);
    for (let i = 0; i < p.count; i++) customUV.set(opts.uvFn(p.getX(i), p.getZ(i)), i * 2);
  }
  g.applyMatrix4(XF);
  const pos = doc
    .createAccessor(`${name}_pos`)
    .setType('VEC3')
    .setArray(new Float32Array(g.getAttribute('position').array))
    .setBuffer(buffer);
  const nor = doc
    .createAccessor(`${name}_nor`)
    .setType('VEC3')
    .setArray(new Float32Array(g.getAttribute('normal').array))
    .setBuffer(buffer);
  const prim = doc.createPrimitive().setAttribute('POSITION', pos).setAttribute('NORMAL', nor).setMaterial(material);
  if (opts.uv || customUV) {
    const uv = doc
      .createAccessor(`${name}_uv`)
      .setType('VEC2')
      .setArray(customUV ?? planarUV(g))
      .setBuffer(buffer);
    prim.setAttribute('TEXCOORD_0', uv);
  }
  const mesh = doc.createMesh(name).addPrimitive(prim);
  const node = doc.createNode(name).setMesh(mesh);
  parent.addChild(node);
  return node;
}

/** 建立零件 node（原點在軸心） */
function part(name: string, at: V2 = { x: 0, z: 0 }) {
  const p = new THREE.Vector3(at.x, 0, at.z).applyMatrix4(XF);
  const n = doc.createNode(name).setTranslation([p.x, 0, p.z]);
  scene.addChild(n);
  return n;
}

const arbor = (y0: number, y1: number, r = 0.22) => cylinderY(r, y0, y1 - y0, 20);

// ---------------------------------------------------------------------------
// 零件
// ---------------------------------------------------------------------------

// 主夾板
{
  const n = part('main_plate');
  const s = new THREE.Shape();
  s.absarc(0, 0, RADIUS, 0, Math.PI * 2, false);
  const body = extrudeYSplit(s, 0, Y.plateTop, 128, 0.12);
  addMesh(n, 'main_plate_body', M.plate, [body.caps], { uv: true });
  addMesh(n, 'main_plate_edge', M.bevel, [body.sides]);
  // 下方軸承寶石
  const jewels = [C, Th, F, E, P, Bal].map((p) => {
    const g = cylinderY(0.45, Y.plateTop, 0.05, 24);
    g.translate(p.x, 0, p.z);
    return g;
  });
  addMesh(n, 'main_plate_jewels', M.ruby, jewels);
}

// 發條盒
{
  const n = part('barrel', B);
  addMesh(n, 'barrel_teeth', M.brass, [extrudeY(gearShape(T.barrelWheel, R.barrel), 1.6, 0.4, 4)]);
  addMesh(n, 'barrel_drum', M.brass, [
    cylinderY(R.barrel - 0.45, 2.0, 1.5, 96),
    cylinderY(R.barrel - 0.75, 3.5, 0.1, 96),
  ]);
  addMesh(n, 'barrel_arbor', M.steel, [arbor(Y.plateTop, Y.bridge + Y.bridgeH + 0.1, 0.6)]);
}

// 中心輪（二輪）
{
  const n = part('center_wheel', C);
  addMesh(n, 'center_wheel_wheel', M.gilt, [extrudeY(gearShape(T.centerWheel, R.center, { spokes: 4 }), 1.3, 0.2, 4)]);
  addMesh(n, 'center_wheel_pinion', M.steel, [extrudeY(gearShape(T.centerPinion, R.centerPinion), 1.55, 0.5, 4)]);
  addMesh(n, 'center_wheel_arbor', M.steel, [arbor(0.2, Y.bridge + Y.bridgeH + 0.3, 0.3)]);
}

// 三輪
{
  const n = part('third_wheel', Th);
  addMesh(n, 'third_wheel_wheel', M.gilt, [extrudeY(gearShape(T.thirdWheel, R.third, { spokes: 4 }), 2.4, 0.18, 4)]);
  addMesh(n, 'third_wheel_pinion', M.steel, [extrudeY(gearShape(T.thirdPinion, R.thirdPinion), 1.25, 0.4, 4)]);
  addMesh(n, 'third_wheel_arbor', M.steel, [arbor(Y.plateTop, Y.bridge + 0.1)]);
}

// 四輪（秒輪）
{
  const n = part('fourth_wheel', F);
  addMesh(n, 'fourth_wheel_wheel', M.gilt, [extrudeY(gearShape(T.fourthWheel, R.fourth, { spokes: 4 }), 1.75, 0.18, 4)]);
  addMesh(n, 'fourth_wheel_pinion', M.steel, [extrudeY(gearShape(T.fourthPinion, R.fourthPinion), 2.3, 0.4, 4)]);
  // 秒針軸穿過主夾板到錶盤側
  addMesh(n, 'fourth_wheel_arbor', M.steel, [arbor(-0.6, Y.bridge + 0.1)]);
}

// 擒縱輪
{
  const n = part('escape_wheel', E);
  addMesh(n, 'escape_wheel_wheel', M.steel, [extrudeY(escapeWheelShape(T.escapeWheel, R.escape), 2.85, 0.15, 4)]);
  addMesh(n, 'escape_wheel_pinion', M.steel, [extrudeY(gearShape(T.escapePinion, R.escapePinion), 1.65, 0.4, 4)]);
  addMesh(n, 'escape_wheel_arbor', M.steel, [arbor(Y.plateTop, Y.bridge + 0.1, 0.18)]);
}

// 擒縱叉
{
  const n = part('pallet_fork', P);
  const toLocal = (p: V2): V2 => ({ x: p.x - P.x, z: p.z - P.z });
  // 進瓦、出瓦：落在擒縱輪外緣，分在 E→P 方向兩側
  const ang = Math.atan2(P.z - E.z, P.x - E.x);
  const spread = (34 * Math.PI) / 180;
  const stone = (sgn: number) =>
    toLocal({ x: E.x + Math.cos(ang + sgn * spread) * R.escape, z: E.z + Math.sin(ang + sgn * spread) * R.escape });
  const sIn = stone(1);
  const sOut = stone(-1);
  const toBal = Math.atan2(Bal.z - P.z, Bal.x - P.x);
  const forkLen = dist(P, Bal) - 0.75;
  const forkEnd: V2 = { x: Math.cos(toBal) * forkLen, z: Math.sin(toBal) * forkLen };
  const perp: V2 = { x: -Math.sin(toBal), z: Math.cos(toBal) };
  const at = (base: V2, k: number, along: number): V2 => ({
    x: base.x + perp.x * k + Math.cos(toBal) * along,
    z: base.z + perp.z * k + Math.sin(toBal) * along,
  });

  const anchorShape = hullShape([
    { x: 0, z: 0, r: 0.55 },
    { x: sIn.x * 0.82, z: sIn.z * 0.82, r: 0.35 },
    { x: sOut.x * 0.82, z: sOut.z * 0.82, r: 0.35 },
  ]);
  const leverShape = hullShape([
    { x: 0, z: 0, r: 0.4 },
    { ...at(forkEnd, 0, -0.55), r: 0.28 },
  ]);
  const hornA = hullShape([
    { ...at(forkEnd, 0.32, -0.5), r: 0.12 },
    { ...at(forkEnd, 0.36, 0.3), r: 0.12 },
  ]);
  const hornB = hullShape([
    { ...at(forkEnd, -0.32, -0.5), r: 0.12 },
    { ...at(forkEnd, -0.36, 0.3), r: 0.12 },
  ]);
  addMesh(n, 'pallet_fork_body', M.steel, [
    extrudeY(anchorShape, 2.85, 0.15),
    extrudeY(leverShape, 2.85, 0.15),
    extrudeY(hornA, 2.85, 0.15),
    extrudeY(hornB, 2.85, 0.15),
  ]);
  const stones = [sIn, sOut].map((s) => {
    const g = new THREE.BoxGeometry(0.5, 0.3, 0.22);
    const a = Math.atan2(s.z, s.x);
    g.rotateY(-a);
    g.translate(s.x * 0.9, 2.92, s.z * 0.9);
    return g;
  });
  addMesh(n, 'pallet_fork_stones', M.ruby, stones);
  addMesh(n, 'pallet_fork_arbor', M.steel, [arbor(Y.plateTop, Y.bridge + 0.1, 0.16)]);
}

// 擺輪與游絲
{
  const n = part('balance', Bal);
  const rimY = 3.3;
  const spokes = [0, Math.PI / 2].map((a) => {
    const g = new THREE.BoxGeometry(R.balance * 2 - 0.3, 0.2, 0.35);
    g.rotateY(a);
    g.translate(0, rimY + 0.1, 0);
    return g;
  });
  const screws: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2 + Math.PI / 16;
    const g = new THREE.CylinderGeometry(0.16, 0.16, 0.45, 12);
    g.rotateZ(Math.PI / 2);
    g.rotateY(-a);
    g.translate(Math.cos(a) * (R.balance + 0.15), rimY + 0.15, Math.sin(a) * (R.balance + 0.15));
    screws.push(g);
  }
  addMesh(n, 'balance_rim', M.gilt, [ringY(R.balance, R.balance - 0.45, rimY, 0.3), ...spokes, cylinderY(0.6, rimY, 0.3, 24)]);
  addMesh(n, 'balance_screws', M.gilt, screws);
  addMesh(n, 'balance_hairspring', M.blued, [hairspringY(0.55, 3.0, 11, 3.75, 0.18, 0.05)]);
  // 雙圓盤與衝擊釘（朝向擒縱叉）
  const toP = Math.atan2(P.z - Bal.z, P.x - Bal.x);
  const pin = cylinderY(0.09, 2.6, 0.45, 12);
  pin.translate(Math.cos(toP) * 0.75, 0, Math.sin(toP) * 0.75);
  addMesh(n, 'balance_roller', M.steel, [cylinderY(0.9, 2.55, 0.2, 32), arbor(Y.plateTop, Y.bridge + Y.bridgeH + 0.1, 0.2)]);
  addMesh(n, 'balance_impulse_pin', M.ruby, [pin]);
}

// ---- 夾板 ----
const TOP = Y.bridge + Y.bridgeH;
const BEVEL = 0.1;
/** 夾板本體：頂面（日內瓦波紋）＋ 側面與倒角（拋光） */
function bridgeBody(
  n: Node,
  name: string,
  s: THREE.Shape,
  segments = 48,
  top?: { material: Material; uvFn: (x: number, z: number) => [number, number] },
) {
  const b = extrudeYSplit(s, Y.bridge, Y.bridgeH, segments, BEVEL);
  if (top) addMesh(n, `${name}_body`, top.material, [b.caps], { uvFn: top.uvFn });
  else addMesh(n, `${name}_body`, M.bridge, [b.caps], { uv: true });
  addMesh(n, `${name}_bevel`, M.bevel, [b.sides]);
}
/** 燒藍螺絲 */
let screwSeed = 1;
function screwsAt(n: Node, name: string, pts: V2[], r = 0.48) {
  const geoms = pts.flatMap((p) => {
    screwSeed = (screwSeed * 9301 + 49297) % 233280; // 固定的偽隨機槽角度
    const gs = screwHeadY(r, TOP, 0.26, (screwSeed / 233280) * Math.PI);
    gs.forEach((g) => g.translate(p.x, 0, p.z));
    return gs;
  });
  addMesh(n, `${name}_screws`, M.blued, geoms);
}
/** 上方軸承：紅寶石嵌在拋光的套筒（德國銀夾板用金套筒加兩顆螺絲） */
function jewelsAt(n: Node, name: string, pts: V2[]) {
  const ruby: THREE.BufferGeometry[] = [];
  const chaton: THREE.BufferGeometry[] = [];
  const chatonScrews: V2[] = [];
  for (const p of pts) {
    const r = germanSilver ? 0.42 : 0.4;
    const j = jewelY(r, TOP + (germanSilver ? 0.04 : 0));
    j.translate(p.x, 0, p.z);
    ruby.push(j);
    const ring = ringY(germanSilver ? 0.78 : 0.5, r - 0.01, TOP, germanSilver ? 0.1 : 0.03);
    ring.translate(p.x, 0, p.z);
    chaton.push(ring);
    if (germanSilver) {
      const a = Math.atan2(p.z, p.x) + Math.PI / 2;
      chatonScrews.push({ x: p.x + Math.cos(a) * 1.05, z: p.z + Math.sin(a) * 1.05 });
      chatonScrews.push({ x: p.x - Math.cos(a) * 1.05, z: p.z - Math.sin(a) * 1.05 });
    }
  }
  addMesh(n, `${name}_jewels`, M.ruby, ruby);
  addMesh(n, `${name}_chatons`, M.chaton, chaton);
  if (chatonScrews.length) screwsAt(n, `${name}_chaton`, chatonScrews, 0.2);
}
const mid = (a: V2, b: V2, k = 0.5): V2 => ({ x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k });

{
  const n = part('barrel_bridge');
  const s = hullShape([
    { x: B.x, z: B.z, r: R.barrel - 0.3 },
    { x: B.x * 1.75, z: B.z * 1.75, r: 2.0 },
  ]);
  bridgeBody(n, 'barrel_bridge', s);
  // 棘輪（裝在夾板上，示意）與中央的大螺絲
  const ratchet = extrudeY(gearShape(60, 4.4), TOP, 0.35, 4);
  ratchet.translate(B.x, 0, B.z);
  addMesh(n, 'barrel_bridge_ratchet', M.steel, [ratchet]);
  const big = screwHeadY(1.1, TOP + 0.35, 0.3, 0.6);
  big.forEach((g) => g.translate(B.x, 0, B.z));
  addMesh(n, 'barrel_bridge_ratchet_screw', M.blued, big);
  screwsAt(n, 'barrel_bridge', [{ x: B.x * 1.75, z: B.z * 1.75 }]);
}

{
  const n = part('train_bridge');
  const s = hullShape([
    { x: C.x, z: C.z, r: 1.6 },
    { x: Th.x, z: Th.z, r: 1.3 },
    { x: F.x, z: F.z, r: 1.3 },
    { x: E.x, z: E.z, r: 1.1 },
  ]);
  addCircleHole(s, C.x, C.z, 0.32);
  bridgeBody(n, 'train_bridge', s);
  jewelsAt(n, 'train_bridge', [Th, F, E]);
  screwsAt(n, 'train_bridge', [mid(C, F, 0.55), mid(Th, E, 0.5)]);
}

{
  const n = part('pallet_bridge');
  const out: V2 = { x: P.x * 1.32, z: P.z * 1.32 };
  const s = hullShape([
    { x: P.x, z: P.z, r: 0.8 },
    { x: out.x, z: out.z, r: 0.9 },
  ]);
  bridgeBody(n, 'pallet_bridge', s, 32);
  jewelsAt(n, 'pallet_bridge', [P]);
  screwsAt(n, 'pallet_bridge', [out], 0.42);
}

{
  const n = part('balance_cock');
  const len = Math.hypot(Bal.x, Bal.z);
  const anchor: V2 = { x: (Bal.x / len) * 15.2, z: (Bal.z / len) * 15.2 };
  const r0 = 1.5;
  const r1 = 2.4;
  const s = hullShape([
    { x: Bal.x, z: Bal.z, r: r0 },
    { x: anchor.x, z: anchor.z, r: r1 },
  ]);
  addCircleHole(s, Bal.x, Bal.z, 0.22);
  let top: Parameters<typeof bridgeBody>[4];
  if (cfg.engravedCockSeed !== undefined) {
    // 夾板本地座標：原點 = 擺輪軸心，+x 指向固定螺絲（見 src/lib/engraving.ts）
    const d = 15.2 - len;
    const ux = Bal.x / len;
    const uz = Bal.z / len;
    const L = r0 + d + r1;
    const W = 2 * Math.max(r0, r1);
    const engraved = mat('finish_engraved', plateColor, 1, 0.3).setExtras({
      engraving: { r0, r1, d: Number(d.toFixed(4)), seed: cfg.engravedCockSeed },
    });
    top = {
      material: engraved,
      uvFn: (x, z) => {
        const dx = x - Bal.x;
        const dz = z - Bal.z;
        const lx = dx * ux + dz * uz;
        const ly = -dx * uz + dz * ux;
        return [(lx + r0) / L, (ly + W / 2) / W];
      },
    };
  }
  bridgeBody(n, 'balance_cock', s, 48, top);
  jewelsAt(n, 'balance_cock', [Bal]);
  screwsAt(n, 'balance_cock', [anchor], 0.55);
}

// ---- 自動盤 ----
if (cfg.automatic) {
  const n = part('rotor', C);
  const rOut = RADIUS - 0.5;
  const sector = new THREE.Shape();
  sector.moveTo(0, 0);
  sector.absarc(0, 0, rOut, Math.PI * 0.05, Math.PI * 0.95, false);
  sector.lineTo(0, 0);
  const plateY = Y.bridge + Y.bridgeH + 0.5;
  // 外緣加厚的重錘
  const rim = new THREE.Shape();
  rim.absarc(0, 0, rOut, Math.PI * 0.05, Math.PI * 0.95, false);
  rim.absarc(0, 0, rOut - 2.4, Math.PI * 0.95, Math.PI * 0.05, true);
  const rp = extrudeYSplit(sector, plateY, 0.35, 64, 0.08);
  addMesh(n, 'rotor_plate', M.bridge, [rp.caps], { uv: true });
  addMesh(n, 'rotor_plate_bevel', M.bevel, [rp.sides]);
  addMesh(n, 'rotor_weight', M.gilt, [extrudeY(rim, plateY - 0.25, 0.85, 64)]);
  addMesh(n, 'rotor_bearing', M.steel, [cylinderY(1.8, plateY - 0.3, 0.75, 48), cylinderY(0.6, plateY + 0.4, 0.15, 24)]);
}

// ---------------------------------------------------------------------------
// 檢查與輸出
// ---------------------------------------------------------------------------
const report = { C, B, Th, F, E, P, Bal };
for (const [k, v] of Object.entries(report)) {
  console.log(`${k.padEnd(4)} x=${v.x.toFixed(2).padStart(6)} z=${v.z.toFixed(2).padStart(6)} |r|=${Math.hypot(v.x, v.z).toFixed(2)}`);
}
const outer = [
  ['barrel', Math.hypot(B.x, B.z) + R.barrel],
  ['balance', Math.hypot(Bal.x, Bal.z) + R.balance + 0.3],
  ['fourth', Math.hypot(F.x, F.z) + R.fourth],
] as const;
for (const [k, r] of outer) {
  if (r > RADIUS) console.warn(`⚠ ${k} 超出機芯外徑：${r.toFixed(2)} > ${RADIUS}`);
}

mkdirSync(dirname(outPath), { recursive: true });
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
  'draco3d.decoder': await draco3d.createDecoderModule(),
  'draco3d.encoder': await draco3d.createEncoderModule(),
});
await doc.transform(weld(), draco({ quantizePosition: 16 }));
await io.write(outPath, doc);
console.log(`✔ 已輸出 ${outPath}`);
}
