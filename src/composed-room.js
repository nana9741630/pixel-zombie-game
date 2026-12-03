import {ROOM_GRID,roomYSort} from './room-grid.js';

// A finished illustration, not a stretched background plus unrelated prop stickers.
// Coordinates and hit areas are authored against the complete, uncropped image.
export const COMPOSED_ROOM={floorTop:.36,floorBottom:.99,actorImageHeight:.19,spawn:{x:3.25,y:12.5}};
export const composedRoomEnabled=(state,pack)=>!!pack?.composedRoom&&state?.roomPresentation!=='custom';
export function composedRoomBox(viewWidth,viewHeight,imageWidth,imageHeight){
 const scale=Math.max(viewWidth/imageWidth,viewHeight/imageHeight),width=imageWidth*scale/viewWidth*720,height=imageHeight*scale/viewHeight*640;
 return {x:(720-width)/2,y:Math.min(0,640-height),width,height};
}
export function composedRoomMetrics(viewWidth,viewHeight,atlas){
 const box=composedRoomBox(viewWidth,viewHeight,atlas.frames[0][2],atlas.frames[0][3]),pixelAspect=viewHeight*720/(viewWidth*640);
 return {...box,bedLayout:atlas.bedLayout,grid:true,camera:'camper-composed',view:0,y:box.y+box.height*COMPOSED_ROOM.floorTop,height:box.height*(COMPOSED_ROOM.floorBottom-COMPOSED_ROOM.floorTop),pixelAspect,cellWidth:box.height*COMPOSED_ROOM.actorImageHeight/ROOM_GRID.actorHeight*pixelAspect,minScale:.85,maxScale:1,imageBox:box};
}
const floorY=v=>(v-COMPOSED_ROOM.floorTop)/(COMPOSED_ROOM.floorBottom-COMPOSED_ROOM.floorTop)*ROOM_GRID.depth;
const obstacle=(id,u,v,w,h)=>({id,x:u*6,y:floorY(v),w:w*6,h:h/(COMPOSED_ROOM.floorBottom-COMPOSED_ROOM.floorTop)*15});
export const COMPOSED_OBSTACLES=[
 obstacle('bed',.39,.36,.52,.238),obstacle('growing-shelves',0,.36,.285,.44),
 obstacle('solar-shelf',.285,.49,.15,.14),obstacle('kettle-kitchen',0,.80,.23,.20),
 obstacle('wicker-chair',.725,.60,.275,.15),obstacle('vegetable-basket',.79,.75,.21,.12),
 obstacle('bucket',0,.80,.18,.20)
];
export function composedRoomWalkable(point,padding=.12,obstacles=COMPOSED_OBSTACLES){return Number.isFinite(point?.x)&&Number.isFinite(point?.y)&&point.x>=.16&&point.x<=5.84&&point.y>=.16&&point.y<=14.84&&!obstacles.some(r=>point.x>r.x-padding&&point.x<r.x+r.w+padding&&point.y>r.y-padding&&point.y<r.y+r.h+padding);}
export function composedRoomFreePoint(preferred=COMPOSED_ROOM.spawn,occupied=[],obstacles=COMPOSED_OBSTACLES){const points=[preferred];for(let y=6;y<14.9;y+=.4)for(let x=1.5;x<4.6;x+=.3)points.push({x,y});points.sort((a,b)=>Math.hypot(a.x-preferred.x,a.y-preferred.y)-Math.hypot(b.x-preferred.x,b.y-preferred.y));return points.find(p=>composedRoomWalkable(p,.12,obstacles)&&occupied.every(q=>Math.hypot(q.x-p.x,q.y-p.y)>.7))||{...COMPOSED_ROOM.spawn};}
export function composedRoomGeometry(map,obstacles=COMPOSED_OBSTACLES){return {...map,coordinateSystem:'room-grid',padding:.12,walkSpeed:ROOM_GRID.walkSpeed,bounds:{minX:.16,maxX:5.84,minY:.16,maxY:14.84},spawn:{...COMPOSED_ROOM.spawn},obstacles,services:[],portals:(map.portals||[]).map((p,i)=>({...p,x:3.25,y:14.4}))};}
export const COMPOSED_HOTSPOTS=[
 {id:'bed',label:'床鋪 · 休息',action:'rest',anchor:{x:3.25,y:6.35},rect:[.44,.41,.42,.18]},
 {id:'plants',label:'種植架 · 菜園',action:'garden',anchor:{x:2.85,y:7.4},rect:[.01,.39,.25,.22]},
 {id:'kitchen',label:'小廚房 · 料理',action:'cook',anchor:{x:2.1,y:11.2},rect:[.01,.63,.23,.15]},
 {id:'chair',label:'藤椅 · 旅行手帳',action:'read-story',anchor:{x:4.05,y:10.4},rect:[.77,.59,.22,.14]},
 {id:'basket',label:'物資籃 · 背包與倉庫',action:'inventory',anchor:{x:4.3,y:12.4},rect:[.80,.75,.19,.12]},
 {id:'door',label:'出門走走',action:'outing',anchor:{x:3.25,y:14.4},rect:[.18,.835,.24,.05]}
];
// Invisible hit regions leave the illustration unobstructed. Text appears only on focus/hover.
export function composedHotspotMarkup(box,atlas=null,hotspots=COMPOSED_HOTSPOTS){return hotspots.map(h=>{const [u,v,w,height]=h.id==='bed'&&atlas?.bedLayout?.hotspot?atlas.bedLayout.hotspot:h.rect,left=box.x+box.width*u,top=box.y+box.height*v,width=box.width*w,labelX=Math.max(120,Math.min(600,left+width/2));return `<button class="scene-hotspot composed-hotspot" data-composed-object="${h.id}" data-${h.action?'action':'page'}="${h.action||h.page}" data-grid-x="${h.anchor.x}" data-grid-y="${h.anchor.y}" style="left:${left/7.2}%;top:${top/6.4}%;width:${width/7.2}%;height:${box.height*height/6.4}%;--hint-x:${(labelX-left)/width*100}%" aria-label="${h.label}"><span>${h.label.split(' · ').at(-1)}</span></button>`;}).join('');}
// Repaint only foreground silhouettes from the exact same image. No second art style.
const COMPOSED_FOREGROUNDS=[
 {id:'solar',v:.627,points:[[.304,.492],[.425,.494],[.434,.504],[.43,.623],[.30,.625],[.30,.51]]},
 {id:'chair',v:.75,points:[[1,.548],[.925,.550],[.84,.575],[.787,.62],[.762,.65],[.756,.678],[.76,.708],[.785,.734],[.82,.749],[.91,.75],[1,.73]]},
 {id:'basket',v:.87,points:[[1,.707],[.945,.708],[.91,.73],[.9,.749],[.85,.761],[.819,.78],[.812,.807],[.83,.847],[.85,.859],[1,.861]]}
];
const CHIBI_FOREGROUNDS=COMPOSED_FOREGROUNDS.map(f=>f.id==='solar'?{...f,v:.649,points:[[.302,.516],[.421,.516],[.442,.543],[.438,.649],[.295,.649],[.295,.55]]}:{...f,v:f.id==='chair'?.785:.903});
export function composedForegroundMarkup(box,imageURL,plantMarkup='',objectArt={},style='',hidden=[]){return (style==='cozy-chibi-pixel-v1'?CHIBI_FOREGROUNDS:COMPOSED_FOREGROUNDS).filter(f=>!hidden.includes(f.id)).map(f=>{const points=f.points.map(([u,v])=>`${box.x+u*box.width},${box.y+v*box.height}`).join(' ');return `<svg class="composed-foreground" viewBox="0 0 720 640" preserveAspectRatio="none" aria-hidden="true" data-composed-foreground="${f.id}" style="z-index:${roomYSort(floorY(f.v))}"><defs><clipPath id="composed-${f.id}"><polygon points="${points}"/></clipPath></defs>${objectArt[f.id]?`<image data-separated-object="${f.id}" href="${objectArt[f.id].url}" x="${box.x+objectArt[f.id].frame[0]/objectArt[f.id].size[0]*box.width}" y="${box.y+objectArt[f.id].frame[1]/objectArt[f.id].size[1]*box.height}" width="${objectArt[f.id].frame[2]/objectArt[f.id].size[0]*box.width}" height="${objectArt[f.id].frame[3]/objectArt[f.id].size[1]*box.height}" preserveAspectRatio="none"/>`:`<image href="${imageURL}" x="${box.x}" y="${box.y}" width="${box.width}" height="${box.height}" preserveAspectRatio="none" clip-path="url(#composed-${f.id})"/>`}${f.id==='solar'?`<g>${plantMarkup}</g>`:''}</svg>`;}).join('');}

// Sleeping pose stays on the painted pillow; the exact painted quilt covers the torso.
export function composedBedMarkup(metrics,portrait,imageURL,liveQuilt=''){const box=metrics.imageBox,h=box.height*(metrics.bedLayout?.actorHeight||COMPOSED_ROOM.actorImageHeight*.55),w=h*metrics.pixelAspect*.86,poly=[[.38,.51],[.43,.505],[.48,.493],[.52,.481],[.565,.475],[.61,.477],[.67,.48],[.74,.491],[.82,.50],[.89,.51],[.91,.60],[.38,.60]].map(([u,v])=>`${box.x+u*box.width},${box.y+v*box.height}`).join(' ');return `<div class="camper-bed-actor" style="left:${(box.x+box.width*(metrics.bedLayout?.centerU||.60))/7.2}%;top:${(box.y+box.height*(metrics.bedLayout?.actorBottom||.480))/6.4}%;width:${w/7.2}%;height:${h/6.4}%;z-index:${metrics.bedDepth?metrics.bedDepth+20:5790}" aria-label="床上的旅人"><div class="camper-bed-figure">${portrait}</div><span class="camper-sleep-bubble" aria-hidden="true">z z</span></div>${liveQuilt||`<svg class="composed-foreground camper-quilt" viewBox="0 0 720 640" preserveAspectRatio="none" aria-hidden="true" style="z-index:5800"><defs><clipPath id="camper-quilt-clip"><polygon points="${poly}"/></clipPath></defs><image href="${imageURL}" x="${box.x}" y="${box.y}" width="${box.width}" height="${box.height}" preserveAspectRatio="none" clip-path="url(#camper-quilt-clip)"/></svg>`}`;}

export function composedClimbMarkup(metrics,portrait){const box=metrics.imageBox,h=box.height*(metrics.actorImageHeight||COMPOSED_ROOM.actorImageHeight)*.915,w=h*metrics.pixelAspect*.8;return `<div class="camper-climb-actor" style="left:${(box.x+box.width*(3.25/6))/7.2}%;top:${(box.y+box.height*.627)/6.4}%;width:${w/7.2}%;height:${h/6.4}%;z-index:6400" role="img" aria-label="旅人手扶床沿、抬膝爬上床"><div class="camper-climb-figure">${portrait}</div></div>`;}
export function composedClimbPosition(metrics,phase,progress=1){const box=metrics.imageBox;let u=metrics.bedLayout?.centerU||.60,v=.535,z=6100;if(phase==='reaching-bed'){u=3.25/6;v=.627;z=6500;}else if(phase==='lifting-quilt'){u=.55;v=.617;z=6500;}else if(phase==='climbing-in'){u=.565;v=.600;z=6400;}else if(phase==='kneeling'){u=.59;v=.565;z=6200;}else if(phase==='turning-in'){u=metrics.bedLayout?.centerU||.60;v=.535;z=5900;}else if(phase==='getting-out'){u=.60+(3.25/6-.60)*progress;v=.535+(.627-.535)*progress;z=6400;}return {left:(box.x+box.width*u)/7.2,top:(box.y+box.height*v)/6.4,z};}
