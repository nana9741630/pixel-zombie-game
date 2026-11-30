# 房車：固定像素插畫與四視角

2026-11-30 更新：四向背景改用低飽和自然日光的共用圖集，原圖及框座標見 [新背景說明](assets/rv/muted-natural/README.md)；格位與互動規則不變。下方舊美術尺寸屬歷史記錄。

## 現行視覺

房車主畫面和佈置依同一個視角讀取相同的完整像素插畫，等比例 cover、置中裁切，關閉影像平滑；沒有梯形背景、三角貼片、斜切圖片或透視預覽框。家具、地毯、人物都保持素材比例，只做一致的縮放和必要的水平鏡射。

前視角沿用原房車擋風玻璃插畫，後／左／右分別使用 bg_back、bg_left、bg_right，不再鏡射正面背景。`content/visuals.json → roomScene.views` 記錄 background 圖集、imageSize 和各方向的 floor 校準；roomBack／roomLeft／roomRight 為對應的獨立圖集。PNG 原稿保留，玩家版使用相同原始尺寸的 WebP，沒有重新取樣、拉伸或梯形變形。新背景解碼失敗時以原正面圖及相應的舊地板範圍暫代，避免整個場景空白。舊 roomLayout 和投影工具保留作歷史及自訂場景相容，房車不再呼叫；玩家版不打包舊角落材質。

## 唯一的世界資料

沿用 6 × 15 格，以免壓縮上一版 6 × 15 格的配置。x 往車內右側，y 往車尾。家具以佔地左上角儲存：

```json
{"id":"camper-bed","type":"bed","gridX":0,"gridY":4,"rotation":0}
```

實際存檔另保留 version、scene、stored、color、scale 及舊尺寸等相容欄位。主畫面與佈置共用 `state.decor`，切換視角不改格位、不旋轉存檔。舊版已轉換的格位不再遷移，原有收納、資源及關係進度保留。左右牆觀看基準校正時，僅把舊側面平移中心換算一次（roomViewBasis），保留正在查看的實體區域，不移動家具。

單人床 2 × 4 格，餐桌 2 × 2 格。家具朝向仍是 0／90／180／270，90／270 交換佔格長寬。房車設定只提供等比例大小調整；舊寬深值保留於相容資料，不提供會拉歪圖片的操作。

## 四視角與簡易 2.5D

只旋轉座標，不旋轉圖片。看左牆時 x=0 是遠端；看右牆時 x=6 是遠端，家具和角色朝向也隨這個觀看方向對照。W=6，D=15：

| 視角 | 畫面格位 X、Y | 畫面格數 |
|---|---|---|
| 前 0° | x、y | W × D |
| 左 90° | D−y、x | D × W |
| 後 180° | W−x、D−y | W × D |
| 右 270° | y、W−x | D × W |

例如正面佔地左上角 (0,4) 的 2 × 4 床，在後視角對應畫面格位 (4,7)、左視角 (7,0)、右視角 (4,4)，長寬按觀看方向交換；存檔仍是原本 gridX=0、gridY=4。roomViewFootprint 統一計算這個對照和底部錨點。

以旋轉後的 Y 做線性縮放 `scale = 0.85 + 0.15 × clamp(Y / viewDepth, 0, 1)`。

```text
screenX = screenCenter + (X − cameraCenter) × cellWidth
screenY = floorTop + Y / viewDepth × floorHeight
spriteHeight = worldHeight × cellWidth / pixelAspect × scale
```

`project` 現在只是上面的線性座標映射，沒有投影矩陣或深度分母；`unproject` 直接反算回原始世界格位。人物基準高度仍為 1.7 格，腳底對準映射位置。roomCoverBox 同時計算圖片的等比例 cover 範圍及牆地分界；新圖的 floor/imageSize 依圖片校準，手機或橫向裁切後仍由同一份資料換算。正面保留原地板範圍與位置。四視角共用同一個 cellWidth，不因側面長度增加而把人物壓成小點。側面顯示左右查看鍵，平移查看長房車；背景插畫固定，不跟著拉長。

家具圖片依 `roomScreenRotation(rotation)` 選擇相對於鏡頭的四方向素材；缺圖的廚房／衣櫃用水平鏡射。底部錨點取旋轉後佔地近端中央，使用落地陰影。地毯也是普通等比例像素圖，不再用三角網格貼地。

## 共用畫面與操作

佈置工具疊在與遊戲相同尺寸的全螢幕場景上，預設收起設定；開關工具不縮小背景或改鏡頭。畫面中可直接點選、拖曳家具，反算為原始格位、整格吸附，選取時顯示矩形半透明佔格。重疊、越界、擋門、封住走道或佔住人物位置顯示紅色，不可儲存。

人物與家具以當前視角的 Y 排序，越近越後畫；地毯在底層。碰撞與尋路仍使用唯一世界格位，因此換視角不會改變不可行走的家具佔地。手指拖移、鍵盤、點地板和物品互動都會反算到同一套世界座標。床、桌、椅、廚房走近互動沿用。

| 共用函式 | 用途 |
|---|---|
| roomViewPoint / roomWorldPoint | 四視角格位旋轉及逆轉 |
| roomCoverBox / roomSceneMetrics / project / unproject | 相同矩形地板、畫面換算及反算 |
| configureRoomProjection / drawScene | 相同插畫、等比例 cover 與鏡射 |
| roomScreenRotation / roomScreenFacing | 家具及角色相對鏡頭的朝向 |
| roomViewFootprint / roomAnchor / roomYSort | 底部接觸點與當前視角遮擋 |
| roomSize / roomFootprint / roomCells | 佔格、四方向長寬與碰撞 |
| furnitureMarkup / roomFurnitureObjectMarkup | 共用等比例素材與落地陰影 |

舊原廠工作室首次啟動會補齊三張方向圖和綁定，並備份原設定；自訂正面美術、地板範圍或方向設定不覆蓋。
