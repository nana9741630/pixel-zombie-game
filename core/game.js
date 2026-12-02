import {CORE_RULES} from '../content/items.js';
export {CORE_RULES};
import {createHooks} from './hooks.js';
const coreRuntimes=new WeakMap(),coreEndingDays=new WeakSet(),coreCap=n=>Math.max(0,Math.min(CORE_RULES.maxStamina,n));
export const isUnifiedCore=state=>state?.core?.version===1;
export const coreNow=state=>coreRuntimes.get(state)?.now()??Date.now();
export function initializeCoreState(state,now=Date.now()){
 if(state.core&&state.core.version!==1)throw new Error('核心存檔版本不支援，原存檔不覆蓋。');
 state.core??={version:1,startedDay:null,lastEndedDay:null,dayReceipts:[],nightReceipts:[]};
 state.core.dayReceipts??=[];state.core.nightReceipts??=[];
 if(!Array.isArray(state.core.dayReceipts)||!Array.isArray(state.core.nightReceipts))throw new Error('核心結算紀錄無法讀取。');
 state.stamina=coreCap(Number.isFinite(state.stamina)?state.stamina:Number.isFinite(state.energy)?state.energy:CORE_RULES.maxStamina);
 state.staminaAt=Number.isFinite(state.staminaAt)&&state.staminaAt>=0?state.staminaAt:now;
 Object.defineProperty(state,'energy',{enumerable:true,configurable:true,get(){return state.stamina;},set(value){if(Number.isFinite(value))state.stamina=coreCap(value);}});
 settleStamina(state,now);return state;
}
export function settleStamina(state,now=coreNow(state)){
 if(!isUnifiedCore(state)||!Number.isFinite(now)||now<state.staminaAt)return 0;
 const before=state.stamina;if(before>=CORE_RULES.maxStamina){state.staminaAt=now;return 0;}
 const ticks=Math.floor((now-state.staminaAt)/CORE_RULES.staminaInterval);if(!ticks)return 0;
 state.stamina=coreCap(before+ticks);state.staminaAt+=ticks*CORE_RULES.staminaInterval;
 if(state.stamina===CORE_RULES.maxStamina)state.staminaAt=now; // Full stamina never banks time, including fractional time.
 return state.stamina-before;
}
export function recoverStamina(state,amount,now=coreNow(state)){
 if(!Number.isFinite(amount)||amount<0)throw new Error('體力回復數值不正確。');settleStamina(state,now);const before=state.stamina;state.stamina=coreCap(before+amount);if(state.stamina===CORE_RULES.maxStamina)state.staminaAt=now;return state.stamina-before;
}
export function spendStamina(state,amount,now=coreNow(state)){
 if(!Number.isFinite(amount)||amount<0)return false;settleStamina(state,now);if(state.stamina<amount)return false;state.stamina-=amount;return true;
}
function coreRestore(state,snapshot){const accessors=Object.fromEntries(Object.entries(Object.getOwnPropertyDescriptors(state)).filter(([,d])=>d.get||d.set));for(const key of Object.keys(state))delete state[key];Object.assign(state,snapshot);Object.defineProperties(state,accessors);}
export function coreTransaction(state,action){const before=JSON.parse(JSON.stringify(state));try{const result=action();if(result?.ok===false)coreRestore(state,before);return result;}catch(error){coreRestore(state,before);throw error;}}
export function coreItemEffects(state,id,effects){return isUnifiedCore(state)&&id==='vegetable_soup'&&effects?{...effects,energy:CORE_RULES.soupRecovery}:effects;}
export function recordCoreNight(state,result,token=result?.id){
 if(!isUnifiedCore(state)||!token||!['won','lost'].includes(result?.status))return false;
 const key=String(token);if(state.core.nightReceipts.includes(key))return false;
 return coreTransaction(state,()=>{state.core.nightReceipts.push(key);state.core.nightReceipts=state.core.nightReceipts.slice(-100);coreRuntimes.get(state)?.hooks.emit('onNight',result);return true;});
}
export function endCoreDay(state,{reason='sleep',token=reason+':'+state.day,expectedDay=state.day,recovery=0}={}){
 if(coreEndingDays.has(state)||!isUnifiedCore(state)||!['sleep','night','debug'].includes(reason)||expectedDay!==state.day||state.core.dayReceipts.includes(String(token)))return {ok:false,message:'這一天已結算，或結算來源不正確。'};
 const snapshot=JSON.parse(JSON.stringify(state)),runtime=coreRuntimes.get(state),oldDay=state.day;coreEndingDays.add(state);
 try{state.core.dayReceipts.push(String(token));state.core.dayReceipts=state.core.dayReceipts.slice(-100);runtime?.hooks.emit('onDayEnd');state.day++;state.core.lastEndedDay=oldDay;if(recovery)recoverStamina(state,recovery);state.core.startedDay=state.day;runtime?.hooks.emit('onDayStart');return {ok:true,day:state.day,days:1};}catch(error){coreRestore(state,snapshot);throw error;}finally{coreEndingDays.delete(state);}
}
export function createGameCore({state,store=null,now=()=>Date.now(),modules=[],observeState=()=>({onItem:{},onBond:{}})}){
 initializeCoreState(state,now());const hooks=createHooks(state),runtime={hooks,now};coreRuntimes.set(state,runtime);
 for(const [id,module]of modules){if(['core','stamina','staminaAt','energy','day','inventory','rebirth','npcProgress'].includes(id))throw new Error('模組不可覆蓋核心或舊存檔欄位。');hooks.register(id,module);}
 const readObservation=()=>structuredClone(observeState(state));let observed=readObservation(),observing=false;
 function observe(){if(observing)return;const checkpoint=observed,before=JSON.parse(JSON.stringify(state));observing=true;try{for(let pass=0;pass<100;pass++){const next=readObservation(),previous=observed;observed=next;let changed=false;for(const [kind,event]of [['onItem','onItem'],['onBond','onBond']])for(const id of new Set([...Object.keys(previous[kind]),...Object.keys(next[kind])])){const delta=(next[kind][id]||0)-(previous[kind][id]||0);if(delta){changed=true;hooks.emit(event,id,delta);}}if(!changed)return;}throw new Error('狀態事件循環過多。');}catch(error){coreRestore(state,before);observed=checkpoint;throw error;}finally{observing=false;}}
 return {
  state,hooks,now,observe,
  start(){if(state.core.startedDay!==state.day)coreTransaction(state,()=>{state.core.startedDay=state.day;hooks.emit('onDayStart');return {ok:true};})},
  tick(){return settleStamina(state,now());},
  save(){settleStamina(state,now());observe();return store?.write(state)??{ok:true};},
  endDay(options){const result=endCoreDay(state,options);if(result.ok){observe();store?.write(state);}return result;},
  act(action){settleStamina(state,now());const checkpoint=observed;try{const result=coreTransaction(state,()=>{const value=action(state);if(value?.ok!==false)observe();return value;});store?.write(state);return result;}catch(error){observed=checkpoint;throw error;}},
  setStamina(value){if(![0,50,100].includes(value))return false;settleStamina(state,now());state.stamina=value;if(value===100)state.staminaAt=now();return true;},
  fastForward(){state.staminaAt-=CORE_RULES.staminaInterval;return settleStamina(state,now());}
 };
}
