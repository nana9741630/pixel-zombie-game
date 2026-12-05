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
import {validateContentTables as validateContentSchema} from '../content/validate.js';
export function validateContentTables(tables=CONTENT_TABLES){return validateContentSchema(tables);}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 try{validateContentTables();const legacy=JSON.parse(await readFile(new URL('../content/items.json',import.meta.url),'utf8'));validateItems({...items.ITEM_CATALOG,art:legacy.art});console.log('八份 content/*.js：欄位、型別與交叉參照檢查通過。');}
 catch(error){console.error('資料表檢查失敗：'+error.message);process.exitCode=1;}
}
