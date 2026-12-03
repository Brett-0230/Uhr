# 機芯資料庫：互動式 3D 手錶機芯

照機芯型號瀏覽，在瀏覽器裡用互動 3D 看懂機芯結構：旋轉、拆解（爆炸圖）、點選零件看說明，並依真實齒數比與擺頻播放運轉動畫。

- 純前端（Vite + React + TypeScript + React Three Fiber），可部署到 GitHub Pages 或 Vercel
- 每款機芯 = 一個資料夾（`model.glb` + `data.json`），新增機芯不必改程式
- 模型支援 Draco 壓縮

## 快速開始

```bash
npm install
npm run dev          # http://localhost:5173
```

其他指令：

| 指令 | 用途 |
|---|---|
| `npm run build` | 型別檢查並建置到 `dist/` |
| `npm run preview` | 本地預覽建置結果 |
| `npm test` | 轉速計算的單元測試 |
| `npm run validate` | 檢查每款機芯的 `data.json` 與 `model.glb` 是否對得上 |
| `npm run generate:6497` | 重新產生 6497 示意模型 |
| `npm run copy-draco` | 把 Draco 解碼器複製到 `public/draco/`（已附在 repo 中，升級 three.js 後再執行即可） |

## 功能

- **首頁**：機芯清單，可依廠商、類型（手上鍊／自動上鍊）篩選與搜尋，篩選條件會記在網址上
- **機芯頁**
  - 3D 檢視器：拖曳旋轉、滾輪或雙指縮放、右鍵或雙指平移
  - 爆炸圖滑桿 0–100%，零件沿 `data.json` 設定的方向平滑分開
  - 點 3D 零件或側邊欄清單都能選取，兩邊同步高亮；點空白處取消選取
  - 「運轉」開關與 1x／10x／100x 倍率：轉速由齒數比與擺頻計算
  - 半透明：每個零件可以單獨切換，夾板（`transparentGroup: "plates"`）可一鍵切換；半透明的零件點擊會穿透到後面的零件
  - 規格表與資料來源
- **手機**：觸控旋轉／縮放，側邊欄改為可拖曳的底部抽屜，選到零件時自動展開

## 專案結構

```
public/
  calibers/
    index.json              # 首頁清單
    eta-6497/
      model.glb             # 3D 模型（Draco 壓縮）
      data.json             # 規格、零件、齒數、爆炸方向
  draco/                    # Draco 解碼器（本地提供，不依賴 CDN）
scripts/
  generate-6497.ts          # 用程式產生 6497 示意模型
  gear-geometry.ts          # 齒輪、圓柱、夾板等簡化幾何
  validate-calibers.ts      # 檢查 data.json ↔ model.glb
  copy-draco.ts
src/
  types/caliber.ts          # data.json 的型別定義（欄位說明以此為準）
  lib/kinematics.ts         # 由齒數比與擺頻計算各輪轉速
  lib/escapement.ts         # 擺輪、擒縱叉、擒縱輪的時間函數
  lib/loadCaliber.ts        # 載入 index.json / data.json
  store/viewerStore.ts      # 選取、爆炸程度、透明、運轉等共用狀態（zustand）
  components/viewer/        # CaliberViewer（Canvas、燈光、相機）、CaliberModel（爆炸、運轉、高亮、點選）
  components/panel/         # 側邊欄／底部抽屜、控制列、零件清單與說明、規格表
  pages/                    # HomePage、CaliberPage
```

---

## 新增一款機芯

1. 選一個 id（小寫英數與連字號，例如 `eta-2824`），建立資料夾 `public/calibers/eta-2824/`
2. 放入 `model.glb`（命名規則見下一節）
3. 撰寫 `data.json`（可以複製 `eta-6497/data.json` 再修改）
4. 在 `public/calibers/index.json` 加一筆：
   ```json
   {
     "id": "eta-2824",
     "name": "ETA 2824-2",
     "manufacturer": "ETA",
     "type": "automatic",
     "diameterMm": 25.6,
     "frequencyVph": 28800,
     "summary": "一句話簡介"
   }
   ```
5. 執行 `npm run validate`，確認每個 `meshName` 都找得到、沒有錯誤
6. `npm run dev` 打開 `/#/caliber/eta-2824` 檢查

### data.json 欄位

完整定義見 [`src/types/caliber.ts`](src/types/caliber.ts)。

```jsonc
{
  "id": "eta-6497",                      // 必須與資料夾名稱相同
  "specs": {
    "name": "Unitas 6497-1",
    "manufacturer": "ETA",
    "type": "manual",                    // manual = 手上鍊，automatic = 自動上鍊
    "diameterMm": 36.6,
    "thicknessMm": 4.5,
    "jewels": 17,
    "frequencyVph": 18000,               // 每小時半擺數
    "powerReserveH": 46
  },
  "summary": "…",
  "modelNote": "…",                      // 選填：示意模型等提醒
  "modelScale": 1,                       // 選填：模型單位 → mm 的倍率（模型用公尺就填 1000）
  "parts": [
    {
      "meshName": "third_wheel",         // = glb 裡的 node 名稱
      "nameZh": "三輪",
      "nameEn": "Third wheel",
      "description": "功能說明",
      "teeth": { "wheel": 60, "pinion": 10 },  // null = 待查（TODO）；沒有小齒就省略 pinion
      "teethNote": "齒數出處",
      "todo": ["待補的項目"],
      "drivenBy": "center_wheel",        // 這個零件的「小齒」被哪個零件的「大齒輪」帶動
      "meshesWith": ["center_wheel", "fourth_wheel"],  // 顯示用的咬合／接觸關係
      "motion": {
        "type": "rotate",                // rotate | escape | pallet | balance | static
        "axis": [0, 1, 0],               // 選填：本地旋轉軸，預設 Y
        "referenceRpm": 1,               // 選填：設計上定義的轉速，只在齒數不足時使用
        "referenceNote": "依據說明"
      },
      "explode": { "direction": [0, 1, 0], "distance": 10 },  // 模型座標方向、mm
      "transparentGroup": "plates"       // 選填：同群組可一鍵半透明
    }
  ],
  "sources": [{ "title": "…", "url": "…", "note": "…" }]
}
```

`motion.type` 說明：

| type | 用於 | 動畫 |
|---|---|---|
| `rotate` | 發條盒、二輪、三輪、四輪等齒輪 | 依計算出的轉速連續轉動 |
| `escape` | 擒縱輪 | 每半擺前進半個齒距（一跳一跳） |
| `pallet` | 擒縱叉 | 每半擺在兩個鎖定位置間翻轉，擺角 `liftDeg`（預設 10°） |
| `balance` | 擺輪 | 正弦擺動，振幅 `amplitudeDeg`（預設 270°） |
| `static` | 夾板等 | 不動 |

### 轉速怎麼算

1. 擺頻 `frequencyVph` ÷ 3600 = 每秒半擺數；再 ÷ 2 = 擺輪頻率（Hz）
2. 擒縱輪每轉過一齒，擺輪完成一次完整來回 → **擒縱輪轉速 = 擺輪頻率 ÷ 擒縱輪齒數**
3. 沿 `drivenBy` 鏈推算：被帶動輪的轉速 = 帶動輪轉速 × (帶動輪大齒輪齒數 ÷ 被帶動輪小齒齒數)
4. 如果某段齒數是 `null`，鏈就斷在那裡，改用最靠近擒縱機構的 `referenceRpm` 補上，再繼續用齒數比推算；介面會標示「⚠ 齒數待查，以參考轉速顯示」
5. 推算結果和其他零件的 `referenceRpm` 不一致時，規格分頁會顯示警告
6. 完全無法計算的齒輪（例如 6497 的發條盒）在動畫中不轉，並標示原因

轉動方向由咬合關係決定：相鄰咬合的齒輪方向相反。

---

## .glb 零件命名規則與座標約定

換成真實模型時，**只要遵守以下規則，程式完全不用改**。

### 命名

- 每個零件是一個 **node**，名稱 = `data.json` 的 `meshName`
  - 這個 node 底下可以有多個子 mesh（例如齒輪、齒軸、軸心），整組一起被選取、爆炸、轉動
- 名稱用小寫英文加底線：`barrel`、`center_wheel`、`third_wheel`、`fourth_wheel`、`escape_wheel`、`pallet_fork`、`balance`、`main_plate`、`train_bridge`、`barrel_bridge`、`pallet_bridge`、`balance_cock`……
- 名稱在整個檔案中必須唯一
- 不要用空白、`.`、`:`、`/`、`[ ]`。three.js 載入時會把空白換成 `_`，並刪掉其他符號，例如 Blender 自動加的 `barrel.001` 會變成 `barrel001` 而對不上
- 沒有寫進 `data.json` 的頂層 node 會照常顯示，但不能點選（`npm run validate` 會列出來提醒你）

### 座標與單位

- **單位**：mm。如果模型用其他單位，在 `data.json` 設 `modelScale`（模型用公尺就填 `1000`）
- **方向**：glTF 標準的 Y 軸朝上。機芯平面 = XZ 平面，厚度方向 = Y，夾板面（錶背）朝 +Y，錶盤朝 −Y
- **會轉動的零件**：node 的**原點必須在旋轉軸心上**，轉軸是 node 的本地 Y 軸。轉軸不是 Y 的話，用 `motion.axis` 指定
- 擺輪、擒縱叉的原點同樣放在各自的軸心
- 爆炸方向 `explode.direction` 用的是模型座標（不是 node 的本地座標），所以 `[0, 1, 0]` 就是往錶背方向抽出

---

## 從 Fusion 360 匯出 .glb 並用 Draco 壓縮

### 1. 在 Fusion 360 整理模型

1. 每個零件做成一個 **Component**，Component 名稱用上面的 meshName（例如 `third_wheel`）。由多個零件組成的組件（例如擺輪＋游絲＋雙圓盤）放在同一個 Component 底下
2. 確認文件單位是 mm（Document Settings → Units）
3. 讓機芯平面平行於 XY 平面，錶背朝 +Z（Fusion 是 Z 朝上；到 Blender 匯出時 +Z 會轉成 glTF 的 +Y）
4. 把外觀（Appearance）設好：金屬色、紅寶石等。匯出後材質只會保留基本顏色

### 2. 匯出

- 如果你的 Fusion 360 版本在 **File → Export** 的格式清單裡有 **GLB / glTF**，可以直接匯出，然後跳到步驟 4 檢查名稱和原點
- 否則匯出 **FBX**（或 OBJ）。FBX 會保留 Component 名稱與階層，建議用 FBX

### 3. 用 Blender 調整原點並轉成 .glb（免費）

1. Blender → File → Import → FBX
2. 在 Outliner 檢查每個零件的名稱是否等於 meshName（刪掉 `.001` 之類的後綴）
3. **設定原點**：對每個會轉動的零件，
   - 選取零件 → 進入 Edit Mode → 選取軸心上的一圈頂點（或軸心的圓柱）→ `Shift+S` → *Cursor to Selected*
   - 回到 Object Mode → Object → Set Origin → *Origin to 3D Cursor*
   - 確認零件的本地 Z 軸沿著齒軸（Blender 的 Z 在匯出後會變成 glTF 的 Y）
4. 檢查尺寸：在 N 面板看 Dimensions，主夾板直徑應該是機芯直徑。Blender 預設以公尺匯出，例如 6497 的主夾板顯示成 36.6 m 代表單位已是 mm（`modelScale: 1`），顯示 0.0366 m 就要設 `modelScale: 1000`
5. File → Export → glTF 2.0：
   - Format：**glTF Binary (.glb)**
   - Include：勾選 *Selected Objects*（或整個場景）
   - Transform：勾選 **+Y Up**
   - Data → Mesh：勾選 *Apply Modifiers*
   - Data → **Compression**：勾選即使用 Draco 壓縮（可以直接完成步驟 5）

### 4. 確認 node 名稱

```bash
npx @gltf-transform/cli inspect model.glb
```

### 5. Draco 壓縮（如果匯出時沒有壓縮）

```bash
# 只做 Draco 壓縮
npx @gltf-transform/cli draco model.glb model.glb

# 或一次做完：合併重複頂點 + Draco
npx @gltf-transform/cli optimize model.glb model.glb --compress draco --texture-compress false --simplify false --join false --flatten false --instance false
```

> 不要用 `optimize` 的預設值：預設的 `join` / `flatten` 會合併 mesh、攤平階層，零件名稱和原點會因此消失。上面的參數已經把這些步驟關掉。

### 6. 放進專案並驗證

```bash
cp model.glb public/calibers/<id>/model.glb
npm run validate
npm run dev
```

---

## Unitas 6497 示意模型與資料現況

`public/calibers/eta-6497/model.glb` 是由 `scripts/generate-6497.ts` 產生的**簡化示意模型**：齒輪為梯形齒的平板、夾板是包住軸心的凸包形狀，位置大致合理但不是精確尺寸。換成真實模型時，只要 node 名稱與原點符合上面的規則即可。

齒數現況（詳見 `data.json` 的 `teethNote`、`todo` 與 `sources`）：

| 零件 | 大齒輪 | 小齒 | 狀態 |
|---|---|---|---|
| 發條盒 | TODO | — | 找不到可靠出處 |
| 二輪（中心輪） | 80 | TODO | 80 齒待查證 |
| 三輪 | 60 | 10 | 待查證 |
| 四輪 | TODO | 8 | 唯一來源的 120 齒屬於 21,600 vph 的 6497-2，18,000 vph 版本不同 |
| 擒縱輪 | 15 | TODO | 15 齒為瑞士槓桿式標準 |

- 80／60／10／8 這組數字來自 horology-student.org 的輪系表，但建置時原頁面無法直接存取，是經由搜尋摘要取得，**需要查證**。中心輪 80/10 × 三輪 60/8 = 60，與「三輪 7.5 分鐘一轉」的獨立記載一致
- 因為四輪與擒縱輪小齒的齒數未知，目前的轉速是：擒縱輪由擺頻算出（10 rpm）；四輪用參考轉速 1 rpm（小秒針的設計定義）；三輪與中心輪再由齒數比推算（7.5 分鐘、60 分鐘一轉，並和中心輪的參考值一致）
- 示意模型中齒數未知的齒輪用視覺佔位齒數繪製（見 `generate-6497.ts` 的 `VISUAL_PLACEHOLDER`），**不代表真實數值**
- 動力儲存 46 小時是 6497-1 常見的規格數字，尚未附出處

補齊齒數後，只要改 `data.json`，轉速就會自動改成全部由齒數比計算（`npm test` 中有完整鏈的測試範例）。

---

## 部署

網站使用 hash 路由（`/#/caliber/eta-6497`），不需要伺服器端 rewrite，任何靜態主機都能用。

### GitHub Pages

repo 已附 `.github/workflows/deploy.yml`：

1. 把程式碼合併到 `main`
2. GitHub repo → **Settings → Pages → Build and deployment → Source** 選 **GitHub Actions**
3. 之後每次 push 到 `main` 都會自動測試、驗證、建置並部署。也可以在 Actions 分頁手動執行 *Deploy to GitHub Pages*
4. 網址：`https://<你的帳號>.github.io/<repo 名稱>/`

workflow 會把 `VITE_BASE` 設成 `/<repo 名稱>/`，讓資源路徑正確。如果使用自訂網域（網站在根目錄），把 workflow 裡的 `VITE_BASE` 改成 `/`。

### Vercel

1. 在 Vercel 匯入這個 GitHub repo
2. Framework 選 Vite（`vercel.json` 已設定好 build 指令與輸出目錄 `dist`）
3. 不需要設定 `VITE_BASE`（預設 `/`）
