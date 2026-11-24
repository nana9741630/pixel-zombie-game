import {initializeInventory,createInventoryService} from './inventory.js';
import {initializeSurvival} from './survival.js';
import {initializeQuests,createPersonalQuest} from './quests.js';
export const GAMEPLAY_TEST_SAVE='afterlight-playtest-v1';
export const GAMEPLAY_TEST_PROFILE='afterlight-playtest-profile-v1';
// A disposable session owns its own memory store. It never reads or clears browser saves.
export function createGameplayTestState(catalog){
 const state={day:1,gold:500,hp:55,energy:65,wood:0,food:0,carrots:0,vehicleFuel:45,arrivalComplete:true,visitedScenes:{home:true,house:true},kills:0,harvests:0,cooked:0,totalTalks:0,meals:0,lastMealDay:0,lastMealNpc:null,tutorialRewardClaimed:false,travelMapLocation:'home',survival:{version:1,minute:480,satiety:60,hydration:50,seed:42}};
 initializeSurvival(state);initializeInventory(state,catalog);const inventory=createInventoryService(state,catalog);
 const quantities={wood:30,scrap_metal:12,cloth:8,carrot:20,herbs:6,vegetable_soup:6,canned_food:5,drinking_water:8,bandage:3,first_aid_kit:2,fuel_canister:4};
 for(const item of catalog.items)inventory.receive(item.id,item.category==='weapon'?1:Math.min(quantities[item.id]||3,item.stackLimit));
 for(const[id,q]of [['wood',20],['carrot',10],['drinking_water',5]])if(inventory.info(id))inventory.receive(id,q,{location:'warehouse'});
 const entries=[{id:'carrot',quantity:2},{id:'drinking_water',quantity:1}].filter(row=>inventory.info(row.id)&&inventory.available(row.id,'backpack')>=row.quantity);
 if(entries.length===2)inventory.createBag({purpose:'carrot_soup',entries});
 inventory.createBag({name:'空袋 · 可刪除'});
 initializeQuests(state);
 createPersonalQuest(state,catalog,{title:'勾選一件小事',outline:'試試勾選待辦，再按紙底的勾勾收下。',requirements:[{kind:'manual',label:'整理好今天的心情',goal:1}]});
 if(inventory.info('carrot'))createPersonalQuest(state,catalog,{title:'備好五根蘿蔔',outline:'材料已備妥，可以直接完成；確認物資不會被扣除。',requirements:[{kind:'item',target:'carrot',goal:5}]});
 if(inventory.info('drinking_water'))createPersonalQuest(state,catalog,{title:'料理一碗蘿蔔湯',outline:'到廚房實際煮好，查看製作進度是否更新。',requirements:[{kind:'recipe',target:'carrot_soup',goal:1}]});
 createPersonalQuest(state,catalog,{title:'擊退一隻感染者',outline:'到村外公路完成一次戰鬥。',requirements:[{kind:'metric',target:'kills',goal:1}]});
 // Export plain data, not the legacy getter adapters installed by the inventory service.
 return JSON.parse(JSON.stringify(state));
}
export function createGameplayTestStorage(catalog){
 const data=new Map([[GAMEPLAY_TEST_SAVE,JSON.stringify(createGameplayTestState(catalog))],[GAMEPLAY_TEST_PROFILE,JSON.stringify({name:'測試旅人'})]]);
 return {getItem:key=>data.get(String(key))??null,setItem:(key,value)=>{data.set(String(key),String(value));},removeItem:key=>{data.delete(String(key));}};
}
export function mountGameplayTestBadge(){const badge=document.createElement('aside');badge.className='gameplay-test-bar';badge.setAttribute('aria-label','可重新準備的測試版');badge.innerHTML='<span>測試用 · 物資／任務每次重備</span><button type="button" aria-label="重新準備測試物資與任務">重備 ↻</button>';badge.querySelector('button').onclick=()=>location.reload();document.body.append(badge);document.body.dataset.gameplayTest='fresh';document.title='物資・任務測試｜'+document.title;}
