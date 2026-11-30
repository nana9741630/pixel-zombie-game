# 房車：完整生活場景與原 Q 版角色

## 預設主畫面：完整生活場景

2026-11-30：直接將生成的完整家具房車作為可玩主畫面，原稿保留於 `assets/rv/interactive-bed/room-original.png`，同尺寸 WebP 綁定到 `content/visuals.json → composedRoom`。沒有採用先前生成的成人身形行走圖集；原 `walk`、`heads`、`backs`、`sidesFemale`、`sidesMale`、自訂 avatar、服裝與角色繪製函式保持原樣。

`composedRoomBox` 使用 `min(viewWidth/imageWidth, viewHeight/imageHeight)` 等比例 contain，再轉成既有 720×640 畫布單位；這個矩形同時繪製完整背景、家具點擊區、前景遮擋和角色落腳位置。圖像不拉長、不斜切、不梯形變形，剩餘區域為深色留邊。角色的寬高保持原 0.8 比例，沒有單獨增加腿長或軀幹。

`composedRoomMetrics` 以完整圖片高度的 0.19 作為原角色最大高度，再乘遠近 0.85～1.0 縮放；床、種植架、藤椅及中央走道已在生成時按 Q 版角色重新安排。地面仍用 6×15 邏輯座標，腳底 `project`、反算 `unproject`、移動、尋路和互動共用一個校準矩形。這是插畫座標標定，不是影像透視矩陣。

| 主畫面位置 | 已接入的實際操作 |
| --- | --- |
| 床 | 休息與補給時間推進 |
| 窗邊種植架 | 四格播種／成熟收成，沿用原菜園資料及成本 |
| 小廚房 | 既有料理、缺料提示、備料袋與火候遊戲 |
| 藤椅 | 旅行手帳，含原先序章與狗故事 |
| 物資籃 | 背包與房車倉庫 |
| 走道底端 | 下車 |

家具接觸區域由 `COMPOSED_OBSTACLES` 定義，點空地和方向移動不可走入。`composedRoomFreePoint` 為玩家／同住角色選擇空地；每個功能的到達點都有可通行路徑。`composedForegroundMarkup` 重用同一張完整背景的前景剪裁，依 `roomYSort` 遮住位於藤椅、物資籃或小架後方的角色，不另貼不同畫風的道具。

這張完整插畫的家具是固定構圖，不能單獨拖移。原自由佈置仍以 `state.decor` 儲存，進入「佈置 → 自訂空間」或「自訂佈置」才顯示原四向場景；切換生活場景只儲存 `roomPresentation` 與兩種模式的位置，不刪除或重排原家具，不扣資源。生活場景不顯示沒有對應完整構圖的四方向按鈕。

既有原廠工作室補上完整場景前會備份 `composed-room-migration.json`；自訂背景、地板或已存在的完整場景不覆蓋。離線檔為維持手機預覽大小，只對完全相同的原廠「自訂空間四牆圖集」採用同尺寸較小 WebP；來源圖集、高品質原稿、自訂圖與所有角色素材不變。

## 保留的自訂空間與四視角

以下規則適用「自訂空間」，不是預設完整生活構圖。

2026-11-30 更新：四向背景改用低飽和自然日光的共用圖集，原圖及框座標見 [新背景說明](assets/rv/muted-natural/README.md)；格位與互動規則不變。下方舊美術尺寸屬歷史記錄。

## 自訂空間視覺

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

## 固定站位與動作流程（2026-11-30）

生活場景的六個功能區域由 `CAMPER_STATIONS` 指定固定到達點及面向。角色沿原走道尋路，精確停在站位；此模式關閉搖桿、空地點走和手勢移動。自訂空間的手動移動保留。

`createCamperRoutine` 負責可取消的演出：睡眠時先 waking → yawning → sitting-up → getting-out，再 walking → looking，最後才呼叫區域入口。上床為 climbing-in → settling → sleeping；休息成本與時間只在演出完整完成後結算一次。直接點床先到床前顯示成本，確認「上床睡覺」才演出；睡著時點床或「起床」僅起床，不再次扣補給。原主線進行中的守夜管理限制保留。

存檔 `camperRoutine={version:1,posture:'awake'|'sleeping',station}` 只記穩定狀態，不保存半套動畫。重新開啟保留躺床或站位；點選新目的地會取消舊入口。更換旅人、離開場景、失焦和尺寸變更不會讓舊回呼在別的畫面開啟，未完成睡眠不扣成本。

床上的人物用新 `camperRest` 四格胸像（閉眼、剛醒、揉眼、坐起），原行走及四方向素材不替換。`composedBedMarkup` 將人物固定在原圖枕頭，重畫同一張圖的被緣遮住下半身；上床／下床使用位移、淡入淡出，沒有拉長人物。自訂 avatar／服裝或自訂人物使用自己的外觀裁切。

菜園以 `data-camper-area=garden` 全螢幕區域呈現，沿用同圖種植架近景與四格菜圃；功能完成或返回後保持原站位。所有操作沿用原物資、任務、休息與菜圃資料。

## 肢體爬床、獨立被面與五階段菜園

原角色頭身比及四方向行走圖保持不變，新增 `camperClimb` 六格全身姿勢。`reaching-bed → lifting-quilt → climbing-in → kneeling → turning-in → settling → tucking-in → sleeping` 在同一個床位完成，掀被時手部附近有抓握折角，膝蓋進入時被面畫在腿前，轉身躺好才蓋到胸前。上床不再使用站姿淡出替代。醒來增加 `uncovering`，將被面推回床尾後用完整坐姿起身，再反向下床。

`src/camper-quilt.js` 定義獨立布面輪廓、抓握點、覆蓋量、呼吸與層級。`drawQuilt` 取同張背景床尾的毛料作紋理，在單獨的小 Canvas 中繪製移動布面；背景、床單和人物不做梯形拉伸。`quiltPose` 相鄰動作連續銜接，睡眠時頭部與被面使用同一個呼吸位移，取消動作回到穩定的折好／蓋好狀態。正常推進明早的補給只結算一次；主線守夜中允許床上歇息，不額外推進日程或略過戰鬥。

床的繪製長度約為圖片高度 0.215，原角色最大高度調為 0.19，再乘深度縮放；床上胸像由此高度乘 0.55 推導。上床全身角色與地面同尺度，保留原角色寬高比，不單獨拉長腿、軀幹或頭。

`src/garden-growth.js` 共用四盆的五階段：空盆、種籽、發芽、長大、結果。背景基底 `gardenBase=empty-soil-v1` 已移除預畫成熟作物；每盆的作物分別疊在對應土盆，太陽能架的前景也繪製相同作物，避免被空架前景覆蓋。近景和卡片共用同一個 `gardenStage` 與圖集，不會只有介面改變、房車仍一直有成熟菜。

新播種記錄 `{day, minute, crop:'carrot'}`，30 分發芽、180 分長大，日數超過播種日即結果；舊 `{day}` 記錄保持原隔日成熟規則。`gardenNextStageMinutes` 的照料會使用原 `advanceSurvivalTime`，正常扣除飽食／水分，不假造階段，也不因真實離線時間自動成長。只有結果能收成且只能領一次，收成清空該盆。

原廠已畫滿作物的舊房車首次升級會備份 `garden-base-migration.json`；自訂圖片、動作及作物圖不覆蓋。來源保留原 PNG 和 WebP；手機版同尺寸 WebP 用於控制可攜 HTML 大小。
