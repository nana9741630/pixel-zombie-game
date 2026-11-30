# 架構說明
純前端、無依賴，用 script 標籤載入（file:// 可直接開）。
- `js/data.js`：資料表（物資、卡牌、喪屍、日記事件、地點、建築、小遊戲清單）。加內容先改這裡。
- `js/story1.js`：第一章劇情與打針小遊戲，用 `show()/say()` 畫面函式；結束呼叫 `sync()` 再進 `hub()`。
- `js/game.js`：狀態 `G`（localStorage 存檔）與系統：price 物價、cpow 戰力、diary、market、dispatch、cards/gacha、base、night 守家、minis 小遊戲清單。
- `css/style.css`：樣式。
每日循環：hub → 日記/買賣/出征(每日2次)/招募升級/建設 → night 結算 → 隔天（農場收入、鬼狗願望+1）。
擴充點：EVENTS 加事件；ZOM 加喪屍並在 night() 的生成條件加規則；CARDS 加 w 即進抽卡池；MINI 對應小遊戲；活捉喪屍、第二章隊友、鬼弟弟研發解謎、血清規則皆為 TODO。
night() 為即時 3 路塔防（canvas）：卡牌自動攻擊，點路線放技能；基地有少量自動防禦。平衡參數在 game.js 的 night()。
