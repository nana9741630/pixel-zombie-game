# 批次 6 手機版本與入口查核

查核起點：`restructure/unified`，工作目錄乾淨。

```text
07ff7c9 Make camper decor controls compact and select furniture directly
b1cd042 Keep camper decoration on the living-room scene
383fb77 Add six-by-six decor module and preserve the legacy editor
```

`07ff7c9` 的 10 個變更檔：`mods/decor.js`、`mods/decor-state.js`、`src/game.js`、`scripts/embedded-content.mjs`、`tests/decor-selection.test.js`、`tests/embedded-media.test.js`、`docs/decor-direct-selection.md`、`play.html`、`play-mobile.html`、`relationship-demo.html`。

查核結果：`src/game.js` 直接 import `MOD_decor`，`mods/registry.js` 也登記同一模組；一般 `decorate` 入口呼叫 `openFurnitureEditor` → `MOD_decor.screen`。手機內嵌 HTML 由 `registeredModuleFiles()` 納入同一份模組。舊程式已保留在 `legacy/furniture-editor.js`，只在使用者選擇封存工具時透過 `openLegacyFurnitureEditor` 呼叫。

「新增／工具／復原／更多」實際上在新的 `mods/decor.js` 裡。看到這幾個按鈕，不能據此判定仍載入舊編輯器。前版沒有版本標記，無法直接確認使用者手機實際開啟哪一份檔案，也沒有證據能斷言是手機快取。

本次只補版本識別與建置交付：

- `src/build-info.js` 從 HTML 的 `game-build` meta 讀取版本，供標題與簡易佈置共用。版本不放在玩家存檔，不修改進度；無 meta 時明確顯示「開發版」。
- `src/entry-screen.js`、`mods/decor.js` 顯示角落小字。佈置另標「簡易佈置」，DOM 加上 `data-decor-implementation="mods/decor.js"`，可確認實際執行的模組。
- `scripts/build-version.mjs` 讀取實際 Git HEAD；`scripts/build.mjs` 把它封進 HTML，`npm run build` 另產生 `play-mobile-<程式提交代號>.html`。檔名代號與兩處畫面文字必須一致。
- `server.js` 為開發網頁供應相同版本 meta 與共用版本模組；仍使用 no-store。
- `.gitignore` 忽略額外的具版本檔名副本；三個原有建置 HTML 照常更新。
- `tests/build-info.test.js` 檢查標題／佈置一致、無版本與異常值處理、Git 提交切換及非 Git 目錄。

沒有重寫佈置、沒有改主入口、沒有重搬 legacy、沒有更動任何家具規則、戀愛、工作室或其他批次。

驗證命令：`npm run build`、`npm run check`、`npm test`。另以手機尺寸 Chromium 驗證 `/mods/decor.js` 請求成功、一般入口的實際 DOM、新模組的 36 格與預設入口、封存舊工具仍可開啟，以及完全斷網的具版本 HTML 在標題與佈置顯示相同版本。未封存、刪除或跳過舊測試。

本次結果：建置及檢查通過；547 項測試成功，0 失敗、0 跳過。原始網頁及完全斷網手機 HTML 的版本、入口、36 格、三組預設與封存舊工具均驗證通過；開啟／取消工具不變動天數、金幣、體力、物資、家具或好感。

建置 HTML 的版本代表其程式來源提交；若另有僅收錄建置產物的提交，應沿用來源版本，以便追溯，不把產物提交冒充為程式版本。
