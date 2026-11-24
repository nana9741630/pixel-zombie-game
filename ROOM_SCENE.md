# 房車：主畫面與佈置共用的格位場景

## 座標與資料

房車地板為 6 × 15 格，原點在車頭遠端左角。x 向地板右側，y 向鏡頭近端，z 向上；這些是世界格數，不是畫面像素。人物可以在空格中連續行走，家具位置則吸附至整格。

家具格位記錄的是佔地左上角，底部接觸錨點位於近端邊中央：

```json
{"version":3,"id":"camper-bed","type":"bed","scene":"house","gridX":0,"gridY":4,"rotation":0,"stored":false,"color":"#a1b5a5","scale":1,"stretchX":1,"stretchY":1}
```

主畫面和佈置使用同一個 `state.decor`，儲存後立即重繪主畫面。外觀與收納擴充欄位保留，不另存一份螢幕位置。廚房與衣櫃也在這份清單中，初始車用設施標記 fixture，不額外佔用原本 32 件製作家具的容量。

單人床預設 2 × 4 格、餐桌 2 × 2 格、椅子 1 × 1 格，角色高度為 1.7 格。尺寸及互動類別定義在 `src/room-grid.js` 的 ROOM_FURNITURE。縮放／拉長後的佔地四捨五入為整格；90／270 度交換長寬，0／180 度保留長寬。

## 投影公式

令 `u=x/6`、`v=y/15`，相機矩陣 H 由 `content/visuals.json → roomLayout.ground.corners` 計算。相機沒有旋轉地平線；兩組地板平行線的消失點分別為 `(H0/H6,H3/H6)` 與 `(H1/H7,H4/H7)`，兩者 y 相同，x 分處原畫面兩側。

```text
d = 1 + H6·u + H7·v
screenX = offsetX + viewWidth · (H0·u + H1·v + H2) / d
screenY = offsetY + viewHeight · (H3·u + H4·v + H5 − heightUnit·z) / d
```

這也等價於 `screenY = offsetY + viewHeight·(horizon·d + k − heightUnit·z)/d`。偏移與顯示尺寸依可用畫面等比例換算；兩個模式均使用同一份相機與地板資料。`heightUnit` 從相機焦距和橫向一格的尺度推算，沒有用固定 CSS 高度放大人物。

`project(x,y,z)` 是房車唯一的投影入口，`unproject(screenPoint)` 以逆矩陣將 z=0 的螢幕位置還原成格位。有效地板上的 round-trip 保持精確；拖到有效範圍以外的預覽會限制近裁面分母，避免無效位置產生 Infinity。

人物腳底取 `project(x,y,0)`，頭頂取 `project(x,y,1.7)`，兩者距離就是人物高度。家具以佔地角落及對應高度投影後決定顯示範圍，圖片保持原始比例，底部錨點對準 `project(gridX+w/2,gridY+d,0)`。

## 呈現、遮擋與操作

主場景與佈置都透過 `createVisualSystem().configureRoomProjection()`、`drawScene()` 繪製同一個 2.5D 房車；左側牆、車頭後牆與地板由同一個 project 投影，使用 `roomLayout` 的平面像素材質。不再有只供佈置使用的另一個相機。

人物與家具位於同一個繪製層。`roomYSort(y)` 決定 z-index，人物使用腳底 y，家具使用近端佔地邊的 y；越近越在前。地毯維持地面層。原有四方向圖片繼續使用，manifest 的 anchors 設定接觸點；廚房／衣櫃目前使用鏡射作為缺少方向素材時的替代，每件物品都有投影地面陰影。

`roomFootprint()` 和 `roomCells()` 同時供放置、預覽、碰撞使用。選取時顯示每個半透明佔用格，無效位置變紅；不能儲存越界、重疊、擋住車門或封住車頭走道的配置。有效的床、桌、椅和廚房都有相鄰可站立的互動點，靠近時才顯示互動按鈕。找不到可站立格的物件不會提供遠距互動。

主畫面點地板和佈置拖曳都使用 unproject。角色路徑以格為單位搜尋，沿線檢查同一份家具佔地；家具收納時立即退出渲染與碰撞，取出後重新套用。旋轉只接受 0／90／180／270 度，沒有 360 度或 WebGL 模型。

## 存檔轉換

第一次載入時，先保留 previousRoomGrid，再把舊房車的 0～100 世界位置轉成整格。優先擺好車用設施與床，其餘家具找相近有效格；放不下的留在收納箱，不刪除、不重複扣材料。保留 ID、顏色、尺寸、原有收納狀態及戀愛／同居進度。roomGridVersion=1 讓轉換只做一次。

## 共用函式

| 函式 | 主畫面與佈置的共同用途 |
|---|---|
| project / unproject | 地板、牆、人物與家具定位；點擊／拖曳反算 |
| configureRoomProjection / drawScene | 同一相機資料、材質與畫面尺寸換算 |
| roomSize / roomFootprint / roomCells | 格數尺寸、四向佔地與碰撞／預覽 |
| roomAnchor / roomYSort | 底部錨點與遮擋順序 |
| roomPlacementError / roomObstacles / roomWalkable | 放置檢查與不可行走區域 |
| furnitureMarkup / roomFurnitureObjectMarkup | 共用方向素材、陰影、外觀與格位呈現 |

主畫面另外以 roomActorLayout 呼叫同一個 project 計算人物的 1.7 格高度；佈置不另建人物尺寸或相機。
