/**
 * data.json 的型別定義。
 * 每款機芯放在 public/calibers/<id>/，包含 model.glb 與 data.json。
 */

export type MovementType = 'manual' | 'automatic';

export interface CaliberSpecs {
  /** 型號名稱，例如 "Unitas 6497" */
  name: string;
  /** 廠商 */
  manufacturer: string;
  /** manual = 手上鍊，automatic = 自動上鍊 */
  type: MovementType;
  diameterMm: number;
  /** 機芯厚度；查不到可靠來源時為 null（介面顯示 TODO） */
  thicknessMm: number | null;
  jewels: number;
  /** 擺頻（每小時半擺數，vibrations per hour） */
  frequencyVph: number;
  powerReserveH: number;
}

/**
 * 零件的運動方式
 * - rotate：齒輪，轉速由齒數比推算
 * - escape：擒縱輪，轉速由擺頻與齒數決定，動畫為一跳一跳
 * - pallet：擒縱叉，左右擺動
 * - balance：擺輪，正弦擺動
 * - rotor：自動盤，運轉時做示意性的擺動（實際由手腕動作帶動，無法計算）
 * - static：不動（夾板等）
 */
export type MotionType = 'rotate' | 'escape' | 'pallet' | 'balance' | 'rotor' | 'static';

export interface PartMotion {
  type: MotionType;
  /** 旋轉軸（零件 node 的本地座標），預設 [0, 1, 0] */
  axis?: [number, number, number];
  /**
   * 參考轉速（每分鐘轉數），只在齒數鏈不完整時使用。
   * 必須是機芯設計上的定義（例如中心輪 1 轉／小時），不是猜測值。
   */
  referenceRpm?: number;
  /** referenceRpm 的依據說明 */
  referenceNote?: string;
  /** 擺輪振幅（度，單邊）。省略時動畫使用典型值 270，介面不顯示 */
  amplitudeDeg?: number;
  /** 擒縱叉擺動角（度，單邊），預設 10 */
  liftDeg?: number;
}

export interface PartTeeth {
  /** 大齒輪齒數；null = 尚未查證（TODO） */
  wheel: number | null;
  /** 小齒（齒軸）齒數；null = 尚未查證（TODO）；省略 = 此零件沒有小齒 */
  pinion?: number | null;
}

export interface PartExplode {
  /** 位移方向（模型的世界座標，會自動正規化） */
  direction: [number, number, number];
  /** 爆炸 100% 時的位移距離（mm，與模型單位相同） */
  distance: number;
}

export interface CaliberPart {
  /** 對應 model.glb 裡的 node 名稱 */
  meshName: string;
  nameZh: string;
  nameEn: string;
  description: string;
  teeth?: PartTeeth;
  /** 齒數的出處或備註 */
  teethNote?: string;
  /** 尚待補齊的欄位 */
  todo?: string[];
  /** 這個零件的小齒被哪個零件的大齒輪帶動 */
  drivenBy?: string;
  /** 和哪些零件咬合／接觸（顯示用） */
  meshesWith?: string[];
  motion: PartMotion;
  explode: PartExplode;
  /** 透明群組，例如 "plates"；同群組可一鍵切換半透明 */
  transparentGroup?: string;
}

/** 圖片出處（Wikimedia Commons 等），CC 授權需要顯示作者與授權 */
export interface ImageCredit {
  author: string;
  license: string;
  licenseUrl?: string;
  /** 圖片的原始頁面 */
  url: string;
}

export interface ImageRef {
  /** 相對於 public/ 的路徑，例如 "images/watches/xxx.jpg" */
  src: string;
  alt?: string;
  /** 圖片說明（例如「照片為機芯特寫」） */
  caption?: string;
  credit?: ImageCredit;
}

/** 使用這款機芯的錶款 */
export interface Watch {
  /** 錶款品牌（不一定是機芯品牌） */
  brand: string;
  /** 錶款名稱 */
  name: string;
  /** 型號／參考編號 */
  reference?: string;
  /** 補充說明，例如使用的是改造版機芯、年份 */
  note?: string;
  image?: ImageRef;
  sources?: CaliberSource[];
}

export interface CaliberSource {
  title: string;
  url?: string;
  note?: string;
}

export interface CaliberData {
  id: string;
  /** 品牌 id（public/brands/index.json） */
  brand: string;
  specs: CaliberSpecs;
  /** 規格的補充說明，key 為 specs 的欄位名稱，例如 { "powerReserveH": "最少 38 小時" } */
  specNotes?: Partial<Record<keyof CaliberSpecs, string>>;
  summary?: string;
  /** 若為示意模型，在介面上顯示提醒 */
  modelNote?: string;
  /**
   * 模型單位換算成 mm 的倍率，預設 1（模型單位就是 mm）。
   * 例如模型以公尺匯出，設為 1000。
   */
  modelScale?: number;
  parts: CaliberPart[];
  /** 使用這款機芯的錶款 */
  watches?: Watch[];
  sources?: CaliberSource[];
}

/** public/calibers/index.json 的項目 */
export interface CaliberIndexEntry {
  id: string;
  /** 品牌 id */
  brand: string;
  name: string;
  manufacturer: string;
  type: MovementType;
  diameterMm: number;
  frequencyVph: number;
  summary?: string;
}

/** public/brands/index.json 的項目 */
export interface Brand {
  id: string;
  /** 品牌名稱（原文） */
  name: string;
  /** 中文名稱（選填） */
  nameZh?: string;
  country?: string;
  founded?: number;
  description?: string;
  /** 品牌色，用於自動產生的標誌圖塊 */
  accent?: string;
  /**
   * 標誌圖檔（選填），相對於 public/brands/，例如 "rolex.svg"。
   * 省略時顯示以品牌名稱產生的文字標誌。
   */
  logo?: string;
  /** 標誌圖檔的出處 */
  logoCredit?: ImageCredit;
}
