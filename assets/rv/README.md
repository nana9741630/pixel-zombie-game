# 房車 2.5D 美術

目前採回正後的固定鏡頭、四方向像素插畫；橫向收斂極輕微，地板平穩，保留遠近縮放。遊玩和佈置共用同一套素材。

- interior-level-original.png：回正鏡頭及木板方向後的房車背景原稿，方向盤、儀表台、雙座椅、擋風玻璃及曲面車體保留；生活區地板留空。interior-level.webp 為目前手機版本。上一張 interior-two-point 圖保留作備份。
- furniture-a-two-point-original.png：依新背景重新生成的 4×4 透明圖集，列為房車單人床／同居加大床／折疊餐桌／收納長椅；furniture-a-two-point.webp 為目前版本。
- furniture-b-two-point-original.png：同批 4×4 透明圖集，列為露營折疊椅／車用收納櫃／盆栽／編織地毯；furniture-b-two-point.webp 為目前版本。地毯原稿是平面紡織圖，執行時貼到地板。
- fixtures-two-point-original.png：重新生成的 2×1 透明圖集，左為車用衣物櫃，右為小型水槽爐台；fixtures-two-point.webp 為目前版本。
- WebP 使用相同輪廓裁切，二值透明度減少雜邊與手機檔體積；PNG 原稿保留。

家具圖集各列四格依序為下、左、上、右（rotation=0、90、180、270）。具體裁切矩形在 content/visuals.json 的 viewsA、viewsB、camperFixtures，不依固定等分猜裁切。

三張家具圖集的 roomPerspective="two-point" 表示四個朝向依相同鏡頭繪製，不因移過走道中央翻面；橫向斜率跟隨地板，直立邊不傾倒。camperFixtures.visibleSides 記錄固定設施原稿側面（left、right），目前鏡頭需露出左側。舊 roomPerspective="aisle" 仍相容：正背面依左右擺放朝向走道。自訂素材不填這些欄位時不會自動鏡像或斜切。

room.ground.corners 記錄原圖中的地板四角，依遠左、遠右、近右、近左排序，座標正規化為 0～1。目前為 [[.20,.394],[.80,.3945],[.978,.982],[.024,.9816]]，依新背景的駕駛艙底線、左右地板邊與近端門檻校準，使用可逆投影矩陣；版面縮放時依圖片等比例裁切重新換算。橫向實際顯示斜率測試限制在 1 度內，網格線保持直線，人物與物件按投影落地位置排序。背景不拉伸；更換原圖需重新校準四角。沒有 corners 的自訂舊背景仍使用 horizon、farWidth、nearWidth、floorEnd。

地毯分成 32 個三角貼片，第四個角也貼合地面；遊玩與編輯使用不同裁切 ID，避免兩個畫面的投影互相干擾。遊玩時點地毯會走過去，佈置頁仍可拖曳、換色、旋轉及收納。

室內人物、NPC、家具及固定設施共用暖光色彩矩陣，保留玩家換色與透明度；人物走路時更新，腳底陰影跟隨地板斜率。戶外、捏臉／工作室預覽與對話頭像維持原色。家具地板接觸陰影隨位置、佔地、方向及收納更新，不攔截點擊。網格位於地板層。這是局部貼圖及光色近似，並非完整 3D 建模或逐像素物理光照。

舊 interior、furniture-a/b、integrated、fixtures 原稿及 WebP 均保留作備份。工作室只升級完整原廠資料雜湊吻合的版本，自訂圖片、裁切、地板與朝向設定不覆蓋，家具存檔保留。早期版本的原廠壓縮素材仍沿用既有遷移。

舊任意角度保留 previousFurnitureDirections 備份後，轉成最近四方向；轉向沿用佔地檢查，優先附近空位，放不下才收納，不刪家具、不扣材料。furnitureDirectionVersion 防止反覆搬動。

原 3D 模型與貼圖留在 src/room-3d.js、assets/room-3d/ 作歷史備份，玩家版不編譯或呼叫。角色四方向、表情、捏臉與服裝素材保留，場景層另套室內光線。

## 佈置專用雙點透視

layout-surfaces-original.png 為新生成的平面像素插畫圖集，layout-surfaces.webp 是手機版本。四格依序為俯視木地板、正視房車側牆、正視駕駛艙、金屬／木質邊框。每格都是平面圖，不預先畫死斜向地板。

content/visuals.json 的 roomLayout 保存圖集、viewSize、fit、牆高與地板四角。這個視角獨立於遊玩用的 room。roomFloorVanishingPoints 依投影矩陣求出兩個消失點，位於原畫面左右外側，兩者 y 相同；驗證會拒絕單點、歪斜水平線或裁掉全景的配置。地板及牆面以 Canvas 2D 三角貼圖投影，直立牆邊 x 不變，與家具、網格及點擊反算共用同一套矩陣。

fit="contain" 保留完整地板，包括展開設定面板和小螢幕時；退出佈置後重新繪製遊玩場景，恢復原投影。四方向家具仍共用原插畫和世界座標，不另外存一份位置。新工作室只為仍使用完整原廠房車背景且缺少 roomLayout 的資料加入這組預設，自訂房間／地板及既有 roomLayout 不覆蓋。
