# 物品、背包與房車倉庫

此版完成末日生存的共用物品基礎。房車內從「生活 → 背包與倉庫」開啟；外出可按下方「背包」。玩家物資存在各自旅人的瀏覽器存檔，GitHub 只同步程式與物品定義。

## 玩家可以做什麼

- 隨身背包 24 格、房車倉庫 96 格；相同物品依上限自動堆疊，武器每把一格。
- 以兩欄圖片卡片向下滑動瀏覽，標題、背包／倉庫切換、容量、搜尋與七個分類固定在上方；不再有左右翻頁。點卡片展開查看與操作，使用或收起後保留原瀏覽位置。支援鍵盤四方向移動焦點與減少動態效果偏好。
- 長按約 0.45 秒後拖曳：右拉移動這一堆至倉庫，倉庫內右拉取回背包；左拉使用一份或裝備／卸下武器；上拉選數量分堆；下拉選這一堆可丟棄的數量，再次確認才丟棄。四方向都有文字、數量和不能操作的原因；拉回中央、觸控取消或切換視窗不執行。
- 食物卡片顯示效果，左拉與詳情預覽實際數值，例如生命 95 → 100、實際 +5；支援物品定義中的正負效果，使用後顯示實際增減。一般向下滑不啟動手勢，點擊與詳情按鈕仍可操作。
- 分堆會留下兩張可單獨操作的卡片，例如 10 分成 3 與 7，重新開啟仍保留，總數不變。依堆疊上限分別計算格數；若需要額外格位而放不下，完全不變更。新獎勵會填補已有堆的空位，不把已分開的堆自動合併。
- 拖動卡片右下的 ⠿ 可立即整理：相同物品拖在一起合併分堆，不同物品拖在一起開啟小袋子設定；拖到已有袋子則直接放入。手機卡片本體橫向快速拖曳也可整理，垂直滑動保留給瀏覽；滑鼠可直接拖曳。取消拖曳不動物品，原長按四向操作保留。
- 「＋」建立小袋子，清單可勾選物品和份數，提供全部選取／全部取消。可以直接建空袋，隨即顯示放入清單。袋內的放入、取出也使用相同精簡清單，整批交易成功才移動物品。
- 主清單的「存放／取回」也可批次移動散放物品，使用同樣的全選、取消與份數清單；整袋移動則在袋子編輯頁操作。
- 袋子可選「自訂分類」並填名稱，或從料理用途選單選「煮蔬菜湯／煮蘿蔔湯」。長按袋名或點旁邊的筆可修改；功能用途由選單命名。袋子編輯頁也可整袋存倉／取回或解散，解散會把內容放回原處。空袋卡片與袋內工具列可直接「刪除空袋」；服務層再次檢查內容為空，物品不會連同袋子刪掉。
- 蘿蔔湯需蘿蔔 ×2、飲水 ×1，沿用現有火候小遊戲與熱湯成品；原蔬菜湯仍只需蘿蔔 ×2。從廚房選配方或點料理袋的「料理」開始，完成才優先扣對應袋材料，再用散放物資及其他袋補足；取消不扣料。
- 介面採禮物挑選目錄風格：深綠底、香檳金細線、柔光物品展示與奶油色詳情面板。操作面板高度依上方固定區域調整，手機上不遮住搜尋與分類；桌面可在清單旁查看。
- 搜尋物品、依材料／食材／食物／藥品／武器／燃油分類，查看用途與數量。分類以土棕／葉綠／暖橙／青綠／灰藍／赭紅區分，同時保留文字標籤；顏色不代表稀有度。
- 在自己的房車或停靠營地按指定數量或「全部」雙向存取。外出只能查看倉庫；製作、料理與送禮只可用當地可存取的物資。
- 食物恢復生命／體力，藥品恢復生命；狀態已滿不消耗物品。丟棄需要再確認。
- 背包裡的武器可裝備／卸下，現有探索戰鬥會加上攻擊傷害。裝備中的一把不可轉移或丟棄，其餘同種武器仍可操作。
- 在房車或停靠營地用燃油罐補充燃油，上限 100。旅行已依實際道路消耗燃油與時間，三處搜刮表及飽食／水分接上同一份物資；詳見 [生存系統](SURVIVAL.md)。武器耐久與裝備詞綴尚未新增。
- 每位旅人可在車旁領取一次應急包：飲水、繃帶、急救包、求生小刀、燃油。背包放不下整份時改放倉庫；兩處都滿時保留未領狀態。

新獎勵優先放背包，放不下的保留在「待領物資」，不會自動送進遠方倉庫。領取時檢查完整數量能否放入；失敗不扣來源。舊存檔的資源會先放背包，再放倉庫，仍放不下則待領。物品定義暫時缺少時，數量另行保留，定義恢復後回到待領區。

## 資料來源與存檔

物品定義在 `content/items.json`，由 `validateItems()` 驗證；目前有 13 種物品，全部已附同畫風的像素圖片。定義包含穩定 ID、名稱、分類、說明、圖集格位、每格堆疊上限，以及選用的恢復效果／攻擊加成。共用 art 存放內嵌圖片及 4 × 4 圖集規格，個別 iconFrame 選格；原圖及格位表見 [assets/items/README.md](assets/items/README.md)。自訂物品尚無圖片時仍保留文字圖示相容性。

```js
{
  id: 'bandage', name: '繃帶', category: 'medicine', glyph: '藥',
  stackLimit: 10, description: '用於包紮傷口，恢復生命。', iconFrame: 8,
  effects: {hp: 20}
}
```

每位旅人的存檔共用以下格式；數量集中在物品表，不把每個堆疊分成可互相複製的物件：

```js
inventory: {
  version: 1,
  backpack: {
    capacity: 24, items: {wood: 24, bandage: 10}, piles: {bandage: [3, 7]},
    bags: [{id: 'pouch_<uuid>', name: '煮蘿蔔湯', purpose: 'carrot_soup',
            items: {carrot: 2, drinking_water: 1}}]
  },
  warehouse: {capacity: 96, items: {}},
  pending: {items: {}},
  unknown: {},
  equipment: {weapon: null},
  receipts: ['rv-emergency-v1']
},
vehicleFuel: 30
```

每個容器的 items 是該處的實際數量；袋內物資會從外層 items 移出，總數為散放與各袋內容相加，只計算一次。選用的 piles 只是該容器如何分堆的版面資料，總和必須等於同處 items。未手動分堆的同類物資可彙整成一張卡片，依上限佔一格或多格；手動分堆後各卡分開佔格。袋內物資仍佔用背包或倉庫總格位，空袋不佔格，每處最多 24 袋，不提供巢狀袋子。所有發獎、使用、轉移、丟棄和舊資源扣除都會同步調整數量與分堆。載入時忽略不合法或超出容量的分堆版面，保留實際物資；無法留在原袋的內容轉入可用的散放空間或待領區。

袋子以 `bag:<id>` 作為服務層容器位置，`inventoryContainer()`／`service.container()` 解析，`service.parent()` 回傳所屬背包或倉庫。袋子 ID 支援沒有 randomUUID 的離線開啟方式。`inventorySlots()` 包含所有袋內格數；`inventoryCount()` 計入所有子袋，但不重複計算；`available()` 和 `piles()` 操作指定容器實際持有量。

`initializeInventory()` 只在首次遷移時讀取舊 wood／food／carrots，並保留 `inventoryLegacyBackup`；之後以 inventory 為準。food 對應 vegetable_soup、carrots 對應 carrot，金幣及其他進度不變。

`bindInventoryResources()` 把舊資源欄位變成存取器，使現有收成、料理、贈禮、任務、戰鬥獎勵與家具製作接上同一份數量。讀取為當地可用數量；扣除先用背包，再用可取用的倉庫。新增獎勵進背包，溢出進待領區。`inventorySnapshot()`／toJSON 以三處物資總數輸出相容欄位，避免因外出存檔遺失倉庫物資。切換旅人後重新綁定存取器。

## 後續功能如何接入

新增物品先加到 items.json，不要改已發出的 ID。一般功能使用 `createInventoryService()`，操作成功後由呼叫端儲存；服務不自行寫 localStorage。

```js
const inventory = createInventoryService(state, catalog, {canUseWarehouse});
const reward = inventory.receive('scrap_metal', 4); // 背包滿時 reward.pending > 0
inventory.transfer('wood', 20, 'backpack', 'warehouse'); // 完整成功或完全不變
inventory.use('bandage');
inventory.split('bandage', 3, 'backpack', 0); // 把第 0 堆的 10 分成 3 和 7
inventory.transfer('bandage', 3, 'backpack', 'warehouse', {pileIndex: 0});
inventory.mergePiles('bandage', 0, 1, 'backpack');
const pouch = inventory.createBag({location: 'backpack', purpose: 'carrot_soup',
  entries: [{id: 'carrot', quantity: 2}, {id: 'drinking_water', quantity: 1}]});
inventory.batchTransfer([{id: 'carrot', quantity: 1}], 'backpack', 'bag:'+pouch.bagId);
inventory.recipeStatus('carrot_soup'); // 持有／需要／缺少
inventory.deleteEmptyBag(pouch.bagId); // 只有空袋可刪；非空不變
inventory.consumeRecipe('carrot_soup'); // 完整檢查所有材料，優先用對應袋，失敗完全不扣
inventory.equip('rusty_knife');
const bonus = inventory.weapon()?.attack || 0;
```

`count(id)` 是背包、倉庫與待領的總量；`accessibleCount(id)` 才是目前能用於製作或料理的數量。移動、丟棄數量必須為正整數。多種材料的製作配方之後應先檢查全部材料與產出空間，再一次完成交易；不要依序扣一半後才檢查其餘材料。

物品資料已納入工作室持久資料、玩家版建置與 `studio:sync`。目前沒有物品管理表單，開發者可修改 JSON：直接改專案的 content/items.json 後執行 `npm run build` 並 Commit／Push；若使用持久工作室，先停服務，備份並修改 `.studio-data/content/items.json`，重新啟動後走既有同步流程。兩處同時改動仍會要求合併，不自動覆蓋協作者。舊工作室只補缺少的 items.json；缺少 art 的既有物品資料只補圖片和原有 ID 的格位，先備份 items-art-migration.json，保留自訂名稱、效果與容量。已有 art 設定則完全保留；同步基準只在新預設完全相同時補上。

可攜版內嵌物品資料與樣式，不需伺服器；程式與樣式採無損壓縮以維持手機預覽大小限制，圖片未為此重新壓縮。開啟時以原生 DecompressionStream 解開程式，透過本機 Blob 模組載入，不使用 eval，也不需外部模組請求。

食物效果新增 `satiety`／`hydration`，沿用 −100～100 的正負效果驗證。使用結果 `changes` 回傳實際增減；所有效果都無變化時不消耗。既有原廠工作室會備份 survival-items-migration.json 再補新增需求效果，自訂效果不覆寫。

卡片效果改用 `src/item-effects.js` 共用圖示與短數值，正負值保留；名稱固定兩行空間，容量與效果區共用固定版面。完整名稱、用途及實際使用效果放在詳情。已驗證四十字中英名稱、四百字說明、五種正負效果及 320／390／768 px 排版。
