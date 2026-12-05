import {initializeInventory,createInventoryService} from './inventory.js';
import {initializeSurvival,advanceSurvivalTime} from './survival.js';
import {initializeQuests} from './quests.js';
import {ROAD_ENCOUNTER} from '../content/zombies.js';
import {GAMEPLAY_TEST_SAVE,GAMEPLAY_TEST_PROFILE} from './test-session.js';

// Opt-in disposable prototype. No production save is read or migrated.
export const FUEL_TRIAL_RULES=Object.freeze({initialFuel:14,waitMinutes:60,item:'fuel_canister',reward:'canned_food',encounterSite:'explore',nextSite:'search:store'});
export function createFuelTrialState(catalog){
 const G={day:1,gold:20,hp:80,energy:65,wood:0,food:0,carrots:0,vehicleFuel:FUEL_TRIAL_RULES.initialFuel,arrivalComplete:true,visitedScenes:{home:true,house:true},kills:0,harvests:0,cooked:0,totalTalks:0,meals:0,travelMapLocation:'home',survival:{version:1,minute:480,satiety:80,hydration:80,seed:42}};
 initializeSurvival(G);initializeInventory(G,catalog);const bag=createInventoryService(G,catalog);
 bag.receive('drinking_water',2);bag.receive('canned_food',1);
 // The regular starter parcel contains petrol, so this test begins with it already accounted for.
 G.inventory.receipts.push(catalog.starterKit.id);initializeQuests(G);
 G.fuelTrial={version:1,id:'infected:1',stage:'fresh',choice:null,machine:'empty',captive:false,lootClaimed:false,waited:false,fuelClaimed:false,refueled:false,returnedFuel:null,waitReceipt:null};
 return JSON.parse(JSON.stringify(G));
}
export function createFuelTrialStorage(catalog){
 const data=new Map([[GAMEPLAY_TEST_SAVE,JSON.stringify(createFuelTrialState(catalog))],[GAMEPLAY_TEST_PROFILE,JSON.stringify({name:'公路測試旅人'})]]);
 return {getItem:key=>data.get(String(key))??null,setItem:(key,value)=>data.set(String(key),String(value)),removeItem:key=>data.delete(String(key))};
}
const fuelFailure=message=>({ok:false,message});
export function beginFuelTrialEncounter(G){
 const f=G.fuelTrial;if(!f||G.travelMapLocation!==FUEL_TRIAL_RULES.encounterSite)return fuelFailure('先開車抵達村外公路。');
 if(f.stage==='encounter')return {ok:true};
 if(f.stage!=='fresh')return fuelFailure('這場遭遇已處理；重置後可以試另一個選擇。');
 if(G.hp<ROAD_ENCOUNTER.requiredHp)return fuelFailure('先恢復生命再出門。');
 f.stage='encounter';return {ok:true};
}
export function chooseFuelTrialEncounter(G,choice,id){
 const f=G.fuelTrial;if(!f||f.id!==id||f.stage!=='encounter'||f.choice||G.travelMapLocation!==FUEL_TRIAL_RULES.encounterSite||!['defeat','capture','retreat'].includes(choice))return fuelFailure('這場遭遇已處理。');
 f.choice=choice;f.stage=choice==='defeat'?'combat':choice==='capture'?'captured':'retreated';f.captive=choice==='capture';
 if(choice!=='retreat')advanceSurvivalTime(G,ROAD_ENCOUNTER.minutes,{reason:choice==='defeat'?'探索戰鬥':'固定感染者，準備帶回'});
 return {ok:true};
}
export function settleFuelTrialCombat(G,catalog,won){
 const f=G.fuelTrial;if(!f||f.stage!=='combat'||f.choice!=='defeat')return fuelFailure('這場戰鬥已結算。');
 if(!won){f.stage='retreated';return {ok:true,message:'未獲得戰利品。'};}
 const result=createInventoryService(G,catalog,{canUseWarehouse:()=>false}).receive(FUEL_TRIAL_RULES.reward,1);if(!result.ok)return result;
 f.stage='victory';f.lootClaimed=true;G.kills++;return {ok:true,message:'獲得罐頭食品 ×1；沒有感染者或汽油。'};
}
export function recordFuelTrialReturn(G,{atCamper=false}={}){
 const f=G.fuelTrial;if(!f||!atCamper||G.travelMapLocation!=='home'||!['captured','victory','retreated'].includes(f.stage)||f.returnedFuel!==null)return false;
 f.returnedFuel=G.vehicleFuel;return true;
}
function fuelTrialAtHome(G,atCamper){return !!(atCamper&&G.travelMapLocation==='home'&&G.fuelTrial?.returnedFuel!==null);}
export function insertFuelTrialInfected(G,{atCamper=false}={}){
 const f=G.fuelTrial;if(!f||!fuelTrialAtHome(G,atCamper)||f.stage!=='captured'||!f.captive||f.machine!=='empty'||f.fuelClaimed)return fuelFailure('帶回營地的房車後，才能放入；機器最多一隻。');
 f.captive=false;f.machine='producing';return {ok:true,message:'感染者開始踩機器。等待 60 分鐘後可領取汽油。'};
}
export function waitFuelTrialBatch(G,{atCamper=false}={}){
 const f=G.fuelTrial;if(!f||!fuelTrialAtHome(G,atCamper)||f.machine!=='producing'||f.waited)return fuelFailure('沒有正在生產的批次，時間沒有改變。');
 if(G.survival.minute+FUEL_TRIAL_RULES.waitMinutes>=1440)return fuelFailure('今天剩餘時間不足 60 分鐘；不會替你跳日或睡覺。');
 const before={day:G.day,minute:G.survival.minute};advanceSurvivalTime(G,FUEL_TRIAL_RULES.waitMinutes,{reason:'在房車等候感染者踩機器'});
 f.waited=true;f.machine='ready';f.waitReceipt={before,after:{day:G.day,minute:G.survival.minute}};return {ok:true,message:'已等候 60 分鐘；汽油可領取，車輛尚未加油。'};
}
export function claimFuelTrialBatch(G,catalog,{atCamper=false}={}){
 const f=G.fuelTrial;if(!f||!fuelTrialAtHome(G,atCamper)||f.machine!=='ready'||f.fuelClaimed)return fuelFailure('沒有可領取的汽油。');
 const result=createInventoryService(G,catalog).receive(FUEL_TRIAL_RULES.item,1);if(!result.ok)return result;
 f.fuelClaimed=true;f.machine='empty';f.fuelAtClaim=G.vehicleFuel;return {ok:true,message:'燃油罐 ×1 已放入背包；仍需加油。這台機器本輪只做這一批。'};
}
export function syncFuelTrialRefuel(G){
 const f=G.fuelTrial;if(f?.fuelClaimed&&!f.refueled&&G.vehicleFuel>f.fuelAtClaim){f.refueled=true;f.fuelAfterRefuel=G.vehicleFuel;}
}
export function refuelFuelTrialBatch(G,catalog,{atCamper=false}={}){
 const f=G.fuelTrial;if(!f||!fuelTrialAtHome(G,atCamper)||!f.fuelClaimed||f.refueled)return fuelFailure('沒有這批可加的汽油。');
 const result=createInventoryService(G,catalog,{canUseWarehouse:()=>atCamper}).useAccessible(FUEL_TRIAL_RULES.item);
 if(result.ok)syncFuelTrialRefuel(G);return result;
}
