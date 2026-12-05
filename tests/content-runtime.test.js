import test from 'node:test';
import assert from 'node:assert/strict';
import {contentSnapshot,importContentTable,restoreContent} from '../content/runtime.js';
import {TUTORIAL_REWARD} from '../content/quests.js';
import {sharedItemCatalog} from '../mods/bag.js';
import {MOD_market} from '../mods/market.js';
import {cookingOutcome} from '../mods/cook.js';
import {MOD_map} from '../mods/map.js';
const original=contentSnapshot();
test('import changes prices, recipes and site data immediately through existing module references, then resets between saves',()=>{
 try{
  const items=structuredClone(original.items);items.REBIRTH_MARKET[0].base=91;items.ITEM_CATALOG.items.find(row=>row.id==='wood').name='測試木材';importContentTable('items',JSON.stringify(items));assert.equal(sharedItemCatalog().items.find(row=>row.id==='wood').name,'測試木材');assert.equal(MOD_market.data.items[0].base,91);
  const recipes=structuredClone(original.recipes);recipes.COOKING_RULES.perfectQuality='試驗料理';importContentTable('recipes',recipes);assert.equal(cookingOutcome([100,100,100]).quality,'試驗料理');
  const sites=structuredClone(original.sites);sites.SCAVENGE_SITES[0].name='試驗地點';importContentTable('sites',sites);assert.equal(MOD_map.data.sites[0].name,'試驗地點');
  const quests=structuredClone(original.quests);quests.TUTORIAL_REWARD=77;importContentTable('quests',quests);assert.equal(TUTORIAL_REWARD,77);
  restoreContent();assert.deepEqual(contentSnapshot(),original);
 }finally{restoreContent();}
});
test('invalid JSON, missing fields, wrong types and broken cross references leave all tables untouched',()=>{
 for(const input of ['{',JSON.stringify({...original.sites,SCAVENGE_RULES:{}}),JSON.stringify({...original.sites,SCAVENGE_SITES:[{...original.sites.SCAVENGE_SITES[0],minutes:'wrong'}]}),JSON.stringify({...original.sites,SCAVENGE_SITES:[{...original.sites.SCAVENGE_SITES[0],icon:'nonexistent'}]})]){assert.throws(()=>importContentTable('sites',input));assert.deepEqual(contentSnapshot(),original);}
 const malicious=structuredClone(original.sites);malicious.SCAVENGE_SITES[0].name='<img src=x onerror=alert(1)>';assert.throws(()=>importContentTable('sites',malicious));assert.deepEqual(contentSnapshot(),original);
});
