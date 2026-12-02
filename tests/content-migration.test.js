import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {CONTENT_TABLES,validateContentTables} from '../scripts/check-content.mjs';
import {collectContentScenarios} from './helpers/content-migration-scenarios.js';
const before=JSON.parse(readFileSync(new URL('./fixtures/content-stage2-baseline.json',import.meta.url)));
const current=await collectContentScenarios(fileURLToPath(new URL('../',import.meta.url)));
for(const [key,label]of Object.entries({tables:'public data exports and all item fields',questCases:'quest text, order, rewards, requirements and resident availability',diaries:'original market price schedule (diary explanations are covered separately)',draws:'seeded recruitment weights, pity and duplicate rewards',dispatches:'loot, injuries and dispatch costs in both save formats',battles:'all special enemy schedules, skills and morning settlement',meals:'every item effect in legacy and unified saves',chapterCases:'every existing prologue/rescue branch, dialogue and journal result',cook:'cooking quality, yield and pointer timing',geometry:'furniture sizes, direction footprints and cells',map:'all eight destinations, labels, roads and routes'}))test('stage-two migration preserves '+label,()=>{const value=rows=>key==='diaries'?rows.map(({day,prices})=>({day,prices})):rows;assert.deepEqual(value(current[key]),value(before[key]));});
test('the eight production tables pass schema and reference validation',()=>assert.equal(validateContentTables(),true));
const invalidCases=[
 ['items',['ITEM_CATALOG','items',0,'stackLimit']],['cards',['REBIRTH_CARDS',0,'power']],['zombies',['REBIRTH_ENEMIES','walk','hp']],['furniture',['FURNITURE_CATALOG','bed','w']],['recipes',['INVENTORY_RECIPES','vegetable_soup','name']],['quests',['QUEST_DEFINITIONS',0,'title']],['events',['REBIRTH_EVENTS',0,'multiplier']],['sites',['SCAVENGE_SITES',0,'minutes']]
];
for(const [file,path]of invalidCases)test('content checker identifies missing fields and incorrect types in '+file+'.js',()=>{
 for(const remove of [true,false]){const tables=JSON.parse(JSON.stringify(CONTENT_TABLES));let row=tables[file];for(const key of path.slice(0,-1))row=row[key];const key=path.at(-1);if(remove)delete row[key];else row[key]=typeof row[key]==='number'?'incorrect':123;assert.throws(()=>validateContentTables(tables),error=>error.message.includes('content/'+file+'.js')&&error.message.includes(String(key)));}
});
test('content checker rejects broken item references and malformed loot tuples',()=>{
 let tables=JSON.parse(JSON.stringify(CONTENT_TABLES));tables.recipes.INVENTORY_RECIPES.vegetable_soup.ingredients.unknown_item=1;assert.throws(()=>validateContentTables(tables),/找不到參照/);
 tables=JSON.parse(JSON.stringify(CONTENT_TABLES));tables.sites.SCAVENGE_SITES[0].guaranteed[0][1]='ten';assert.throws(()=>validateContentTables(tables),/掉落欄位型別/);
});
