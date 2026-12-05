/**
 * 擺輪夾板的手工雕花（程式產生）。
 *
 * 參考朗格對 Lange 1 擺輪夾板的描述：中間螺絲周圍是一朵花，
 * 花葉紋路延伸到兩端，外圍用一條細線框起來；每一片的線條角度、
 * 雕刻深度都不一樣。這裡用固定的亂數種子產生一組「手刻」的紋路，
 * 種子不同，花葉的位置、捲曲與葉片大小就會不同。
 *
 * 座標（夾板本地，單位與模型生成器的佈局單位相同）：
 * 原點 = 擺輪軸心，+x 指向固定螺絲；夾板外形是兩個圓（半徑 r0、r1，
 * 圓心相距 d）的外包線。UV：u = (x + r0) / (r0 + d + r1)，v = (y + w/2) / w，
 * w = 2·max(r0, r1)。
 */
import * as THREE from 'three';

export interface EngravingParams {
  /** 擺輪端（原點）圓半徑 */
  r0: number;
  /** 螺絲端圓半徑 */
  r1: number;
  /** 兩圓心距離 */
  d: number;
  /** 亂數種子：每片夾板的手刻紋路都不一樣 */
  seed: number;
}

export interface EngravingTextures {
  normal: THREE.DataTexture;
  roughness: THREE.DataTexture;
  color: THREE.DataTexture;
}

// ---------------------------------------------------------------------------
// 幾何工具
// ---------------------------------------------------------------------------

/** 兩個不同半徑圓的外包線（uneven capsule）的有號距離；軸沿 +x */
function sdCock(x: number, y: number, ra: number, rb: number, h: number) {
  const px = Math.abs(y);
  const py = x;
  const b = (ra - rb) / h;
  const a = Math.sqrt(Math.max(0, 1 - b * b));
  const k = -b * px + a * py;
  if (k < 0) return Math.hypot(px, py) - ra;
  if (k > a * h) return Math.hypot(px, py - h) - rb;
  return px * a + py * b - ra;
}

function mulberry32(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** 一筆刻線：一串點，每點有寬度（半寬）；cuts = 葉片上橫向的細陰影線 */
interface Stroke {
  pts: { x: number; y: number; w: number }[];
  cuts: boolean;
}

/** 對數螺線的捲鬚：從 (x, y) 出發、初始方向 dir，往 turn（±1）側捲 */
function curl(x: number, y: number, dir: number, turn: number, size: number, w: number): Stroke {
  const pts: Stroke['pts'] = [];
  const n = 40;
  let a = dir;
  let px = x;
  let py = y;
  let step = (size * 2.2) / n;
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    pts.push({ x: px, y: py, w: w * (1 - 0.75 * t) });
    a += turn * (0.12 + 0.5 * t * t);
    px += Math.cos(a) * step;
    py += Math.sin(a) * step;
    step *= 0.965;
  }
  return { pts, cuts: false };
}

/** 葉片：沿一條微彎的線，寬度兩端尖、中間胖（acanthus 葉） */
function leaf(x: number, y: number, dir: number, bend: number, len: number, w: number): Stroke {
  const pts: Stroke['pts'] = [];
  const n = 24;
  let a = dir;
  let px = x;
  let py = y;
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    pts.push({ x: px, y: py, w: w * Math.pow(Math.sin(Math.PI * Math.min(1, t * 1.15)), 0.7) + 0.004 });
    a += bend / n;
    px += (Math.cos(a) * len) / n;
    py += (Math.sin(a) * len) / n;
  }
  return { pts, cuts: true };
}

// ---------------------------------------------------------------------------
// 紋路
// ---------------------------------------------------------------------------

function buildStrokes(p: EngravingParams, inField: (x: number, y: number) => boolean) {
  const rnd = mulberry32(p.seed);
  const j = (amt: number) => (rnd() * 2 - 1) * amt; // 手刻的不規則
  const strokes: Stroke[] = [];
  const { r1, d } = p;

  // 1. 螺絲周圍的花：一圈花瓣
  const petals = 7 + Math.floor(rnd() * 3);
  const rot = rnd() * Math.PI * 2;
  const inner = 0.66;
  const outer = Math.min(r1 - 0.55, 1.75);
  for (let i = 0; i < petals; i++) {
    const a = rot + (i / petals) * Math.PI * 2 + j(0.06);
    strokes.push(
      leaf(d + Math.cos(a) * inner, Math.sin(a) * inner, a + j(0.1), j(0.5), outer - inner + j(0.08), 0.26 + j(0.03)),
    );
  }

  // 2. 往擺輪端延伸的兩條主藤蔓（上下各一，略不對稱），沿途長出葉片與捲鬚
  for (const side of [1, -1]) {
    const x0 = d - outer * 0.9;
    const x1 = 1.55 + j(0.1);
    const amp = 0.35 + j(0.08);
    const base = side * (0.75 + j(0.08));
    const phase = rnd() * Math.PI;
    const vine: Stroke['pts'] = [];
    const n = 60;
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const x = x0 + (x1 - x0) * t;
      // 越靠近窄端越往中線收
      const narrow = 1 - 0.45 * t;
      vine.push({ x, y: (base + side * amp * Math.sin(phase + t * Math.PI * 2.2)) * narrow, w: 0.075 * (1 - 0.4 * t) });
    }
    strokes.push({ pts: vine, cuts: false });

    // 藤蔓尾端捲成一個大圈
    const last = vine[n];
    const prev = vine[n - 3];
    strokes.push(curl(last.x, last.y, Math.atan2(last.y - prev.y, last.x - prev.x), side, 0.42 + j(0.05), 0.06));

    // 沿途交替長出葉片與小捲鬚
    const sprouts = 8 + Math.floor(rnd() * 3);
    for (let k = 0; k < sprouts; k++) {
      const t = (k + 0.6 + j(0.2)) / (sprouts + 0.6);
      const i = Math.round(t * n);
      const pt = vine[i];
      const nx = vine[Math.min(n, i + 1)];
      const pv = vine[Math.max(0, i - 1)];
      const along = Math.atan2(nx.y - pv.y, nx.x - pv.x);
      // 往外側（遠離中線）或內側交替
      const out = k % 2 === 0 ? side : -side;
      const dir = along + out * (0.9 + j(0.25));
      if (k % 3 === 2) {
        strokes.push(curl(pt.x, pt.y, dir, -out, 0.24 + j(0.05), 0.04));
      } else {
        const len = (0.62 + j(0.12)) * (1 - 0.35 * t);
        strokes.push(leaf(pt.x, pt.y, dir, out * (0.7 + j(0.3)), len, 0.15 + j(0.03)));
      }
    }
  }

  // 3. 填滿空隙：在離既有紋路夠遠的地方補上小葉或捲鬚（手刻時也是這樣填滿）
  const occupied = () => strokes.flatMap((st) => st.pts.filter((_, i) => i % 3 === 0));
  let pts = occupied();
  const L = p.r0 + p.d + p.r1;
  for (let tries = 0; tries < 900; tries++) {
    const x = -p.r0 + rnd() * L;
    const y = (rnd() * 2 - 1) * Math.max(p.r0, p.r1);
    if (!inField(x, y)) continue;
    let best = Infinity;
    let near = pts[0];
    for (const q of pts) {
      const dd = Math.hypot(q.x - x, q.y - y) - q.w;
      if (dd < best) {
        best = dd;
        near = q;
      }
    }
    if (best < 0.17) continue;
    // 從最近的紋路「長出來」：起點在空隙，朝外伸展
    const dir = Math.atan2(y - near.y, x - near.x) + j(0.6);
    const sx0 = near.x + Math.cos(dir) * (near.w + 0.02);
    const sy0 = near.y + Math.sin(dir) * (near.w + 0.02);
    const size = Math.min(0.5, best + 0.15);
    if (rnd() < 0.55) strokes.push(leaf(sx0, sy0, dir, j(1.2), size * 1.4, 0.06 + size * 0.14));
    else strokes.push(curl(sx0, sy0, dir, rnd() < 0.5 ? 1 : -1, size * 0.65, 0.035));
    pts = occupied();
  }

  // 4. 擺輪端：繞著套筒的一圈小葉
  const ring = 9 + Math.floor(rnd() * 3);
  for (let i = 0; i < ring; i++) {
    const a = (i / ring) * Math.PI * 2 + j(0.1);
    const r = 1.32;
    strokes.push(leaf(Math.cos(a) * r, Math.sin(a) * r, a + Math.PI / 2 + j(0.2), 0.6 + j(0.2), 0.34, 0.09));
  }
  return strokes;
}

// ---------------------------------------------------------------------------
// 柵格化
// ---------------------------------------------------------------------------

const cache = new Map<string, EngravingTextures>();

export function engravingTextures(p: EngravingParams, pxPerUnit: number): EngravingTextures {
  const key = `${p.r0}:${p.r1}:${p.d}:${p.seed}:${pxPerUnit}`;
  const hit = cache.get(key);
  if (hit) return hit;

  const L = p.r0 + p.d + p.r1;
  const W = 2 * Math.max(p.r0, p.r1);
  const nx = Math.min(1024, Math.round(L * pxPerUnit));
  const ny = Math.round((nx * W) / L);
  const sx = L / nx; // 每像素的單位長
  const toX = (i: number) => (i + 0.5) * sx - p.r0;
  const toY = (jj: number) => (jj + 0.5) * sx - W / 2;

  const FRAME = 0.3; // 框線距外緣
  const CENTER_DISC = 1.12; // 擺輪套筒周圍保留平面
  const SCREW_DISC = 0.62;

  // 區域：0 = 外框（拋光平面），1 = 雕刻底面
  const height = new Float32Array(nx * ny);
  const raised = new Float32Array(nx * ny); // 0–1，浮雕花葉
  const region = new Uint8Array(nx * ny);
  const rnd = mulberry32(p.seed ^ 0x9e3779b9);

  for (let jj = 0; jj < ny; jj++) {
    for (let i = 0; i < nx; i++) {
      const x = toX(i);
      const y = toY(jj);
      const idx = jj * nx + i;
      const sd = sdCock(x, y, p.r0, p.r1, p.d);
      const dc = Math.hypot(x, y);
      const ds = Math.hypot(x - p.d, y);
      const inField = sd < -FRAME && dc > CENTER_DISC && ds > SCREW_DISC;
      if (inField) {
        region[idx] = 1;
        // 雕刻底面：比外框低，有細密的點狀磨砂
        height[idx] = 0.25 + 0.08 * rnd();
      } else {
        height[idx] = 1;
      }
      // 框線：一條細 V 形刻線
      const line = Math.abs(sd + FRAME + 0.06);
      if (line < 0.04) height[idx] -= 0.5 * (1 - line / 0.04);
      // 中央圓盤與螺絲圓盤的邊緣也刻一圈線
      for (const r of [Math.abs(dc - CENTER_DISC + 0.02), Math.abs(ds - SCREW_DISC + 0.02)]) {
        if (r < 0.03 && sd < -FRAME) height[idx] -= 0.4 * (1 - r / 0.03);
      }
    }
  }

  // 浮雕：每一筆刻線的截面是圓弧，葉片上加橫向的細陰影線
  const fieldAt = (x: number, y: number) =>
    sdCock(x, y, p.r0, p.r1, p.d) < -FRAME - 0.05 &&
    Math.hypot(x, y) > CENTER_DISC + 0.05 &&
    Math.hypot(x - p.d, y) > SCREW_DISC + 0.05;
  for (const s of buildStrokes(p, fieldAt)) {
    let arc = 0;
    for (let k = 0; k < s.pts.length - 1; k++) {
      const a = s.pts[k];
      const b = s.pts[k + 1];
      const segLen = Math.hypot(b.x - a.x, b.y - a.y);
      const wmax = Math.max(a.w, b.w);
      const i0 = Math.max(0, Math.floor((Math.min(a.x, b.x) - wmax + p.r0) / sx));
      const i1 = Math.min(nx - 1, Math.ceil((Math.max(a.x, b.x) + wmax + p.r0) / sx));
      const j0 = Math.max(0, Math.floor((Math.min(a.y, b.y) - wmax + W / 2) / sx));
      const j1 = Math.min(ny - 1, Math.ceil((Math.max(a.y, b.y) + wmax + W / 2) / sx));
      for (let jj = j0; jj <= j1; jj++) {
        for (let i = i0; i <= i1; i++) {
          const idx = jj * nx + i;
          if (!region[idx]) continue;
          const x = toX(i);
          const y = toY(jj);
          const vx = b.x - a.x;
          const vy = b.y - a.y;
          const t = segLen > 0 ? Math.max(0, Math.min(1, ((x - a.x) * vx + (y - a.y) * vy) / (segLen * segLen))) : 0;
          const dist = Math.hypot(x - a.x - vx * t, y - a.y - vy * t);
          const w = a.w + (b.w - a.w) * t;
          if (dist >= w) continue;
          const q = dist / w;
          let h = Math.sqrt(1 - q * q); // 圓弧截面
          if (s.cuts) {
            // 葉脈（中線的細溝）與斜向的陰影刻線
            const along = arc + segLen * t;
            if (q < 0.12) h -= 0.25 * (1 - q / 0.12);
            h *= 0.82 + 0.18 * Math.abs(Math.sin((along / 0.045) * Math.PI + q * 2.2));
          }
          const v = 0.25 + 0.75 * h;
          if (v > height[idx]) {
            height[idx] = v;
            raised[idx] = Math.max(raised[idx], Math.min(1, h * 1.6));
          }
        }
      }
      arc += segLen;
    }
  }

  // ---- 輸出貼圖 ----
  const normalData = new Uint8Array(nx * ny * 4);
  const roughData = new Uint8Array(nx * ny * 4);
  const colorData = new Uint8Array(nx * ny * 4);
  // 高度 1 ≈ 0.05 mm 深；換算成每像素的斜率
  const depth = 0.05;
  const at = (i: number, jj: number) =>
    height[Math.min(ny - 1, Math.max(0, jj)) * nx + Math.min(nx - 1, Math.max(0, i))];
  for (let jj = 0; jj < ny; jj++) {
    for (let i = 0; i < nx; i++) {
      const idx = jj * nx + i;
      const o = idx * 4;
      const dx = ((at(i + 1, jj) - at(i - 1, jj)) * depth) / (2 * sx);
      const dy = ((at(i, jj + 1) - at(i, jj - 1)) * depth) / (2 * sx);
      const len = Math.hypot(dx, dy, 1);
      normalData[o] = ((-dx / len) * 0.5 + 0.5) * 255;
      normalData[o + 1] = ((-dy / len) * 0.5 + 0.5) * 255;
      normalData[o + 2] = ((1 / len) * 0.5 + 0.5) * 255;
      normalData[o + 3] = 255;

      const field = region[idx] === 1;
      const r = raised[idx];
      // 外框拋光、浮雕半亮、底面霧面
      const rough = field ? 0.62 * (1 - r) + 0.26 * r : 0.12;
      roughData[o] = 0;
      roughData[o + 1] = rough * 255;
      roughData[o + 2] = 255;
      roughData[o + 3] = 255;

      // 底面與刻線較暗（刻痕卡著陰影），浮雕頂端最亮
      const h = height[idx];
      const shade = field ? 0.74 + 0.26 * Math.min(1, r + (h - 0.25) * 0.4) : h < 0.98 ? 0.55 + 0.45 * h : 1;
      colorData[o] = colorData[o + 1] = colorData[o + 2] = shade * 255;
      colorData[o + 3] = 255;
    }
  }

  const make = (data: Uint8Array, colorSpace: THREE.ColorSpace) => {
    const t = new THREE.DataTexture(data, nx, ny, THREE.RGBAFormat);
    t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
    t.magFilter = THREE.LinearFilter;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.generateMipmaps = true;
    t.anisotropy = 8;
    t.colorSpace = colorSpace;
    t.needsUpdate = true;
    return t;
  };
  const out = {
    normal: make(normalData, THREE.NoColorSpace),
    roughness: make(roughData, THREE.NoColorSpace),
    color: make(colorData, THREE.SRGBColorSpace),
  };
  cache.set(key, out);
  return out;
}
