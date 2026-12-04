import { create } from 'zustand';

export type SpeedMultiplier = 1 | 10 | 100;
export type Quality = 'high' | 'low';

const QUALITY_KEY = 'uhr.quality';
/** 畫質：記住使用者的選擇；沒選過的話，手機與小螢幕預設省電 */
function initialQuality(): Quality {
  try {
    const saved = localStorage.getItem(QUALITY_KEY);
    if (saved === 'high' || saved === 'low') return saved;
  } catch {
    /* 無法使用 localStorage（私密瀏覽等） */
  }
  if (typeof window === 'undefined') return 'high';
  return window.matchMedia('(max-width: 820px), (pointer: coarse)').matches ? 'low' : 'high';
}

interface ViewerState {
  /** 目前選取的零件 meshName */
  selected: string | null;
  /** 滑鼠懸停的零件 */
  hovered: string | null;
  /** 爆炸程度 0–1 */
  explode: number;
  /** 被設為半透明的零件 */
  transparent: Record<string, boolean>;
  running: boolean;
  speed: SpeedMultiplier;
  /** 每次遞增就要求檢視器重新對焦 */
  fitRequest: number;
  /** 高畫質（後製效果、半透明寶石）或省電 */
  quality: Quality;

  select: (name: string | null) => void;
  hover: (name: string | null) => void;
  setExplode: (v: number) => void;
  toggleTransparent: (name: string) => void;
  setTransparentMany: (names: string[], value: boolean) => void;
  setRunning: (v: boolean) => void;
  setSpeed: (v: SpeedMultiplier) => void;
  requestFit: () => void;
  setQuality: (q: Quality) => void;
  reset: () => void;
}

const initial = {
  selected: null,
  hovered: null,
  explode: 0,
  transparent: {},
  running: false,
  speed: 1 as SpeedMultiplier,
  fitRequest: 0,
};

export const useViewerStore = create<ViewerState>((set) => ({
  ...initial,
  quality: initialQuality(),
  select: (name) => set({ selected: name }),
  hover: (name) => set({ hovered: name }),
  setExplode: (v) => set({ explode: Math.min(1, Math.max(0, v)) }),
  toggleTransparent: (name) =>
    set((s) => ({ transparent: { ...s.transparent, [name]: !s.transparent[name] } })),
  setTransparentMany: (names, value) =>
    set((s) => {
      const next = { ...s.transparent };
      for (const n of names) next[n] = value;
      return { transparent: next };
    }),
  setRunning: (v) => set({ running: v }),
  setSpeed: (v) => set({ speed: v }),
  requestFit: () => set((s) => ({ fitRequest: s.fitRequest + 1 })),
  setQuality: (q) => {
    try {
      localStorage.setItem(QUALITY_KEY, q);
    } catch {
      /* 忽略 */
    }
    set({ quality: q });
  },
  // 畫質是使用者偏好，切換機芯時不重設
  reset: () => set({ ...initial }),
}));
