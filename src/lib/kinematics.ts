import type { CaliberData, CaliberPart } from '../types/caliber';

/**
 * 轉速的來源
 * - frequency：由擺頻與擒縱輪齒數直接算出
 * - teeth：由齒數比沿輪系推算（起點是 frequency）
 * - reference：使用 data.json 的 referenceRpm（機芯設計定義的轉速）
 * - reference-teeth：從 reference 起點再經齒數比推算
 * - unknown：齒數不足，無法計算
 */
export type SpeedSource = 'frequency' | 'teeth' | 'reference' | 'reference-teeth' | 'unknown';

export interface PartSpeed {
  /** 每秒轉數（絕對值）；null = 無法計算 */
  rps: number | null;
  /** 旋轉方向：+1 或 -1（相鄰咬合的齒輪方向相反） */
  sign: 1 | -1;
  source: SpeedSource;
}

export interface TrainKinematics {
  speeds: Record<string, PartSpeed>;
  /** 擺輪頻率（Hz，完整來回擺動次數／秒） */
  balanceHz: number;
  /** 每秒半擺數（beats per second） */
  beatsPerSecond: number;
  /** 參考轉速與齒數推算結果不一致等警告 */
  warnings: string[];
}

const GEAR_TYPES = new Set(['rotate', 'escape']);

function isGear(p: CaliberPart) {
  return GEAR_TYPES.has(p.motion.type);
}

export function computeKinematics(data: CaliberData): TrainKinematics {
  const vph = data.specs.frequencyVph;
  const beatsPerSecond = vph / 3600;
  const balanceHz = beatsPerSecond / 2;
  const warnings: string[] = [];

  const gears = data.parts.filter(isGear);
  const byName = new Map(gears.map((p) => [p.meshName, p]));

  // 鄰接表：每條邊 = (driver 的大齒輪) 帶動 (driven 的小齒)
  type Edge = { driver: string; driven: string };
  const edges: Edge[] = [];
  for (const p of gears) {
    if (p.drivenBy && byName.has(p.drivenBy)) edges.push({ driver: p.drivenBy, driven: p.meshName });
  }

  // ---- 方向：依咬合關係的奇偶性決定 ----
  const sign = new Map<string, 1 | -1>();
  for (const start of gears) {
    if (sign.has(start.meshName)) continue;
    sign.set(start.meshName, 1);
    const queue = [start.meshName];
    while (queue.length) {
      const cur = queue.shift()!;
      for (const e of edges) {
        const other = e.driver === cur ? e.driven : e.driven === cur ? e.driver : null;
        if (other && !sign.has(other)) {
          sign.set(other, (sign.get(cur)! * -1) as 1 | -1);
          queue.push(other);
        }
      }
    }
  }

  // ---- 轉速 ----
  const rps = new Map<string, number>();
  const source = new Map<string, SpeedSource>();

  // 1. 擒縱輪：每轉過一齒，擺輪完成一次完整來回（兩個半擺）
  for (const p of gears) {
    if (p.motion.type === 'escape' && p.teeth?.wheel) {
      rps.set(p.meshName, balanceHz / p.teeth.wheel);
      source.set(p.meshName, 'frequency');
    }
  }

  const propagate = () => {
    let changed = true;
    while (changed) {
      changed = false;
      for (const { driver, driven } of edges) {
        const d = byName.get(driver)!;
        const n = byName.get(driven)!;
        const wheel = d.teeth?.wheel;
        const pinion = n.teeth?.pinion;
        if (!wheel || !pinion) continue;
        const ratio = wheel / pinion; // driven 轉速 / driver 轉速
        const derivedSource = (from: string): SpeedSource => {
          const s = source.get(from)!;
          return s === 'reference' || s === 'reference-teeth' ? 'reference-teeth' : 'teeth';
        };
        if (rps.has(driver) && !rps.has(driven)) {
          rps.set(driven, rps.get(driver)! * ratio);
          source.set(driven, derivedSource(driver));
          changed = true;
        } else if (rps.has(driven) && !rps.has(driver)) {
          rps.set(driver, rps.get(driven)! / ratio);
          source.set(driver, derivedSource(driven));
          changed = true;
        }
      }
    }
  };

  propagate();

  // 2. 齒數鏈斷掉的地方，用參考轉速補上。
  //    data.json 的零件順序是發條盒 → 擒縱輪，這裡從靠近擒縱機構的一端開始，
  //    其餘有參考轉速的零件則作為一致性檢查。
  for (const p of [...gears].reverse()) {
    if (!rps.has(p.meshName) && p.motion.referenceRpm != null) {
      rps.set(p.meshName, p.motion.referenceRpm / 60);
      source.set(p.meshName, 'reference');
      propagate();
    }
  }

  // 3. 一致性檢查：有參考轉速的零件，若推算值不同就警告
  for (const p of gears) {
    const ref = p.motion.referenceRpm;
    const got = rps.get(p.meshName);
    if (ref != null && got != null && source.get(p.meshName) !== 'reference') {
      const refRps = ref / 60;
      if (Math.abs(got - refRps) / refRps > 1e-6) {
        warnings.push(
          `${p.meshName}: 由齒數推算為 ${(got * 60).toPrecision(6)} rpm，與參考值 ${ref} rpm 不一致`,
        );
      }
    }
  }

  const speeds: Record<string, PartSpeed> = {};
  for (const p of gears) {
    speeds[p.meshName] = {
      rps: rps.get(p.meshName) ?? null,
      sign: sign.get(p.meshName) ?? 1,
      source: source.get(p.meshName) ?? 'unknown',
    };
  }

  return { speeds, balanceHz, beatsPerSecond, warnings };
}

/** 把每秒轉數轉成好讀的中文字串 */
export function formatPeriod(rps: number | null): string {
  if (rps == null || rps <= 0) return '—';
  const period = 1 / rps; // 秒／轉
  if (period < 60) return `每 ${round(period)} 秒 1 轉`;
  if (period < 3600) return `每 ${round(period / 60)} 分鐘 1 轉`;
  return `每 ${round(period / 3600)} 小時 1 轉`;
}

export function formatRpm(rps: number | null): string {
  if (rps == null) return '—';
  return `${round(rps * 60)} rpm`;
}

function round(x: number) {
  if (x >= 100) return x.toFixed(0);
  if (x >= 10) return x.toFixed(1).replace(/\.0$/, '');
  return x.toFixed(3).replace(/\.?0+$/, '');
}

export const SPEED_SOURCE_LABEL: Record<SpeedSource, string> = {
  frequency: '由擺頻與擒縱輪齒數計算',
  teeth: '由齒數比計算',
  reference: '⚠ 齒數待查，以參考轉速顯示',
  'reference-teeth': '⚠ 部分齒數待查，由參考轉速與齒數比推算',
  unknown: '⚠ 齒數待查，無法計算轉速（動畫中不轉動）',
};
