// Stage 2: existing content moved without changing values or wording.
export const FURNITURE_CATALOG={
 kitchen:{name:'車內廚房',wood:20,w:26,d:18,h:12,color:'#aa8961'},wardrobe:{name:'車用衣櫃',wood:18,w:18,d:18,h:18,color:'#aa8961'},
 bench:{name:'收納長椅',wood:8,w:26,d:10,h:8,color:'#ac8861'},
 table:{name:'折疊餐桌',wood:12,w:26,d:18,h:8,color:'#ba936b'},
 chair:{name:'露營折疊椅',wood:5,w:12,d:12,h:10,color:'#9b7756'},
 large_bed:{name:'同居加大床',wood:0,shopOnly:true,price:120,w:34,d:28,h:6,color:'#a38a9c'},
 bed:{name:'房車單人床',wood:16,w:24,d:28,h:6,color:'#8eaa98'},
 shelf:{name:'車用收納櫃',wood:14,w:26,d:10,h:15,color:'#a98961'},
 rug:{name:'編織地毯',wood:4,w:30,d:22,h:0,color:'#b88f79'},
 planter:{name:'盆栽',wood:6,w:11,d:11,h:6,color:'#b37f62'}
};
export const FURNITURE_DIRECTIONS=[{angle:180,label:'上',icon:'↑'},{angle:90,label:'左',icon:'←'},{angle:0,label:'下',icon:'↓'},{angle:270,label:'右',icon:'→'}];
export const ROOM_FURNITURE={
 bed:{w:2,d:4,h:.65,interaction:'rest'},large_bed:{w:3,d:4,h:.65,interaction:'rest'},
 table:{w:2,d:2,h:.9,interaction:'table'},bench:{w:2,d:1,h:1,interaction:'chair'},
 chair:{w:1,d:1,h:1,interaction:'chair'},shelf:{w:2,d:1,h:1.6,interaction:'wardrobe'},
 rug:{w:3,d:4,h:.015},planter:{w:1,d:1,h:.7},
 kitchen:{w:2,d:2,h:1.15,interaction:'cook'},wardrobe:{w:1,d:2,h:1.8,interaction:'wardrobe'}
};
export const ROOM_GRID=Object.freeze({width:6,depth:15,actorHeight:1.7,walkSpeed:2.4});
export const REBIRTH_BUILDINGS=Object.freeze([{id:'farm',name:'補給菜圃',symbol:'♧',base:60,description:'每次隔日結算，金幣 +8／級'},{id:'wall',name:'防護圍牆',symbol:'▥',base:80,description:'守夜基地上限 +3／級'},{id:'work',name:'機關工坊',symbol:'⚙',base:70,description:'工程師每秒傷害 +1／級'}]);
export const CAMPER_STARTERS=[{kind:'bed',x:23,y:57,color:'#a1b5a5'},{kind:'bench',x:26,y:83,color:'#a38270'}];
export const REBIRTH_BUILDING_RULES=Object.freeze({
  "maxLevel": 3
});
