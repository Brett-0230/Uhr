/**
 * 機芯表面處理（finish）材質庫。
 *
 * model.glb 裡名稱以 `finish_` 開頭的材質，會在載入時換成這裡定義的材質：
 *
 * | 名稱                    | 效果                                   |
 * |------------------------|----------------------------------------|
 * | finish_bridge_geneva   | 夾板：日內瓦波紋（Côtes de Genève）      |
 * | finish_plate_perlage   | 主夾板：珍珠紋（perlage）                |
 * | finish_bevel_polished  | 倒角與側面：鏡面拋光                      |
 * | finish_steel_polished  | 鋼件：拋光                              |
 * | finish_blued           | 燒藍螺絲、游絲                           |
 * | finish_gold            | 鍍金齒輪                                |
 * | finish_gold_polished   | 金套筒                                  |
 * | finish_ruby            | 紅寶石軸承                              |
 * | finish_engraved        | 手工雕花（擺輪夾板），參數放在材質 extras |
 *
 * 基本顏色沿用 glb 裡的 baseColor（例如德國銀與鍍銠的夾板顏色不同）。
 * 日內瓦波紋與珍珠紋需要 UV（TEXCOORD_0），單位為 mm、平面投影（見 README）。
 * 其他名稱的材質維持原樣，所以從 CAD 匯出、自帶貼圖的真實模型不受影響。
 */
import * as THREE from 'three';
import { engravingTextures, type EngravingParams } from './engraving';

export type Quality = 'high' | 'low';

// ---------------------------------------------------------------------------
// 程式產生的法線貼圖（只在瀏覽器裡產生一次，所有材質共用）
// ---------------------------------------------------------------------------

/** 由高度函數（0–1 的週期性座標）算出可平鋪的法線貼圖 */
function normalMapFromHeight(size: number, height: (u: number, v: number) => number, strength: number) {
  const h = new Float32Array(size * size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) h[y * size + x] = height(x / size, y / size);
  const at = (x: number, y: number) => h[((y + size) % size) * size + ((x + size) % size)];
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = (at(x + 1, y) - at(x - 1, y)) * strength;
      const dy = (at(x, y + 1) - at(x, y - 1)) * strength;
      const len = Math.hypot(dx, dy, 1);
      const i = (y * size + x) * 4;
      data[i] = ((-dx / len) * 0.5 + 0.5) * 255;
      data[i + 1] = ((-dy / len) * 0.5 + 0.5) * 255;
      data[i + 2] = ((1 / len) * 0.5 + 0.5) * 255;
      data[i + 3] = 255;
    }
  }
  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = 8;
  tex.colorSpace = THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * 日內瓦波紋：一條條平行的寬帶，每條帶的表面像淺淺的圓弧，
 * 光線掃過時會出現明暗交替；帶內還有研磨留下的細弧線。
 * 貼圖的一格 = 一條波紋（u 方向橫跨一條帶）。
 */
function genevaHeight(u: number, v: number) {
  const across = u * 2 - 1;
  const dome = 1 - across * across; // 帶內的圓弧
  const arc = v + 0.35 * across * across; // 研磨的弧線
  const fine = 0.0025 * Math.sin(arc * Math.PI * 2 * 48);
  return dome * 0.5 + fine;
}

/**
 * 珍珠紋：一顆顆重疊的小圓，每顆圓的研磨紋是同心圓。
 * 依序「蓋上去」，後面的圓蓋住前面的。貼圖一格 = 4 × 4 顆。
 */
function perlageHeight(u: number, v: number) {
  const n = 4;
  const r = 0.75 / n; // 半徑大於間距的一半，所以會重疊
  let top: { d: number } | null = null;
  // 依列、行的順序找出最後蓋上去、且包含這一點的圓（考慮平鋪的邊界）
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) {
      const cx = (i + 0.5 + (j % 2) * 0.5) / n;
      const cy = (j + 0.5) / n;
      for (const ox of [-1, 0, 1]) {
        for (const oy of [-1, 0, 1]) {
          const d = Math.hypot(u - cx - ox, v - cy - oy);
          if (d < r) top = { d };
        }
      }
    }
  }
  if (!top) return 0;
  const t = top.d / r;
  return 0.25 * (1 - t) + 0.004 * Math.sin(t * Math.PI * 2 * 14);
}

let textures: { geneva: THREE.DataTexture; perlage: THREE.DataTexture } | null = null;
function getTextures() {
  if (!textures) {
    textures = {
      geneva: normalMapFromHeight(256, genevaHeight, 45),
      perlage: normalMapFromHeight(256, perlageHeight, 14),
    };
  }
  return textures;
}

// ---------------------------------------------------------------------------
// 材質
// ---------------------------------------------------------------------------

/** 日內瓦波紋的寬度（mm）與方向 */
const GENEVA_STRIPE_MM = 2.4;
const GENEVA_ANGLE = THREE.MathUtils.degToRad(28);
/** 珍珠紋一格（4 顆）的寬度（mm） */
const PERLAGE_TILE_MM = 2.2;

const tiledCache = new Map<string, THREE.Texture>();
function tiled(tex: THREE.Texture, mm: number, rotation = 0) {
  const key = `${tex.uuid}:${mm}:${rotation}`;
  const hit = tiledCache.get(key);
  if (hit) return hit;
  const t = tex.clone();
  tiledCache.set(key, t);
  t.repeat.set(1 / mm, 1 / mm);
  t.rotation = rotation;
  t.needsUpdate = true;
  return t;
}

export function isFinish(m: THREE.Material) {
  return m.name.startsWith('finish_');
}

/**
 * 依材質名稱建立對應的表面處理材質。
 * 回傳新的材質（呼叫端負責 dispose）；不是 finish_ 材質則回傳 clone。
 */
export function createFinishMaterial(src: THREE.Material, quality: Quality): THREE.MeshStandardMaterial {
  const base = src as THREE.MeshStandardMaterial;
  if (!isFinish(src) || !base.isMeshStandardMaterial) return base.clone();
  const color = base.color.clone();
  const high = quality === 'high';
  const common = { name: src.name, color, metalness: 1 };

  switch (src.name) {
    case 'finish_bridge_geneva': {
      const { geneva } = getTextures();
      return new THREE.MeshPhysicalMaterial({
        ...common,
        roughness: 0.3,
        normalMap: tiled(geneva, GENEVA_STRIPE_MM, GENEVA_ANGLE),
        normalScale: new THREE.Vector2(high ? 0.75 : 0.28, high ? 0.75 : 0.28),
        // 沿研磨方向的拉絲反光
        anisotropy: high ? 0.6 : 0,
        anisotropyRotation: GENEVA_ANGLE + Math.PI / 2,
      });
    }
    case 'finish_plate_perlage': {
      const { perlage } = getTextures();
      return new THREE.MeshPhysicalMaterial({
        ...common,
        roughness: 0.34,
        normalMap: tiled(perlage, PERLAGE_TILE_MM),
        normalScale: new THREE.Vector2(0.45, 0.45),
      });
    }
    case 'finish_bevel_polished':
      return new THREE.MeshPhysicalMaterial({ ...common, color: color.offsetHSL(0, 0, 0.06), roughness: 0.05 });
    case 'finish_steel_polished':
      return new THREE.MeshPhysicalMaterial({ ...common, roughness: 0.12 });
    case 'finish_blued':
      return new THREE.MeshPhysicalMaterial({
        ...common,
        roughness: 0.16,
        clearcoat: 0.5,
        clearcoatRoughness: 0.08,
        // 燒藍的薄氧化層：角度不同時藍色偏紫或偏青
        iridescence: high ? 0.25 : 0,
        iridescenceIOR: 1.8,
        iridescenceThicknessRange: [250, 420],
      });
    case 'finish_gold':
      return new THREE.MeshPhysicalMaterial({ ...common, roughness: 0.28 });
    case 'finish_gold_polished':
      return new THREE.MeshPhysicalMaterial({ ...common, roughness: 0.08 });
    case 'finish_engraved': {
      // 參數由模型生成器寫在材質的 extras（GLTFLoader 會放進 userData）
      const p = src.userData.engraving as EngravingParams | undefined;
      if (!p) return new THREE.MeshPhysicalMaterial({ ...common, roughness: 0.3 });
      const t = engravingTextures(p, high ? 96 : 56);
      return new THREE.MeshPhysicalMaterial({
        ...common,
        map: t.color,
        roughness: 1, // 乘上 roughnessMap
        roughnessMap: t.roughness,
        normalMap: t.normal,
        normalScale: new THREE.Vector2(high ? 1 : 0.7, high ? 1 : 0.7),
      });
    }
    case 'finish_ruby':
      // 軸承寶石很小，折射（transmission）幾乎看不出來又多耗一次算圖，
      // 改用深紅色、極光滑的清漆層加一點自發光，模擬寶石的透亮感
      return new THREE.MeshPhysicalMaterial({
        name: src.name,
        color: new THREE.Color('#9e0a2c'),
        metalness: 0,
        roughness: 0.03,
        ior: 1.76,
        clearcoat: 1,
        clearcoatRoughness: 0.01,
        sheen: high ? 0.6 : 0,
        sheenColor: new THREE.Color('#ff3a5c'),
        emissive: new THREE.Color('#3d0010'),
      });
    default:
      return base.clone();
  }
}
