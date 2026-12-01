# 松林地區 Q 版實景圖

目前使用 `pine-region-chibi-original.png`（1254 × 1254）：沿用同一個地區的營地、林間木屋、菜田／穀倉、商店、村莊、居民院落、廢車場與公路，改為少樹、放大建築、粗輪廓、少量色階的 Q 版構圖。地點直接畫在景中，不是功能圖示。

離線版嵌入 `pine-region-chibi.webp`（768 × 768，最近鄰匯出與 WebP 壓縮）；配合 `image-rendering: pixelated`，不做梯形或不等比例拉伸。舊的 `pine-region-original.png`／`pine-region.webp` 留作前一版美術紀錄，不再用於玩家地圖。

嵌入位置為 `content/visuals.json` 的 `travel`，`layout: pine-chibi-v1`。世界為 1600 × 1600，`src/travel-map.js` 的 `area` 是建築／田地點選區，`point` 是道路停車點；放大的田地與居民房屋已重校入口。村莊屋前留出寬敞道路，少量靜態路面接合圖層與可行路線共用畫面座標，避免車子穿過屋頂。

旅人存檔仍只保存地點 ID，不清空玩家進度。燃油按實際路線計算，手動拖車抵達才提交。原廠舊背景可以升級至此版；未知自訂圖與作者改過的切格保留，既有 `visuals-migration.json` 備份不覆寫。

目前美術已更新為 `pine-region-muted-original.png` 與 `pine-region-muted.webp`（768 × 768）：保持原本道路、八處建築與點選區，草地改為柔和鼠尾草綠，配合房車與角色的米白、木棕、陶土橘。明暗簡化，避免亮黃草地與鮮豔橘色。地圖介面沿用米白霧面；磁吸拖車和抵達才扣燃油維持原規則。`style: cozy-chibi-pixel-v1` 與房車相同；`layout` 保持相容原存檔。

地圖操作改為 B＋C：拖曳平移、單／雙擊據點都只預覽，按「確認出發」才開始旅行。下方房車固定，公路與沿途景物移動；`roadTravelScene` 依真正路線上的停靠點切換營地、村莊、田野、樹林與公路。查看、縮放、取消、關閉或切到背景均不扣油，仍只在 `onArrive` 成功時提交路線消耗。抵達後按「進入此處」不重複扣油。
