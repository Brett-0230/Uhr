import type { Brand, CaliberData, CaliberIndexEntry } from '../types/caliber';

const base = import.meta.env.BASE_URL;

export const caliberDir = (id: string) => `${base}calibers/${encodeURIComponent(id)}/`;
export const modelUrl = (id: string) => `${caliberDir(id)}model.glb`;
export const dracoPath = `${base}draco/`;

async function getJson<T>(url: string): Promise<T> {
  // no-cache：每次都向伺服器確認是否有新版（GitHub Pages 預設快取 10 分鐘），
  // 避免更新後拿到舊的 index.json 而對不上新版程式
  const res = await fetch(url, { cache: 'no-cache' });
  if (!res.ok) throw new Error(`無法載入 ${url}（HTTP ${res.status}）`);
  return (await res.json()) as T;
}

export function loadIndex() {
  return getJson<CaliberIndexEntry[]>(`${base}calibers/index.json`);
}

export function loadBrands() {
  return getJson<Brand[]>(`${base}brands/index.json`);
}

/** public/ 底下的檔案路徑 → 網址（加上 base） */
export const assetUrl = (path: string) => `${base}${path.replace(/^\//, '')}`;

export const brandLogoUrl = (brand: Brand) => (brand.logo ? `${base}brands/${brand.logo}` : null);

/** 首頁與品牌頁共用：一次載入品牌與機芯清單 */
export async function loadCatalog() {
  const [brands, calibers] = await Promise.all([loadBrands(), loadIndex()]);
  return { brands, calibers };
}

export async function loadCaliber(id: string): Promise<CaliberData> {
  const data = await getJson<CaliberData>(`${caliberDir(id)}data.json`);
  if (!Array.isArray(data.parts)) throw new Error('data.json 缺少 parts 陣列');
  return data;
}

export const TYPE_LABEL: Record<string, string> = {
  manual: '手上鍊',
  automatic: '自動上鍊',
};
