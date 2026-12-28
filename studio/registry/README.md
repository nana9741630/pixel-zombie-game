# 暮光小鎮｜第四階段 ID 對照總表

舊工作室以 studio/integration 的 57bca4f 為準。Spawn 只讀 GitHub [fc40c2d](https://github.com/nana9741630/pixel-zombie-game/tree/fc40c2d65c218bfb5bf251d622e4f7a2bc31bf52)。此目錄不會被玩家端載入。

| 類別 | 列數 | 範圍 |
|---|---:|---|
| [角色](characters.json) |17|可選 15 位（9 張卡與 6 位非卡牌），另有手帳道具與鬼魂形態|
| [物品](items.json) |14|save 數值為物品槽，適用 items、got、haulExtra|
| [圖片](images.json) |547|155 個圖檔、36 個內嵌圖片位置、366 筆 Spawn 對照（364 張不同圖片），10 筆舊圖片雜湊符合 CDN 檔名。多筆舊資產可指向同一張圖|
| [劇情](stories.json) |61|流程、舊章節、隊友故事、變體與夜談|
| [事件](events.json) |28|三個舊大事件、前世記憶及情報。第三、五日大事件各合併其 NOTES 和 DIARY 定位|
| [地圖](maps.json) |17|地圖、搜刮點、房車、區域及第二區覆寫|
| [任務](quests.json) |22|舊版 11、Spawn 每日 6 和長期 5。目標不同，分列不硬配|

legacyId、spawnId 為兩側原有 ID，無原生 ID 時採用資料鍵、位置或函式名作為快照定位。name 是顯示名稱，圖片無中文標題時使用資產鍵。save 是存檔位置或觸發條件。null 代表無對應或無獨立存檔。陣列行號不作 ID，編輯器只能改顯示排序，不能重排底層資料。此階段僅檢查，沒有寫入器或同步功能。

角色頁用 studioId 對應工作室，codes 記錄演出代號或程式位置。老農沒有專屬圖，兩位鄰居共用圖集。只有前三張卡綁定好感和邀請位元。舊版表單未登場、未設定對話和關係均為格式預設。

美術頁展開 Spawn 既有資源，可依角色、畫面或資源鍵搜尋。characters 代表角色專屬或共用素材，空陣列代表場景、介面等。screen 為畫面分類，包含備用素材，不代表每張都會觸發。source 為快照定義位置。另行連線解碼 364 張全部成功，其中 60 張回傳位元組的 SHA-256 與檔名不同，原因未確認，均保留原網址。

## 唯讀驗證

在整合分支根目錄使用 Node.js 24 執行

    node studio/scripts/check-registry.mjs
    node --test studio/scripts/check-registry.test.mjs

錯誤回傳非零，警告不擋執行。工具只讀取本機工作室資料與快照。檢查人物引用、劇本文字、圖片路徑、內嵌資料基本格式、缺少跳轉、封閉循環及物品槽等。未連線下載 CDN，未逐圖解碼。舊版空立繪、空背景可沿用預設。

[事件路徑](routes.json) 依 ui.js 2049、2315–2517 及相關回呼整理，描述可能路徑，@free 是交還玩家操作的分析出口。舊事件表沒有通用 next 欄位，另查 REBIRTH_PROLOGUE_STEPS 順序。驗證器從出口反向找出不能離開的節點，允許有出口的循環。未模擬玩家條件或每個動態回呼。更新快照時須人工核對。

## 本次結果

0 錯誤，5 警告。battery 無物品槽，第七日大屍潮未找到相同木材價格規則，第三日超市情報可信度舊版高而 Spawn DIARY 定義為中，另兩項為事件靜態分析及 CDN 未連線的限制。均未修補原始資料。

## 存檔保護清單

[完整鎖定資料](save-lock.json) 中所有順序都不得更動。下表從 0 起算，位元 i 對應 1 左移 i 位。保留槽與未使用高位不得自行挪用。固定表有摘要校驗，若需擴充應另行設計版本遷移。現有工具不攔截外部寫入。

陣列的槽號與槽內存值分開看。例如 lanes 的位置是左、中、右，值為角色卡序號加一，零為空。furn、deco 每件連用兩格 u、v。土地與盆栽的作物值為種子序號加一。地區換名共用 here，site 的三個搜刮點順序不同。paid 依商品原始順序記發放次數。

### 29 個固定陣列

|欄位|固定位置|
|---|---|
|items u16[13]|0 wood、1 scrap_metal、2 cloth、3 carrot、4 herbs、5 vegetable_soup、6 canned_food、7 drinking_water、8 bandage、9 first_aid_kit、10 rusty_knife、11 iron_pipe、12 fuel_canister|
|got u16[13]|0 wood、1 scrap_metal、2 cloth、3 carrot、4 herbs、5 vegetable_soup、6 canned_food、7 drinking_water、8 bandage、9 first_aid_kit、10 rusty_knife、11 iron_pipe、12 fuel_canister|
|haulExtra u8[13]|0 wood、1 scrap_metal、2 cloth、3 carrot、4 herbs、5 vegetable_soup、6 canned_food、7 drinking_water、8 bandage、9 first_aid_kit、10 rusty_knife、11 iron_pipe、12 fuel_canister|
|foundRare u16[4]|0 first_aid_kit、1 rusty_knife、2 iron_pipe、3 fuel_canister|
|cards u8[9]|0 police、1 chef、2 engineer、3 scout、4 guard、5 medic、6 mechanic、7 ranger、8 artisan|
|shards u8[9]|0 police、1 chef、2 engineer、3 scout、4 guard、5 medic、6 mechanic、7 ranger、8 artisan|
|bond u8[3]|0 police、1 chef、2 engineer|
|dawnBond u8[3]|0 police、1 chef、2 engineer|
|social u8[3]|0 police、1 chef、2 engineer|
|lanes u8[3]|0 左、1 中、2 右|
|plots u8[4]|0 盆1、1 盆2、2 盆3、3 盆4|
|sown u32[4]|0 盆1、1 盆2、2 盆3、3 盆4|
|seeds u8[3]|0 蘿蔔、1 藥草、2 棉花|
|qn u8[3]|0 搜刮、1 收成、2 料理|
|paid u8[8]|0 starter、1 campfire、2 roadking、3 energy、4 goldbag、5 保留、6 保留、7 保留|
|rHint u8[8]|0 藥草茶、1 營火烤蘿蔔、2 草本蘿蔔湯、3 罐頭雜燴粥、4 罐頭燉菜、5 營火藥膳鍋、6 保留、7 保留|
|dish u8[8]|0 藥草茶、1 營火烤蘿蔔、2 草本蘿蔔湯、3 罐頭雜燴粥、4 罐頭燉菜、5 營火藥膳鍋、6 保留、7 保留|
|furn u8[10]|0 bed.u、1 bed.v、2 kitchen.u、3 kitchen.v、4 plants.u、5 plants.v、6 chair.u、7 chair.v、8 basket.u、9 basket.v|
|deco u8[8]|0 rug.u、1 rug.v、2 shelf.u、3 shelf.v、4 plant.u、5 plant.v、6 lamp.u、7 lamp.v|
|upg u8[4]|0 車體鋼板、1 引擎零件、2 武器零件、3 強化弩箭|
|gifts u8[3]|0 手寫信、1 熱可可、2 野花束|
|av u8[4]|0 髮色、1 膚色、2 外套、3 圍巾|
|land u8[6]|0 土地1、1 土地2、2 土地3、3 土地4、4 土地5、5 土地6|
|landCrop u8[6]|0 土地1、1 土地2、2 土地3、3 土地4、4 土地5、5 土地6|
|landAt u32[6]|0 土地1、1 土地2、2 土地3、3 土地4、4 土地5、5 土地6|
|campN u8[4]|0 saw、1 pump、2 line、3 compost|
|zSt u8[4]|0 saw、1 pump、2 line、3 compost|
|zAt u32[4]|0 saw、1 pump、2 line、3 compost|
|zBorn u32[4]|0 saw、1 pump、2 line、3 compost|

### 存值與流程序號

|欄位|固定位置|
|---|---|
|step|0 alley、1 bitten、2 waking、3 camper、4 dog、5 shop、6 dossier、7 girl、8 girlres、9 jab、10 rescued、11 reunion、12 dayhub、13 expedition、14 loot、15 prep、16 night、17 report、18 outcome、19 evening、20 day2、21 morning、22 rescue2、23 chapter2end、24 map、25 place、26 fight1、27 basement、28 drive|
|here|0 home、1 street、2 farm、3 outpost、4 explore、5 woods、6 store、7 roadside|
|site|0 store、1 roadside、2 woods|
|region|0 松林營地、1 金黃草原|
|look|0 原木車廂、1 胡桃深木、2 薄荷車廂、3 星夜藍|
|pick|0 未選、1 police、2 chef、3 engineer|
|company|0 依首救、1 police、2 chef、3 engineer|
|target|0 未選、1 police、2 chef、3 engineer|
|dog|0 未決、1 活狗、2 鬼魂|
|haulKind|0 無、1 跳過、2 首次、3 重複|
|victoryPick|0 無、1 攻擊強化、2 修防線、3 稀有武器零件、4 收藏分 +20|
|guardGift|0 無、1 攻擊強化、2 修防線|
|gender|0 女、1 男|
|hairdo|0 短髮、1 雙丸子、2 高髮髻|
|land|0 樹林、1 空地、2 田|
|plots|0 空、1 蘿蔔、2 藥草、3 棉花|
|lanes|0 空、1 police、2 chef、3 engineer、4 scout、5 guard、6 medic、7 mechanic、8 ranger、9 artisan|
|av[0]|0 原本、1 烏黑、2 淺金、3 酒紅、4 櫻粉、5 霧藍、6 銀白、7 墨綠|
|av[1]|0 原本、1 白皙、2 小麥、3 蜜糖、4 深棕|
|av[2]|0 原本、1 磚紅、2 海軍藍、3 芥末黃、4 灰藍、5 葡萄紫、6 炭黑|
|av[3]|0 原本、1 紅、2 天藍、3 草綠、4 粉紅、5 深灰|
|landCrop|0 空、1 蘿蔔、2 藥草、3 棉花|
|machine|0 空、1 製油中、2 可領|

### 位元欄位

|欄位|固定位置|
|---|---|
|invited|0 police、1 chef、2 engineer|
|talked|0 police、1 chef、2 engineer|
|gifted|0 police、1 chef、2 engineer|
|rearSlots|0 左、1 中、2 右|
|bookSeen|0 保留、1 第1夜、2 第2夜、3 第3夜、4 第4夜、5 第5夜及以後、6 共同生活尾聲、7 第3日救援、8 其他追加救援、9 近戰教學、10 老農初見、11 老農交付、12 松林日記、13 草原日記、14 前世散頁|
|wet|0 盆1、1 盆2、2 盆3、3 盆4|
|rcp|0 藥草茶、1 營火烤蘿蔔、2 草本蘿蔔湯、3 罐頭雜燴粥、4 罐頭燉菜、5 營火藥膳鍋、6 保留、7 保留|
|decoOwn|0 rug、1 shelf、2 plant、3 lamp|
|qd|0 出門搜刮兩次、1 打倒五隻感染者、2 種植架收成一次、3 在小廚房煮一鍋、4 和隊友互動兩次、5 玩一個小遊戲|
|qo|0 第一次撞飛感染者、1 清理十隻感染者、2 存下五根蘿蔔、3 邀一位隊友搬進房車、4 撐過第三夜|
|visited|0 home、1 street、2 farm、3 outpost、4 explore、5 woods、6 store、7 roadside|
|swept|0 保留、1 保留、2 保留、3 保留、4 保留、5 woods、6 store、7 roadside|
|lesson|0 近戰教學、1 首桶油、2 地下室教學|
|chap|0 第一站完成、1 老農接任、2 老農交付|
|rammed|0 road 1、1 road 2、2 road 3、3 road 4、4 road 6|
|played|0 jab、1 m2048、2 flip、3 zuma、4 cab、5 翻木屋旁雜物|
|lootGot|0 1220,2290、1 95,2440、2 1820,2790、3 300,1000、4 850,760、5 2070,1720、6 470,2850、7 1550,1050|
|dawnCards|0 police、1 chef、2 engineer、3 scout、4 guard、5 medic、6 mechanic、7 ranger、8 artisan|
|dawnCook|0 藥草茶、1 營火烤蘿蔔、2 草本蘿蔔湯、3 罐頭雜燴粥、4 罐頭燉菜、5 營火藥膳鍋、6 保留、7 保留|
