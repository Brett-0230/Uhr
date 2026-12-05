/**
 * 依 data.json 產生示意模型 model.glb。
 *
 *   npm run generate:models            # 全部
 *   npm run generate:models eta-2824   # 只產生一款
 *
 * 只有列在 MODEL_CONFIGS 的機芯會被產生；換成真實模型後，把該機芯從清單移除，
 * 就不會再被覆蓋。
 */
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildCaliberModel, type ModelConfig } from './caliber-model';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../public/calibers');

export const MODEL_CONFIGS: ModelConfig[] = [
  { id: 'eta-6497', diameterMm: 36.6 },
  { id: 'eta-2824', diameterMm: 25.6, automatic: true, rotationDeg: 40 },
  { id: 'sellita-sw200', diameterMm: 25.6, automatic: true, rotationDeg: -35 },
  { id: 'seiko-nh35', diameterMm: 27.4, automatic: true, rotationDeg: 150 },
  { id: 'rolex-3135', diameterMm: 28.5, automatic: true, rotationDeg: 95 },
  { id: 'omega-1861', diameterMm: 27.0, rotationDeg: -120 },
  { id: 'miyota-9015', diameterMm: 26.0, automatic: true, rotationDeg: 200 },
  { id: 'vacheron-2460sc', diameterMm: 26.2, rotationDeg: 65, automatic: true },
  { id: 'patek-324sc', diameterMm: 27.0, rotationDeg: -75, automatic: true },
  { id: 'ap-3120', diameterMm: 26.6, rotationDeg: 120, automatic: true },
  { id: 'jlc-899', diameterMm: 26.0, rotationDeg: -160, automatic: true },
  { id: 'lange-l121', diameterMm: 30.6, rotationDeg: 25, plate: 'german-silver', engravedCockSeed: 1845 },
  { id: 'gs-9s65', diameterMm: 28.4, rotationDeg: 140, automatic: true },
  { id: 'tudor-mt5602', diameterMm: 31.8, rotationDeg: -30, automatic: true },
  { id: 'iwc-52010', diameterMm: 38.2, rotationDeg: 95, automatic: true },
  { id: 'cartier-1847mc', diameterMm: 25.6, rotationDeg: -115, automatic: true },
  { id: 'zenith-el-primero-400b', diameterMm: 30.0, rotationDeg: 170, automatic: true },
  { id: 'breitling-b01', diameterMm: 30.0, rotationDeg: 45, automatic: true },
  { id: 'rolex-3235', diameterMm: 28.5, rotationDeg: -50, automatic: true },
  { id: 'eta-7750', diameterMm: 30.0, rotationDeg: 200, automatic: true },
  { id: 'omega-8800', diameterMm: 26.0, rotationDeg: 75, automatic: true },
  { id: 'seiko-6r35', diameterMm: 27.4, rotationDeg: -95, automatic: true },
  { id: 'panerai-p9010', diameterMm: 31.0, rotationDeg: 130, automatic: true },
  { id: 'blancpain-1315', diameterMm: 30.6, rotationDeg: -140, automatic: true },
  { id: 'hamilton-h10', diameterMm: 25.6, rotationDeg: 15, automatic: true },
  { id: 'longines-l888', diameterMm: 25.6, rotationDeg: -20, automatic: true },
  { id: 'nomos-alpha', diameterMm: 23.3, rotationDeg: 100 },
  { id: 'patek-26-330sc', diameterMm: 27.0, rotationDeg: -60, automatic: true },
  { id: 'ap-4302', diameterMm: 32.0, rotationDeg: 155, automatic: true },
  { id: 'tissot-powermatic80', diameterMm: 25.6, rotationDeg: -170, automatic: true },
  { id: 'rolex-4130', diameterMm: 30.5, rotationDeg: 60, automatic: true },
  { id: 'omega-3861', diameterMm: 27.0, rotationDeg: -125 },
  { id: 'gs-9sa5', diameterMm: 31.6, rotationDeg: 190, automatic: true },
  { id: 'eta-2892', diameterMm: 25.6, rotationDeg: 35, automatic: true },
  { id: 'sellita-sw300', diameterMm: 25.6, rotationDeg: -80, automatic: true },
  { id: 'miyota-8215', diameterMm: 26.0, rotationDeg: 110, automatic: true },
  { id: 'rolex-3230', diameterMm: 28.5, rotationDeg: 85, automatic: true },
  { id: 'omega-8900', diameterMm: 29.0, rotationDeg: -35, automatic: true },
  { id: 'eta-2834', diameterMm: 29.0, rotationDeg: 145, automatic: true },
  { id: 'sellita-sw500', diameterMm: 30.0, rotationDeg: -155, automatic: true },
  { id: 'gs-9s85', diameterMm: 28.4, rotationDeg: 5, automatic: true },
  { id: 'tudor-mt5402', diameterMm: 26.0, rotationDeg: -105, automatic: true },
  { id: 'eta-2836', diameterMm: 25.6, rotationDeg: 70, automatic: true },
  { id: 'seiko-4r36', diameterMm: 27.4, rotationDeg: -45, automatic: true },
  { id: 'omega-9900', diameterMm: 32.5, rotationDeg: 175, automatic: true },
  { id: 'miyota-9039', diameterMm: 26.0, rotationDeg: -10, automatic: true },
  { id: 'eta-2671', diameterMm: 17.2, rotationDeg: 120, automatic: true },
  { id: 'eta-2801', diameterMm: 25.6, rotationDeg: 35 },
  { id: 'eta-2804', diameterMm: 25.6, rotationDeg: -125 },
  { id: 'eta-2000', diameterMm: 19.4, rotationDeg: 155, automatic: true },
  { id: 'eta-2893', diameterMm: 25.6, rotationDeg: -65, automatic: true },
  { id: 'eta-2895', diameterMm: 25.6, rotationDeg: 95, automatic: true },
  { id: 'sellita-sw220', diameterMm: 25.6, rotationDeg: -170, automatic: true },
  { id: 'sellita-sw260', diameterMm: 25.6, rotationDeg: 50, automatic: true },
  { id: 'seiko-7s26', diameterMm: 27.4, rotationDeg: -85, automatic: true },
  { id: 'seiko-6r15', diameterMm: 27.4, rotationDeg: 140, automatic: true },
  { id: 'seiko-nh36', diameterMm: 27.4, rotationDeg: -30, automatic: true },
  { id: 'seiko-4r35', diameterMm: 27.4, rotationDeg: 80, automatic: true },
  { id: 'miyota-8205', diameterMm: 26.0, rotationDeg: -140, automatic: true },
  { id: 'miyota-90s5', diameterMm: 26.0, rotationDeg: 20, automatic: true },
  { id: 'rolex-3285', diameterMm: 28.5, rotationDeg: -95, automatic: true },
  { id: 'patek-240', diameterMm: 27.5, rotationDeg: 165, automatic: true },
  { id: 'zenith-elite-670', diameterMm: 25.6, rotationDeg: -20, automatic: true },
  { id: 'nomos-duw3001', diameterMm: 28.8, rotationDeg: 110, automatic: true },
  { id: 'cartier-1904mc', diameterMm: 25.6, rotationDeg: -115, automatic: true },
  { id: 'tudor-mt5612', diameterMm: 31.8, rotationDeg: 60, automatic: true },
  { id: 'panerai-p6000', diameterMm: 34.97, rotationDeg: -160 },
  { id: 'eta-7001', diameterMm: 23.3, rotationDeg: 45 },
  { id: 'eta-7753', diameterMm: 30.0, rotationDeg: -75, automatic: true },
  { id: 'sellita-sw100', diameterMm: 17.2, rotationDeg: 130, automatic: true },
  { id: 'sellita-sw210', diameterMm: 25.6, rotationDeg: -150 },
  { id: 'sellita-sw510', diameterMm: 30.0, rotationDeg: 15, automatic: true },
  { id: 'seiko-nh34', diameterMm: 27.4, rotationDeg: -55, automatic: true },
  { id: 'seiko-nh38', diameterMm: 27.4, rotationDeg: 100, automatic: true },
  { id: 'miyota-9075', diameterMm: 26.0, rotationDeg: -130, automatic: true },
  { id: 'gs-9sa4', diameterMm: 31.0, rotationDeg: 170 },
  { id: 'tudor-mt5652', diameterMm: 31.8, rotationDeg: -5, automatic: true },
  { id: 'breitling-b20', diameterMm: 31.8, rotationDeg: 75, automatic: true },
  { id: 'omega-8806', diameterMm: 29.0, rotationDeg: -100, automatic: true },
  { id: 'iwc-82200', diameterMm: 30.0, rotationDeg: 145, automatic: true },
  { id: 'nomos-duw6101', diameterMm: 35.2, rotationDeg: -40, automatic: true },
  { id: 'ap-2121', diameterMm: 28.4, rotationDeg: 25, automatic: true },
  { id: 'patek-215ps', diameterMm: 21.9, rotationDeg: -175 },
  { id: 'vacheron-4400as', diameterMm: 28.6, rotationDeg: 90 },
  { id: 'lange-l0931', diameterMm: 28.0, rotationDeg: -60 },
  { id: 'panerai-p3000', diameterMm: 37.2, rotationDeg: 120 },
  { id: 'rolex-3132', diameterMm: 28.5, rotationDeg: -20, automatic: true },
];

const only = process.argv[2];
for (const cfg of MODEL_CONFIGS) {
  if (only && cfg.id !== only) continue;
  console.log(`\n■ ${cfg.id}`);
  const dir = resolve(root, cfg.id);
  const data = JSON.parse(readFileSync(resolve(dir, 'data.json'), 'utf8'));
  await buildCaliberModel(cfg, data, resolve(dir, 'model.glb'));
}
