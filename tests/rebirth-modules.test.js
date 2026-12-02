import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {mkdtemp,mkdir,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {validateModule} from '../core/hooks.js';
import {createGameCore} from '../core/game.js';
import {GAME_MODULES} from '../mods/registry.js';
import {MOD_diary} from '../mods/diary.js';
import {MOD_market,rebirthTradeQuote,tradeRebirthItem} from '../mods/market.js';
import {MOD_gacha,drawRebirthCard,upgradeRebirthCard} from '../mods/gacha.js';
import {MOD_night,prepareRebirthNight,startRebirthDefense,stepRebirthDefense,useRebirthDefenseSkill,useRebirthLaneSkill,settleRebirthDefense,claimRebirthMorning} from '../mods/night.js';
import {MOD_build,rebirthBuildingQuote,buildRebirthFacility} from '../mods/build.js';
import {initializeRebirth} from '../mods/state.js';
import {legacyCoreModule,legacyCoreObservation} from '../src/unified-core.js';
import {initializeSurvival} from '../src/survival.js';
import {initializeInventory,createInventoryService} from '../src/inventory.js';
import {registeredModuleFiles} from '../scripts/module-files.mjs';
import {compactPlayerCSS,encodeEmbeddedContent,embeddedContentDecoder} from '../scripts/embedded-content.mjs';
const catalog=JSON.parse(readFileSync(new URL('../content/items.json',import.meta.url))),plain=value=>JSON.parse(JSON.stringify(value));
function fixture({hooks={},day=8,campaignDay=3,...extra}={}){
 const state={day,gold:1000,wood:30,food:3,carrots:10,hp:100,energy:50,vehicleFuel:45,plots:[null,null,null,null],npcProgress:{npc_01:{affection:82,dating:'dating'}},survival:{version:1,minute:480,satiety:70,hydration:60,seed:42},...extra};
 initializeSurvival(state);initializeInventory(state,catalog);const c=initializeRebirth(state);Object.assign(c,{active:true,dog:'ghost',day:campaignDay,chapter:{step:'done'},owned:Object.fromEntries(['police','chef','engineer'].map(id=>[id,{level:1,shards:0}])),formation:['police','chef','engineer'],daily:{worldDay:day,read:true,actions:1,reviewed:true,prepared:false,won:false}});
 const core=createGameCore({state,now:()=>9_000_000_000_000,observeState:legacyCoreObservation,modules:[...GAME_MODULES,['audit',{data:{},state:()=>({}),screen(){},hooks}]]});core.start();return {state,core,inventory:createInventoryService(state,catalog)};
}
for(const [name,module]of [['diary',MOD_diary],['market',MOD_market],['gacha',MOD_gacha],['night',MOD_night],['build',MOD_build]])test(name+' implements the contract and supplies its actual screen',()=>{
 assert.equal(validateModule(module),module);const f=fixture();assert.equal(f.state[name].version,1);if(name==='night'){prepareRebirthNight(f.state);startRebirthDefense(f.state);}const html=module.screen(f.state,{catalog});assert.equal(typeof html,'string');assert(html.length>100);assert(!html.includes('undefined'));
});
test('module registry discovers transitive files and an extension needs no changes to core',async()=>{
 const files=registeredModuleFiles();for(const name of ['diary','market','gacha','night','build','state','registry'])assert(files.includes('mods/'+name+'.js'));
 const temp=await mkdtemp(join(tmpdir(),'module-registry-'));try{await mkdir(join(temp,'mods'));await writeFile(join(temp,'mods/registry.js'),"import {MOD_extra} from './extra.js';\n");await writeFile(join(temp,'mods/extra.js'),'export const MOD_extra={};');assert.deepEqual(registeredModuleFiles(temp),['mods/extra.js','mods/registry.js']);}finally{await rm(temp,{recursive:true,force:true});}
 const f=fixture();f.core.hooks.register('extra',{data:{},state:()=>({count:0}),screen:G=>G.extra.count,hooks:{onItem(G){G.extra.count++;}}});f.core.act(()=>f.inventory.receive('wood',1));assert.equal(f.core.hooks.screen('extra'),1);
});
test('buy and sell emit one committed onItem each and never consume stamina',()=>{
 const events=[],f=fixture({hooks:{onItem:(_G,id,delta)=>events.push([id,delta])}});
 const buy=rebirthTradeQuote(f.state,catalog,'canned_food','buy');assert(f.core.act(G=>tradeRebirthItem(G,catalog,'canned_food','buy',buy.token)).ok);assert.deepEqual(events,[['canned_food',1]]);assert.equal(f.state.stamina,50);assert.equal(f.state.gold,1000-buy.price);
 const sell=rebirthTradeQuote(f.state,catalog,'canned_food','sell');assert(f.core.act(G=>tradeRebirthItem(G,catalog,'canned_food','sell',sell.token)).ok);assert.deepEqual(events,[['canned_food',1],['canned_food',-1]]);assert.deepEqual(f.state.market.lastItem,{id:'canned_food',delta:-1});f.core.save();assert.equal(events.length,2);assert.equal(f.state.stamina,50);
 assert(!f.core.act(G=>tradeRebirthItem(G,catalog,'canned_food','sell',sell.token)).ok);assert.equal(events.length,2);
});
test('overflow loot still produces one item event, while bag and warehouse transfers produce none',()=>{
 const events=[],f=fixture({wood:0,food:0,carrots:0,hooks:{onItem:(_G,id,delta)=>events.push([id,delta])}});f.state.inventory.backpack.capacity=1;f.core.act(()=>f.inventory.receive('wood',99));events.length=0;
 const q=rebirthTradeQuote(f.state,catalog,'canned_food','buy');assert(f.core.act(G=>tradeRebirthItem(G,catalog,'canned_food','buy',q.token)).ok);assert.equal(f.state.inventory.pending.items.canned_food,1);assert.deepEqual(events,[['canned_food',1]]);f.core.act(()=>f.inventory.transfer('wood',1,'backpack','warehouse'));assert.equal(events.length,1);
});
test('gold recruitment remains fifty, respects pity and replays safely without stamina costs',()=>{
 const f=fixture();f.state.rebirth.pity=9;const result=f.core.act(G=>drawRebirthCard(G,0,{payment:'gold'}));assert(result.ok);assert.notEqual(result.card.rarity,'普通');assert.equal(f.state.gold,950);assert.equal(f.state.stamina,50);const before=plain(f.state);assert(!f.core.act(G=>drawRebirthCard(G,0,{payment:'gold'})).ok);assert.deepEqual(plain(f.state),before);assert(f.core.act(G=>upgradeRebirthCard(G,'police')).ok);assert.equal(f.state.stamina,50);
});
test('farm, wall and workshop costs and levels stay unchanged and all construction is stamina-free',()=>{
 const f=fixture();for(const [id,cost]of [['farm',60],['wall',80],['work',70]]){const q=rebirthBuildingQuote(f.state,id);assert.equal(q.cost,cost);assert(f.core.act(G=>buildRebirthFacility(G,id,q.token)).ok);assert.equal(f.state.rebirth.buildings[id],1);}assert.equal(f.state.gold,790);assert.equal(f.state.stamina,50);
});
test('registered lifecycle modules settle income, ghost wishes and campaign dates exactly once',()=>{
 const f=fixture();f.state.rebirth.buildings.farm=2;const relationship=plain(f.state.npcProgress);assert(f.core.endDay({reason:'debug'}).ok);assert.equal(f.state.gold,1016);assert.equal(f.state.rebirth.wish,1);assert.equal(f.state.day,9);assert.equal(f.state.rebirth.day,9);assert.equal(f.state.rebirth.daily.actions,0);assert.equal(f.state.survival.satiety,69);assert.equal(f.state.stamina,50);assert.deepEqual(f.state.npcProgress,relationship);
 const saved=plain(f.state),next=createGameCore({state:saved,now:()=>9_000_000_000_000,modules:GAME_MODULES});next.start();assert.equal(saved.gold,1016);assert.equal(saved.rebirth.wish,1);assert.equal(saved.rebirth.day,9);
});
test('old module-only callers remain compatible even when saved module namespaces are present',()=>{
 const f=fixture();f.state.rebirth.buildings.farm=1;const saved=plain(f.state),core=createGameCore({state:saved,now:()=>9_000_000_000_000,modules:[['legacyLife',legacyCoreModule]]});core.endDay({reason:'debug'});assert.equal(saved.gold,1008);assert.equal(saved.rebirth.wish,1);assert.equal(saved.rebirth.day,9);
});
test('night result emits onNight once and report rewards emit onItem once across reload',()=>{
 const nights=[],items=[],f=fixture({day:1,campaignDay:1,hooks:{onNight:(_G,result)=>nights.push(plain(result)),onItem:(_G,id,delta)=>items.push([id,delta])}});
 assert(f.core.act(G=>prepareRebirthNight(G)).ok);assert(f.core.act(G=>startRebirthDefense(G)).ok);for(let i=0;i<500&&f.state.rebirth.battle.status==='running';i++){stepRebirthDefense(f.state,.25);if(i%32===0){useRebirthDefenseSkill(f.state);for(let lane=0;lane<3;lane++)useRebirthLaneSkill(f.state,lane);}}
 assert.equal(f.state.rebirth.battle.status,'won');assert.equal(f.state.stamina,50);assert.equal(nights.length,1);assert.equal(f.state.night.lastResult.status,'won');const token=f.state.rebirth.battle.id;assert(f.core.act(G=>settleRebirthDefense(G,token)).ok);assert(f.core.act(G=>claimRebirthMorning(G,catalog,token)).ok);assert.deepEqual(items,[['wood',6]]);assert.equal(nights.length,1);assert.equal(f.state.stamina,80);assert.equal(f.state.day,2);assert.equal(f.state.rebirth.tickets,2);
 assert(!f.core.act(G=>claimRebirthMorning(G,catalog,token)).ok);f.core.save();assert.equal(items.length,1);const saved=plain(f.state);createGameCore({state:saved,now:()=>9_000_000_000_000,observeState:legacyCoreObservation,modules:GAME_MODULES}).start();assert.equal(saved.night.lastResult.status,'won');assert.equal(saved.day,2);
});
test('a lost night notifies once without advancing day or changing stamina',()=>{
 const events=[],f=fixture({hooks:{onNight:(_G,result)=>events.push(result.status)}});prepareRebirthNight(f.state);startRebirthDefense(f.state);f.state.rebirth.battle.base=0;stepRebirthDefense(f.state,.25);stepRebirthDefense(f.state,.25);assert.deepEqual(events,['lost']);assert.equal(f.state.day,8);assert.equal(f.state.stamina,50);assert.equal(f.state.night.lastResult.status,'lost');
});
test('raw standalone source and ordinary JSON data use the same lossless decoder',async()=>{
 const decode=new Function(embeddedContentDecoder+';return readEmbeddedContent;')(),text='像素遊戲\n"保留文字" / </script>';
 for(const raw of [false,true]){const packed=encodeEmbeddedContent(text,{raw});assert.equal(await decode(packed.encoded,packed.length,raw),text);}
});
test('CSS packing keeps quoted comment-like text and calc spacing intact',()=>{
 const css='/* remove */ .a { content: "/* keep */"; width: calc(100% - 24px); }\n.b { color: red; }';const compact=compactPlayerCSS(css);assert(!compact.includes('remove'));assert(compact.includes('"/* keep */"'));assert(compact.includes('calc(100% - 24px)'));assert(compact.includes('.b'));assert.throws(()=>compactPlayerCSS('.a{/* missing'),/註解/);
});
