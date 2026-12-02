import {INVENTORY_RECIPES} from '../content/recipes.js';
import {SURVIVAL_RULES} from '../content/items.js';
import {CORE_RULES,isUnifiedCore,coreTransaction} from '../core/game.js';
import {advanceSurvivalTime} from './survival-state.js';
import {recordQuestCooking} from './quest-state.js';
import {cookingPanel} from '../src/survival-ui.js';
import {COOKING_RULES} from '../content/recipes.js';
import {COOKING_STEPS} from '../content/recipes.js';
export {COOKING_STEPS};
export function cookingPosition(seconds,speed){const phase=((seconds*speed)%2+2)%2;return phase<=1?phase:2-phase;}
export function cookingScore(position,center,tolerance=COOKING_RULES.tolerance){return Math.max(0,Math.min(100,Math.round(100-Math.abs(position-center)/tolerance*100)));}
export function cookingOutcome(scores){if(scores.length!==3||scores.some(n=>!Number.isFinite(n)||n<0||n>100))throw new Error('需要三次有效的火候成績。');const score=Math.round(scores.reduce((a,b)=>a+b,0)/3);return {score,quality:score>=COOKING_RULES.perfectScore?COOKING_RULES.perfectQuality:score>=COOKING_RULES.goodScore?COOKING_RULES.goodQuality:COOKING_RULES.normalQuality,bowls:score>=COOKING_RULES.perfectScore?COOKING_RULES.perfectBowls:COOKING_RULES.normalBowls};}
export class CookingSession{
 constructor({slow=false}={}){this.slow=slow;this.scores=[];this.elapsed=0;this.phase='ready';}
 start(){if(this.phase!=='ready')return false;this.phase='playing';return true;}
 update(seconds){if(this.phase==='playing')this.elapsed+=Math.max(0,Math.min(.1,seconds));return this.position;}
 get step(){return COOKING_STEPS[this.scores.length]||COOKING_STEPS[2];}
 get position(){return cookingPosition(this.elapsed,this.step.speed*(this.slow?.5:1));}
 hit(){if(this.phase!=='playing')return null;const score=cookingScore(this.position,this.step.center,this.slow?COOKING_RULES.slowTolerance:COOKING_RULES.tolerance);this.scores.push(score);this.elapsed=0;if(this.scores.length===3){this.phase='finished';return {roundScore:score,outcome:cookingOutcome(this.scores)};}return {roundScore:score,outcome:null};}
 cancel(){this.phase='canceled';}
}
export function mountCookingGame(root,{practice=false,ingredientsLabel='2 根蘿蔔',onComplete,onCancel}){
 const slow=matchMedia('(prefers-reduced-motion: reduce)').matches,session=new CookingSession({slow}),abort=new AbortController(),signal=abort.signal;let frame=0,last=0,disposed=false;
 root.innerHTML=`<div class="cooking-minigame"><span class="eyebrow">A WARM MEAL, AFTER THE END</span><h3>${practice?'火候練習':'為今晚煮一碗湯'}</h3><p class="cooking-instructions">${practice?'練習不消耗材料，也不發放食物。':'完成三次火候挑戰才消耗 2 根蘿蔔。'}<br>指針進入亮色區時，點下方按鈕。完美火候可煮出 2 碗湯。</p><div class="mini-campfire" aria-hidden="true"><span class="mini-steam">〰</span><div class="mini-pot"></div><span class="mini-flame">♨</span></div><div class="cooking-round-label"><span id="cooking-step">準備好了嗎？</span><span id="cooking-progress">0 / 3</span></div><div class="heat-meter" role="img" aria-label="火候指針與目標區域"><span class="heat-target"></span><span class="heat-center"></span><span class="heat-pointer"></span></div><div class="cooking-feedback" role="status" aria-live="polite">沒有時間限制，準備好再開始。</div><div class="cooking-scores" aria-label="三回合成績"><span>—</span><span>—</span><span>—</span></div><button class="btn cooking-hit" type="button">開始${practice?'練習':'料理'}</button><button class="btn secondary cooking-cancel" type="button">取消，保留材料</button><p class="empty">${slow?'已使用慢速指針與加寬目標區。':'可用觸控、滑鼠或聚焦按鈕後按空白鍵操作。'}切換頁面或關閉會取消本次挑戰。</p></div>`;
 root.querySelector('.cooking-instructions').firstChild.textContent=practice?'練習不消耗材料，也不發放食物。':`完成三次火候挑戰才消耗 ${ingredientsLabel}。`;
 const hitButton=root.querySelector('.cooking-hit'),feedback=root.querySelector('.cooking-feedback'),pointer=root.querySelector('.heat-pointer'),target=root.querySelector('.heat-target'),center=root.querySelector('.heat-center');
 function paint(){const step=session.step,halfWidth=slow?COOKING_RULES.slowTolerance:COOKING_RULES.tolerance;target.style.left=Math.max(0,step.center-halfWidth)*100+'%';target.style.width=(Math.min(1,step.center+halfWidth)-Math.max(0,step.center-halfWidth))*100+'%';center.style.left=step.center*100+'%';pointer.style.left=session.position*100+'%';root.querySelector('#cooking-step').textContent=session.phase==='ready'?'準備下鍋':step.name;root.querySelector('#cooking-progress').textContent=`${session.scores.length} / 3`;root.querySelectorAll('.cooking-scores span').forEach((el,i)=>{el.textContent=session.scores[i]===undefined?'—':session.scores[i]+' 分';});}
 function loop(time){frame=0;if(disposed||session.phase!=='playing')return;if(!document.hidden){session.update(last?(time-last)/1000:0);paint();}last=time;frame=requestAnimationFrame(loop);}
 function destroy(){if(disposed)return;disposed=true;if(frame)cancelAnimationFrame(frame);abort.abort();session.cancel();}
 hitButton.addEventListener('click',()=>{if(disposed)return;if(session.phase==='ready'){session.start();feedback.textContent='等待指針靠近亮色區的中心，再抓住火候。';hitButton.textContent='掌握火候';last=0;frame=requestAnimationFrame(loop);paint();return;}const result=session.hit();if(!result)return;paint();if(result.outcome){hitButton.disabled=true;onComplete(result.outcome);return;}feedback.textContent=`上一回合 ${result.roundScore} 分 · ${result.roundScore>=85?'剛剛好！':result.roundScore>=55?'香氣出來了。':'沒關係，下一次抓準一點。'}`;}, {signal});
 root.querySelector('.cooking-cancel').addEventListener('click',()=>{destroy();onCancel();},{signal});document.addEventListener('visibilitychange',()=>{last=0;if(session.phase==='playing')feedback.textContent=document.hidden?'已暫停，回到畫面後繼續。':'已繼續，等指針靠近亮色區中心再點擊。';},{signal});paint();hitButton.focus();return {destroy};
}

// Only a live completed minigame may settle; cancellation and reload retire its ticket.
const cookingAttempts=new WeakMap();
export function beginCookingAttempt(G,recipeId,{practice=false}={}){if(!Object.hasOwn(INVENTORY_RECIPES,recipeId))return {ok:false,message:'找不到這道料理。'};const attempt=Object.freeze({recipeId,practice});cookingAttempts.set(G,attempt);return {ok:true,attempt};}
export function cancelCookingAttempt(G,attempt){if(cookingAttempts.get(G)!==attempt)return false;cookingAttempts.delete(G);return true;}
export function completeCookingAttempt(G,service,attempt,result){
 if(!attempt||cookingAttempts.get(G)!==attempt)return {ok:false,message:'這次料理已取消或已結算。'};
 try{return coreTransaction(G,()=>{
  const r=COOKING_RULES;if(!result||!Number.isInteger(result.score)||result.score<0||result.score>100||result.bowls!==(result.score>=r.perfectScore?r.perfectBowls:r.normalBowls))return {ok:false,message:'火候成績不正確，未消耗材料。'};
  if(attempt.practice){G.cookingBest=Math.max(G.cookingBest||0,result.score);return {ok:true,practice:true};}
  const energy=isUnifiedCore(G)?0:SURVIVAL_RULES.cookEnergy;if(G.energy<energy)return {ok:false,message:'體力不足，未消耗材料。'};
  const consumed=service.consumeRecipe(attempt.recipeId);if(!consumed.ok)return consumed;
  G.energy-=energy;advanceSurvivalTime(G,SURVIVAL_RULES.cookMinutes,{reason:'料理'});G.food+=result.bowls;G.cooked++;recordQuestCooking(G,attempt.recipeId,result.bowls);G.cookingBest=Math.max(G.cookingBest||0,result.score);return {ok:true,used:consumed.used};
 });}finally{if(cookingAttempts.get(G)===attempt)cookingAttempts.delete(G);}
}
export const MOD_cook={data:{recipes:INVENTORY_RECIPES,steps:COOKING_STEPS,rules:COOKING_RULES,soupRecovery:CORE_RULES.soupRecovery},state:()=>({version:1}),screen(G,{view='panel',service,recipeId='vegetable_soup',root,...options}={}){return view==='game'?mountCookingGame(root,options):cookingPanel(service,recipeId,G.cookingBest);},hooks:{}};
