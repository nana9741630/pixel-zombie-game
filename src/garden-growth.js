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
export function sowGardenPlot(state,index){if(!Number.isInteger(index)||index<0||index>=4)return {ok:false,message:'找不到菜圃。'};if(state.plots[index])return {ok:false,message:'這盆已經種下作物。'};if(state.gold<5||state.energy<5)return {ok:false,message:'播種需要 5 金幣與 5 體力。'};state.gold-=5;state.energy-=5;state.plots[index]={day:state.day,minute:state.survival?.minute??480,crop:'carrot'};return {ok:true,message:'種籽已播下。照料或推進遊戲時間，會慢慢發芽。'};}
export function harvestGardenPlot(state,index){const plot=state.plots?.[index];if(gardenStage(state,plot).id!=='fruiting')return {ok:false,message:'作物還沒結果，先讓它慢慢長大。'};state.carrots+=2;state.harvests=(state.harvests||0)+1;state.plots[index]=null;return {ok:true,message:'收穫蘿蔔 ×2，菜盆已回到空盆。'};}
// These baselines follow the painted shelf, not the walkable floor. The same plot
// drives its room plants, close-up and garden card, so no decorative mature crops remain.
export const GARDEN_PLANTERS=Object.freeze([
 {id:0,points:[[.035,.487],[.102,.469],[.173,.450],[.240,.432],[.298,.417]],height:.050},
 {id:1,points:[[.093,.592],[.154,.574],[.214,.554],[.259,.536]],height:.047},
 {id:2,points:[[.333,.558],[.382,.558]],height:.032},
 {id:3,points:[[.333,.590],[.382,.590]],height:.032}
]);
export function gardenPlantSprites(state,pack){const atlas=pack.gardenGrowth;if(!atlas)return [];return (atlas.planters||GARDEN_PLANTERS).flatMap(planter=>{const stage=gardenStage(state,state.plots?.[planter.id]);if(stage.frame<0)return [];const frame=atlas.frames[stage.frame],height=planter.height,width=height*pack.composedRoom.height/pack.composedRoom.width*frame[2]/frame[3],anchor=atlas.groundAnchors?.[stage.frame]||atlas.groundAnchor||[.5,1];return planter.points.map(([u,v])=>({plot:planter.id,stage:stage.id,frame:stage.frame,u,v,width,height,anchor}));});}
export function gardenSpriteMarkup(stage,pack,url){const a=pack.gardenGrowth;if(!a||stage.frame<0)return '<span class="garden-empty-soil" aria-hidden="true"></span>';const r=a.frames[stage.frame];return `<svg class="garden-growth-art" overflow="hidden" viewBox="${r.join(' ')}" preserveAspectRatio="xMidYMax meet" role="img" aria-label="${stage.name}" data-growth-stage="${stage.id}"><image href="${url}" width="${a.width}" height="${a.height}"/></svg>`;}
export function gardenSceneMarkup(state,pack,roomURL,growthURL){const a=pack.composedRoom,crops=pack.gardenGrowth,images=gardenPlantSprites(state,pack).map(p=>`<svg x="${(p.u-p.width*p.anchor[0])*a.width}" y="${(p.v-p.height*p.anchor[1])*a.height}" width="${p.width*a.width}" height="${p.height*a.height}" viewBox="${crops.frames[p.frame].join(' ')}" preserveAspectRatio="none" overflow="hidden"><image href="${growthURL}" width="${crops.width}" height="${crops.height}"/></svg>`).join('');return `<svg viewBox="0 ${a.height*.395} ${a.width*.435} ${a.height*.225}" preserveAspectRatio="xMidYMid meet" aria-label="種植架與目前生長進度" overflow="hidden"><image href="${roomURL}" width="${a.width}" height="${a.height}"/>${images}</svg>`;}
export function gardenOverlayMarkup(state,pack,box,url,plots=[2,3]){const a=pack.gardenGrowth;return gardenPlantSprites(state,pack).filter(p=>plots.includes(p.plot)).map(p=>`<svg x="${box.x+box.width*(p.u-p.width*p.anchor[0])}" y="${box.y+box.height*(p.v-p.height*p.anchor[1])}" width="${box.width*p.width}" height="${box.height*p.height}" viewBox="${a.frames[p.frame].join(' ')}" preserveAspectRatio="none" overflow="hidden"><image href="${url}" width="${a.width}" height="${a.height}"/></svg>`).join('');}
