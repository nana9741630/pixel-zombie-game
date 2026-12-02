import {CORE_RULES,isUnifiedCore,coreNow,initializeCoreState,settleStamina,spendStamina,coreTransaction} from '../core/game.js';
import {SCAVENGE_SITES,SCAVENGE_RULES,TRAVEL_PLACES,TRAVEL_SEARCHES} from '../content/sites.js';
import {createInventoryService} from './bag.js';
import {advanceSurvivalTime,survivalTime} from './survival-state.js';
import {mountTravelMap,travelStops,travelRoute,travelPathLength} from '../src/travel-map.js';
export function scavengeQuote(state,siteId,now=coreNow(state)){const unified=isUnifiedCore(state);if(unified)settleStamina(state,now);const prepaid=unified&&prepaidSearch(state,siteId),base=SCAVENGE_SITES.find(site=>site.id===siteId),site=base&&unified?{...base,energy:prepaid?0:CORE_RULES.dispatchCost}:base;if(!site)return {ok:false,message:'找不到搜刮地點。'};const visits=state.survival.sites[siteId],attempts=visits?.day===state.day?visits.attempts:0;let message='';if(!unified&&attempts>=site.limit)message='今日已搜刮完，明天再來。';else if(state.hp<SCAVENGE_RULES.requiredHp)message='生命不足 20，先治療再出發。';else if(state.energy<site.energy)message=`體力不足，還差 ${site.energy-state.energy}。`;else if(state.survival.hydration<=0)message='已缺水，先喝水再出發。';else if(state.survival.satiety<=0)message='已飢餓，先吃東西再出發。';return {ok:!message,message,site,attempts,...(prepaid?{prepaid:true}:{}),remaining:unified?Infinity:Math.max(0,site.limit-attempts),token:`${state.survival.turn}:${siteId}`};}
export function performScavenge(state,catalog,siteId,token,{now=coreNow(state)}={}){const unified=isUnifiedCore(state);const quote=scavengeQuote(state,siteId,now);if(!quote.ok)return quote;if(token!==quote.token)return {ok:false,message:'這次行動已處理，請重新查看地點。'};const trial={day:state.day,hp:state.hp,energy:state.energy,inventory:structuredClone(state.inventory),survival:structuredClone(state.survival)},sourceDay=state.day,site=quote.site,random=()=>{trial.survival.seed=(Math.imul(trial.survival.seed,1664525)+1013904223)>>>0;return trial.survival.seed/4294967296;},quantity=(min,max)=>min+Math.floor(random()*(max-min+1)),loot=[];for(const[id,min,max]of site.guaranteed)loot.push({id,quantity:quantity(min,max)});for(const[id,chance,min,max]of site.drops)if(random()<chance)loot.push({id,quantity:quantity(min,max)});const injury=random()<site.risk?quantity(SCAVENGE_RULES.injuryMin,SCAVENGE_RULES.injuryMax):0;trial.hp=Math.max(1,trial.hp-injury);if(unified){trial.core=structuredClone(state.core);trial.stamina=state.stamina;trial.staminaAt=state.staminaAt;initializeCoreState(trial,now);spendStamina(trial,site.energy,now);}else trial.energy-=site.energy;trial.survival.sites[site.id]={day:sourceDay,attempts:quote.attempts+1};trial.survival.turn++;trial.survival.scavenges++;const elapsed=advanceSurvivalTime(trial,site.minutes,{reason:'搜刮 · '+site.name}),inventory=createInventoryService(trial,catalog,{canUseWarehouse:()=>false});for(const item of loot){const result=inventory.receive(item.id,item.quantity);if(!result.ok)return {ok:false,message:'物資資料尚未準備好，這次未消耗補給。'};item.pending=result.pending;}state.inventory=trial.inventory;state.survival=trial.survival;state.day=trial.day;state.hp=trial.hp;state.energy=trial.energy;if(unified){state.stamina=trial.stamina;state.staminaAt=trial.staminaAt;}if(quote.prepaid)state.map.searchCredit=null;if(trial.inventoryOverflowNotice)state.inventoryOverflowNotice=true;return {ok:true,site,loot,injury,elapsed,message:'已帶回搜刮物資。'};}
export function travelSupplyQuote(state,distance=0){if(!Number.isFinite(distance)||distance<0||distance>10000)return {ok:false,message:'路程不正確。'};const units=distance<1?0:Math.ceil(distance/SCAVENGE_RULES.travelDistanceUnit),fuel=units,minutes=units*SCAVENGE_RULES.travelMinutes;return {ok:state.vehicleFuel>=fuel,fuel,minutes,message:state.vehicleFuel<fuel?`燃油不足，還差 ${fuel-state.vehicleFuel}。`:''};}
export function consumeTravelSupplies(state,distance){const quote=travelSupplyQuote(state,distance);if(!quote.ok)return quote;state.vehicleFuel-=quote.fuel;const elapsed=advanceSurvivalTime(state,quote.minutes,{reason:'房車移動'});return {...quote,elapsed};}

// In-flight tickets are intentionally not saved; only completed receipts persist.
const mapTrips=new WeakMap();
function mapState(G){return G.map??={version:1,tripSeq:0,receipts:[],lastTrip:null,searchCredit:null};}
// Arrival pays for one expedition, so collecting that stop's first loot must not bill twice.
function prepaidSearch(G,siteId){const m=G.map;return !!(m?.searchCredit&&m.searchCredit.siteId===siteId&&m.searchCredit.tripId===m.lastTrip?.id&&G.travelMapLocation==='search:'+siteId);}
export function mapTravelQuote(G,stops,toId){
 const fromId=stops.some(s=>s.id===G.travelMapLocation)?G.travelMapLocation:'home',stop=stops.find(s=>s.id===toId);if(!stop)return {ok:false,message:'找不到目的地。'};
 if(fromId===toId)return {ok:true,fromId,toId,stop,fuel:0,energy:0,minutes:0,distance:0,local:true};
 const path=travelRoute(stops,fromId,toId),distance=travelPathLength(path);if(path.length<2||distance<1)return {ok:false,message:'沒有可通行的道路。'};
 const quote=travelSupplyQuote(G,distance);settleStamina(G);const energy=CORE_RULES.dispatchCost,message=!quote.ok?quote.message:G.stamina<energy?`體力不足，還差 ${energy-G.stamina}。`:'';
 return {...quote,ok:!message,message,fromId,toId,stop,energy,distance,local:false};
}
export function beginMapTravel(G,stops,toId){
 if(mapTrips.has(G))return {ok:false,message:'行程正在進行。'};const q=mapTravelQuote(G,stops,toId);if(!q.ok||q.local)return {...q,ok:false,message:q.message||'已在此處。'};
 const m=mapState(G),token=Object.freeze({id:'trip:'+ ++m.tripSeq,fromId:q.fromId,toId});mapTrips.set(G,token);return {ok:true,token};
}
export function cancelMapTravel(G,token){if(mapTrips.get(G)!==token)return false;mapTrips.delete(G);return true;}
export function arriveMapTravel(G,stops,token){
 if(!token||mapTrips.get(G)!==token||mapState(G).receipts.includes(token.id))return {ok:false,message:'行程已取消或已結算。'};
 try{return coreTransaction(G,()=>{const q=mapTravelQuote(G,stops,token.toId);if(!q.ok||q.local||q.fromId!==token.fromId)return {ok:false,message:q.message||'出發位置已改變，未扣資源。'};
  if(!spendStamina(G,q.energy))return {ok:false,message:'體力不足，未扣資源。'};G.vehicleFuel-=q.fuel;advanceSurvivalTime(G,q.minutes,{reason:'房車移動'});G.travelMapLocation=q.toId;
  const m=mapState(G);m.receipts.push(token.id);m.receipts=m.receipts.slice(-1000);m.lastTrip={id:token.id,fromId:q.fromId,toId:q.toId,fuel:q.fuel,energy:q.energy};m.searchCredit=q.stop.siteId?{tripId:token.id,siteId:q.stop.siteId}:null;
  return {ok:true,fuel:q.fuel,energy:q.energy,message:`已抵達${q.stop.label} · 燃油 −${q.fuel} · 體力 −${q.energy}`};
 });}finally{mapTrips.delete(G);}
}
function mapScreen(G,{maps,core=null,previewId=null,onEnter=()=>{},onChange=()=>{},...options}){
 const stops=travelStops(maps),origin=stops.some(s=>s.id===G.travelMapLocation)?G.travelMapLocation:'home';let ticket=null;
 const act=fn=>core?core.act(fn):fn(G),quote=stop=>mapTravelQuote(G,stops,stop.id);
 return mountTravelMap({...options,maps,start:origin,selectedId:stops.find(s=>s.siteId===previewId)?.id||previewId,getStatusText:()=>`第 ${G.day} 日 · ${survivalTime(G)}　燃油 ${Math.round(G.vehicleFuel)}/100 · 體力 ${G.stamina}/100`,departureNote:'抵達結算燃油與體力',getEntryDetails:stop=>{const q=quote(stop);return {ok:q.ok,note:q.ok?q.local?'已在此處，不耗資源':`抵達：燃油 −${q.fuel} · 體力 −${q.energy} · ${q.minutes} 分鐘`:q.message};},onDepart:stop=>{const result=act(()=>beginMapTravel(G,stops,stop.id));if(result.ok)ticket=result.token;return result;},onCancel:()=>{cancelMapTravel(G,ticket);ticket=null;},onArrive:()=>{const result=act(()=>arriveMapTravel(G,stops,ticket));ticket=null;if(result.ok)onChange();return result;},onEnter:id=>onEnter(id==='house'?{id:'house',mapId:'house'}:stops.find(s=>s.id===id))});
}
export const MOD_map={data:{sites:SCAVENGE_SITES,places:TRAVEL_PLACES,searches:TRAVEL_SEARCHES},state:()=>({version:1,tripSeq:0,receipts:[],lastTrip:null,searchCredit:null}),screen:mapScreen,hooks:{}};
