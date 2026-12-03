/**
 * 把 three.js 內附的 Draco 解碼器複製到 public/draco/，
 * 讓網站在瀏覽器解壓 Draco 模型時不需要依賴外部 CDN。
 *
 *   npm run copy-draco
 */
import { copyFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const src = resolve(root, 'node_modules/three/examples/jsm/libs/draco/gltf');
const dst = resolve(root, 'public/draco');
mkdirSync(dst, { recursive: true });
for (const f of ['draco_decoder.js', 'draco_decoder.wasm', 'draco_wasm_wrapper.js']) {
  copyFileSync(resolve(src, f), resolve(dst, f));
  console.log(`✔ ${f}`);
}
