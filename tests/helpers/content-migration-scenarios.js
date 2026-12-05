import {pathToFileURL} from 'node:url';
import {readFile} from 'node:fs/promises';
const plain=value=>JSON.parse(JSON.stringify(value));
export async function collectContentScenarios(root){
 const load=name=>import(pathToFileURL(root+'/'+name).href);
 const [inventory,survival,rebirth,economy,content,quests,tutorial,cooking,furniture,room,travel,core,chapter,journal]=await Promise.all(['src/inventory.js','src/survival.js','src/rebirth.js','src/rebirth-economy.js','src/rebirth-content.js','src/quests.js','src/tutorial.js','src/cooking-game.js','src/furniture.js','src/room-grid.js','src/travel-map.js','core/game.js','src/rebirth-chapter.js','src/rebirth-journal.js'].map(load));
 const catalog=JSON.parse(await readFile(root+'/content/items.json','utf8')),tables={};
 for(const module of [inventory,survival,rebirth,content,quests,cooking,furniture,room,core])for(const [key,value]of Object.entries(module))if(typeof value!=='function'&&value&&typeof value==='object')tables[key]=plain(value);
 const {art,...itemData}=catalog;tables.ITEM_CATALOG=itemData;
 const fresh=(extra={})=>{const state={day:1,gold:1000,wood:20,food:4,carrots:10,hp:100,energy:50,vehicleFuel:45,plots:[null,null,null,null],npcProgress:{},survival:{version:1,minute:480,satiety:70,hydration:60,seed:42},...extra};survival.initializeSurvival(state);inventory.initializeInventory(state,catalog);rebirth.initializeRebirth(state);return state;};
 const questCases=[];
 for(const hasResidents of [false,true])for(const profile of [{},{visitedScenes:{street:true},totalTalks:3,kills:10,harvests:1,cooked:1,meals:1},{day:7,visitedScenes:{street:true},totalTalks:8,kills:20,cooked:8,meals:4}]){
  const state=fresh(profile);state.survival.scavenges=profile.day?5:0;state.survival.sites={woods:{day:state.day,attempts:2}};quests.initializeQuests(state);state.quests.cooking={carrot_soup:4};state.quests.loopRound=2;state.quests.loopBaseline=1;
  questCases.push({tutorial:tutorial.tutorialTasks(state,hasResidents),tasks:quests.questList(state,catalog,{hasResidents,mode:'all'}),state:plain(state)});
 }
 const diaries=Array.from({length:12},(_,i)=>({day:i+1,diary:rebirth.rebirthDiary({rebirth:{day:i+1}}),prices:content.REBIRTH_MARKET.map(row=>[row.id,economy.rebirthPrice(row.id,i+1)])}));
 const draws=[];for(const pity of [0,9]){const state=fresh();Object.assign(state.rebirth,{active:true,chapter:{step:'done'},tickets:20,pity,owned:{police:{level:1,shards:0}}});const results=[];for(let i=0;i<20;i++)results.push(rebirth.drawRebirthCard(state,state.rebirth.draws));draws.push({results:plain(results),state:plain(state)});}
 const dispatches=[];for(const unified of [false,true])for(const site of survival.SCAVENGE_SITES){const state=fresh();if(unified)core.initializeCoreState(state,9_000_000_000_000);const result=survival.performScavenge(state,catalog,site.id,survival.scavengeQuote(state,site.id).token);dispatches.push({unified,site:site.id,result:plain(result),state:plain(state)});}
 const battles=[];for(const day of [1,3,4,5,7,9])for(const formation of [['police','chef','engineer'],['guard','medic','artisan']]){
  const state=fresh();Object.assign(state.rebirth,{active:true,day,owned:Object.fromEntries(rebirth.REBIRTH_CARDS.map(card=>[card.id,{level:2,shards:0}])),formation:[...formation],buildings:{wall:1,farm:1,work:1},daily:{read:true,actions:1,reviewed:true,prepared:true,won:false}});
  rebirth.startRebirthDefense(state);const spawned=[],seen=new Set();for(let frame=0;frame<500&&state.rebirth.battle.status==='running';frame++){
   rebirth.stepRebirthDefense(state,.25);for(const enemy of state.rebirth.battle.enemies)if(!seen.has(enemy.id)){seen.add(enemy.id);spawned.push({id:enemy.id,kind:enemy.kind,maxHp:enemy.maxHp});}
   if(frame%32===0){rebirth.useRebirthDefenseSkill(state);for(let lane=0;lane<3;lane++)economy.useRebirthLaneSkill(state,lane);}
  }
  if(state.rebirth.battle.status==='won'){rebirth.settleRebirthDefense(state,state.rebirth.battle.id);rebirth.claimRebirthMorning(state,catalog,state.rebirth.battle.id);}battles.push({day,formation,spawned,state:plain(state)});
 }
 const meals=[];for(const unified of [false,true])for(const item of catalog.items.filter(row=>row.effects)){const state=fresh({hp:40,energy:30});if(unified)core.initializeCoreState(state,9_000_000_000_000);const service=inventory.createInventoryService(state,catalog);service.receive(item.id,1);const result=service.useAccessible(item.id);meals.push({unified,id:item.id,result:plain(result),state:plain(state)});}
 const chapterCases=[];
 for(const dog of ['living','ghost'])for(const pick of ['police','chef','engineer'])for(const help of ['help','leave']){
  const state=fresh(),lines=[];chapter.beginRebirthChapter(state);
  const next=choice=>{lines.push(chapter.rebirthChapterScene(state));const result=chapter.advanceRebirthChapter(state,choice);if(!result.ok)throw Error(result.message);};
  next(dog);next('next');next('next');next('next');next('buy');next(pick);
  if(pick==='chef'){next(help);next('next');}
  lines.push(chapter.rebirthChapterScene(state));state.rebirth.chapter.position=.5;chapter.injectRebirthSerum(state);next('next');
  if(pick==='chef')next('next');else{next(help);next('next');}
  // This snapshot isolates the original dialogue/rewards. The new mandatory battle
  // has its own integration tests; satisfy its prerequisite without adding its loot.
  state.chapterCardBattle={status:'won',claimed:true,returned:true};next('next');delete state.chapterCardBattle;
  chapterCases.push({dog,pick,help,lines,entries:journal.rebirthJournalEntries(state),replay:journal.rebirthJournalReplay(state,'prologue'),state:plain(state)});
 }
 const cook={outcomes:[0,54,55,84,85,100].map(score=>cooking.cookingOutcome([score,score,score])),positions:[0,.5,1,3].flatMap(t=>cooking.COOKING_STEPS.map(step=>cooking.cookingPosition(t,step.speed)))};
 const geometry=Object.keys(furniture.FURNITURE_CATALOG).flatMap(type=>[0,90,180,270].map(rotation=>{const item=room.createRoomFurniture(type,'test',1,2,{rotation});return {item,size:room.roomSize(item),cells:room.roomCells(item),rect:furniture.furnitureRect(item)};}));
 const maps=['home','street','farm','outpost','explore'].map(id=>({id,title:id})),stops=travel.travelStops(maps),roads=travel.travelRoads(stops),routes=stops.flatMap(from=>stops.map(to=>({from:from.id,to:to.id,path:travel.travelRoute(stops,from.id,to.id)})));
 return plain({tables,questCases,diaries,draws,dispatches,battles,meals,chapterCases,cook,geometry,map:{stops,roads,routes}});
}
