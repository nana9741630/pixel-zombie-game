// Stage 2: existing content moved without changing values or wording.
export const SCAVENGE_SITES=Object.freeze([
 {id:'roadside',name:'公路廢車',icon:'scrap_metal',minutes:45,energy:12,risk:.1,limit:2,guaranteed:[['scrap_metal',1,3],['wood',2,5]],drops:[['drinking_water',.75,1,2],['fuel_canister',.25,1,1],['cloth',.55,1,2]]},
 {id:'store',name:'廢棄雜貨店',icon:'canned_food',minutes:60,energy:18,risk:.2,limit:2,guaranteed:[['drinking_water',1,2],['carrot',2,4]],drops:[['canned_food',.7,1,2],['cloth',.45,1,2],['bandage',.3,1,1]]},
 {id:'woods',name:'林間補給點',icon:'herbs',minutes:90,energy:24,risk:.3,limit:2,guaranteed:[['wood',3,7],['herbs',1,3]],drops:[['carrot',.75,1,3],['drinking_water',.6,1,2],['first_aid_kit',.2,1,1]]}
]);
export const TRAVEL_PLACES={home:{point:[320,830],area:[40,600,410,310],description:'林邊停著房車，營火旁搭著帳篷。',label:'停靠營地',purpose:'房車・倉庫・休息',kind:'camp'},street:{point:[500,830],area:[510,565,575,430],description:'木屋圍著石板廣場，巷道通往各家門口。',label:'松林村',purpose:'居民・商店・劇情',kind:'town'},farm:{point:[760,510],area:[450,10,680,480],description:'紅色穀倉前，一畦畦蔬菜種在木柵欄裡。',label:'村東菜園',purpose:'種植・收成',kind:'farm'},outpost:{point:[1080,900],area:[1120,550,450,500],description:'兩座木屋和房車，共用一個有圍籬的院子。',label:'居民據點',purpose:'探訪・關係互動',kind:'outpost'},explore:{point:[1260,1440],area:[1120,1180,450,260],description:'龜裂的南行公路延伸過舊木路牌。',label:'村外公路',purpose:'探索・感染者戰鬥',kind:'road'}};
export const TRAVEL_SEARCHES=[{id:'woods',point:[300,400],area:[80,110,360,330],description:'松林裡的小木屋前，堆著剛鋸下的原木。',label:'林間補給點',purpose:'木材・草藥',kind:'search'},{id:'store',point:[1200,500],area:[1140,150,400,320],description:'褪色遮雨棚下的老雜貨店，門前散放木箱。',label:'廢棄雜貨店',purpose:'飲水・食材・藥品',kind:'search'},{id:'roadside',point:[780,1440],area:[410,1130,420,300],description:'鏽蝕廢車停在鐵絲網與半塌棚屋旁。',label:'公路廢車',purpose:'零件・木材・燃油',kind:'search'}];
export const PAINTED_ROAD_VIAS={"home|street":[[362,914],[444,914]],"street|farm":[[505,628],[556,587],[618,587],[638,567],[730,567],[760,536]],"street|outpost":[[485,852],[495,1016],[505,1056],[546,1097],[1005,1097],[1067,1046],[1067,914]],"street|search:store":[[505,628],[556,587],[801,587],[822,567],[1107,567],[1169,505]],"home|search:roadside":[[362,914],[281,975],[270,1107],[291,1169],[322,1199],[322,1250],[352,1281],[352,1342],[373,1373],[434,1424],[740,1424],[760,1444]],"search:roadside|explore":[[832,1424],[1250,1424]],"street|search:woods":[[475,791],[475,638],[311,464]],"outpost|explore":[[1067,914],[1067,1046],[1016,1097],[546,1097],[505,1056],[495,985],[454,944],[342,934],[281,975],[270,1107],[322,1189],[322,1250],[352,1281],[352,1342],[434,1424],[1250,1424]]};
export const TRAVEL_ROADS=[['home','street',[]],['street','farm',[[500,650],[650,570],[760,570]]],['street','outpost',[[500,1090],[1080,1090]]],['street','search:store',[[500,650],[650,570],[950,570],[1050,650]]],['home','search:roadside',[[255,830],[270,1080],[420,1340],[520,1440]]],['search:roadside','explore',[[980,1440]]],['street','search:woods',[[500,650],[450,560]]],['outpost','explore',[[1080,1080],[1320,1080],[1270,1200],[1190,1440]]]];
export const SCAVENGE_RULES=Object.freeze({
  "requiredHp": 20,
  "injuryMin": 5,
  "injuryMax": 12,
  "travelDistanceUnit": 280,
  "travelMinutes": 15,
  "reliefMinutes": 120,
  "reliefItems": [
    "drinking_water",
    "canned_food"
  ]
});
