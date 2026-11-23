# 房車 2.5D 美術

本版回到固定鏡頭、四方向像素插畫，遊玩和佈置共用同一套素材。

- interior-original.png：真正房車內部的直式原稿。前方有方向盤、儀表台、擋風玻璃、雙座椅、後視鏡、車體曲面與置物櫃；中央生活區地板留空，不把床、廚房或地毯畫死在背景。interior.webp 為手機版本。
- furniture-a-integrated-original.png：參考房車背景重新生成的 4×4 透明圖集。列為房車單人床／同居加大床／折疊餐桌／收納長椅；furniture-a-integrated.webp 為目前使用版本。
- furniture-b-integrated-original.png：同批 4×4 透明圖集。列為露營折疊椅／車用收納櫃／盆栽／編織地毯；furniture-b-integrated.webp 為目前使用版本。
- fixtures-original.png：2×1 透明圖集，左為車用衣物櫃，右為小型水槽爐台。
- 各 WebP 使用相同輪廓裁切，二值透明度減少雜邊與手機檔體積；PNG 原稿保留。

家具圖集各列四格依序為下、左、上、右（rotation=0、90、180、270）。不是整張貼紙在螢幕上轉，也沒有任意角度剪切。地毯用地面基底投影並按四方向轉向。具體裁切矩形在 content/visuals.json 的 viewsA、viewsB、camperFixtures；此資料是實際使用來源，不依固定等分猜裁切。

viewsA、viewsB 的 roomPerspective="aisle" 表示正背面畫有朝走道的輕微側面；擺在右半邊時只鏡像這兩個視圖，不改邏輯朝向、位置或佔地。左右視圖保持原圖。camperFixtures.visibleSides 記錄衣物櫃／爐台原稿可見側面（left、right），依所在牆邊翻向走道。自訂素材不填這些欄位時不會自動鏡像。

室內物件共用暖光色彩矩陣，仍保留玩家換色及透明度；戶外維持素材原色。可移動家具與固定設施另繪地板接觸陰影，跟隨位置、佔地與四方向，收納時一起消失；這是 2.5D 近似，不是即時物理陰影。固定設施寬度依地板投影換算，高度保留原圖比例。網格位於地板層，固定設施與可移動家具共用景深排序。

furniture-a-original.png、furniture-b-original.png 及其舊 WebP 保留作備份。工作室升級只替換圖片雜湊與裁切布局都吻合的原廠版本，自訂圖片、裁切、朝向設定及家具存檔不覆蓋。

room.ground 記錄背景地板校準：horizon=.392、farWidth=.59、nearWidth=.95、floorEnd=.974。人物腳底、家具、網格與點擊反算共用。背景等比例縮放裁切，不拉伸；更換整張房車背景時需一併校正這些參數。

舊存檔的任意角度會先保留 previousFurnitureDirections 備份，再轉成最近的四方向；轉向後沿用完整佔地檢查，優先移到附近空位，放不下才收納，不刪家具、不扣材料。furnitureDirectionVersion 防止反覆搬動。

原 3D 模型與貼圖留在 src/room-3d.js、assets/room-3d/ 作歷史備份，已不在玩家版編譯或呼叫。角色四方向素材沿用 assets/directions/，本次只調整人物與車內／戶外場景的相對尺寸，不替換人物畫風。
