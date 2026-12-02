// Compatibility API. Existing callers retain their original import paths.
export {REBIRTH_PHASES} from '../content/events.js';
export {REBIRTH_CARDS} from '../content/cards.js';
export {initializeRebirth,rebirthRescueDue,rebirthPhase,startRebirth,reviewRebirthSupplies} from '../mods/state.js';
export {readRebirthDiary,rebirthDiary} from '../mods/diary.js';
export {rescueRebirthCard,drawRebirthCard,upgradeRebirthCard,setRebirthFormation} from '../mods/gacha.js';
export {prepareRebirthNight,startRebirthDefense,useRebirthDefenseSkill,stepRebirthDefense,settleRebirthDefense,claimRebirthMorning} from '../mods/night.js';
import {initializeRebirth,rebirthRescueDue} from '../mods/state.js';
import {REBIRTH_CARD_RULES} from '../content/cards.js';
import {isUnifiedCore,coreNow,initializeCoreState} from '../core/game.js';
import {createInventoryService} from './inventory.js';
import {performScavenge} from './survival.js';
import {rebirthFail} from '../mods/state.js';
export function dispatchRebirth(state,catalog,siteId,cardId,token){
 const c=initializeRebirth(state);if(!c.active||!c.daily.read||rebirthRescueDue(c)||!c.owned[cardId]||c.daily.prepared||(!isUnifiedCore(state)&&c.daily.actions>=REBIRTH_CARD_RULES.legacyDailyLimit))return rebirthFail(isUnifiedCore(state)?'先選好隊員，並在守夜準備前出征。':'先選好隊員，今日最多出征兩次。');
 const trial=JSON.parse(JSON.stringify(state));if(isUnifiedCore(state))initializeCoreState(trial,coreNow(state));const result=performScavenge(trial,catalog,siteId,token,{now:coreNow(state)});if(!result.ok)return result;
 trial.rebirth.daily.actions++;trial.rebirth.daily.lastDispatch={siteId,cardId};
 if(cardId==='police'&&result.injury){const refund=Math.ceil(result.injury/REBIRTH_CARD_RULES.dispatch.police.injuryDivisor);trial.hp=Math.min(100,trial.hp+refund);result.injury-=refund;}
 if(cardId==='chef')trial.energy=Math.min(100,trial.energy+REBIRTH_CARD_RULES.dispatch.chef.energy);
 if(cardId==='engineer'){const inv=createInventoryService(trial,catalog,{canUseWarehouse:()=>false});const extra=inv.receive(REBIRTH_CARD_RULES.dispatch.engineer.item,REBIRTH_CARD_RULES.dispatch.engineer.quantity);if(extra.ok)result.loot.push({id:REBIRTH_CARD_RULES.dispatch.engineer.item,quantity:REBIRTH_CARD_RULES.dispatch.engineer.quantity,pending:extra.pending});}
 for(const key of ['inventory','survival','day','hp','energy','rebirth',...(isUnifiedCore(state)?['stamina','staminaAt']:[]),...(state.map?['map']:[])])state[key]=trial[key];if(trial.inventoryOverflowNotice)state.inventoryOverflowNotice=true;
 return {...result,message:'隊伍已帶回物資。'};
}
