import {isoArtFrame} from './isometric-art.js';
import {ISO_ROOM,isoCameraSpace,isoProject,isoDepth,isoItems,isoSpriteLayout,isoActorMarkup,isoVisibleWalls,isoViewPoint} from './isometric-room.js';
import {roomSize,furnitureType} from './room-grid.js';
import {FURNITURE_CATALOG} from '../content/furniture.js';
import {COMPOSED_BASE_COLORS} from './composed-objects.js';
import {gardenStage} from '../mods/farm-state.js';

// Fresh defaults only. Existing furniture, including an edited trial room, is never replaced.
export function applyIsoNewGameLayout(G,config){
 if(config?.version!==2||G.decorModule||G.decor?.length)return false;
 G.decor=config.newGameLayout.map(([type,gridX,gridY,rotation])=>({version:3,id:'camper-'+type,type,scene:'house',gridX,gridY,rotation,scale:1,stretchX:1,stretchY:1,color:FURNITURE_CATALOG[type].color,stored:false}));
 G.furnitureLayoutVersion=3;G.camperHomeVersion=1;G.roomGridVersion=1;G.furnitureDirectionVersion=1;G.roomViewBasis=1;
 G.decorModule={version:1,revision:0,sceneApplied:true,sequence:0,undo:null,lastIncomeDay:0};
 G.camperRoutine={version:1,posture:'awake',station:'aisle'};G.camperBedId='camper-bed';G.rvScene={version:1,position:{x:3,y:7.2}};return true;
}
export function isoFixtureLayout(fixture,art,view){
 const frame=isoArtFrame(art,fixture.kind,fixture.rotation,view),space=isoCameraSpace(art,view);if(!frame)return null;
 const corners=[[0,0],[fixture.w,0],[fixture.w,fixture.d],[0,fixture.d]].map(([x,y])=>isoProject(fixture.x+x,fixture.y+y,0,view,space));
 const front=corners.reduce((a,b)=>a.y>b.y?a:b),center=isoProject(fixture.x+fixture.w/2,fixture.y+fixture.d/2,0,view,space);
 const maxW=(fixture.w+fixture.d)*space.unit*.96,maxH=(fixture.w+fixture.d)*space.unit/2+fixture.height*space.unit;
 const scale=fixture.kind==='door'?maxH/frame.rect[3]:Math.min(maxW/frame.rect[2],maxH/frame.rect[3]);
 const w=frame.rect[2]*scale,h=frame.rect[3]*scale;return {x:center.x-w/2,y:front.y-h-1,w,h,frame};
}
const interiorPoints=points=>points.map(p=>`${p.x.toFixed(2)},${p.y.toFixed(2)}`).join(' ');
export function isoInteriorMarkup(G,{art,editor=false,selected=null,actor='',actorPoint=null,actorHeight=ISO_ROOM.actorHeight,actorId='player',phase='awake',bedId=null,scope='room',grid=editor,extraActors=[],view=0}){
 const space=isoCameraSpace(art,view),project=(x,y,z=0)=>isoProject(x,y,z,view,space),items=isoItems(G),defs=[],layers=[];
 const polygon=(xyz,fill,attrs='')=>`<polygon points="${interiorPoints(xyz.map(([x,y,z=0])=>project(x,y,z)))}" fill="${fill}" ${attrs}/>`;
 const depth=(x,y)=>isoDepth(x,y,view),footDepth=(x,y,w,d)=>Math.max(...[[0,0],[w,0],[w,d],[0,d]].map(([a,b])=>depth(x+a,y+b)));
 function sprite(layout,{tint=null,hit=true}={}){
  const {frame,x,y,w,h}=layout,[sx,sy,sw,sh]=frame.rect;
  // Pixel silhouettes, including gaps under a table/rack, own the hit region. Images/shadows never catch invisible rectangles.
  return `<svg x="${x}" y="${y}" width="${w}" height="${h}" viewBox="0 0 ${sw} ${sh}" overflow="hidden" style="pointer-events:none"><image href="${frame.url}" x="${-sx}" y="${-sy}" width="${frame.width}" height="${frame.height}" ${tint?`filter="url(#${tint})"`:''} pointer-events="none"/>${hit?`<path data-iso-hit d="${frame.hitPath||`M0 0h${sw}v${sh}h${-sw}z`}" fill="transparent" style="pointer-events:all"/>`:''}</svg>`;
 }
 function shadow(x,y,w,d){return polygon([[x,y,.01],[x+w,y,.01],[x+w,y+d,.01],[x,y+d,.01]],'#5e59412b','pointer-events="none"');}
 for(const fixture of art.fixtures){
  const layout=isoFixtureLayout(fixture,art,view);if(!layout)continue;let growth='';
  if(fixture.kind==='garden'&&art.garden){for(let n=0;n<4;n++){const stage=gardenStage(G,G.plots?.[n]);if(stage.frame<0)continue;const a=art.garden,[x,y,w,h]=a.plantFrames?.[stage.frame]?.[1]||a.frames[stage.frame],turn=((fixture.rotation-view)%360+360)%360,anchors=art.soilAnchors?.[turn]||[[.86,.08],[.12,.54]],t=(.65+n)/fixture.d,p={x:layout.x+layout.w*(anchors[0][0]+(anchors[1][0]-anchors[0][0])*t),y:layout.y+layout.h*(anchors[0][1]+(anchors[1][1]-anchors[0][1])*t)},H=23+stage.frame*5,W=H*w/h;growth+=`<svg data-iso-crop="${n}" data-stage="${stage.id}" x="${p.x-W/2}" y="${p.y-H*.7}" width="${W}" height="${H}" viewBox="0 0 ${w} ${h}" pointer-events="none"><image href="${a.image}" x="${-x}" y="${-y}" width="${a.width}" height="${a.height}"/></svg>`;}}
  layers.push({foot:{x:fixture.x,y:fixture.y,w:fixture.w,d:fixture.d},depth:footDepth(fixture.x,fixture.y,fixture.w,fixture.d),markup:`<g class="iso-interactive iso-fixture" data-iso-fixture="${fixture.id}" data-world-x="${fixture.x}" data-world-y="${fixture.y}" role="button" tabindex="0" aria-label="${fixture.label}">${shadow(fixture.x,fixture.y,fixture.w,fixture.d)}${sprite(layout)}${growth}<title>${fixture.label}</title></g>`});
 }
 for(const item of items){
  const type=furnitureType(item),size=roomSize(item),layout=isoSpriteLayout(item,art,view);if(!layout)continue;
  const key=String(item.id).replace(/[^\w-]/g,''),tint=scope+'-color-'+key,base=type==='bed'?COMPOSED_BASE_COLORS.bed:type==='bench'?COMPOSED_BASE_COLORS.chair:FURNITURE_CATALOG[type].color;
  const rgb=[1,3,5].map(n=>parseInt((item.color||base).slice(n,n+2),16)/(parseInt(base.slice(n,n+2),16)||1));
  defs.push(`<filter id="${tint}" color-interpolation-filters="sRGB"><feColorMatrix values="${rgb[0]} 0 0 0 0 0 ${rgb[1]} 0 0 0 0 0 ${rgb[2]} 0 0 0 0 0 1 0"/></filter>`);
  const interactive=editor||type!=='rug',sleeping=item.id===bedId&&phase!=='awake',turn=((item.rotation-view)%360+360)%360;
  let body=shadow(item.gridX,item.gridY,size.w,size.d)+sprite(layout,{tint,hit:interactive});
  if(sleeping&&actor){
   const centers={0:[.66,.51],90:[.34,.51],180:[.25,.78],270:[.34,.33]},q=art.bedPoses?.[turn]?.anchor||centers[turn],reach=['reaching-bed','lifting-quilt','getting-out'].includes(phase),p=reach?project(item.gridX+size.w/2,item.gridY+size.d+.1):{x:layout.x+layout.w*q[0],y:layout.y+layout.h*q[1]};
   body+=isoActorMarkup(actor,p,reach?2.8:2.35,actorId,true,phase);
   const shapes={0:[[.35,.33],[.89,.48],[.48,.93],[.05,.75]],90:[[.11,.48],[.65,.33],[.95,.75],[.52,.93]],180:[[.19,.51],[.52,.65],[.93,.40],[.6,.24]],270:[[.09,.35],[.6,.18],[.82,.5],[.32,.65]]},cloth=art.bedPoses?.[turn]?.cloth||shapes[turn],cover=({'reaching-bed':0,'lifting-quilt':.1,'climbing-in':.3,kneeling:.5,'turning-in':.7,settling:.85,uncovering:.2,'getting-out':0})[phase]??1;
   const points=cloth.map(([u,v],n)=>({x:layout.x+u*layout.w,y:layout.y+layout.h*(v+(n<2?(1-cover)*.17:0))-(n<2&&phase==='lifting-quilt'?20:0)})),clothId=scope+'-cloth-'+key;
   defs.push(`<pattern id="${clothId}" width="70" height="70" patternUnits="userSpaceOnUse"><image href="${art.cloth}" width="70" height="70"/></pattern>`);
   body+=`<polygon points="${interiorPoints(points)}" fill="url(#${clothId})" stroke="#b0a184" stroke-width="1.3" pointer-events="none"/>`;
   const masks={0:[[0,.72],[.5,.8],[.6,1],[0,1]],90:[[.45,.75],[1,.65],[1,1],[.45,1]],180:[[0,.3],[.4,.48],[.55,.9],[.4,1],[0,.7]],270:[[.55,.32],[1,.25],[1,1],[.55,.82]]},mask=scope+'-board-'+key;
   defs.push(`<clipPath id="${mask}"><polygon points="${interiorPoints(masks[turn].map(([u,v])=>({x:layout.x+u*layout.w,y:layout.y+v*layout.h})))}"/></clipPath>`);body+=`<g clip-path="url(#${mask})" pointer-events="none">${sprite(layout,{tint,hit:false})}</g>`;
  }
  const attrs=editor?`data-plan-item="${item.id}"`:type==='rug'?`data-iso-ground="${item.id}"`:`data-iso-item="${item.id}" data-iso-kind="${type}"`,label=selected===item.id?`<text x="${layout.x+layout.w/2}" y="${layout.y+layout.h+22}" fill="#edddb2" stroke="#183e32" paint-order="stroke" stroke-width="4" font-size="20" text-anchor="middle" pointer-events="none">${FURNITURE_CATALOG[type].name}</text>`:'';
  layers.push({foot:{x:item.gridX,y:item.gridY,w:size.w,d:size.d},depth:type==='rug'?-100:footDepth(item.gridX,item.gridY,size.w,size.d),markup:`<g class="iso-piece ${interactive?'iso-interactive':''}" ${attrs} ${interactive?'role="button" tabindex="0"':''} aria-label="${FURNITURE_CATALOG[type].name}" data-grid-x="${item.gridX}" data-grid-y="${item.gridY}" data-rotation="${item.rotation}" data-screen-rotation="${turn}" ${selected===item.id?`filter="url(#${scope}-selection)"`:''}>${body}${label}</g>`});
 }
 if(actor&&actorPoint&&!items.some(i=>i.id===bedId&&phase!=='awake'))layers.push({foot:{x:actorPoint.x-.1,y:actorPoint.y-.1,w:.2,d:.2},depth:depth(actorPoint.x,actorPoint.y)+.05,markup:isoActorMarkup(actor,project(actorPoint.x,actorPoint.y),actorHeight,actorId,false,phase)});
 for(const a of extraActors)layers.push({foot:{x:a.point.x-.1,y:a.point.y-.1,w:.2,d:.2},depth:depth(a.point.x,a.point.y)+.05,markup:isoActorMarkup(a.markup,project(a.point.x,a.point.y),actorHeight,a.id,false,'awake')});
 const ordered=isoInteriorLayers(layers,view);let lines='';if(grid)for(let n=0;n<=6;n++)lines+=polygon([[n,0,.02],[n,6,.02]],'none','stroke="#efe5bf55" stroke-width="1" pointer-events="none"')+polygon([[0,n,.02],[6,n,.02]],'none','stroke="#efe5bf55" stroke-width="1" pointer-events="none"');
 const box=editor?'0 400 720 950':'0 0 720 1560';
 return `<svg class="iso-room-svg iso-interior-svg" data-iso-room="${editor?'editor':'home'}" data-camera-view="${view}" data-camera-space="interior" data-origin-x="${space.originX}" data-origin-y="${space.originY}" data-unit="${space.unit}" data-visible-walls="${isoVisibleWalls(view).join(',')}" viewBox="${box}" preserveAspectRatio="xMidYMid meet" aria-label="房車內景 ${view}°"><defs><filter id="${scope}-selection"><feDropShadow dx="0" dy="0" stdDeviation="4" flood-color="#f5dc9b"/></filter>${defs.join('')}</defs><image data-iso-background href="${art.rooms[view].url}" width="720" height="1560" preserveAspectRatio="xMidYMid slice" pointer-events="none"/>${lines}${ordered.map(l=>l.markup).join('')}<g data-iso-drop-marker pointer-events="none" visibility="hidden"><ellipse rx="30" ry="15" fill="#ebddb833" stroke="#f0ddb0" stroke-width="3"/></g></svg>`;
}

// Axis separation, rather than a long prop's furthest corner, decides occlusion.
// In particular a long planting rack must not cover a cabinet physically in front of it.
export function isoInteriorLayers(layers,view=0){
 const bounds=layers.map(layer=>{const f=layer.foot;if(!f)return null;const ps=[[0,0],[f.w,0],[f.w,f.d],[0,f.d]].map(([x,y])=>isoViewPoint(f.x+x,f.y+y,view));return {minX:Math.min(...ps.map(p=>p.x)),maxX:Math.max(...ps.map(p=>p.x)),minY:Math.min(...ps.map(p=>p.y)),maxY:Math.max(...ps.map(p=>p.y))};});
 const edges=layers.map(()=>new Set()),incoming=layers.map(()=>0);
 for(let i=0;i<layers.length;i++)for(let j=0;j<layers.length;j++){if(i===j)continue;const a=bounds[i],b=bounds[j];let behind=layers[i].depth<0&&layers[j].depth>=0;
  if(!behind&&layers[i].depth>=0&&layers[j].depth>=0&&a&&b){const xOverlap=a.minX<b.maxX&&a.maxX>b.minX,yOverlap=a.minY<b.maxY&&a.maxY>b.minY;behind=xOverlap&&a.maxY<=b.minY+1e-8||yOverlap&&a.maxX<=b.minX+1e-8;}
  if(behind&&!edges[i].has(j)){edges[i].add(j);incoming[j]++;}}
 const remaining=new Set(layers.map((_,n)=>n)),result=[];
 while(remaining.size){const ready=[...remaining].filter(n=>incoming[n]===0).sort((a,b)=>layers[a].depth-layers[b].depth||a-b),n=ready[0]??[...remaining].sort((a,b)=>layers[a].depth-layers[b].depth)[0];remaining.delete(n);result.push(layers[n]);for(const j of edges[n])incoming[j]--;}
 return result;
}
