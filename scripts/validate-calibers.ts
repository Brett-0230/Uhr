/**
 * 檢查每款機芯的 data.json 與 model.glb 是否對得上。
 *
 *   npm run validate            # 檢查全部
 *   npm run validate eta-6497   # 只檢查一款
 *
 * 檢查項目：
 * - index.json 列出的每個 id 都有 data.json 與 model.glb，且 brand 存在於 brands/index.json
 * - data.json 的每個 meshName 都存在於 glb 的 node 名稱中
 * - drivenBy / meshesWith 指向存在的零件
 * - 列出 glb 中沒有被 data.json 描述的頂層 node（提醒用）
 */
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import draco3d from 'draco3dgltf';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Brand, CaliberData, CaliberIndexEntry } from '../src/types/caliber';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../public/calibers');
const index: CaliberIndexEntry[] = JSON.parse(readFileSync(resolve(root, 'index.json'), 'utf8'));
const brands: Brand[] = JSON.parse(readFileSync(resolve(root, '../brands/index.json'), 'utf8'));
const brandIds = new Set(brands.map((b) => b.id));
const only = process.argv[2];

/** 與 three.js GLTFLoader 相同的名稱處理（空白→底線、去掉 []:./ 等保留字元） */
const sanitize = (name: string) => name.replace(/\s/g, '_').replace(/[[\]\.:\/]/g, '');

const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
  'draco3d.decoder': await draco3d.createDecoderModule(),
});

let errors = 0;
const err = (msg: string) => {
  errors++;
  console.error(`  ✘ ${msg}`);
};

for (const entry of index) {
  if (only && entry.id !== only) continue;
  console.log(`\n■ ${entry.id}`);
  const dir = resolve(root, entry.id);
  const dataPath = resolve(dir, 'data.json');
  const glbPath = resolve(dir, 'model.glb');
  if (!existsSync(dataPath)) { err('缺少 data.json'); continue; }
  if (!existsSync(glbPath)) { err('缺少 model.glb'); continue; }

  const data: CaliberData = JSON.parse(readFileSync(dataPath, 'utf8'));
  if (data.id !== entry.id) err(`data.json 的 id（${data.id}）與資料夾名稱不同`);
  if (!brandIds.has(entry.brand)) err(`index.json 的 brand「${entry.brand}」不在 brands/index.json 裡`);
  if (data.brand !== entry.brand) err(`data.json 的 brand（${data.brand}）與 index.json（${entry.brand}）不同`);

  const doc = await io.read(glbPath);
  const nodeNames = new Set(doc.getRoot().listNodes().map((n) => sanitize(n.getName())));
  const partNames = new Set(data.parts.map((p) => p.meshName));

  for (const p of data.parts) {
    if (!nodeNames.has(p.meshName)) err(`glb 裡找不到 node「${p.meshName}」（${p.nameZh}）`);
    if (p.drivenBy && !partNames.has(p.drivenBy)) err(`${p.meshName}.drivenBy 指向不存在的零件 ${p.drivenBy}`);
    for (const m of p.meshesWith ?? []) {
      if (!partNames.has(m)) err(`${p.meshName}.meshesWith 指向不存在的零件 ${m}`);
    }
    if ((p.motion.type === 'rotate' || p.motion.type === 'escape') && !p.teeth) {
      console.warn(`  ⚠ ${p.meshName} 是齒輪但沒有 teeth 欄位`);
    }
  }

  const topLevel = doc.getRoot().getDefaultScene()?.listChildren() ?? [];
  for (const n of topLevel) {
    if (!partNames.has(sanitize(n.getName()))) console.warn(`  ⚠ glb 頂層 node「${n.getName()}」沒有對應的零件資料（會顯示但無法點選）`);
  }

  for (const w of data.watches ?? []) {
    if (w.image && !existsSync(resolve(root, '..', w.image.src))) err(`錶款「${w.brand} ${w.name}」的圖片不存在：public/${w.image.src}`);
    if (w.image && !w.image.credit) console.warn(`  ⚠ 錶款「${w.brand} ${w.name}」的圖片沒有標示出處（credit）`);
  }

  const todos = data.parts.flatMap((p) => (p.todo ?? []).map((t) => `${p.meshName}: ${t}`));
  if (todos.length) console.log(`  TODO（${todos.length}）：\n    - ${todos.join('\n    - ')}`);
  console.log(`  ${data.parts.length} 個零件、glb 共 ${nodeNames.size} 個 node、${data.watches?.length ?? 0} 款錶`);
}

for (const b of brands) {
  if (b.logo && !existsSync(resolve(root, '../brands', b.logo))) {
    errors++;
    console.error(`  ✘ 品牌 ${b.id} 的 logo 檔案不存在：public/brands/${b.logo}`);
  }
}

if (errors) {
  console.error(`\n✘ 共 ${errors} 個錯誤`);
  process.exit(1);
}
console.log('\n✔ 檢查通過');
