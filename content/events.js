// Stage 2: existing content moved without changing values or wording.
export const REBIRTH_PHASES=Object.freeze({prologue:'死亡以前',chapter:'第一章・重生與救援',diary:'今日情報',rescue:'教學救援',day:'白天出征',supplies:'招募與補給',prepare:'守夜準備',night:'夜晚守家',report:'戰報與明早'});
export const REBIRTH_EVENTS=Object.freeze([{day:3,title:'超市被洗劫',item:'canned_food',multiplier:3,confidence:'高'},{day:5,title:'雨後藥局缺貨',item:'bandage',multiplier:3,confidence:'中'},{day:7,title:'第一次大屍潮',item:'wood',multiplier:2.5,confidence:'低'}]);
export const REBIRTH_MINIGAMES=Object.freeze([{name:'血清注射',status:'第一章可玩'},{name:'料理火候',status:'房車廚房可玩'},{name:'卡片收納',status:'背包可用'},{name:'2048 合成',status:'待製作'},{name:'記憶翻牌',status:'待製作'},{name:'祖瑪防禦',status:'待製作'}]);
export const REBIRTH_CHAPTER_LINES=Object.freeze({
 alley:{speaker:'序章',actor:'dog',scene:'alley',text:'實驗室的燈剛熄。巷口，一隻狗被感染者追得縮進紙箱，朝你發抖。你只來得及做一個選擇。'},
 bitten:{speaker:'你',actor:'hero',scene:'night',text:'你還是被咬了。倒數 3……2……1……視線變灰，一切轉黑。'},
 waking:{speaker:'你',actor:'hero',scene:'camper',text:'……窗外還是那個早晨。口袋裡多了一本破舊手帳，頁角的筆跡很像你自己。'},
 shop:{speaker:'狗店長',actor:'dog',scene:'shop',text:'架上只剩一支血清。你一眼認出它：「這支，真的有用。」'},
 dossier:{speaker:'死者檔案',actor:'book',scene:'camper',text:'第 1 日傍晚，有三個人會被咬。血清只有一支，先救下誰？其餘隊友仍有後續救援機會。'},
 girl:{speaker:'小女孩',actor:'girl',scene:'alley',text:'小女孩抱著自製的小背包：「我……在找我姐姐。」她不是戰鬥隊員，只是需要幫忙的孩子。'},
 outcome:{speaker:'手帳',actor:'book',scene:'camper',text:'日記角落留著一行潦草字：「別去那間藥局。」……是誰寫的？先把今晚準備好再說。'}
});
export const REBIRTH_DIARY_CONTENT=Object.freeze({
  "forecastDays": 3,
  "eventExtraDays": 1,
  "night": {
    "id": "night",
    "confidence": "高",
    "firstTitle": "入夜有感染者接近",
    "title": "今晚仍需留意防線",
    "detail": "守備所需物資與編隊可在據點管理整理。"
  },
  "supplies": {
    "id": "supplies",
    "confidence": "中",
    "oddTitle": "雜貨店仍可能找到補給",
    "evenTitle": "林間仍有可收集材料",
    "eventTitle": "第 {day} 日 · {title}",
    "eventDetail": "{itemName}價格 ×{multiplier}（{base} → {price} 金幣），第 {day}～{until} 日生效；其他品項不受影響。",
    "detail": "出征前查看剩餘額度與體力。"
  }
});
export const REBIRTH_CHAPTER_VARIANTS={
  "dog_living": {
    "speaker": "小狗店長",
    "actor": "dog",
    "scene": "shop",
    "text": "「汪！我是店長！」牠叼來你的工作證。你望著牠：「奇怪，我們以前……見過嗎？」"
  },
  "girl_other": {
    "speaker": "小女孩",
    "actor": "girl",
    "scene": "alley",
    "text": "她點點頭，一個人走進巷子。你記住了她的樣子。"
  },
  "girl_helped": {
    "speaker": "小女孩",
    "actor": "girl",
    "scene": "alley",
    "text": "她把餅乾分你一半，小聲說：「謝謝。」她似乎知道一條近路。"
  },
  "girl_chef": {
    "speaker": "小女孩",
    "actor": "girl",
    "scene": "alley",
    "text": "你繞了遠路，路邊找到一袋零錢（已收下 30 金幣）。她還在找姐姐。"
  },
  "jab_police": {
    "speaker": "救援 · 鄰居警察",
    "actor": "police",
    "scene": "alley",
    "text": "血清已準備好。看準亮色區域，按下注射。教學可重試；關閉、切到背景都會暫停。"
  },
  "jab_chef": {
    "speaker": "救援 · 廚師",
    "actor": "chef",
    "scene": "alley",
    "text": "血清已準備好。看準亮色區域，按下注射。教學可重試；關閉、切到背景都會暫停。"
  },
  "jab_engineer": {
    "speaker": "救援 · 工程師",
    "actor": "engineer",
    "scene": "alley",
    "text": "血清已準備好。看準亮色區域，按下注射。教學可重試；關閉、切到背景都會暫停。"
  },
  "rescued_police": {
    "speaker": "警察",
    "actor": "police",
    "scene": "alley",
    "text": "「欸，是你啊鄰居。這下欠你一頓飯了。」他又低聲補了一句：「……這次你來得比較快。」"
  },
  "rescued_chef": {
    "speaker": "廚師",
    "actor": "chef",
    "scene": "alley",
    "text": "「……我妹妹呢？」她醒來後，第一眼仍在找人。"
  },
  "rescued_engineer": {
    "speaker": "工程師",
    "actor": "engineer",
    "scene": "alley",
    "text": "「我弟呢？」他勉強撐起身體，指向角落那些孩子塗鴉般的圖紙。"
  },
  "reunion_false": {
    "speaker": "廚師",
    "actor": "chef",
    "scene": "camper",
    "text": "廚師仍四處找妹妹。妹妹的故事還沒有結束，之後仍有重逢與修補信任的機會。"
  },
  "reunion_true": {
    "speaker": "廚師",
    "actor": "chef",
    "scene": "camper",
    "text": "「姐姐！！」小女孩撲了上去。兩個人抱在一起，你終於鬆了一口氣。"
  },
  "dog_ghost": {
    "speaker": "鬼狗店長",
    "actor": "dog",
    "scene": "shop",
    "text": "「……你醒了。這裡是商城，別亂摸。」牠忽然低聲說：「你以前也沒救我——算了，當我沒說。」"
  }
};
export const REBIRTH_CHAPTER_RULES=Object.freeze({
  "serumCost": 60,
  "serumAmount": 1,
  "defaultWindow": 10,
  "hardWindow": 7,
  "pointerSpeed": 0.9,
  "hitMin": 0.38,
  "hitMax": 0.62,
  "stepMax": 0.25,
  "girlCoin": 30
});
export const REBIRTH_PROLOGUE_STEPS=Object.freeze(['alley','bitten','waking','dog']);
