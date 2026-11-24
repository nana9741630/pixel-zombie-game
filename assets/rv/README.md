# 房車目前採固定正面像素插畫

目前主畫面與佈置使用 interior-level.webp（content/visuals.json 的 room），等比例 cover 置中裁切；不套梯形、不切三角貼片、不斜切圖片。四視角旋轉格位座標及相對朝向；後／左／右使用 backgrounds/ 的獨立方向圖，前面沿用原圖。家具與地毯使用原圖集、底部錨點及陰影，僅等比例縮放。設定見 roomScene，完整設計見 ../../ROOM_SCENE.md。

以下是保留的歷史素材說明。roomLayout、layout-surfaces、舊 3D 及雙點透視素材均為備份，不再用於目前房車遊玩或佈置，亦不打包舊角落材質到玩家版。

---

# 房車 2.5D 美術

目前房車遊玩與佈置共用雙點透視格位場景及四方向像素插畫。主場景以 layout-surfaces 的平面材質投影出左側牆、車頭後牆及地板，人物與家具使用同一個 project(x,y,z)。

- interior-level-original.png、interior-level.webp：舊正視房車背景備份；目前主畫面改由 layout-surfaces 的平面材質投影，不再依賴這張正視圖。
- furniture-a-two-point-original.png：依新背景重新生成的 4×4 透明圖集，列為房車單人床／同居加大床／折疊餐桌／收納長椅；furniture-a-two-point.webp 為目前版本。
- furniture-b-two-point-original.png：同批 4×4 透明圖集，列為露營折疊椅／車用收納櫃／盆栽／編織地毯；furniture-b-two-point.webp 為目前版本。地毯原稿是平面紡織圖，執行時貼到地板。
- fixtures-two-point-original.png：重新生成的 2×1 透明圖集，左為車用衣物櫃，右為小型水槽爐台；fixtures-two-point.webp 為目前版本。
- WebP 使用相同輪廓裁切，二值透明度減少雜邊與手機檔體積；PNG 原稿保留。

家具圖集各列四格依序為下、左、上、右（rotation=0、90、180、270）。具體裁切矩形在 content/visuals.json 的 viewsA、viewsB、camperFixtures，不依固定等分猜裁切。

三張家具圖集的 roomPerspective="two-point" 表示四個朝向依相同鏡頭繪製，不因移過走道中央翻面；橫向斜率跟隨地板，直立邊不傾倒。camperFixtures.visibleSides 記錄固定設施原稿側面（left、right），目前鏡頭需露出左側。舊 roomPerspective="aisle" 仍相容：正背面依左右擺放朝向走道。自訂素材不填這些欄位時不會自動鏡像或斜切。

舊正視背景的 room.ground.corners 記錄原圖中的地板四角，依遠左、遠右、近右、近左排序，座標正規化為 0～1。舊校準為 [[.20,.394],[.80,.3945],[.978,.982],[.024,.9816]]，使用可逆投影矩陣，供舊場景與自訂背景相容；沒有 corners 的舊背景仍使用 horizon、farWidth、nearWidth、floorEnd。目前房車主畫面與佈置改讀下節 roomLayout 的雙點透視相機，人物與家具以格位 y 排序。

地毯分成 32 個三角貼片，第四個角也貼合地面；遊玩與編輯使用不同裁切 ID，避免兩個畫面的投影互相干擾。遊玩時點地毯會走過去，佈置頁仍可拖曳、換色、旋轉及收納。

室內人物、NPC、家具及固定設施共用暖光色彩矩陣，保留玩家換色與透明度；人物走路時更新，腳底陰影跟隨地板斜率。戶外、捏臉／工作室預覽與對話頭像維持原色。家具地板接觸陰影隨位置、佔地、方向及收納更新，不攔截點擊。網格位於地板層。這是局部貼圖及光色近似，並非完整 3D 建模或逐像素物理光照。

舊 interior、furniture-a/b、integrated、fixtures 原稿及 WebP 均保留作備份。工作室只升級完整原廠資料雜湊吻合的版本，自訂圖片、裁切、地板與朝向設定不覆蓋，家具存檔保留。早期版本的原廠壓縮素材仍沿用既有遷移。

舊任意角度保留 previousFurnitureDirections 備份後，轉成最近四方向；轉向沿用佔地檢查，優先附近空位，放不下才收納，不刪家具、不扣材料。furnitureDirectionVersion 防止反覆搬動。

原 3D 模型與貼圖留在 src/room-3d.js、assets/room-3d/ 作歷史備份，玩家版不編譯或呼叫。角色四方向、表情、捏臉與服裝素材保留，場景層另套室內光線。

## 主場景與佈置共用雙點透視

layout-surfaces-original.png 為新生成的平面像素插畫圖集，layout-surfaces.webp 是手機版本。四格依序為俯視木地板、正視房車側牆、正視駕駛艙、金屬／木質邊框。每格都是平面圖，不預先畫死斜向地板。

content/visuals.json 的 roomLayout 是兩個模式共用的材質與相機資料，保存圖集、viewSize、fit、地板四角、左牆設定及 6 × 15 格尺寸。roomFloorVanishingPoints 依矩陣求出水平線上的兩個消失點；驗證會拒絕單點或歪斜配置。地板及牆面以 Canvas 2D 三角貼圖投影，角色高度用 1.7 格計算，家具尺寸見 src/room-grid.js。詳見 ROOM_SCENE.md。

fit="contain" 保留完整地板，包括主畫面、展開設定面板及小螢幕時；儲存後以同一份格位立即更新主場景。viewsA、viewsB、camperFixtures 的 anchors 記錄每格底部接觸點，預設 [0.5,1]；廚房／衣櫃缺少方向素材時使用鏡射並保留地面陰影。工作室只更新完整原廠雜湊吻合的相機／錨點，自訂材質、裁切、錨點及相機不覆蓋。
