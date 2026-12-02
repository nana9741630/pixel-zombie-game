import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createGameCore,initializeCoreState,settleStamina,spendStamina,recoverStamina,recordCoreNight,CORE_RULES} from '../core/game.js';
import {createSaveStore} from '../core/save.js';
import {createHooks,validateModule} from '../core/hooks.js';
import {MOD_template} from '../mods/_template.js';
import {legacyCoreModule,legacyCoreObservation} from '../src/unified-core.js';
import {initializeSurvival,performScavenge,scavengeQuote,advanceSurvivalTime,restSurvival,consumeTravelSupplies} from '../src/survival.js';
import {initializeInventory,createInventoryService} from '../src/inventory.js';
import {scavengePanel} from '../src/survival-ui.js';
import {sowGardenPlot} from '../src/garden-growth.js';
import {initializeRebirth,dispatchRebirth,prepareRebirthNight,startRebirthDefense,stepRebirthDefense,settleRebirthDefense,claimRebirthMorning,drawRebirthCard} from '../src/rebirth.js';
import {rebirthTradeQuote,tradeRebirthItem,rebirthBuildingQuote,buildRebirthFacility} from '../src/rebirth-economy.js';
const catalog=JSON.parse(readFileSync(new URL('../content/items.json',import.meta.url))),copy=v=>JSON.parse(JSON.stringify(v));
const memory=()=>{const data=new Map();return {getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v),data};};
const moduleOf=hooks=>({data:{},state:()=>({}),screen:()=>{},hooks});
function fixture({energy=50,day=3,minute=480,extra={},hooks={}}={}){
 let time=1_000_000;const state={day,hp:100,energy,gold:500,wood:20,food:2,carrots:10,plots:[null,null,null,null],vehicleFuel:50,npcProgress:{npc_01:{affection:98,talkDay:day}},...extra};
 initializeSurvival(state);state.survival.minute=minute;initializeInventory(state,catalog);initializeRebirth(state);
 const storage=memory(),store=createSaveStore({storage,key:'afterlight-v1'}),core=createGameCore({state,store,now:()=>time,observeState:legacyCoreObservation,modules:[['legacyLife',legacyCoreModule],['probe',moduleOf(hooks)]]}),inventory=createInventoryService(state,catalog);core.start();
 return {state,core,inventory,store,storage,now:()=>time,advance:n=>time+=n};
}
test('legacy energy and unknown save fields migrate without altering relationship progress',()=>{
 const state={day:8,energy:37,npcProgress:{a:{affection:80,dating:'dating',residence:'living'}},custom:{keep:true}},before=copy(state.npcProgress);initializeCoreState(state,9000);assert.equal(state.stamina,37);assert.equal(state.staminaAt,9000);state.energy=22;assert.equal(state.stamina,22);state.stamina=31;assert.equal(state.energy,31);assert.deepEqual(state.npcProgress,before);assert(state.custom.keep);assert.equal(JSON.parse(JSON.stringify(state)).energy,31);
});
test('offline stamina grants whole three-minute segments and retains the fractional remainder on reload',()=>{
 const f=fixture();f.advance(2*180000+17000);assert.equal(f.core.tick(),2);assert.equal(f.state.stamina,52);assert.equal(f.state.staminaAt,1_360_000);f.core.save();const raw=f.store.read();initializeCoreState(raw,f.now());assert.equal(raw.stamina,52);assert.equal(raw.staminaAt,1_360_000);settleStamina(raw,f.now()+163000);assert.equal(raw.stamina,53);assert.equal(raw.staminaAt,1_540_000);
});
test('spending and partial recovery do not reset the existing fractional regeneration clock',()=>{
 const f=fixture();f.advance(90000);assert(spendStamina(f.state,5,f.now()));assert.equal(f.state.staminaAt,1_000_000);recoverStamina(f.state,20,f.now());assert.equal(f.state.stamina,65);assert.equal(f.state.staminaAt,1_000_000);f.advance(90000);assert.equal(f.core.tick(),1);assert.equal(f.state.stamina,66);
});
test('a full bar discards excess and fractional offline time instead of banking it for the next spend',()=>{
 const f=fixture({energy:99});f.advance(10*180000+90000);f.core.tick();assert.equal(f.state.stamina,100);assert.equal(f.state.staminaAt,f.now());assert(spendStamina(f.state,5,f.now()));f.advance(179999);assert.equal(f.core.tick(),0);f.advance(1);assert.equal(f.core.tick(),1);assert.equal(f.state.stamina,96);
});
test('invalid expenses and clock rollback never create stamina',()=>{
 const f=fixture({energy:3}),before=copy(f.state);for(const cost of [-1,NaN,Infinity,5])assert.equal(spendStamina(f.state,cost,f.now()),false);assert.equal(settleStamina(f.state,f.now()-1000),0);assert.deepEqual(copy(f.state),before);
});
test('independent cores do not share clocks or stamina',()=>{
 const a=fixture({energy:10}),b=fixture({energy:80});a.advance(180000);a.core.tick();assert.equal(a.state.stamina,11);assert.equal(b.state.stamina,80);
});
test('single-key save storage keeps the original legacy JSON backup and all unknown fields',()=>{
 const storage=memory(),old={day:9,energy:23,custom:{story:'keep'},npcProgress:{npc_01:{affection:95}}},raw=JSON.stringify(old);storage.setItem('same-key',raw);const store=createSaveStore({storage,key:'same-key'}),state=store.read();initializeCoreState(state,1000);assert(store.write(state).ok);assert.equal(storage.getItem('same-key:before-unified-v1'),raw);assert.equal(store.read().custom.story,'keep');state.gold=44;store.write(state);assert.equal(storage.getItem('same-key:before-unified-v1'),raw);assert.equal(storage.data.size,2);
});
test('malformed and future-version saves are not replaced with a fresh game',()=>{
 const storage=memory(),store=createSaveStore({storage,key:'save'});storage.setItem('save','{bad');assert.throws(()=>store.read(),/原始資料/);assert.equal(storage.getItem('save'),'{bad');const future={day:4,core:{version:9}};storage.setItem('save',JSON.stringify(future));assert.throws(()=>initializeCoreState(store.read()),/版本/);assert.deepEqual(JSON.parse(storage.getItem('save')),future);
});
test('storage write failures report failure and leave the previous active save readable',()=>{
 const data=memory();data.setItem('save',JSON.stringify({day:3,core:{version:1}}));let errors=0;const store=createSaveStore({key:'save',storage:{getItem:data.getItem,setItem(){throw Error('quota');}},onError:()=>errors++});assert.equal(store.write({day:4,core:{version:1}}).ok,false);assert.equal(errors,1);assert.equal(JSON.parse(data.getItem('save')).day,3);
});
test('the module contract merges defaults without resetting saved state or sharing nested defaults',()=>{
 assert.equal(validateModule(MOD_template),MOD_template);assert.throws(()=>validateModule({data:{},state:()=>({}),hooks:{}}));const shared={nested:{n:1}},mod={data:{price:2},state:()=>shared,screen:(G,n)=>G.feature.value+n,hooks:{}},a={feature:{value:7}},b={};const ha=createHooks(a),hb=createHooks(b);ha.register('feature',mod);hb.register('feature',mod);a.feature.nested.n=9;assert.equal(b.feature.nested.n,1);assert.equal(ha.screen('feature',3),10);assert.equal(ha.data('feature').price,2);for(const name of ['feature','core','__proto__'])assert.throws(()=>ha.register(name,mod));
});
test('hook dispatch queues nested events in registration order and recovers after an error',()=>{
 const state={},log=[],bus=createHooks(state);bus.register('a',moduleOf({onItem(){log.push('a:item');bus.emit('onBond','npc',1);},onBond(){log.push('a:bond');}}));bus.register('b',moduleOf({onItem(){log.push('b:item');},onBond(){log.push('b:bond');}}));bus.emit('onItem','wood',1);assert.deepEqual(log,['a:item','b:item','a:bond','b:bond']);assert.throws(()=>bus.emit('unknown'));
});
test('day end and day start run once in order and a reloaded day does not replay its start hook',()=>{
 const log=[],f=fixture({hooks:{onDayStart:G=>log.push('start:'+G.day),onDayEnd:G=>log.push('end:'+G.day)}});const result=f.core.endDay({reason:'sleep',token:'sleep:3',expectedDay:3,recovery:30});assert(result.ok);assert.deepEqual(log,['start:3','end:3','start:4']);const before=copy(f.state);assert.equal(f.core.endDay({reason:'sleep',token:'sleep:3',expectedDay:3}).ok,false);assert.deepEqual(copy(f.state),before);const loaded=f.store.read();let starts=0;createGameCore({state:loaded,now:f.now,modules:[['probe',moduleOf({onDayStart:()=>starts++})]]}).start();assert.equal(starts,0);
});
test('a failed day-end hook rolls back day, rewards and stamina while retaining compatibility accessors',()=>{
 const f=fixture({hooks:{onDayEnd:G=>{G.gold+=100;G.inventory.backpack.items.wood=999;throw Error('failed');}}}),before=copy(f.state);assert.throws(()=>f.core.endDay({reason:'sleep',recovery:30}),/failed/);assert.deepEqual(copy(f.state),before);f.state.energy=12;assert.equal(f.state.stamina,12);
});
test('night outcomes emit once for each actual battle result without spending stamina',()=>{
 const log=[],f=fixture({hooks:{onNight:(_G,r)=>log.push(r.status)}});assert(recordCoreNight(f.state,{id:'a',status:'won'}));assert(!recordCoreNight(f.state,{id:'a',status:'won'}));assert(recordCoreNight(f.state,{id:'b',status:'lost'}));assert.deepEqual(log,['won','lost']);assert.equal(f.state.stamina,50);
});
test('item and bond hooks report committed net changes, including overflow and actual capped affection',()=>{
 const log=[],f=fixture({hooks:{onItem:(_G,id,d)=>log.push(['item',id,d]),onBond:(_G,id,d)=>log.push(['bond',id,d])}});f.core.act(()=>f.inventory.receive('wood',3));assert.deepEqual(log,[['item','wood',3]]);f.core.act(()=>f.inventory.transfer('wood',1,'backpack','warehouse'));assert.equal(log.length,1);f.core.act(G=>{G.npcProgress.npc_01.affection=100;return {ok:true};});assert.deepEqual(log.at(-1),['bond','npc_01',2]);f.core.save();assert.equal(log.length,2);
});
test('a rejected transaction does not publish inventory or bond events',()=>{
 const log=[],f=fixture({hooks:{onItem:()=>log.push('item'),onBond:()=>log.push('bond')}}),before=copy(f.state);f.core.act(G=>{G.inventory.backpack.items.wood+=10;G.npcProgress.npc_01.affection=100;return {ok:false};});assert.deepEqual(copy(f.state),before);assert.deepEqual(log,[]);
});
test('every site costs five stamina after success and a stale token cannot charge twice',()=>{
 for(const id of ['woods','roadside','store']){const f=fixture(),q=scavengeQuote(f.state,id),r=performScavenge(f.state,catalog,id,q.token);assert(r.ok);assert.equal(f.state.stamina,45);assert.equal(q.site.energy,5);const before=copy(f.state);assert(!performScavenge(f.state,catalog,id,q.token).ok);assert.deepEqual(copy(f.state),before);}
});
test('missing loot definitions roll back the entire unified scavenge without losing stamina or time',()=>{
 const f=fixture(),bad={...catalog,items:catalog.items.filter(i=>i.id!=='wood')},before=copy(f.state);assert(!performScavenge(f.state,bad,'woods',scavengeQuote(f.state,'woods').token).ok);assert.deepEqual(copy(f.state),before);
});
test('unified scavenging has no daily cap and uses the same five-point cost when dispatching a team',()=>{
 const f=fixture({energy:40});for(let i=0;i<3;i++)assert(performScavenge(f.state,catalog,'roadside',scavengeQuote(f.state,'roadside').token).ok);assert.equal(f.state.stamina,25);assert.equal(scavengeQuote(f.state,'roadside').remaining,Infinity);const c=f.state.rebirth;c.active=true;c.chapter={step:'done'};c.daily.read=true;c.owned={police:{level:1,shards:0},chef:{level:1,shards:0},engineer:{level:1,shards:0}};for(let i=0;i<3;i++)assert(dispatchRebirth(f.state,catalog,'roadside','police',scavengeQuote(f.state,'roadside').token).ok);assert.equal(f.state.stamina,10);assert.equal(c.daily.actions,0);assert.equal(f.state.rebirth.daily.actions,3);
});
test('planting, cooking ingredients, trade, recruitment and construction work at zero stamina',()=>{
 const f=fixture({energy:0});const encounter=scavengePanel(f.state,f.inventory).match(/<button data-do="go"[^>]*>.*?<\/button>/)[0];assert(!encounter.includes('disabled'));assert(encounter.includes('ϟ 0'));assert(sowGardenPlot(f.state,0).ok);assert(f.inventory.consumeRecipe('vegetable_soup').ok);const c=f.state.rebirth;c.active=true;c.chapter={step:'done'};c.owned.police={level:1,shards:0};const q=rebirthTradeQuote(f.state,catalog,'canned_food','buy');assert(tradeRebirthItem(f.state,catalog,'canned_food','buy',q.token).ok);assert(drawRebirthCard(f.state,c.draws).ok);const build=rebirthBuildingQuote(f.state,'farm');assert(buildRebirthFacility(f.state,'farm',build.token).ok);assert.equal(f.state.stamina,0);
});
test('hot soup restores twenty stamina and the compatibility energy field stays in sync',()=>{
 const f=fixture({energy:50});f.state.hp=100;const n=f.inventory.count('vegetable_soup');const r=f.inventory.useAccessible('vegetable_soup');assert(r.ok);assert.equal(r.changes.energy,20);assert.equal(f.state.stamina,70);assert.equal(f.state.energy,70);assert.equal(f.inventory.count('vegetable_soup'),n-1);
});
test('ordinary actions do not roll over the day; sleep gives thirty stamina and runs one daily settlement',()=>{
 const log=[],f=fixture({energy:10,minute:1430,hooks:{onDayEnd:G=>log.push(G.day)}});advanceSurvivalTime(f.state,90);assert.equal(f.state.day,3);assert.equal(f.state.survival.minute,1439);assert.equal(f.state.survival.satiety,100);assert.deepEqual(log,[]);const r=restSurvival(f.state);assert(r.ok);assert.equal(f.state.day,4);assert.equal(f.state.survival.minute,480);assert.equal(f.state.stamina,40);assert.equal(f.state.survival.satiety,99);assert.equal(f.state.survival.hydration,99);assert.deepEqual(log,[3]);
});
test('driving keeps arrival-only fuel charging and never consumes stamina',()=>{
 const f=fixture();assert(consumeTravelSupplies(f.state,560).ok);assert.equal(f.state.vehicleFuel,48);assert.equal(f.state.stamina,50);
});
test('adopting the core mid-campaign preserves progress and aligns with the single world date',()=>{
 const f=fixture({day:8});const c=f.state.rebirth;c.active=true;c.day=3;c.daily.actions=1;c.daily.read=true;f.core.save();const loaded=f.store.read(),next=createGameCore({state:loaded,now:f.now,modules:[['legacyLife',legacyCoreModule]]});next.start();assert.equal(loaded.rebirth.day,8);assert.deepEqual(loaded.rebirth.previousClock,{worldDay:8,campaignDay:3});assert.equal(loaded.rebirth.daily.actions,1);next.endDay({reason:'debug'});assert.equal(loaded.day,9);assert.equal(loaded.rebirth.day,9);assert.equal(loaded.rebirth.daily.actions,0);
});
test('a complete night retains its rewards and one morning settlement, without duplicate hooks or stamina charges',()=>{
 const events=[],f=fixture({energy:0,hooks:{onNight:(_G,r)=>events.push('night:'+r.status),onDayEnd:()=>events.push('end'),onDayStart:()=>events.push('start')}}),c=f.state.rebirth;c.active=true;c.dog='ghost';c.day=3;c.chapter={step:'done'};c.owned={police:{level:5,shards:0},chef:{level:5,shards:0},engineer:{level:5,shards:0}};c.formation=['police','chef','engineer'];c.buildings={farm:2,wall:3,work:3};c.daily={worldDay:3,read:true,actions:1,reviewed:true,prepared:false,won:false};events.length=0;assert(prepareRebirthNight(f.state).ok);assert(startRebirthDefense(f.state).ok);for(let i=0;i<500&&c.battle.status==='running';i++)stepRebirthDefense(f.state,.25);assert.equal(c.battle.status,'won');assert.equal(f.state.stamina,0);const token=c.battle.id;assert(settleRebirthDefense(f.state,token).ok);assert(!settleRebirthDefense(f.state,token).ok);const gold=f.state.gold,wood=f.inventory.count('wood');assert(claimRebirthMorning(f.state,catalog,token).ok);assert.equal(f.state.day,4);assert.equal(f.state.rebirth.day,4);assert.equal(f.state.gold,gold+20+16);assert.equal(f.inventory.count('wood'),wood+6);assert.equal(f.state.rebirth.wish,1);assert.equal(f.state.stamina,30);assert.deepEqual(events,['night:won','end','start']);const before=copy(f.state);assert(!claimRebirthMorning(f.state,catalog,token).ok);assert.deepEqual(copy(f.state),before);
});

test('a throwing night hook restores its state changes and allows a clean retry',()=>{
 let fail=true;const f=fixture({hooks:{onNight:G=>{G.gold+=10;if(fail)throw Error('night-hook');}}}),before=copy(f.state);assert.throws(()=>recordCoreNight(f.state,{id:'retry',status:'won'}),/night-hook/);assert.deepEqual(copy(f.state),before);fail=false;assert(recordCoreNight(f.state,{id:'retry',status:'won'}));assert.equal(f.state.gold,before.gold+10);assert.equal(f.state.core.nightReceipts.length,1);
});
test('a throwing item hook rolls back a core action and does not poison subsequent observations',()=>{
 let fail=true;const f=fixture({hooks:{onItem:G=>{G.gold+=7;if(fail)throw Error('item-hook');}}}),before=copy(f.state);assert.throws(()=>f.core.act(()=>f.inventory.receive('wood',1)),/item-hook/);assert.deepEqual(copy(f.state),before);fail=false;assert(f.core.act(()=>f.inventory.receive('wood',1)).ok);assert.equal(f.state.gold,before.gold+7);assert.equal(f.inventory.count('wood'),21);
});
test('a failed initial day-start hook does not mark that day as already started',()=>{
 let fail=true;const state={day:1,energy:50},core=createGameCore({state,now:()=>1000,modules:[['probe',moduleOf({onDayStart:G=>{G.flag=true;if(fail)throw Error('start-hook');}})]]});assert.throws(()=>core.start(),/start-hook/);assert.equal(state.core.startedDay,null);assert.equal(state.flag,undefined);fail=false;core.start();assert.equal(state.core.startedDay,1);assert.equal(state.flag,true);
});
test('a lifecycle hook cannot recursively settle the same day through another end-day action',()=>{
 let core,nested;const f=fixture({hooks:{onDayEnd:()=>{nested=core.endDay({reason:'debug',token:'nested'});}}});core=f.core;assert(core.endDay({reason:'sleep',token:'outer'}).ok);assert.equal(nested.ok,false);assert.equal(f.state.day,4);assert.deepEqual(f.state.core.dayReceipts,['outer']);
});
