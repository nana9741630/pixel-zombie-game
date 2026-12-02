// Shared legacy progress remains in G.rebirth; module namespaces contain only private state.
import {REBIRTH_CARDS,REBIRTH_CARD_RULES} from '../content/cards.js';
import {REBIRTH_DEFENSE_RULES} from '../content/zombies.js';
export const rebirthMain=REBIRTH_CARD_RULES.main,rebirthCard=id=>REBIRTH_CARDS.find(c=>c.id===id),rebirthFail=message=>({ok:false,message});
export const economyFail=message=>({ok:false,message}),economyClone=s=>JSON.parse(JSON.stringify(s));
export const rebirthButton=(label,action,extra='')=>`<button type="button" data-rebirth="${action}" ${extra}>${label}</button>`;
function syncRebirthDate(state,c){
 if(state.core?.version===1){
  if(c.battle&&!Number.isSafeInteger(c.battle.day))c.battle.day=c.day;
  if(c.day!==state.day){if(c.active)c.previousClock??={worldDay:state.day,campaignDay:c.day};c.day=state.day;}
 }
 return c;
}
export function initializeRebirth(state){
 const raw=state.rebirth;if(raw&&raw.version!==1)throw new Error('重生日程版本不支援，請保留原存檔。');if(raw){raw.buildings??={farm:0,wall:0,work:0};raw.operations??=0;raw.wish??=0;if(raw.battle){raw.battle.maxBase??=REBIRTH_DEFENSE_RULES.base;raw.battle.total??=REBIRTH_DEFENSE_RULES.enemyCount;raw.battle.laneSkillAt??=Array.from({length:REBIRTH_DEFENSE_RULES.lanes},()=>-REBIRTH_CARD_RULES.skillCooldown);raw.battle.slowUntil??=Array(REBIRTH_DEFENSE_RULES.lanes).fill(0);}return syncRebirthDate(state,raw);}
 const next=state.rebirth={version:1,active:false,dog:null,day:1,seed:((state.survival?.seed||42)^219641)>>>0,draws:0,pity:0,tickets:1,serum:0,owned:{},formation:[null,null,null],daily:{worldDay:state.day,read:false,actions:0,reviewed:false,prepared:false,won:false},attempt:0,battle:null,claimed:[],lastDraw:null,buildings:{farm:0,wall:0,work:0},operations:0,wish:0};return syncRebirthDate(state,next);
}
export function rebirthRescueDue(c){const n=rebirthMain.filter(id=>c.owned[id]).length;return n<rebirthMain.length&&c.day>=REBIRTH_CARD_RULES.rescueDays[n];}
export function rebirthPhase(state){const c=initializeRebirth(state);if(c.chapter&&c.chapter.step!=='done')return 'chapter';if(!c.active)return 'prologue';if(!c.daily.read)return 'diary';if(rebirthRescueDue(c))return 'rescue';if(c.daily.actions<1)return 'day';if(!c.daily.reviewed)return 'supplies';if(!c.daily.prepared)return 'prepare';if(!c.daily.won)return 'night';return 'report';}
export function startRebirth(state,dog){const c=initializeRebirth(state);if(c.active||!['living','ghost'].includes(dog))return rebirthFail('這次選擇已記錄。');c.active=true;c.dog=dog;return {ok:true};}
export function reviewRebirthSupplies(state){const c=initializeRebirth(state);if(!c.active||c.daily.actions<1)return rebirthFail('先完成一次白天出征。');c.daily.reviewed=true;return {ok:true};}
export function rebirthManagementOpen(state){const c=initializeRebirth(state);return c.active&&(!c.chapter||c.chapter.step==='done')&&!c.daily.prepared&&c.battle?.status!=='running';}
const rebirthLifecycleModules=new WeakMap();
export function resetRebirthLifecycle(G){rebirthLifecycleModules.set(G,new Set());}
export function activateRebirthLifecycle(G,id){if(!rebirthLifecycleModules.has(G))resetRebirthLifecycle(G);rebirthLifecycleModules.get(G).add(id);}
export function hasRebirthLifecycle(G,id){return rebirthLifecycleModules.get(G)?.has(id)===true;}
