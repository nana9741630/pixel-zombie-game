// 資料表：新增內容優先改這裡，不用動邏輯
const ITEMS={can:'罐頭',med:'藥品',wood:'木材',bat:'電池'},BASE={can:10,med:20,wood:8,bat:15};
const CARDS={police:{n:'警察',role:'前排',p:6},chef:{n:'廚師',role:'支援',p:2,heal:8},eng:{n:'工程師',role:'範圍',p:5},
 scout:{n:'斥候',role:'輸出',p:4,w:50},nurse:{n:'護士',role:'支援',p:2,heal:5,w:35},kid:{n:'打工少年',role:'前排',p:3.5,w:15}};
const ZOM={walk:{n:'普通',hp:10},run:{n:'跑很快',hp:8},jump:{n:'跳很高',hp:12},gas:{n:'噴沼氣',hp:14,dot:1},fire:{n:'噴火',hp:16,dot:1}};
// 日記事件：d=第幾天 it=受影響物資 m=價格倍率 c=可信度
const EVENTS=[{d:3,t:'超市被洗劫',it:'can',m:3,c:'高'},{d:5,t:'下雨・藥局缺貨',it:'med',m:3,c:'中'},{d:7,t:'第一次大屍潮',it:'wood',m:2.5,c:'低'}];
const SITES={shop:{n:'超市',loot:{can:[2,4],med:[0,1]}},pharm:{n:'藥局',loot:{med:[1,3]}},wood:{n:'林間',loot:{wood:[2,5],bat:[0,1]}}};
const BLD={farm:{n:'農場',c:60,d:'每日 +8 金'},wall:{n:'圍牆',c:80,d:'基地 HP +15'},work:{n:'工坊',c:70,d:'工程師戰力 +1'}};
const MINI={jab:['打針','已完成'],m2048:['2048 合成','待做'],flip:['翻牌子（拼記憶殘頁）','待做'],zuma:['祖瑪（夜間緊急防禦）','待做'],tidy:['整理櫃子/花瓶','待做'],cook:['做菜（研發菜譜）','待做']};
