// Adapted from the user's rebirth_game_architecture.zip. Canonical IDs are shared with the existing game.
export const REBIRTH_MARKET=Object.freeze([{id:'canned_food',base:10},{id:'bandage',base:20},{id:'wood',base:8},{id:'battery',base:15}]);
export const REBIRTH_EVENTS=Object.freeze([{day:3,title:'超市被洗劫',item:'canned_food',multiplier:3,confidence:'高'},{day:5,title:'雨後藥局缺貨',item:'bandage',multiplier:3,confidence:'中'},{day:7,title:'第一次大屍潮',item:'wood',multiplier:2.5,confidence:'低'}]);
export const REBIRTH_BUILDINGS=Object.freeze([{id:'farm',name:'補給菜圃',symbol:'♧',base:60,description:'每次隔日結算，金幣 +8／級'},{id:'wall',name:'防護圍牆',symbol:'▥',base:80,description:'守夜基地上限 +3／級'},{id:'work',name:'機關工坊',symbol:'⚙',base:70,description:'工程師每秒傷害 +1／級'}]);
export const REBIRTH_ENEMIES=Object.freeze({walk:{name:'普通',color:'#a5bc8c',hp:1,speed:1,damage:2},run:{name:'疾跑',color:'#d4ca79',hp:.8,speed:1.55,damage:2},jump:{name:'跳躍',color:'#b59ec8',hp:1.1,speed:1.05,damage:2},gas:{name:'沼氣',color:'#83b9ab',hp:1.2,speed:.85,damage:3},fire:{name:'噴火',color:'#df9d77',hp:1.3,speed:.85,damage:4}});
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
