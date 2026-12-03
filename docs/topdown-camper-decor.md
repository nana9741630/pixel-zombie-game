# 俯視佈置與房車場景共用配置

依兩支參考影片實作：進入佈置切成 6×6 房間，點選／拖移家具，家具旁的小工具微調與旋轉；碰撞或出界會以紅色提示並保留原位。完成後回到生活房車，實際家具依同一份位置、朝向與顏色呈現。

## 實際行為

- 全部編輯先存在記憶體草稿；取消或 Escape 不動正式存檔。新增與回收的木材也在完成時才結算淨額。保留三色、單步復原、收納、半價回收、三組預設及精確缺料提示。
- 同一份 `decor` 陣列繪製俯視圖、主房車家具與點擊區域；沒有另存一組看似移動的工具縮圖。
- 床、小廚房、藤椅及衣櫃準備四個獨立方向素材；其餘家具沿用既有方向素材。沒有把家具照片平面旋轉 90 度假裝轉向。
- 主房車使用新生成的空背景板，補回原床、爐台、藤椅後方的牆板與地板；保留窗景、植栽、種植架、太陽能層架、地毯及物資籃。原完整插畫與切圖不刪除。
- 首次完成後，以既有 6×6 存檔的家具位置重畫生活房車。這可能與以前固定插畫的擺設不同，家具身分、擁有數量、倉庫和進度均保留。
- 家具的顯示、碰撞區和互動點一起更新；多件廚房、椅子等會使用實際點擊的那一件。選到其他床也會使用該床。
- 沿用原角色站立、上床、睡覺、起床與被子素材。床的動畫座標、被子範圍及前後層級隨床調整；站立角色寬高不變，睡覺素材等比呈現。編輯睡眠中的房車會先起床。
- 沒有床時不保留舊床的點擊區、人物睡姿或漂浮被子。收納、回收及預設仍受原同住床位檢查保護。
- 保留單一存檔；只新增 `decorModule.sceneApplied` 顯示旗標與目前使用的 `camperBedId`。草稿不寫入存檔，不覆蓋期間新增的物資或其他系統進度。

## 檔案

- `mods/decor.js`：模組契約保留，主畫面改接新的俯視編輯。
- `mods/decor-planner.js`：觸控拖移、選取工具、草稿、預覽、套用／取消、家具與預設目錄。觸控結束後再更新 DOM，避免點完成時誤點到底下地圖。
- `mods/decor-state.js`：移動、隔離草稿與原子套用，沿用原成本、回收與住房規則。
- `src/decor-scene.js`：同配置的家具呈現、互動範圍、碰撞與床動畫投影。
- `src/game.js`、`src/composed-room.js`、`src/camper-routine.js`、`src/camper-quilt.js`、`src/visual-system.js`、`mods/rv-scene.js`：場景、方向、互動點及被子接線。
- `legacy/decor-native.js`：完整保留先前浮在房車上的佈置工具；原 `legacy/furniture-editor.js` 也保留。新編輯的工具中可開啟兩者，退出後回同一間房車。
- `assets/rv/decor/`、`content/visuals.json`：新空背景及四方向素材、手機版與裁切資料。原資料只新增兩個圖集，原欄位完整保留。
- `assets/entry/mobile/`、`scripts/build.mjs`：只在手機包用精簡的工廠標題 CG 與新圖集，以維持 5 MiB 上限；原圖、角色素材、作者自訂圖片不覆寫。
- `server.js`：供應共用場景模組。
- `tests/decor-planner.test.js`、`tests/camper-routine.test.js`：新增移動、草稿隔離、費用、並行變更、資源掛鉤、顯示與動畫座標測試。
- `scripts/check-decor-planner.cjs`：可重複執行的 Playwright 觸控與畫面回歸檢查。
- `play.html`、`play-mobile.html`、`relationship-demo.html`：重新建置。

未修改 core、戀愛 10 心、工作室業務邏輯或其他資料表。舊作者素材若尚未有分層背景與方向圖集，保留先前工具，避免把自訂背景換成工廠圖。

## 驗證

`npm run check`、`npm test`、`npm run build`。原 551 項測試全部保留，新增 21 項，合計 572 項；沒有封存、刪除或跳過。

Playwright 原始網頁與完全斷網 HTML：真實 touchStart／touchMove／touchEnd 拖移床、轉向後完成，主畫面確實改位與換方向；床點擊區跟隨；新位置上床、蓋被、睡到隔天、起床、重載均正常；角色寬高不變。新增／回收只在完成扣料／退料，取消不動物資；320、390、768px 無水平溢出；兩套封存工具仍可用且返回新配置。

可選的瀏覽器檢查需 Playwright 與 Chromium，先啟動 `npm run dev`，再執行 `node scripts/check-decor-planner.cjs`。可用 `DECOR_TEST_URL`、`CHROMIUM_PATH`、`DECOR_ARTIFACTS` 指定網址、瀏覽器與截圖目錄。
