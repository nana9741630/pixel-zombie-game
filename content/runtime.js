import * as items from './items.js';
import * as cards from './cards.js';
import * as zombies from './zombies.js';
import * as furniture from './furniture.js';
import * as recipes from './recipes.js';
import * as quests from './quests.js';
import * as events from './events.js';
import * as sites from './sites.js';
import {setTutorialReward} from './quests.js';
import {validateContentTables} from './validate.js';
// Stable object identities keep module contracts and already-open services current.
export const RUNTIME_TABLES={items,cards,zombies,furniture,recipes,quests,events,sites};
const contentCopy=value=>JSON.parse(JSON.stringify(value));
const contentDefaults=contentCopy(RUNTIME_TABLES);
export function contentSnapshot(){return contentCopy(RUNTIME_TABLES);}
function patchContent(target,next){
 if(Array.isArray(target)&&Array.isArray(next)){
  const old=[...target];target.splice(0,target.length,...next.map((value,i)=>{const prior=value&&typeof value==='object'&&value.id?old.find(row=>row?.id===value.id):old[i];return prior&&value&&typeof prior==='object'&&typeof value==='object'&&Array.isArray(prior)===Array.isArray(value)?patchContent(prior,value):contentCopy(value);}));return target;
 }
 for(const key of Object.keys(target))if(!Object.hasOwn(next,key))delete target[key];
 for(const [key,value]of Object.entries(next)){if(target[key]&&value&&typeof target[key]==='object'&&typeof value==='object'&&Array.isArray(target[key])===Array.isArray(value))patchContent(target[key],value);else target[key]=contentCopy(value);}return target;
}
export function validateRuntimeContent(candidate){
 for(const [table,defaults]of Object.entries(contentDefaults)){
  const data=candidate[table];if(!data||typeof data!=='object'||Array.isArray(data))throw new Error(table+' 必須是資料物件。');
  if(Object.keys(data).some(key=>!Object.hasOwn(defaults,key)))throw new Error(table+' 包含未知資料表。');
 }
 // Data is text, never executable markup; existing consumers render trusted table copy.
 const visit=value=>{if(typeof value==='string'&&/<\/?[a-z!][^>]*>/i.test(value))throw new Error('資料文字不可包含 HTML 標籤。');if(value&&typeof value==='object')for(const [key,v]of Object.entries(value)){if(['__proto__','prototype','constructor'].includes(key))throw new Error('資料包含不支援的欄位。');visit(v);}};visit(candidate);
 validateContentTables(candidate);
 return candidate;
}
function installContent(next){for(const [name,table]of Object.entries(next))for(const [key,value]of Object.entries(table)){if(name==='quests'&&key==='TUTORIAL_REWARD')setTutorialReward(value);else patchContent(RUNTIME_TABLES[name][key],value);}}
export function restoreContent(overrides={}){const next={...contentCopy(contentDefaults),...contentCopy(overrides)};validateRuntimeContent(next);installContent(next);return contentSnapshot();}
export function importContentTable(name,input){if(!Object.hasOwn(RUNTIME_TABLES,name))throw new Error('找不到資料表。');if(typeof input==='string'&&input.length>1000000)throw new Error('資料表過大。');const data=typeof input==='string'?JSON.parse(input):contentCopy(input);const next={...contentSnapshot(),[name]:data};validateRuntimeContent(next);installContent(next);return contentCopy(data);}
