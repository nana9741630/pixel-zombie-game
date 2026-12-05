# 第五節 8／9：存檔、標題與工作室隔離

本批接續 `prototype/rv-two-view`，僅修改標題／存檔、內容檢視與工作室位置，不加入後續批次功能。

## 試玩

- 標題只有「新遊戲」「繼續」「選存檔」，保留原 CG、裁切焦點及輪播間隔。
- 新遊戲：選三格之一，再選預設主角造型。覆蓋需確認，原欄位原始 JSON 保留在該 key 的 `:before-replace` 備份。
- 繼續：載入上次選的欄位。「選存檔」可換另一格。三格都保存完整遊戲狀態（含戀愛、佈置、背包、體力時鐘、內容覆寫）。
- 舊資料：選存檔 → 欄位下「匯入舊存檔到此格」→ 選來源。支援舊根存檔、多旅人、登入通道命名的存檔，以及 `rb` 架構存檔。每個來源只能匯入一次。只帶資源／進度，不帶造型、戀愛或同住細節；來源 key 不變，另存精確原文備份。
- 正式三格 namespace 是 `afterlight-saves-v1`；第一格使用該 key，第二、三格是 `:slot:2`、`:slot:3`。`:slots` 存目前選擇；`:imports` 存一次性匯入記錄；`:legacy-backup:<來源 key>` 保留來源。正常讀寫仍經 `core/save.js`。
- 私人手機測試沿用記憶體 storage，與正式 localStorage 隔離。新標題與換存檔不用重新載入文件，保留 Android 本機檔案的相容處理。

## 內容檢視頁

人物 → 角色狀態 → 旅人設定 → 開發者選單 → 內容檢視頁。

八份資料表：items、cards、zombies、furniture、recipes、quests、events、sites。選表可匯出 JSON，或選檔／貼上 JSON 後匯入。欄位、型別、交叉參照及安全文字檢查通過才套用；失敗保留原資料。覆寫立即給現有模組使用，記入目前存檔，換格時還原該格的內容。名稱、預設數值與戀愛規則沒有變動。

## 工作室與舊程式

實際工作室檔案在 `studio/`，舊路徑保留相容連結。獨立啟動方式見 `studio/README.md`。玩家模組依賴圖測試確認不載入工作室。

原登入／多旅人實作在 `legacy/title/`；原 `src/entry-screen.js`、`src/traveler-profiles.js` 只保留相容匯出。沒有刪除舊 API 或停用舊測試。兩份舊單元測試改讀封存實作；既有手機測試僅將登入步驟改成「繼續」，既有斷言保留。

## 驗證

- `npm run check`、`npm test`、`npm run build`。
- `tests/save-slots.test.js`：完整狀態三格往返、覆蓋備份、一次匯入、不帶戀愛、儲存失敗回復、損毀欄位隔離。
- `tests/content-runtime.test.js`：既有模組立即讀到價格／配方／地點／任務數字變更，錯誤 JSON 不改資料。
- `tests/studio-relocation.test.js`：工作室頁面／編輯器原文校驗，以及玩家依賴圖不包含工作室。
- `scripts/check-save-title.cjs`：390×844 真實觸控，網頁與斷網單 HTML 各跑三格、匯入、JSON 匯入／下載、換格隔離、文件不重載。
- 既有 `scripts/check-fuel-trial.cjs`：回歸地下室、兩條獎勵路線與測試存檔隔離。

不發布、不改 main；本批一個 commit。

本批驗證結果：`npm run check` 通過；`npm test` 630／630 通過，無停用或跳過。八份資料表與前一 commit 的名稱、文字與所有預設數值逐一深度比較相同。390×844 網頁與離線 HTML 觸控測試通過；四個工作室頁面皆 HTTP 200、無腳本錯誤；地下室汽油流程回歸通過。
