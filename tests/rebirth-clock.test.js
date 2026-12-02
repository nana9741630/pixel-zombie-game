import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createGameCore} from '../core/game.js';
import {GAME_MODULES} from '../mods/registry.js';
import {initializeRebirth} from '../mods/state.js';
import {rebirthDiary} from '../mods/diary.js';
import {rebirthTradeQuote,rebirthPrice,MOD_market} from '../mods/market.js';
import {prepareRebirthNight,startRebirthDefense,stepRebirthDefense} from '../mods/night.js';
import {initializeSurvival,restSurvival} from '../src/survival.js';
import {initializeInventory} from '../src/inventory.js';
import {legacyCoreObservation} from '../src/unified-core.js';
const catalog=JSON.parse(readFileSync(new URL('../content/items.json',import.meta.url))),copy=value=>JSON.parse(JSON.stringify(value));
function oldState(day=4,campaignDay=2){const G={day,gold:8383,wood:108,food:5,carrots:6,hp:80,energy:85,vehicleFuel:27,npcProgress:{npc_01:{affection:82,dating:'dating'}},survival:{version:1,minute:675,satiety:60,hydration:50,seed:42}};initializeSurvival(G);initializeInventory(G,catalog);const c=initializeRebirth(G);Object.assign(c,{active:true,dog:'living',day:campaignDay,chapter:{step:'done'},owned:{police:{level:2,shards:1},chef:{level:1,shards:0},engineer:{level:1,shards:0}},formation:['police','chef','engineer'],daily:{worldDay:day,read:true,actions:3,reviewed:true,prepared:false,won:false}});G.legacyLife={campaignOffset:day-campaignDay};G.night={version:1,campaignOffset:day-campaignDay,lastResult:null};return G;}
const attach=G=>{const core=createGameCore({state:G,now:()=>9_000_000_000_000,observeState:legacyCoreObservation,modules:GAME_MODULES});core.start();return core;};
test('old fourth-day save aligns its second campaign day without resetting progress or awarding anything',()=>{
 const G=oldState(),before=copy(G);attach(G);assert.equal(G.day,4);assert.equal(G.rebirth.day,4);assert.deepEqual(G.rebirth.previousClock,{worldDay:4,campaignDay:2});for(const key of ['gold','wood','food','carrots','vehicleFuel','npcProgress'])assert.deepEqual(G[key],before[key]);assert.equal(G.stamina,85);assert.deepEqual(G.rebirth.daily,before.rebirth.daily);assert.deepEqual(G.rebirth.owned,before.rebirth.owned);assert.equal(G.rebirth.attempt,before.rebirth.attempt);
 const backup=copy(G.rebirth.previousClock),saved=copy(G);attach(saved);assert.equal(saved.rebirth.day,4);assert.deepEqual(saved.rebirth.previousClock,backup);assert.equal(saved.gold,8383);
});
test('third and fourth world days triple only canned food and label its base price',()=>{
 for(const day of [3,4]){const G=oldState(day,2);attach(G);for(const [id,expected]of [['canned_food',30],['bandage',20],['wood',8],['battery',15]])assert.equal(rebirthTradeQuote(G,catalog,id,'buy').price,expected);assert(MOD_market.screen(G,{catalog}).includes('事件 ×3（原價 10）'));const note=rebirthDiary(G).find(row=>row.id==='supplies');assert(note.title.includes('超市被洗劫'));assert(note.detail.includes('罐頭食品'));assert(note.detail.includes('10 → 30'));assert(note.detail.includes('第 3～4 日'));assert(note.detail.includes('其他品項不受影響'));}
});
test('debug day advances keep diary, market and defense dates synchronized through both events',()=>{
 const G=oldState(2,2),core=attach(G);for(const [day,can,bandage]of [[3,30,20],[4,30,20],[5,10,60],[6,10,60],[7,10,20]]){assert(core.endDay({reason:'debug'}).ok);assert.equal(G.day,day);assert.equal(G.rebirth.day,day);assert.equal(rebirthTradeQuote(G,catalog,'canned_food','buy').price,can);assert.equal(rebirthTradeQuote(G,catalog,'bandage','buy').price,bandage);assert.equal(G.rebirth.daily.worldDay,day);}assert.equal(rebirthPrice('wood',7),20);
});
test('a new third-day defense uses the third-day ID and running zombie schedule',()=>{
 const G=oldState(3,2);attach(G);assert(prepareRebirthNight(G).ok);assert(startRebirthDefense(G).ok);assert.equal(G.rebirth.battle.day,3);assert(G.rebirth.battle.id.startsWith('3:'));const kinds=new Set();for(let i=0;i<14;i++){stepRebirthDefense(G,.25);for(const e of G.rebirth.battle.enemies)kinds.add(e.kind);}assert(kinds.has('run'));
});
test('an in-progress old second-day battle keeps its enemies, ID and difficulty during date correction',()=>{
 const G=oldState(4,2);prepareRebirthNight(G);startRebirthDefense(G);for(let i=0;i<12;i++)stepRebirthDefense(G,.25);const baseline=copy(G),before=copy(G.rebirth.battle);attach(G);const migrated=copy(G.rebirth.battle);delete migrated.day;assert.deepEqual(migrated,before);assert.equal(G.rebirth.day,4);assert.equal(G.rebirth.battle.day,2);stepRebirthDefense(G,.25);stepRebirthDefense(baseline,.25);const after=copy(G.rebirth.battle);delete after.day;assert.deepEqual(after,baseline.rebirth.battle);
});
test('overnight settlement uses the next world date and does not duplicate farm income or wishes on reload',()=>{
 const G=oldState(4,2);G.rebirth.dog='ghost';G.rebirth.buildings.farm=2;const core=attach(G);assert(core.endDay({reason:'sleep',recovery:30}).ok);assert.equal(G.day,5);assert.equal(G.rebirth.day,5);assert.equal(G.gold,8399);assert.equal(G.rebirth.wish,1);const saved=copy(G);attach(saved);assert.equal(saved.gold,8399);assert.equal(saved.rebirth.wish,1);assert.equal(saved.rebirth.day,5);
});
test('a full sleep before the prologue keeps the inactive campaign date synchronized too',()=>{
 const G=oldState(2,1);G.rebirth.active=false;attach(G);assert(restSurvival(G).ok);assert.equal(G.day,3);assert.equal(G.rebirth.day,3);
});
test('viewing notes stays read-only and uses the world date even before save normalization',()=>{
 const G=oldState(4,2);G.core={version:1};const before=copy(G),note=rebirthDiary(G).find(row=>row.id==='supplies');assert(note.title.includes('超市被洗劫'));assert(note.detail.includes('第 3～4 日'));assert.deepEqual(copy(G),before);
});
