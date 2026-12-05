import {initializeInventory,createInventoryService} from './inventory.js';
import {initializeSurvival,advanceSurvivalTime} from './survival.js';
import {initializeQuests} from './quests.js';
import {ROAD_ENCOUNTER} from '../content/zombies.js';
import {GAMEPLAY_TEST_SAVE,GAMEPLAY_TEST_PROFILE} from './test-session.js';

// Opt-in disposable prototype. No production save is read or migrated.
export const FUEL_TRIAL_RULES=Object.freeze({initialFuel:14,waitMinutes:60,item:'fuel_canister',reward:'scrap_metal',encounterSite:'explore',nextSite:'search:store'});
export function createFuelTrialState(catalog){
 const G={day:1,gold:20,hp:80,energy:65,wood:0,food:0,carrots:0,vehicleFuel:FUEL_TRIAL_RULES.initialFuel,arrivalComplete:true,visitedScenes:{home:true,house:true},kills:0,harvests:0,cooked:0,totalTalks:0,meals:0,travelMapLocation:'home',survival:{version:1,minute:480,satiety:80,hydration:80,seed:42}};
 initializeSurvival(G);initializeInventory(G,catalog);const bag=createInventoryService(G,catalog);
 bag.receive('drinking_water',2);bag.receive('canned_food',1);
 // The regular starter parcel contains petrol, so this test begins with it already accounted for.
 G.inventory.receipts.push(catalog.starterKit.id);initializeQuests(G);
 G.fuelTrial={version:2,id:'infected:1',stage:'fresh',choice:null,knockedDown:false,infectedAlive:true,machine:'empty',captive:false,lootClaimed:false,waited:false,fuelClaimed:false,refueled:false,returnedFuel:null,waitReceipt:null};
 return JSON.parse(JSON.stringify(G));
}
export function createFuelTrialStorage(catalog){
 const data=new Map([[GAMEPLAY_TEST_SAVE,JSON.stringify(createFuelTrialState(catalog))],[GAMEPLAY_TEST_PROFILE,JSON.stringify({name:'公路測試旅人'})]]);
 return {getItem:key=>data.get(String(key))??null,setItem:(key,value)=>data.set(String(key),String(value)),removeItem:key=>data.delete(String(key))};
}
const fuelFailure=message=>({ok:false,message});
export function beginFuelTrialEncounter(G){
 const f=G.fuelTrial;if(!f||G.travelMapLocation!==FUEL_TRIAL_RULES.encounterSite)return fuelFailure('先開車抵達村外公路。');
 if(['encounter','downed'].includes(f.stage))return {ok:true};
 if(f.stage!=='fresh')return fuelFailure('這場遭遇已處理；重置後可以試另一個選擇。');
 if(G.hp<ROAD_ENCOUNTER.requiredHp)return fuelFailure('先恢復生命再出門。');
 f.stage='encounter';return {ok:true};
}
export function startFuelTrialCombat(G){
 const f=G.fuelTrial;if(!f||f.stage!=='encounter'||f.choice||G.travelMapLocation!==FUEL_TRIAL_RULES.encounterSite)return fuelFailure('無法開始這場戰鬥。');
 f.stage='combat';advanceSurvivalTime(G,ROAD_ENCOUNTER.minutes,{reason:'探索戰鬥'});return {ok:true};
}
export function fuelTrialCaptureReason(G){
 const f=G.fuelTrial;if(!f)return '沒有可活捉的感染者。';
 if(f.machine!=='empty'||f.captive)return '汽油機已滿：最多只能容納一隻感染者。';
 return f.fuelClaimed?'這個原型只生產一批，本批已完成。':'';
}
export function chooseFuelTrialEncounter(G,choice,id,catalog){
 const f=G.fuelTrial;if(!f||f.id!==id||f.choice||G.travelMapLocation!==FUEL_TRIAL_RULES.encounterSite)return fuelFailure('這場遭遇已處理。');
 if(choice==='retreat'&&['encounter','downed'].includes(f.stage)){f.choice='retreat';f.stage='retreated';return {ok:true,message:'已離開，沒有取得獎勵。'};}
 if(f.stage!=='downed'||!f.knockedDown||!f.infectedAlive||!['kill','capture'].includes(choice))return fuelFailure('必須先打贏同一場戰鬥、擊倒感染者，才能選擇。');
 if(choice==='capture'){const reason=fuelTrialCaptureReason(G);if(reason)return fuelFailure(reason);f.choice='capture';f.stage='captured';f.captive=true;return {ok:true,message:'已活捉感染者，放棄本場戰利品。回房車後才能放入汽油機。'};}
 const result=createInventoryService(G,catalog,{canUseWarehouse:()=>false}).receive(FUEL_TRIAL_RULES.reward,1);if(!result.ok)return result;
 f.choice='kill';f.stage='victory';f.infectedAlive=false;f.lootClaimed=true;G.kills++;return {ok:true,message:'獲得金屬廢料 ×1；沒有帶回感染者或取得汽油。'};
}
export function settleFuelTrialCombat(G,_catalog,won){
 const f=G.fuelTrial;if(!f||f.stage!=='combat'||f.choice)return fuelFailure('這場戰鬥已結算。');
 if(!won){f.stage='retreated';f.choice='retreat';return {ok:true,message:'未獲得戰利品。'};}
 f.stage='downed';f.knockedDown=true;return {ok:true,message:'已擊倒感染者。牠還活著，尚未發放戰利品。'};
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
