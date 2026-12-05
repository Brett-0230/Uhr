# 機芯資料庫：互動式 3D 手錶機芯

先選品牌、再選機芯型號，在瀏覽器裡用互動 3D 看懂機芯結構：旋轉、拆解（爆炸圖）、點選零件看說明，並依真實齒數比與擺頻播放運轉動畫。

- 純前端（Vite + React + TypeScript + React Three Fiber），可部署到 GitHub Pages 或 Vercel
- 每款機芯 = 一個資料夾（`model.glb` + `data.json`），新增品牌與機芯都不必改程式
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
| `npm run generate:models [id]` | 重新產生示意模型（全部，或指定一款） |
| `npm run copy-draco` | 把 Draco 解碼器複製到 `public/draco/`（已附在 repo 中，升級 three.js 後再執行即可） |

## 功能

- **首頁**：品牌列表（標誌圖塊），也可以直接搜尋品牌或機芯型號
- **品牌頁**：品牌介紹與旗下機芯，可依類型（手上鍊／自動上鍊）篩選
- **機芯頁**
  - 3D 檢視器：拖曳旋轉、滾輪或雙指縮放、右鍵或雙指平移
  - 爆炸圖滑桿 0–100%，零件沿 `data.json` 設定的方向平滑分開
  - 點 3D 零件或側邊欄清單都能選取，兩邊同步高亮；點空白處取消選取
  - 「運轉」開關與 1x／10x／100x 倍率：轉速由齒數比與擺頻計算
  - 半透明：每個零件可以單獨切換，夾板（`transparentGroup: "plates"`）可一鍵切換；半透明的零件點擊會穿透到後面的零件
  - 規格表與資料來源
  - 擬真材質：夾板的日內瓦波紋、主夾板珍珠紋、拋光倒角、燒藍螺絲、紅寶石軸承（見下方「表面處理材質」）
  - 「高畫質／省電」切換：高畫質加上零件縫隙陰影（N8AO）、高光暈光、燒藍的虹彩與拉絲反光；手機預設省電，選擇會記住
- **手機**：觸控旋轉／縮放，側邊欄改為可拖曳的底部抽屜，選到零件時自動展開

## 專案結構

```
public/
  brands/
    index.json              # 品牌清單（名稱、國家、創立年、介紹、品牌色、標誌圖檔）
  calibers/
    index.json              # 機芯清單（每筆有 brand 欄位）
    eta-6497/
      model.glb             # 3D 模型（Draco 壓縮）
      data.json             # 規格、零件、齒數、爆炸方向
  draco/                    # Draco 解碼器（本地提供，不依賴 CDN）
scripts/
  generate-models.ts        # 示意模型清單（直徑、佈局旋轉、是否自動上鍊）
  caliber-model.ts          # 通用示意機芯產生器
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
  components/BrandLogo.tsx  # 品牌標誌（有圖檔用圖檔，否則產生文字標誌）
  pages/                    # HomePage（品牌）、BrandPage（機芯）、CaliberPage（3D）
```

---

## 新增一個品牌

在 `public/brands/index.json` 加一筆：

```json
{
  "id": "longines",
  "name": "Longines",
  "nameZh": "浪琴",
  "country": "瑞士",
  "founded": 1832,
  "description": "一段簡介",
  "accent": "#1f4e79",
  "logo": "longines.svg",
  "logoCredit": {
    "author": "…",
    "license": "Public domain",
    "url": "https://commons.wikimedia.org/wiki/File:…"
  }
}
```

- `id`：小寫英數，機芯資料用它來指定品牌
- `accent`：標誌圖塊外圈的顏色
- `logo`（選填）：放在 `public/brands/` 的圖檔名稱（SVG 或 PNG，建議正方形、透明背景）。沒有提供時，會用品牌名稱自動產生文字標誌
- `logoCredit`（選填）：標誌的出處，顯示在品牌頁上。目前 ETA、Seiko、Rolex、Omega、Vacheron Constantin、Patek Philippe、Audemars Piguet、Jaeger-LeCoultre 的標誌取自 Wikimedia Commons 上標為 Public domain（文字標誌不足以構成著作）的檔案；**商標權仍屬各品牌所有**，本專案只用於辨識品牌。Sellita、Miyota、A. Lange & Söhne、Grand Seiko、Tudor、IWC、Cartier、Zenith、Breitling、Panerai、Blancpain、Hamilton、Longines、NOMOS、Tissot 用自動產生的文字標誌
- 品牌的順序就是首頁顯示的順序

## 新增一款機芯

1. 選一個 id（小寫英數與連字號，例如 `eta-2824`），建立資料夾 `public/calibers/eta-2824/`
2. 放入 `model.glb`（命名規則見下一節）
3. 撰寫 `data.json`（可以複製 `eta-6497/data.json` 再修改）
4. 在 `public/calibers/index.json` 加一筆：
   ```json
   {
     "id": "eta-2824",
     "brand": "eta",
     "name": "ETA 2824-2",
     "manufacturer": "ETA",
     "type": "automatic",
     "diameterMm": 25.6,
     "frequencyVph": 28800,
     "summary": "一句話簡介"
   }
   ```
5. 執行 `npm run validate`，確認每個 `meshName` 都找得到、品牌存在、沒有錯誤
6. `npm run dev` 打開 `/#/caliber/eta-2824` 檢查

還沒有真實模型時，可以先用示意模型：在 `scripts/generate-models.ts` 的 `MODEL_CONFIGS` 加一筆 `{ id, diameterMm, automatic, rotationDeg }`，再執行 `npm run generate:models <id>`。示意模型會讀 `data.json` 裡已知的齒數；換成真實模型後，記得把它從 `MODEL_CONFIGS` 移除，避免被覆蓋。

### data.json 欄位

完整定義見 [`src/types/caliber.ts`](src/types/caliber.ts)。

```jsonc
{
  "id": "eta-6497",                      // 必須與資料夾名稱相同
  "brand": "eta",                        // 品牌 id，需與 index.json 相同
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
  "specNotes": { "powerReserveH": "…" },  // 選填：規格的補充說明（來源不一致等）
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
        "type": "rotate",                // rotate | escape | pallet | balance | rotor | static
        "axis": [0, 1, 0],               // 選填：本地旋轉軸，預設 Y
        "referenceRpm": 1,               // 選填：設計上定義的轉速，只在齒數不足時使用
        "referenceNote": "依據說明"
      },
      "explode": { "direction": [0, 1, 0], "distance": 10 },  // 模型座標方向、mm
      "transparentGroup": "plates"       // 選填：同群組可一鍵半透明
    }
  ],
  "watches": [                          // 選填：使用這款機芯的錶款
    {
      "brand": "Panerai",                // 錶款品牌（不一定是機芯品牌）
      "name": "Luminor Marina",
      "reference": "PAM 111",            // 選填：型號
      "note": "使用改造版機芯等補充說明",   // 選填
      "image": {                         // 選填：沒有就顯示示意圖「尚無照片」
        "src": "images/watches/xxx.jpg", // 相對於 public/
        "alt": "…",
        "caption": "照片為機芯特寫",       // 選填
        "credit": { "author": "…", "license": "CC BY 2.0", "licenseUrl": "…", "url": "圖片原始頁面" }
      },
      "sources": [{ "title": "…", "url": "…" }]  // 錶款使用這款機芯的出處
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
| `balance` | 擺輪 | 正弦擺動，振幅 `amplitudeDeg`（省略時動畫用典型值 270°，介面不顯示） |
| `rotor` | 自動盤 | 示意性的來回擺動（實際由手腕動作帶動，無法計算） |
| `static` | 夾板等 | 不動 |

### 轉速怎麼算

1. 擺頻 `frequencyVph` ÷ 3600 = 每秒半擺數；再 ÷ 2 = 擺輪頻率（Hz）
2. 擒縱輪每轉過一齒，擺輪完成一次完整來回 → **擒縱輪轉速 = 擺輪頻率 ÷ 擒縱輪齒數**
3. 沿 `drivenBy` 鏈推算：被帶動輪的轉速 = 帶動輪轉速 × (帶動輪大齒輪齒數 ÷ 被帶動輪小齒齒數)
4. 如果某段齒數是 `null`，鏈就斷在那裡，改用最靠近擒縱機構的 `referenceRpm` 補上，再繼續用齒數比推算；介面會標示「⚠ 齒數待查，以參考轉速顯示」
5. 推算結果和其他零件的 `referenceRpm` 不一致時，規格分頁會顯示警告
6. 完全無法計算的齒輪（例如 6497 的發條盒，或齒數未知的擒縱輪）在動畫中不轉，並標示原因

轉動方向由咬合關係決定：相鄰咬合的齒輪方向相反。

---

## .glb 零件命名規則與座標約定

換成真實模型時，**只要遵守以下規則，程式完全不用改**。

### 命名

- 每個零件是一個 **node**，名稱 = `data.json` 的 `meshName`
  - 這個 node 底下可以有多個子 mesh（例如齒輪、齒軸、軸心），整組一起被選取、爆炸、轉動
- 名稱用小寫英文加底線：`barrel`、`center_wheel`、`third_wheel`、`fourth_wheel`、`escape_wheel`、`pallet_fork`、`balance`、`main_plate`、`train_bridge`、`barrel_bridge`、`pallet_bridge`、`balance_cock`、`rotor`……
- 名稱在整個檔案中必須唯一
- 不要用空白、`.`、`:`、`/`、`[ ]`。three.js 載入時會把空白換成 `_`，並刪掉其他符號，例如 Blender 自動加的 `barrel.001` 會變成 `barrel001` 而對不上
- 沒有寫進 `data.json` 的頂層 node 會照常顯示，但不能點選（`npm run validate` 會列出來提醒你）

### 座標與單位

- **單位**：mm。如果模型用其他單位，在 `data.json` 設 `modelScale`（模型用公尺就填 `1000`）
- **方向**：glTF 標準的 Y 軸朝上。機芯平面 = XZ 平面，厚度方向 = Y，夾板面（錶背）朝 +Y，錶盤朝 −Y
- **會轉動的零件**：node 的**原點必須在旋轉軸心上**，轉軸是 node 的本地 Y 軸。轉軸不是 Y 的話，用 `motion.axis` 指定
- 擺輪、擒縱叉的原點同樣放在各自的軸心
- 爆炸方向 `explode.direction` 用的是模型座標（不是 node 的本地座標），所以 `[0, 1, 0]` 就是往錶背方向抽出

### 表面處理材質（選用）

材質名稱以 `finish_` 開頭時，檢視器會換成程式產生的擬真材質（定義在 [`src/lib/finishes.ts`](src/lib/finishes.ts)），顏色沿用材質原本的 baseColor：

| 材質名稱 | 效果 | 需要 UV |
|---|---|---|
| `finish_bridge_geneva` | 夾板：日內瓦波紋 | ✔ |
| `finish_plate_perlage` | 主夾板：珍珠紋 | ✔ |
| `finish_bevel_polished` | 倒角與側面：鏡面拋光 | |
| `finish_steel_polished` | 鋼件：拋光 | |
| `finish_blued` | 燒藍螺絲、游絲 | |
| `finish_gold` | 鍍金齒輪 | |
| `finish_gold_polished` | 金套筒 | |
| `finish_ruby` | 紅寶石軸承 | |
| `finish_engraved` | 手工雕花（擺輪夾板） | 需要 UV 與材質 extras `engraving: {r0, r1, d, seed}`，見 `src/lib/engraving.ts` |

- 需要 UV 的兩種：UV 單位是 mm，從錶背方向平面投影（u = X、v = −Z）。所有夾板用同一個投影，波紋才會連續橫跨不同夾板，跟真的機芯一樣
- 其他名稱的材質完全不處理。真實模型如果已經有自己的貼圖，保留原本的材質名稱即可
- 示意模型的夾板顏色：`scripts/generate-models.ts` 裡設 `plate: 'german-silver'` 會改成德國銀（Glashütte 常見的淡金色），寶石改用金套筒加螺絲固定（目前用在朗格 L121.1）
- 機芯厚度查不到可靠來源時，`specs.thicknessMm` 填 `null`，介面顯示 TODO（例如 Grand Seiko 9S65、IWC 52010、Rolex 3235、Seiko 6R35）
- 擺輪夾板雕花：設 `engravedCockSeed: <數字>` 會把擺輪夾板頂面換成程式產生的花卉雕刻（螺絲周圍一朵花、花葉延伸、細線框，依朗格官方描述）。種子不同紋路就不同，就像每片手刻都不一樣。目前只用在朗格 L121.1（官方說明其擺輪夾板為手工雕刻）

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

### 錶款與圖片

- 錶款會顯示在品牌頁每款機芯的下方，以及機芯頁側欄的「錶款」分頁
- 每個錶款都要附 `sources`，說明為什麼確認它使用這款機芯；找不到出處的不收錄
- 圖片放在 `public/images/watches/`，建議寬 800 px 左右的 JPG（目前的照片都縮到 800 px、品質 82）
- **只使用可以合法轉載的圖片**（例如 Wikimedia Commons 上 CC BY、CC BY-SA、CC0、Public domain 的檔案），並在 `credit` 填入作者、授權與原始頁面；CC 授權要求標示作者與授權，介面會自動顯示。不要用品牌官網或電商的商品照
- `npm run validate` 會檢查圖片檔是否存在，缺少 `credit` 時會發出警告

---

## 目前收錄的機芯與資料現況

| 品牌 | 機芯 | 類型 | 直徑 | 擺頻 |
|---|---|---|---|---|
| ETA | Unitas 6497-1 | 手上鍊 | 36.6 mm | 18,000 vph |
| ETA | 2824-2 | 自動 | 25.6 mm | 28,800 vph |
| Sellita | SW200-1 | 自動 | 25.6 mm | 28,800 vph |
| Seiko | NH35A | 自動 | 27.4 mm | 21,600 vph |
| Rolex | 3135 | 自動 | 28.5 mm | 28,800 vph |
| Omega | 1861 | 手上鍊（計時） | 27.0 mm | 21,600 vph |
| Miyota | 9015 | 自動 | 26.0 mm | 28,800 vph |
| Vacheron Constantin | 2460 SC | 自動 | 26.2 mm | 28,800 vph |
| Patek Philippe | 324 S C | 自動 | 27.0 mm | 28,800 vph |
| Audemars Piguet | 3120 | 自動 | 26.6 mm | 21,600 vph |
| Jaeger-LeCoultre | 899/1 | 自動 | 26.0 mm | 28,800 vph |
| A. Lange & Söhne | L121.1 | 手上鍊 | 30.6 mm | 21,600 vph |
| Grand Seiko | 9S65 | 自動 | 28.4 mm | 28,800 vph |
| Tudor | MT5602 | 自動 | 31.8 mm | 28,800 vph |
| IWC | 52010 | 自動 | 38.2 mm | 28,800 vph |
| Cartier | 1847 MC | 自動 | 25.6 mm | 28,800 vph |
| Zenith | El Primero 400B | 自動（計時） | 30.0 mm | 36,000 vph |
| Breitling | B01 | 自動（計時） | 30.0 mm | 28,800 vph |
| Rolex | 3235 | 自動 | 28.5 mm | 28,800 vph |
| ETA | Valjoux 7750 | 自動（計時） | 30.0 mm | 28,800 vph |
| Omega | 8800 | 自動 | 26.0 mm | 25,200 vph |
| Seiko | 6R35 | 自動 | 27.4 mm | 21,600 vph |
| Panerai | P.9010 | 自動 | 31.0 mm | 28,800 vph |
| Blancpain | 1315 | 自動 | 30.6 mm | 28,800 vph |
| Hamilton | H-10 | 自動 | 25.6 mm | 21,600 vph |
| Longines | L888.5 | 自動 | 25.6 mm | 25,200 vph |
| NOMOS Glashütte | Alpha | 手上鍊 | 23.3 mm | 21,600 vph |
| Patek Philippe | 26-330 S C | 自動 | 27.0 mm | 28,800 vph |
| Audemars Piguet | 4302 | 自動 | 32.0 mm | 28,800 vph |
| Tissot | Powermatic 80（C07.111） | 自動 | 25.6 mm | 21,600 vph |
| Rolex | 4130 | 自動（計時） | 30.5 mm | 28,800 vph |
| Omega | 3861 | 手上鍊（計時） | 27.0 mm | 21,600 vph |
| Grand Seiko | 9SA5 | 自動 | 31.6 mm | 36,000 vph |
| ETA | 2892-A2 | 自動 | 25.6 mm | 28,800 vph |
| Sellita | SW300-1 | 自動 | 25.6 mm | 28,800 vph |
| Miyota | 8215 | 自動 | 26.0 mm | 21,600 vph |
| Rolex | 3230 | 自動 | 28.5 mm | 28,800 vph |
| Omega | 8900 | 自動 | 29.0 mm | 25,200 vph |
| ETA | 2834-2 | 自動 | 29.0 mm | 28,800 vph |
| Sellita | SW500 | 自動（計時） | 30.0 mm | 28,800 vph |
| Grand Seiko | 9S85 | 自動 | 28.4 mm | 36,000 vph |
| Tudor | MT5402 | 自動 | 26.0 mm | 28,800 vph |
| ETA | 2836-2 | 自動 | 25.6 mm | 28,800 vph |
| Seiko | 4R36 | 自動 | 27.4 mm | 21,600 vph |
| Omega | 9900 | 自動（計時） | 32.5 mm | 28,800 vph |
| Miyota | 9039 | 自動 | 26.0 mm | 28,800 vph |
| ETA | 2671 | 自動 | 17.2 mm | 28,800 vph |
| ETA | 2801-2 | 手動 | 25.6 mm | 28,800 vph |
| ETA | 2804-2 | 手動 | 25.6 mm | 28,800 vph |
| ETA | 2000-1 | 自動 | 19.4 mm | 28,800 vph |
| ETA | 2893-2 | 自動 | 25.6 mm | 28,800 vph |
| ETA | 2895-2 | 自動 | 25.6 mm | 28,800 vph |
| Sellita | SW220-1 | 自動 | 25.6 mm | 28,800 vph |
| Sellita | SW260-1 | 自動 | 25.6 mm | 28,800 vph |
| Seiko | 7S26 | 自動 | 27.4 mm | 21,600 vph |
| Seiko | 6R15 | 自動 | 27.4 mm | 21,600 vph |
| Seiko | NH36A | 自動 | 27.4 mm | 21,600 vph |
| Seiko | 4R35 | 自動 | 27.4 mm | 21,600 vph |
| Miyota | 8205 | 自動 | 26.0 mm | 21,600 vph |
| Miyota | 90S5 | 自動 | 26.0 mm | 28,800 vph |
| Rolex | 3285 | 自動 | 28.5 mm | 28,800 vph |
| Patek Philippe | 240 | 自動（微型自動盤） | 27.5 mm | 21,600 vph |
| Zenith | Elite 670 | 自動 | 25.6 mm | 28,800 vph |
| NOMOS | DUW 3001 | 自動 | 28.8 mm | 21,600 vph |
| Cartier | 1904-PS MC | 自動 | 25.6 mm | 28,800 vph |
| Tudor | MT5612 | 自動 | 31.8 mm | 28,800 vph |
| Panerai | P.6000 | 手動 | 34.97 mm | 21,600 vph |
| ETA | 7001 | 手動 | 23.3 mm | 21,600 vph |
| ETA | 7753 | 自動（計時） | 30.0 mm | 28,800 vph |
| Sellita | SW100 a | 自動 | 17.2 mm | 28,800 vph |
| Sellita | SW210-1 | 手動 | 25.6 mm | 28,800 vph |
| Sellita | SW510 BH b | 自動（計時） | 30.0 mm | 28,800 vph |
| Seiko | NH34A | 自動（GMT） | 27.4 mm | 21,600 vph |
| Seiko | NH38A | 自動 | 27.4 mm | 21,600 vph |
| Miyota | 9075 | 自動（GMT） | 26.0 mm | 28,800 vph |
| Grand Seiko | 9SA4 | 手動 | 31.0 mm | 36,000 vph |
| Tudor | MT5652 | 自動（GMT） | 31.8 mm | 28,800 vph |
| Breitling | B20 | 自動 | 31.8 mm | 28,800 vph |
| Omega | 8806 | 自動 | 29.0 mm | 25,200 vph |
| IWC | 82200 | 自動 | 30.0 mm | 28,800 vph |
| NOMOS | DUW 6101 | 自動 | 35.2 mm | 21,600 vph |
| Audemars Piguet | 2121 | 自動 | 28.4 mm | 19,800 vph |
| Patek Philippe | 215 PS | 手動 | 21.9 mm | 28,800 vph |
| Vacheron Constantin | 4400 AS | 手動 | 28.6 mm | 28,800 vph |
| A. Lange & Söhne | L093.1 | 手動 | 28.0 mm | 21,600 vph |
| Panerai | P.3000 | 手動 | 37.2 mm | 21,600 vph |
| Rolex | 3132 | 自動 | 28.5 mm | 28,800 vph |

規格數字都附有來源（見各 `data.json` 的 `sources`），來源之間不一致的地方記在 `specNotes`。

**錶款**：每款機芯收錄 1–4 款確定使用它（或以它為基礎改造）的錶款，各自附出處。有照片的是 Commons 上找得到合適授權照片的錶款，其餘顯示「尚無照片」的示意圖；部分照片是同系列相近型號或機芯特寫，會在說明中註明。

**3D 模型全部是 `scripts/caliber-model.ts` 產生的通用示意模型**：同一套簡化佈局依各機芯直徑縮放並旋轉，自動上鍊機芯加上自動盤。它不代表各型號的實際輪系位置（例如中央秒針的配置），也省略了自動上鍊輪系、日期機構與 Omega 1861 的計時機構。換成真實模型時，只要 node 名稱與原點符合上面的規則即可。

### 齒數

**Unitas 6497-1**（詳見 `data.json` 的 `teethNote`、`todo` 與 `sources`）：

| 零件 | 大齒輪 | 小齒 | 狀態 |
|---|---|---|---|
| 發條盒 | TODO | — | 找不到可靠出處 |
| 二輪（中心輪） | 80 | TODO | 80 齒待查證 |
| 三輪 | 60 | 10 | 待查證 |
| 四輪 | TODO | 8 | 唯一來源的 120 齒屬於 21,600 vph 的 6497-2，18,000 vph 版本不同 |
| 擒縱輪 | 15 | TODO | 15 齒為瑞士槓桿式標準 |

- 80／60／10／8 這組數字來自 horology-student.org 的輪系表，但建置時原頁面無法直接存取，是經由搜尋摘要取得，**需要查證**。中心輪 80/10 × 三輪 60/8 = 60，與「三輪 7.5 分鐘一轉」的獨立記載一致
- 目前的轉速：擒縱輪由擺頻算出（10 rpm）；四輪用參考轉速 1 rpm（秒針的設計定義）；三輪與中心輪再由齒數比推算（7.5 分鐘、60 分鐘一轉，並和中心輪的參考值一致）

**其他機芯**：齒數全部標為 TODO（沒有找到可靠出處，不填推測值）。因此運轉動畫中只有中心輪（1 小時一轉）與四輪（1 分鐘一轉）依參考轉速轉動，擺輪與擒縱叉依擺頻擺動；三輪、發條盒與擒縱輪因為齒數未知而不轉，介面上會標示原因。

- 示意模型中齒數未知的齒輪用視覺佔位齒數繪製（見 `caliber-model.ts` 的 `VISUAL_PLACEHOLDER`），**不代表真實數值**
- 補齊齒數後只要改 `data.json`（並執行 `npm run generate:models <id>` 讓示意模型的齒數一起更新），轉速就會自動改用齒數比計算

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
