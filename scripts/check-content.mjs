import {readFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import * as items from '../content/items.js';
import * as cards from '../content/cards.js';
import * as zombies from '../content/zombies.js';
import * as furniture from '../content/furniture.js';
import * as recipes from '../content/recipes.js';
import * as quests from '../content/quests.js';
import * as events from '../content/events.js';
import * as sites from '../content/sites.js';
import {validateItems} from '../src/inventory.js';
export const CONTENT_TABLES=Object.freeze({items,cards,zombies,furniture,recipes,quests,events,sites});
const array=of=>({array:of}),map=of=>({map:of});
const fields=(names,type)=>Object.fromEntries(names.split(' ').map(name=>[name,type]));
const numbers=names=>fields(names,'number'),strings=names=>fields(names,'string');
const point=array('number'),drop=array('scalar');
const requirement={kind:'string',goal:'number','label?':'string','target?':'string','baseline?':'number','source?':'string'};
const schemas={
 items:{
  ITEM_CATALOG:{version:'number',capacities:numbers('backpack warehouse'),starterKit:{id:'string',items:array({id:'string',quantity:'number'})},items:array({...strings('id name category glyph description'),stackLimit:'number','iconFrame?':'number','effects?':map('number'),'attack?':'number'})},
  PLAYER_START_RESOURCES:numbers('gold wood hp energy food carrots'),ITEM_CATEGORIES:map('string'),LEGACY_ITEM_IDS:map('string'),CORE_RULES:numbers('maxStamina staminaInterval dispatchCost sleepRecovery soupRecovery'),
  SURVIVAL_RULES:numbers('startMinute satietyPerHour hydrationPerHour restRate cookMinutes cookEnergy'),REBIRTH_MARKET:array({id:'string',base:'number'}),LEGACY_LIFE_RULES:numbers('farmIncome dailySatiety dailyHydration ghostWishMax ghostWishGain')
 },
 cards:{REBIRTH_CARDS:array({...strings('id name role rarity symbol'),power:'number','weight?':'number','skill?':'string'}),REBIRTH_CARD_RULES:{
  ...numbers('rescueMinute rescueLevel rescueShards legacyDailyLimit drawCost drawTotal pityAt pityStart pityScale maxLevel levelCost shardsPerUpgrade levelPower skillCooldown splashPower policeSpeed laneSlowDuration laneSlowSpeed laneHeal laneDamage laneRange healInterval healAmount'),commonRarity:'string',main:array('string'),rescueDays:point,splash:array('string'),slow:array('string'),heal:array('string'),passiveHeal:array('string'),rescueLines:map('string'),dispatch:{police:{injuryDivisor:'number'},chef:{energy:'number'},engineer:{item:'string',quantity:'number'}}
 }},
 zombies:{REBIRTH_ENEMIES:map({...strings('name color'),...numbers('hp speed damage')}),REBIRTH_DEFENSE_RULES:{...numbers('lanes base wallPerLevel workPerLevel hp hpDaily hpGrowthMax enemyCount countGrowthMax countDayDivisor countGrowth hordeDay hordeExtra spawnInterval spawnLaneSpacing baseDps firstTravelSeconds travelSeconds finishX jumpAt jumpDistance timeout supportDamage nightMinute settlementMinutes morningWood morningTickets morningGold firstWeekDay'),defaultKind:'string',spawnRules:array({kind:'string',...numbers('day modulus remainder')})},ROAD_ENCOUNTER:{...numbers('hp requiredHp legacyEnergy minutes attack guard guardWeaponDivisor guardDamage attackDamage rescueHp'),startLine:'string',reward:numbers('gold wood carrots')}},
 furniture:{FURNITURE_CATALOG:map({name:'string',...numbers('wood w d h'),color:'string','shopOnly?':'boolean','price?':'number'}),FURNITURE_DIRECTIONS:array({angle:'number',label:'string',icon:'string'}),ROOM_GRID:numbers('width depth actorHeight walkSpeed'),ROOM_FURNITURE:map({...numbers('w d h'),'interaction?':'string'}),CAMPER_STARTERS:array({kind:'string',...numbers('x y'),color:'string'}),REBIRTH_BUILDINGS:array({...strings('id name symbol description'),base:'number'}),REBIRTH_BUILDING_RULES:{maxLevel:'number'}},
 recipes:{INVENTORY_RECIPES:map({name:'string',ingredients:map('number')}),COOKING_STEPS:array({name:'string',...numbers('center speed')}),COOKING_RULES:{...numbers('tolerance slowTolerance perfectScore goodScore perfectBowls normalBowls'),...strings('perfectQuality goodQuality normalQuality product productName productQuantity mealHint')}},
 quests:{QUEST_CATEGORIES:map({label:'string',color:'string'}),QUEST_METRICS:map('string'),TUTORIAL_REWARD:'number',TUTORIAL_TASKS:array({...strings('id title description destination button'),'requiresResidents?':'boolean',progress:array({path:array('string'),operator:'string'})}),QUEST_DEFINITIONS:array({...strings('id category title outline destination'),reward:'number','idFrom?':'string','requiresResidents?':'boolean',requirements:array(requirement)})},
 events:{REBIRTH_CHAPTER_VARIANTS:map(strings('speaker actor scene text')),REBIRTH_PROLOGUE_STEPS:array('string'),REBIRTH_CHAPTER_RULES:numbers('serumCost serumAmount defaultWindow hardWindow pointerSpeed hitMin hitMax stepMax girlCoin'),REBIRTH_PHASES:fields('prologue chapter diary rescue day supplies prepare night report','string'),REBIRTH_EVENTS:array({...numbers('day multiplier'),...strings('title item confidence')}),REBIRTH_MINIGAMES:array({name:'string',status:'string'}),REBIRTH_CHAPTER_LINES:map(strings('speaker actor scene text')),REBIRTH_DIARY_CONTENT:{...numbers('forecastDays eventExtraDays'),night:strings('id confidence firstTitle title detail'),supplies:strings('id confidence oddTitle evenTitle eventTitle eventDetail detail')}},
 sites:{SCAVENGE_SITES:array({...strings('id name icon'),...numbers('minutes energy risk limit'),guaranteed:array(drop),drops:array(drop)}),TRAVEL_PLACES:map({point,area:point,...strings('description label purpose kind')}),TRAVEL_SEARCHES:array({id:'string',point,area:point,...strings('description label purpose kind')}),PAINTED_ROAD_VIAS:map(array(point)),TRAVEL_ROADS:array(array('scalar')),SCAVENGE_RULES:{...numbers('requiredHp injuryMin injuryMax travelDistanceUnit travelMinutes reliefMinutes'),reliefItems:array('string')}}
};
function fail(path,message){throw new Error(path+': '+message);}
function check(value,schema,path){
 if(typeof schema==='string'){
  if(schema==='scalar'){if(typeof value==='string'||typeof value==='number'&&Number.isFinite(value)||Array.isArray(value))return;}
  else if(typeof value===schema&&(schema!=='number'||Number.isFinite(value)))return;
  fail(path,'預期 '+schema+'，收到 '+(value===null?'null':typeof value));
 }
 if(schema.array){if(!Array.isArray(value))fail(path,'必須是陣列');value.forEach((v,i)=>check(v,schema.array,path+'['+i+']'));return;}
 if(!value||typeof value!=='object'||Array.isArray(value))fail(path,'必須是物件');
 if(schema.map){for(const [key,v]of Object.entries(value))check(v,schema.map,path+'.'+key);return;}
 for(const [field,type]of Object.entries(schema)){const optional=field.endsWith('?'),key=optional?field.slice(0,-1):field;if(!Object.hasOwn(value,key)){if(optional)continue;fail(path+'.'+key,'缺少欄位');}check(value[key],type,path+'.'+key);}
}
export function validateContentTables(tables=CONTENT_TABLES){
 for(const [file,schema]of Object.entries(schemas))check(tables[file],schema,'content/'+file+'.js');
 const itemIds=new Set(tables.items.ITEM_CATALOG.items.map(row=>row.id)),cardIds=new Set(tables.cards.REBIRTH_CARDS.map(row=>row.id)),enemyIds=new Set(Object.keys(tables.zombies.REBIRTH_ENEMIES));
 const ref=(set,id,path)=>{if(!set.has(id))fail(path,'找不到參照 '+id);};
 const unique=(rows,path)=>{const seen=new Set();for(const row of rows){if(seen.has(row.id))fail(path,'重複 id '+row.id);seen.add(row.id);}};
 for(const [rows,path]of [[tables.items.ITEM_CATALOG.items,'items.ITEM_CATALOG.items'],[tables.cards.REBIRTH_CARDS,'cards.REBIRTH_CARDS'],[tables.sites.SCAVENGE_SITES,'sites.SCAVENGE_SITES'],[tables.quests.QUEST_DEFINITIONS,'quests.QUEST_DEFINITIONS'],[tables.quests.TUTORIAL_TASKS,'quests.TUTORIAL_TASKS']])unique(rows,path);
 for(const [id,recipe]of Object.entries(tables.recipes.INVENTORY_RECIPES))for(const [item,quantity]of Object.entries(recipe.ingredients)){ref(itemIds,item,'recipes.'+id);if(!Number.isSafeInteger(quantity)||quantity<1)fail('recipes.'+id,'材料數量必須是正整數');}
 for(const row of tables.sites.SCAVENGE_SITES){ref(itemIds,row.icon,'sites.'+row.id+'.icon');for(const [key,length]of [['guaranteed',3],['drops',4]])for(const drop of row[key]){if(drop.length!==length||typeof drop[0]!=='string'||drop.slice(1).some(n=>typeof n!=='number'||!Number.isFinite(n)))fail('sites.'+row.id+'.'+key,'掉落欄位型別或長度不正確');ref(itemIds,drop[0],'sites.'+row.id+'.'+key);}}
 const pointValid=point=>Array.isArray(point)&&point.length===2&&point.every(n=>typeof n==='number'&&Number.isFinite(n));
 for(const road of tables.sites.TRAVEL_ROADS)if(road.length!==3||typeof road[0]!=='string'||typeof road[1]!=='string'||!Array.isArray(road[2])||!road[2].every(pointValid))fail('sites.TRAVEL_ROADS','道路欄位型別或座標不正確');
 for(const path of Object.values(tables.sites.PAINTED_ROAD_VIAS))if(!path.every(pointValid))fail('sites.PAINTED_ROAD_VIAS','道路座標不正確');
 for(const row of tables.cards.REBIRTH_CARDS)if(row.rarity!== '主線'&&!(row.weight>0))fail('cards.'+row.id+'.weight','缺少正數權重');
 for(const id of tables.cards.REBIRTH_CARD_RULES.main)ref(cardIds,id,'cards.main');
 for(const rule of tables.zombies.REBIRTH_DEFENSE_RULES.spawnRules)ref(enemyIds,rule.kind,'zombies.spawnRules');
 ref(enemyIds,tables.zombies.REBIRTH_DEFENSE_RULES.defaultKind,'zombies.defaultKind');
 for(const row of tables.events.REBIRTH_EVENTS)ref(itemIds,row.item,'events.REBIRTH_EVENTS');
 for(const row of tables.items.REBIRTH_MARKET)ref(itemIds,row.id,'items.REBIRTH_MARKET');
 for(const row of tables.quests.QUEST_DEFINITIONS)for(const req of row.requirements){if(req.kind==='metric'&&!Object.hasOwn(tables.quests.QUEST_METRICS,req.target))fail('quests.'+row.id,'未知進度欄位');if(req.kind==='fixed'&&typeof req.source!=='string')fail('quests.'+row.id,'缺少固定進度來源');}
 for(const [id,row]of [...Object.entries(tables.sites.TRAVEL_PLACES),...tables.sites.TRAVEL_SEARCHES.map(row=>[row.id,row])]){if(row.point.length!==2||row.area.length!==4)fail('sites.'+id,'座標必須為二維，範圍必須有四個數值');}
 return true;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 try{validateContentTables();const legacy=JSON.parse(await readFile(new URL('../content/items.json',import.meta.url),'utf8'));validateItems({...items.ITEM_CATALOG,art:legacy.art});console.log('八份 content/*.js：欄位、型別與交叉參照檢查通過。');}
 catch(error){console.error('資料表檢查失敗：'+error.message);process.exitCode=1;}
}
