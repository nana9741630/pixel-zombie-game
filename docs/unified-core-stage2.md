# 第 2 批：資料表遷移

接續 `restructure/unified` 的第 1 批 `d120d6c`。只搬移既有內容與其讀取位置，沒有接續第 3 批模組改造、簡化介面、調整平衡或新增劇情。

## 資料表

| 新檔案 | 搬移內容 |
| --- | --- |
| `content/items.js` | 全部既有物資欄位、容量、初始補給、分類、舊資源別名、商城基價、體力／補給規則及隔日收入設定。 |
| `content/cards.js` | 卡牌名稱、角色定位、稀有度、權重、戰力、技能文字、救援日程、抽卡／升級成本、技能係數及出征加成。 |
| `content/zombies.js` | 五種喪屍、特殊喪屍出現條件、波次／血量／速度／傷害係數、守夜結算及原公路遭遇數值。 |
| `content/furniture.js` | 舊家具目錄與四向標籤、占格／高度／互動種類、原 6×15 房間設定、初始家具及據點建設目錄。 |
| `content/recipes.js` | 兩份配方、材料數量、三回合火候資料、成績品質／產量與原料理顯示文字。 |
| `content/quests.js` | 任務分類色、進度名稱、全部內建任務／新手任務的名稱、說明、條件、獎勵與目的地。 |
| `content/events.js` | 日記事件、預報文字、流程名稱、原有序章／救援對白及其分支資料、教學注射設定與原小遊戲進度清單。 |
| `content/sites.js` | 出征地點、掉落表、舊消耗／風險／次數、八處地標的畫面座標、介紹、範圍與既有道路。 |

第一批的出征 5、睡覺 +30、熱湯 +20 仍有效。舊版資料中的次數上限、地點消耗與熱湯 energy 25 也照原值保留，原有相容分支與第一批覆寫規則不變。

## 串接與相容

- `core/game.js` 改讀體力表；`src/unified-core.js` 改讀原生活日結設定。
- `src/inventory.js`、`src/game.js`、`src/survival.js`、`src/survival-ui.js`、`src/cooking-game.js` 改讀物資／搜刮／料理資料。
- `src/furniture.js`、`src/room-grid.js`、`src/camper-home.js` 改讀家具與原有房間資料。
- `src/quests.js`、`src/tutorial.js` 保留原狀態計算，從表中產生既有任務；個人待辦仍存玩家存檔。
- `src/rebirth.js`、`src/rebirth-content.js`、`src/rebirth-economy.js`、`src/rebirth-chapter.js`、`src/rebirth-journal.js`、`src/rebirth-ui.js` 改讀原卡牌、事件、喪屍與建設資料。舊匯出名稱繼續可用。
- `src/travel-map.js` 改讀地標與道路，保留自由拖移、磁吸、抵達才扣油及公路旅行動畫。
- `server.js`、`scripts/author-server.mjs` 只增加八份 JS 的靜態預覽路徑。
- `scripts/build.mjs` 將資料表與相容匯出正確整合進離線版。CSS 改為只包裝一次，資料字面量省略可省的欄位引號；圖片、樣式內容與原 5 MiB 檢查保留。
- `package.json` 新增 `check:content`，原 `check` 也會執行它。
- 重新建置 `play.html`、`play-mobile.html`、`relationship-demo.html`。

`content/items.json` 原檔不修改、不刪除，保留舊工具／測試的相容快照與圖集。一般遊戲入口以 `items.js` 的物資資料為準；獨立工作室資料目錄既有的自訂 JSON 匯入行為仍保留。其餘美術、角色、故事與世界 JSON 均不修改；工作室編輯的自訂地圖仍可以使用。

戀愛相關檔案、10 心、同住與吃醋規則沒有改寫。工作室 UI、權限、資料同步和編輯功能不改。亂數生成演算法、存檔格式版本、幾何計算與介面排版等程式常數不是本批內容表，維持原邏輯。

## 檢查與驗證

- `scripts/check-content.mjs`：`npm run check:content`。缺少欄位、型別錯誤、非有限數值、重複 ID、材料／卡牌／敵人參照不存在、掉落或道路座標格式錯誤時，顯示欄位位置並以失敗碼結束；建置也會先檢查資料表。
- `tests/fixtures/content-stage2-baseline.json`：由修改前的 `d120d6c` 原始檔產生，保存原資料與固定條件的操作結果。這是回歸基準，不是執行期內容來源。
- `tests/helpers/content-migration-scenarios.js`：產生任務、日記物價、抽卡、出征、六個日期的兩種守夜編隊、全部食物／藥品、序章救援分支、料理、家具及地圖路線的結果。
- `tests/content-migration.test.js`：逐項與修改前基準比較；另對八份表逐一驗證缺欄位與錯誤型別、檢查無效參照與掉落欄位。

`npm run check`、`npm run check:content`、`npm test`、`npm run build` 通過。共 **423 項**：原 **402 項**保留，新增 **21 項**。

另以 390×844 手機尺寸檢查：

1. 修改前／後離線版的房車、背包、料理、菜園和地圖，文字、CSS 與 PNG 截圖完全相同。
2. 來源版與完全斷網的可攜 HTML：舊存檔、偵錯面板、零體力播種／料理、熱湯 +20、四次連續搜刮各 -5、抵達才扣油、睡覺 +30 與重新載入。
3. 來源版與離線版完整一天：標題 → 手札 → 買賣 → 出征 → 招募 → 三路守夜 → 戰報 → 隔天 → 重新載入，沒有重複收入或日結。

**舊測試封存 0 項，刪除 0 項，跳過 0 項。** 原有測試檔未修改。
