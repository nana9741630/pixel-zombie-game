import {isUnifiedCore} from '../core/game.js';
export const GARDEN_STAGES=Object.freeze([
 {id:'empty',name:'空盆',frame:-1},{id:'sown',name:'種籽',frame:0},{id:'sprout',name:'發芽',frame:1},{id:'growing',name:'長大',frame:2},{id:'fruiting',name:'結果',frame:3}
]);
// Game time only. Legacy day-only crops keep their original next-day harvest deadline.
export function gardenStage(state,plot){
 if(!plot)return GARDEN_STAGES[0];if(state.day>plot.day)return GARDEN_STAGES[4];
 if(!Number.isInteger(plot.minute))return GARDEN_STAGES[3];
 const elapsed=Math.max(0,(state.day-plot.day)*1440+(state.survival?.minute??480)-plot.minute);
 return GARDEN_STAGES[elapsed<30?1:elapsed<180?2:3];
}
export function gardenNextStageMinutes(state,plot){const stage=gardenStage(state,plot);if(stage.id==='empty'||stage.id==='fruiting')return 0;const now=state.survival?.minute??480,elapsed=Math.max(0,(state.day-plot.day)*1440+now-(plot.minute??now));return stage.id==='sown'?Math.max(1,30-elapsed):stage.id==='sprout'?Math.max(1,180-elapsed):1440-now;}
export function sowGardenPlot(state,index){if(!Number.isInteger(index)||index<0||index>=4)return {ok:false,message:'找不到菜圃。'};if(state.plots[index])return {ok:false,message:'這盆已經種下作物。'};if(state.gold<5||!isUnifiedCore(state)&&state.energy<5)return {ok:false,message:isUnifiedCore(state)?'播種需要 5 金幣。':'播種需要 5 金幣與 5 體力。'};state.gold-=5;if(!isUnifiedCore(state))state.energy-=5;state.plots[index]={day:state.day,minute:state.survival?.minute??480,crop:'carrot'};return {ok:true,message:'種籽已播下。照料或推進遊戲時間，會慢慢發芽。'};}
export function harvestGardenPlot(state,index){const plot=state.plots?.[index];if(gardenStage(state,plot).id!=='fruiting')return {ok:false,message:'作物還沒結果，先讓它慢慢長大。'};state.carrots+=2;state.harvests=(state.harvests||0)+1;state.plots[index]=null;return {ok:true,message:'收穫蘿蔔 ×2，菜盆已回到空盆。'};}
