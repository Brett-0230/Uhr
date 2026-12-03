/**
 * 擒縱機構的時間函數（全部是時間 t 的純函數，方便倍速播放與測試）。
 *
 * 擺輪：θ(t) = A·sin(2π f t)
 * 每次擺輪通過中心（φ = kπ）就是一個「半擺」（beat）：
 *   - 擒縱叉從一側翻到另一側
 *   - 擒縱輪前進半個齒距（360° / 齒數 / 2）
 * 這兩個動作只發生在擺輪靠近中心的「衝擊區」內，其他時間擒縱輪被鎖住不動。
 */

const TAU = Math.PI * 2;

export interface EscapementParams {
  /** 擺輪頻率 Hz（完整來回／秒） */
  balanceHz: number;
  /** 擺輪振幅（度，單邊） */
  amplitudeDeg: number;
  /** 擒縱叉擺動角（度，單邊） */
  liftDeg: number;
  /** 擒縱輪齒數 */
  escapeTeeth: number;
  /** 衝擊區：擺輪在中心 ± 幾度內推動擒縱叉 */
  impulseDeg?: number;
}

function smoothstep(x: number) {
  const t = Math.min(1, Math.max(0, x));
  return t * t * (3 - 2 * t);
}

/** 擺輪相位 φ（弧度） */
function phase(t: number, p: EscapementParams) {
  return TAU * p.balanceHz * t;
}

/** 衝擊區對應的相位半寬 δ */
function impulseHalfWidth(p: EscapementParams) {
  const impulse = p.impulseDeg ?? 25;
  return Math.asin(Math.min(1, impulse / p.amplitudeDeg));
}

/** 擺輪角度（弧度） */
export function balanceAngle(t: number, p: EscapementParams): number {
  return ((p.amplitudeDeg * Math.PI) / 180) * Math.sin(phase(t, p));
}

/**
 * 回傳 { beat, progress }：
 * beat = 目前已完成的半擺數，progress = 當前衝擊進度 0–1
 */
function beatState(t: number, p: EscapementParams) {
  const phi = phase(t, p);
  const delta = impulseHalfWidth(p);
  const s = (phi + delta) / Math.PI;
  const beat = Math.floor(s);
  const within = (s - beat) * Math.PI; // 0..π
  const progress = smoothstep(within / (2 * delta));
  return { beat, progress };
}

/** 擒縱叉角度（弧度），在兩個鎖定位置間切換 */
export function palletAngle(t: number, p: EscapementParams): number {
  const { beat, progress } = beatState(t, p);
  const lift = (p.liftDeg * Math.PI) / 180;
  // 偶數 beat 從 +lift 翻到 -lift，奇數 beat 反過來
  const from = beat % 2 === 0 ? lift : -lift;
  return from + (-2 * from) * progress;
}

/** 擒縱輪累積角度（弧度，正值），一跳一跳前進 */
export function escapeWheelAngle(t: number, p: EscapementParams): number {
  const { beat, progress } = beatState(t, p);
  const step = TAU / p.escapeTeeth / 2;
  return (beat + progress) * step;
}
