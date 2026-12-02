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
// These baselines follow the painted shelf, not the walkable floor. The same plot
// drives its room plants, close-up and garden card, so no decorative mature crops remain.
export const GARDEN_PLANTERS=Object.freeze([
 {id:0,points:[[.035,.487],[.102,.469],[.173,.450],[.240,.432],[.298,.417]],height:.050},
 {id:1,points:[[.093,.592],[.154,.574],[.214,.554],[.259,.536]],height:.047},
 {id:2,points:[[.333,.558],[.382,.558]],height:.032},
 {id:3,points:[[.333,.590],[.382,.590]],height:.032}
]);
// Bilinear positions belong to each painted soil surface, independently of the floor.
// q: near-back, far-back, far-front, near-front; t advances towards the far end.
export function gardenSoilPoint(q,t,v=.54){return [0,1].map(i=>(q[0][i]*(1-t)+q[1][i]*t)*(1-v)+(q[3][i]*(1-t)+q[2][i]*t)*v);}
export function gardenPlantSprites(state,pack){
 const atlas=pack.gardenGrowth;if(!atlas)return [];
 return (atlas.planters||GARDEN_PLANTERS).flatMap(planter=>{
  const stage=gardenStage(state,state.plots?.[planter.id]);if(stage.frame<0)return [];
  const frame=atlas.frames[stage.frame],anchor=atlas.groundAnchors?.[stage.frame]||atlas.groundAnchor||[.5,1],sites=planter.soil?planter.slots.map(t=>[...gardenSoilPoint(planter.soil,t),1-t*(1-(planter.farScale??1))]):planter.points.map(p=>[...p,1]);
  return sites.map(([u,v,scale],i)=>{const rect=atlas.plantFrames?.[stage.frame]?.[i%3]||frame,height=planter.height*scale,width=height*pack.composedRoom.height/pack.composedRoom.width*rect[2]/rect[3];return {plot:planter.id,stage:stage.id,frame:stage.frame,rect,u,v,width,height,anchor};}).sort((a,b)=>a.v-b.v);
 });
}
export function gardenRims(state,pack,plots=[0,1,2,3]){return (pack.gardenGrowth?.planters||[]).filter(p=>plots.includes(p.id)&&state.plots?.[p.id]&&p.rim).map(p=>({plot:p.id,points:p.rim}));}
export function gardenRimMarkup(state,pack,box,roomURL,plots){if(!roomURL)return '';const room=pack.composedRoom;return gardenRims(state,pack,plots).map(r=>`<svg x="${box.x}" y="${box.y}" width="${box.width}" height="${box.height}" viewBox="0 0 ${room.width} ${room.height}" preserveAspectRatio="none" data-garden-rim="${r.plot}" style="clip-path:polygon(${r.points.map(([u,v])=>`${u*100}% ${v*100}%`).join(',')})"><image href="${roomURL}" width="${room.width}" height="${room.height}"/></svg>`).join('');}
// Map only one source rectangle into a viewport with the same aspect ratio.
// A root SVG with a non-zero viewBox and `meet` can expose neighbouring atlas
// cells in its letterbox; shifting the image into a zero-origin nested viewport
// keeps the crop exact even inside a wide card or a tall mobile preview.
export function gardenFrameMarkup(atlas,rect,url,attributes=''){
 const [x,y,w,h]=rect;
 return `<svg ${attributes} viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" overflow="hidden"><image x="${-x}" y="${-y}" href="${url}" width="${atlas.width}" height="${atlas.height}"/></svg>`;
}
export function gardenSpriteMarkup(stage,pack,url,planterURL=''){
 const a=pack.gardenGrowth;if(a?.integratedSoil)return `<svg class="garden-growth-art" viewBox="0 0 160 120" preserveAspectRatio="xMidYMid meet" overflow="hidden" role="img" aria-label="${stage.name}" data-growth-stage="${stage.id}" data-integrated-soil="true">${gardenFrameMarkup(a,a.frames[Math.max(0,stage.frame)],url,`x="0" y="0" width="160" height="106.6667" ${stage.frame>=0?`data-garden-crop="${stage.frame}"`:''}`)}</svg>`;const planter=pack.gardenPlanter,base=planter&&planterURL?`<image href="${planterURL}" x="12" y="65" width="136" height="51" preserveAspectRatio="xMidYMid meet"/>`:'<path fill="#b8a184" d="M12 70h136l-7 39H19z"/><path fill="#674c39" d="M19 74h122l-4 17H23z"/>';
 let plant='';if(a&&stage.frame>=0){const r=a.frames[stage.frame],anchor=a.groundAnchors?.[stage.frame]||a.groundAnchor||[.5,1],h=72,w=h*r[2]/r[3];plant=gardenFrameMarkup(a,r,url,`x="${80-w*anchor[0]}" y="${84-h*anchor[1]}" width="${w}" height="${h}" data-garden-crop="${stage.frame}"`);}
 return `<svg class="garden-growth-art" viewBox="0 0 160 120" preserveAspectRatio="xMidYMid meet" overflow="hidden" role="img" aria-label="${stage.name}" data-growth-stage="${stage.id}">${base}${plant}</svg>`;
}
export function gardenSceneMarkup(state,pack,roomURL,growthURL,surfaces=null){
 const a=pack.composedRoom,crops=pack.gardenGrowth,images=crops?.integratedSoil?gardenSurfaceMarkup(state,pack,{x:0,y:0,width:a.width,height:a.height},surfaces):gardenPlantSprites(state,pack).map(p=>gardenFrameMarkup(crops,crops.frames[p.frame],growthURL,`x="${(p.u-p.width*p.anchor[0])*a.width}" y="${(p.v-p.height*p.anchor[1])*a.height}" width="${p.width*a.width}" height="${p.height*a.height}"`)).join(''),r=[0,a.height*.395,a.width*.435,a.height*.225];
 // The inner scene viewport also clips the room itself before the outer card fits it.
 return `<svg viewBox="0 0 ${r[2]} ${r[3]}" preserveAspectRatio="xMidYMid meet" aria-label="種植架與目前生長進度" overflow="hidden"><svg width="${r[2]}" height="${r[3]}" viewBox="${r.join(' ')}" preserveAspectRatio="none" overflow="hidden"><image href="${roomURL}" width="${a.width}" height="${a.height}"/>${images}${gardenRimMarkup(state,pack,{x:0,y:0,width:a.width,height:a.height},roomURL)}</svg></svg>`;
}
export function gardenOverlayMarkup(state,pack,box,url,plots=[2,3],roomURL='',surfaces=null){const a=pack.gardenGrowth;return (a?.integratedSoil?gardenSurfaceMarkup(state,pack,box,surfaces,plots):gardenPlantSprites(state,pack).filter(p=>plots.includes(p.plot)).map(p=>gardenFrameMarkup(a,a.frames[p.frame],url,`x="${box.x+box.width*(p.u-p.width*p.anchor[0])}" y="${box.y+box.height*(p.v-p.height*p.anchor[1])}" width="${box.width*p.width}" height="${box.height*p.height}"`)).join(''))+gardenRimMarkup(state,pack,box,roomURL,plots);}

export function gardenSurfaceSprites(state,pack,art,plots=[0,1,2,3]){if(!art)return [];return plots.flatMap(plot=>{const stage=gardenStage(state,state.plots?.[plot]);return stage.frame<0?[]:[{plot,stage:stage.id,rect:art.frames[plot*4+stage.frame],bounds:art.bounds[plot]}];});}
export function gardenSurfaceMarkup(state,pack,box,art,plots){const room=pack.composedRoom;return gardenSurfaceSprites(state,pack,art,plots).map(p=>{const[x,y,w,h]=p.bounds;return gardenFrameMarkup(art,p.rect,art.url,`x="${box.x+x/room.width*box.width}" y="${box.y+y/room.height*box.height}" width="${w/room.width*box.width}" height="${h/room.height*box.height}" data-integrated-bed="${p.plot}" data-bed-stage="${p.stage}"`);}).join('');}
