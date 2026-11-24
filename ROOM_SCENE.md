# 房車：固定像素插畫與四視角

## 現行視覺

房車主畫面和佈置使用同一張完整正面像素插畫，等比例 cover、置中裁切，關閉影像平滑；沒有梯形背景、三角貼片、斜切圖片或透視預覽框。家具、地毯、人物都保持素材比例，只做一致的縮放和必要的水平鏡射。

前視角使用原房車擋風玻璃插畫。後／左暫用鏡射圖，右暫沿用正面圖，這些是缺少專用牆面圖時的替代，不是完整的四張新 CG。`content/visuals.json → roomScene.views` 記錄鏡射設定；`roomScene.floor` 設定可操作的矩形地板範圍。舊 roomLayout 和投影工具保留作歷史及自訂場景相容，房車不再呼叫；玩家版不打包舊角落材質。

## 唯一的世界資料

沿用 6 × 15 格，以免壓縮上一版 6 × 15 格的配置。x 往車內右側，y 往車尾。家具以佔地左上角儲存：

```json
{"id":"camper-bed","type":"bed","gridX":0,"gridY":4,"rotation":0}
```

實際存檔另保留 version、scene、stored、color、scale 及舊尺寸等相容欄位。主畫面與佈置共用 `state.decor`，切換視角不改格位、不旋轉存檔。舊版已轉換的格位不再遷移，原有收納、資源及關係進度保留。

單人床 2 × 4 格，餐桌 2 × 2 格。家具朝向仍是 0／90／180／270，90／270 交換佔格長寬。房車設定只提供等比例大小調整；舊寬深值保留於相容資料，不提供會拉歪圖片的操作。

## 四視角與簡易 2.5D

只旋轉座標，不旋轉圖片。W=6，D=15：

| 視角 | 畫面格位 X、Y | 畫面格數 |
|---|---|---|
| 前 0° | x、y | W × D |
| 左 90° | y、W−x | D × W |
| 後 180° | W−x、D−y | W × D |
| 右 270° | D−y、x | D × W |

以旋轉後的 Y 做線性縮放 `scale = 0.85 + 0.15 × clamp(Y / viewDepth, 0, 1)`。

```text
screenX = screenCenter + (X − cameraCenter) × cellWidth
screenY = floorTop + Y / viewDepth × floorHeight
spriteHeight = worldHeight × cellWidth / pixelAspect × scale
```

`project` 現在只是上面的線性座標映射，沒有投影矩陣或深度分母；`unproject` 直接反算回原始世界格位。人物基準高度仍為 1.7 格，腳底對準映射位置。四視角共用同一個 cellWidth，不因側面長度增加而把人物壓成小點。側面顯示左右查看鍵，平移查看長房車；背景插畫固定，不跟著拉長。

家具圖片依 `roomScreenRotation(rotation)` 選擇相對於鏡頭的四方向素材；缺圖的廚房／衣櫃用水平鏡射。底部錨點取旋轉後佔地近端中央，使用落地陰影。地毯也是普通等比例像素圖，不再用三角網格貼地。

## 共用畫面與操作

佈置工具疊在與遊戲相同尺寸的全螢幕場景上，預設收起設定；開關工具不縮小背景或改鏡頭。畫面中可直接點選、拖曳家具，反算為原始格位、整格吸附，選取時顯示矩形半透明佔格。重疊、越界、擋門、封住走道或佔住人物位置顯示紅色，不可儲存。

人物與家具以當前視角的 Y 排序，越近越後畫；地毯在底層。碰撞與尋路仍使用唯一世界格位，因此換視角不會改變不可行走的家具佔地。手指拖移、鍵盤、點地板和物品互動都會反算到同一套世界座標。床、桌、椅、廚房走近互動沿用。

| 共用函式 | 用途 |
|---|---|
| roomViewPoint / roomWorldPoint | 四視角格位旋轉及逆轉 |
| roomSceneMetrics / project / unproject | 相同矩形地板、畫面換算及反算 |
| configureRoomProjection / drawScene | 相同插畫、等比例 cover 與鏡射 |
| roomScreenRotation / roomScreenFacing | 家具及角色相對鏡頭的朝向 |
| roomAnchor / roomYSort | 底部接觸點與當前視角遮擋 |
| roomSize / roomFootprint / roomCells | 佔格、四方向長寬與碰撞 |
| furnitureMarkup / roomFurnitureObjectMarkup | 共用等比例素材與落地陰影 |
