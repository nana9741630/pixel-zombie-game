import {chapterCardBattleComplete} from './chapter-card-battle.js';
import {REBIRTH_CHAPTER_VARIANTS,REBIRTH_CHAPTER_RULES} from '../content/events.js';
import {REBIRTH_CARD_RULES} from '../content/cards.js';
import {advanceSurvivalTime} from './survival.js';
import {startRebirth,rescueRebirthCard,initializeRebirth} from './rebirth.js';
import {REBIRTH_CHAPTER_LINES} from './rebirth-content.js';
const chapterFail=message=>({ok:false,message});
export function beginRebirthChapter(state){const c=initializeRebirth(state);if(c.active||c.chapter)return chapterFail('已有旅程進度，保留原本故事。');c.chapter={step:'alley',pick:null,helped:null,paid:false,position:0,direction:1,left:REBIRTH_CHAPTER_RULES.defaultWindow,window:REBIRTH_CHAPTER_RULES.defaultWindow,retries:0};return {ok:true};}
export function rebirthChapterScene(state){const c=initializeRebirth(state),s=c.chapter;if(!s||s.step==='done')return null;const key=s.step;if(REBIRTH_CHAPTER_LINES[key])return REBIRTH_CHAPTER_LINES[key];
 const variant=key==='dog'?'dog_'+c.dog:key==='girl-result'?s.helped?'girl_helped':s.pick==='chef'?'girl_chef':'girl_other':key==='reunion'?'reunion_'+s.helped:['jab','rescued'].includes(key)?key+'_'+s.pick:null;return variant&&REBIRTH_CHAPTER_VARIANTS[variant]?{...REBIRTH_CHAPTER_VARIANTS[variant]}:null;
}
export function advanceRebirthChapter(state,choice='next'){
 const c=initializeRebirth(state),s=c.chapter;if(!s||s.step==='done')return chapterFail('這段故事已記錄。');const key=s.step;
 if(key==='alley'){if(!['living','ghost'].includes(choice))return chapterFail('選擇是否救狗。');const result=startRebirth(state,choice);if(!result.ok)return result;s.step='bitten';}
 else if(key==='bitten'&&choice==='next')s.step='waking';else if(key==='waking'&&choice==='next')s.step='dog';else if(key==='dog'&&choice==='next')s.step='shop';
 else if(key==='shop'){if(s.paid)return chapterFail('血清已領取。');if(choice==='buy'){if(state.gold<REBIRTH_CHAPTER_RULES.serumCost)return chapterFail('金幣不足，可使用教學援助。');state.gold-=REBIRTH_CHAPTER_RULES.serumCost;}else if(choice!=='relief'||state.gold>=REBIRTH_CHAPTER_RULES.serumCost)return chapterFail('請先取得血清。');s.paid=true;c.serum=REBIRTH_CHAPTER_RULES.serumAmount;c.daily.read=true;s.step='dossier';}
 else if(key==='dossier'){if(!REBIRTH_CARD_RULES.main.includes(choice))return chapterFail('選擇一位救援對象。');s.pick=choice;if(state.survival.minute<REBIRTH_CARD_RULES.rescueMinute)advanceSurvivalTime(state,REBIRTH_CARD_RULES.rescueMinute-state.survival.minute,{resting:true,reason:'前往教學救援'});s.step=choice==='chef'?'girl':'jab';}
 else if(key==='girl'){if(!['help','leave'].includes(choice))return chapterFail('先回應小女孩。');s.helped=choice==='help';c.helped=s.helped;if(!s.helped&&s.pick==='chef')state.gold+=REBIRTH_CHAPTER_RULES.girlCoin;s.window=s.pick==='chef'&&!s.helped?REBIRTH_CHAPTER_RULES.hardWindow:REBIRTH_CHAPTER_RULES.defaultWindow;s.left=s.window;s.step='girl-result';}
 else if(key==='girl-result'&&choice==='next')s.step=s.pick==='chef'?'jab':'outcome';
 else if(key==='rescued'&&choice==='next')s.step=s.pick==='chef'?'reunion':'girl';
 else if(key==='reunion'&&choice==='next')s.step='outcome';
 else if(key==='outcome'&&choice==='next'){if(!chapterCardBattleComplete(state))return chapterFail('先完成第一章教學戰，再繼續旅程。');s.step='done';c.daily.read=true;}
 else return chapterFail('先完成畫面中的動作。');return {ok:true};
}
export function stepRebirthInjection(state,dt){const s=state.rebirth?.chapter;if(s?.step!=='jab'||!Number.isFinite(dt)||dt<=0||dt>REBIRTH_CHAPTER_RULES.stepMax)return;let p=s.position+s.direction*dt*REBIRTH_CHAPTER_RULES.pointerSpeed;if(p>1){p=2-p;s.direction=-1;}if(p<0){p=-p;s.direction=1;}s.position=p;s.left-=dt;if(s.left<=0){s.left=s.window;s.retries++;}}
export function injectRebirthSerum(state){const s=state.rebirth?.chapter;if(s?.step!=='jab')return chapterFail('目前沒有需要注射的對象。');if(s.position<REBIRTH_CHAPTER_RULES.hitMin||s.position>REBIRTH_CHAPTER_RULES.hitMax)return chapterFail('再靠近亮色區域一些；教學不會消耗額外血清。');const result=rescueRebirthCard(state,s.pick,{chapter:true});if(result.ok)s.step='rescued';return result;}
