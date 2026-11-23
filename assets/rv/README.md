# 房車 2.5D 美術

本版回到固定鏡頭、四方向像素插畫，遊玩和佈置共用同一套素材。

- interior-original.png：真正房車內部的直式原稿。前方有方向盤、儀表台、擋風玻璃、雙座椅、後視鏡、車體曲面與置物櫃；中央生活區地板留空，不把床、廚房或地毯畫死在背景。interior.webp 為手機版本。
- furniture-a-original.png：4×4 透明圖集。列為房車單人床／同居加大床／折疊餐桌／收納長椅。
- furniture-b-original.png：4×4 透明圖集。列為露營折疊椅／車用收納櫃／盆栽／編織地毯。
- fixtures-original.png：2×1 透明圖集，左為車用衣物櫃，右為小型水槽爐台。
- 各 WebP 使用相同輪廓裁切，二值透明度減少雜邊與手機檔體積；PNG 原稿保留。

家具圖集各列四格依序為下、左、上、右（rotation=0、90、180、270）。不是整張貼紙在螢幕上轉，也沒有任意角度剪切。地毯用地面基底投影並按四方向轉向。具體裁切矩形在 content/visuals.json 的 viewsA、viewsB、camperFixtures；此資料是實際使用來源，不依固定等分猜裁切。

room.ground 記錄背景地板校準：horizon=.392、farWidth=.59、nearWidth=.95、floorEnd=.974。人物腳底、家具、網格與點擊反算共用。背景等比例縮放裁切，不拉伸；更換整張房車背景時需一併校正這些參數。

舊存檔的任意角度會先保留 previousFurnitureDirections 備份，再轉成最近的四方向；轉向後沿用完整佔地檢查，優先移到附近空位，放不下才收納，不刪家具、不扣材料。furnitureDirectionVersion 防止反覆搬動。

原 3D 模型與貼圖留在 src/room-3d.js、assets/room-3d/ 作歷史備份，已不在玩家版編譯或呼叫。角色四方向素材沿用 assets/directions/，本次只調整人物與車內／戶外場景的相對尺寸，不替換人物畫風。
