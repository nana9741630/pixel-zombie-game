import {isRoomFurniture,normalizeRoomFurniture,furnitureType,roomSize,roomFootprint,roomPlacementError,roomAnchor,roomScreenRotation} from './room-grid.js';
import {roomFurnitureObjectMarkup} from './room-furniture.js';
import {getObjectArt} from './visual-system.js';
import {projectWorld,getGroundProjection,groundDepth,roomSpriteSlope,roomObjectColorMatrix,floorObjectShadow,floorShadowLayer} from './depth-world.js';
export const FURNITURE_CATALOG={
 kitchen:{name:'車內廚房',wood:20,w:26,d:18,h:12,color:'#aa8961'},wardrobe:{name:'車用衣櫃',wood:18,w:18,d:18,h:18,color:'#aa8961'},
 bench:{name:'收納長椅',wood:8,w:26,d:10,h:8,color:'#ac8861'},
 table:{name:'折疊餐桌',wood:12,w:26,d:18,h:8,color:'#ba936b'},
 chair:{name:'露營折疊椅',wood:5,w:12,d:12,h:10,color:'#9b7756'},
 large_bed:{name:'同居加大床',wood:0,shopOnly:true,price:120,w:34,d:28,h:6,color:'#a38a9c'},
 bed:{name:'房車單人床',wood:16,w:24,d:28,h:6,color:'#8eaa98'},
 shelf:{name:'車用收納櫃',wood:14,w:26,d:10,h:15,color:'#a98961'},
 rug:{name:'編織地毯',wood:4,w:30,d:22,h:0,color:'#b88f79'},
 planter:{name:'盆栽',wood:6,w:11,d:11,h:6,color:'#b37f62'}
};
const furnitureClamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
const furnitureNumber=(v,fallback)=>Number.isFinite(v)?v:fallback;
export const FURNITURE_DIRECTIONS=[{angle:180,label:'上',icon:'↑'},{angle:90,label:'左',icon:'←'},{angle:0,label:'下',icon:'↓'},{angle:270,label:'右',icon:'→'}];
export function furnitureFacingAngle(angle=0){return ((Math.round(furnitureNumber(angle,0)/90)*90)%360+360)%360;}
export function furnitureFacingLabel(angle=0){return FURNITURE_DIRECTIONS.find(d=>d.angle===furnitureFacingAngle(angle)).label;}
export function normalizeFurniture(items=[]){return (Array.isArray(items)?items:[]).slice(0,34).map((item,i)=>{
 if(isRoomFurniture(item))return normalizeRoomFurniture(item,i);
 const old=item.version!==2,kind=FURNITURE_CATALOG[item.kind]?item.kind:'bench';return {version:2,id:typeof item.id==='string'&&/^[\w-]{1,64}$/.test(item.id)?item.id:`legacy-${i}`,kind,scene:item.scene==='house'?'house':'home',stored:item.stored===true,...(item.fixture===true?{fixture:true}:{}),x:furnitureClamp(furnitureNumber(old?item.x/7.2:item.x,28),0,100),y:furnitureClamp(furnitureNumber(old?(item.y+70)/6.4:item.y,76),0,100),scale:furnitureClamp(furnitureNumber(item.scale,1),.5,1.8),stretchX:furnitureClamp(furnitureNumber(item.stretchX,1),.5,2),stretchY:furnitureClamp(furnitureNumber(item.stretchY,1),.5,2),rotation:((Math.round(furnitureNumber(item.rotation,0))%360)+360)%360,color:/^#[0-9a-f]{6}$/i.test(item.color)?item.color:FURNITURE_CATALOG[kind].color};});}
export function furnitureSize(item){if(isRoomFurniture(item))return roomSize(item);const base=FURNITURE_CATALOG[item.kind];return {w:base.w*item.scale*item.stretchX,d:base.d*item.scale*item.stretchY,h:base.h*item.scale};}
export function furnitureCorners(item){if(isRoomFurniture(item))return roomFootprint(item).polygon;const {w,d}=furnitureSize(item),a=item.rotation*Math.PI/180,c=Math.cos(a),s=Math.sin(a);return [[-w/2,-d/2],[w/2,-d/2],[w/2,d/2],[-w/2,d/2]].map(([x,y])=>({x:item.x+x*c-y*s,y:item.y+x*s+y*c}));}
export function furnitureRect(item){if(isRoomFurniture(item))return roomFootprint(item);const polygon=furnitureCorners(item),xs=polygon.map(p=>p.x),ys=polygon.map(p=>p.y),round=n=>Math.round(n*1e10)/1e10;return {x:round(Math.min(...xs)),y:round(Math.min(...ys)),w:round(Math.max(...xs)-Math.min(...xs)),h:round(Math.max(...ys)-Math.min(...ys)),polygon};}
function furniturePolygon(rect){return rect.polygon||[{x:rect.x,y:rect.y},{x:rect.x+rect.w,y:rect.y},{x:rect.x+rect.w,y:rect.y+rect.h},{x:rect.x,y:rect.y+rect.h}];}
function furniturePolygonOverlap(a,b){const pa=furniturePolygon(a),pb=furniturePolygon(b);for(const shape of [pa,pb])for(let i=0;i<shape.length;i++){const p=shape[i],q=shape[(i+1)%shape.length],length=Math.hypot(q.x-p.x,q.y-p.y),axis={x:-(q.y-p.y)/length,y:(q.x-p.x)/length},project=points=>points.map(v=>v.x*axis.x+v.y*axis.y),av=project(pa),bv=project(pb);if(Math.max(...av)<=Math.min(...bv)+.05||Math.max(...bv)<=Math.min(...av)+.05)return false;}return true;}
export function snapFurniture(point,enabled=true,step=4){return {x:enabled?Math.round(point.x/step)*step:point.x,y:enabled?Math.round(point.y/step)*step:point.y};}
const furnitureOverlap=(a,b)=>a.x<b.x+b.w-.05&&a.x+a.w>b.x+.05&&a.y<b.y+b.h-.05&&a.y+a.h>b.y+.05&&furniturePolygonOverlap(a,b);
export function furniturePlacementError(item,items,geometry,reserved=[]){
 if(isRoomFurniture(item))return roomPlacementError(item,items,reserved);
 if(item.stored)return '';
 const r=furnitureRect(item),b=geometry.bounds;if(r.x<b.minX||r.x+r.w>b.maxX||r.y<b.minY||r.y+r.h>b.maxY)return '家具超出可佈置範圍，請移回網格內。';
 if((geometry.obstacles||[]).some(o=>furnitureOverlap(r,o)))return '這裡有建築或固定設施，請換個位置。';
 if(item.kind!=='rug'&&reserved.some(p=>furnitureOverlap(r,{x:p.x-4,y:p.y-4,w:8,h:8})))return '請為出入口、互動設施和角色留出通道。';
 if(item.kind!=='rug'&&items.some(other=>!other.stored&&other.id!==item.id&&other.scene===item.scene&&other.kind!=='rug'&&furnitureOverlap(r,furnitureRect(other))))return '家具互相重疊了，請稍微移開。';return '';
}
export function furnitureDraftCost(items,original){const owned=new Set(original.map(item=>item.id));return items.reduce((sum,item)=>sum+(owned.has(item.id)?0:FURNITURE_CATALOG[furnitureType(item)].wood),0);}
function furnitureLocal(item,x,y,z=0){const angle=item.rotation*Math.PI/180,point=projectWorld({x:item.x+x*Math.cos(angle)-y*Math.sin(angle),y:item.y+x*Math.sin(angle)+y*Math.cos(angle)});return {x:point.x,y:point.y-z*7.2*point.scale*(item._heightScale??1)};}
function furniturePoints(points){return points.map(p=>`${p.x.toFixed(2)},${p.y.toFixed(2)}`).join(' ');}
function furnitureShade(color,factor){return '#'+[1,3,5].map(i=>Math.min(255,Math.round(parseInt(color.slice(i,i+2),16)*factor)).toString(16).padStart(2,'0')).join('');}
function furnitureBox(item,x,y,w,d,z,h,color){const base=[[x,y],[x+w,y],[x+w,y+d],[x,y+d]].map(([a,b])=>furnitureLocal(item,a,b,z)),top=[[x,y],[x+w,y],[x+w,y+d],[x,y+d]].map(([a,b])=>furnitureLocal(item,a,b,z+h));let out='';const faces=[0,1,2,3].map(i=>({i,depth:(base[i].y+base[(i+1)%4].y)/2})).sort((a,b)=>a.depth-b.depth);for(const {i} of faces){const j=(i+1)%4;out+=`<polygon points="${furniturePoints([base[i],base[j],top[j],top[i]])}" fill="${furnitureShade(color,i%2?.65:.8)}"/>`;}return out+`<polygon points="${furniturePoints(top)}" fill="${color}" stroke="${furnitureShade(color,.65)}" stroke-width=".8"/>`;}
// A small triangle mesh follows all four corners of an oblique floor, rather than
// stretching a rug onto the parallelogram formed by only three corners.
function furnitureFloorArtwork(item,art,w,d,scope){
 const [sx,sy,sw,sh]=art.rect,parts=[],steps=4,point=([u,v])=>furnitureLocal(item,(u-.5)*w,(v-.5)*d,.1);
 for(let row=0;row<steps;row++)for(let col=0;col<steps;col++){
  const a=[col/steps,row/steps],b=[(col+1)/steps,row/steps],c=[(col+1)/steps,(row+1)/steps],d0=[col/steps,(row+1)/steps];
  for(const uv of [[a,b,c],[a,c,d0]]){
   const p=uv.map(point),q=uv.map(([u,v])=>({x:u*sw,y:v*sh})),ux=q[1].x-q[0].x,uy=q[1].y-q[0].y,vx=q[2].x-q[0].x,vy=q[2].y-q[0].y,det=ux*vy-vx*uy,px=p[1].x-p[0].x,py=p[1].y-p[0].y,rx=p[2].x-p[0].x,ry=p[2].y-p[0].y,A=(px*vy-rx*uy)/det,B=(py*vy-ry*uy)/det,C=(rx*ux-px*vx)/det,D=(ry*ux-py*vx)/det,E=p[0].x-A*q[0].x-C*q[0].y,F=p[0].y-B*q[0].x-D*q[0].y,key='rug-floor-'+scope+'-'+String(item.id).replace(/[^a-zA-Z0-9_-]/g,'')+'-'+parts.length;
   parts.push(`<g data-floor-patch><defs><clipPath id="${key}" clipPathUnits="userSpaceOnUse"><polygon points="${furniturePoints(p)}"/></clipPath></defs><g clip-path="url(#${key})"><g transform="matrix(${A} ${B} ${C} ${D} ${E} ${F})"><svg width="${sw}" height="${sh}" viewBox="${sx} ${sy} ${sw} ${sh}" preserveAspectRatio="none" style="overflow:hidden"><image href="${art.url}" width="${art.width}" height="${art.height}"/></svg></g></g></g>`);
  }
 }
 return `<g data-yaw="${item.rotation}" data-view="0" class="illustrated-furniture" data-object-art="rug" data-floor-mesh="two-point">${parts.join('')}</g>`;
}
export function furnitureObjectMarkup(item,{selected=false,invalid=false,interactive=false,handleScale=1,heightScale=1}={}){
 if(isRoomFurniture(item)){const art=getObjectArt(item.type,roomScreenRotation(item.rotation)),base=FURNITURE_CATALOG[item.type]?.color||item.color,tint=art?[1,3,5].map(i=>Math.min(2,parseInt(item.color.slice(i,i+2),16)/(parseInt(base.slice(i,i+2),16)||1))):[1,1,1];return roomFurnitureObjectMarkup(item,{art,selected,invalid,interactive,handleScale,lightMatrix:roomObjectColorMatrix(roomAnchor(item),tint)});}
 item={...item,rotation:furnitureFacingAngle(item.rotation),_heightScale:heightScale};const {w,d,h}=furnitureSize(item),color=item.color;let shape='';const box=(x,y,bw,bd,z,bh,c=color)=>furnitureBox(item,x,y,bw,bd,z,bh,c);
 if(item.kind==='rug'){shape=box(-w/2,-d/2,w,d,0,.2);const line=[furnitureLocal(item,-w*.4,-d*.35,.22),furnitureLocal(item,w*.4,-d*.35,.22),furnitureLocal(item,w*.4,d*.35,.22),furnitureLocal(item,-w*.4,d*.35,.22)];shape+=`<polygon points="${furniturePoints(line)}" fill="none" stroke="#eddfb9" stroke-width="2" stroke-dasharray="5 3"/>`;}
 else if(item.kind==='table'||item.kind==='bench'||item.kind==='chair'){
 const seat=item.kind==='table'?h*.85:h*.48;for(const x of [-w*.43,w*.3])for(const y of [-d*.38,d*.22])shape+=box(x,y,w*.12,d*.16,0,seat,furnitureShade(color,.8));shape+=box(-w/2,-d/2,w,d,seat,h*.14);
 if(item.kind!=='table')shape+=box(-w/2,-d/2,w,d*.18,seat+h*.14,h*.38);
 }else if((item.kind==='bed'||item.kind==='large_bed')){shape=box(-w/2,-d/2,w,d,0,h*.55,furnitureShade(color,.72))+box(-w*.48,-d*.48,w*.96,d*.96,h*.55,h*.4)+box(-w*.4,-d*.4,w*.8,d*.22,h*.95,h*.18,'#e1d5b6');}
 else if(item.kind==='shelf'){shape=box(-w/2,-d/2,w,d,0,h);for(const level of [.3,.65])shape+=box(-w*.44,-d*.1,w*.88,d*.62,h*level,h*.08,furnitureShade(color,.65));}
 else{shape=box(-w/2,-d/2,w,d,0,h);for(const [x,y] of [[-.2,0],[.2,.1],[0,-.15]]){const p=furnitureLocal(item,x*w,y*d,h*1.5);shape+=`<ellipse cx="${p.x}" cy="${p.y}" rx="${w*2.2}" ry="${h*2.5}" fill="${x<0?'#647e4c':'#81975c'}"/>`;}}
 const art=getObjectArt(item.kind,item.kind==='rug'?0:item.rotation);if(art){const [sx,sy,sw,sh]=art.rect,corners=furnitureCorners(item).map(projectWorld),left=Math.min(...corners.map(p=>p.x)),right=Math.max(...corners.map(p=>p.x)),bottom=Math.max(...corners.map(p=>p.y)),width=right-left,height=width/(sw/sh)*heightScale;const view=art.view??item.rotation/90,mirror=art.roomPerspective==='aisle'&&item.x>50&&[0,2].includes(view);const slope=art.roomPerspective==='two-point'?roomSpriteSlope(item):0;shape=`<g${slope?` transform="matrix(1 ${slope} 0 1 0 ${-slope*(left+width/2)})"`:''} data-floor-slope="${slope}"><g data-yaw="${item.rotation}" data-view="${view}" data-aisle-mirror="${mirror}"${mirror?` transform="translate(${left*2+width} 0) scale(-1 1)"`:''}><svg x="${left}" y="${bottom-height}" width="${width}" height="${height}" viewBox="${sx} ${sy} ${sw} ${sh}" preserveAspectRatio="none" class="illustrated-furniture" data-object-art="${item.kind}" style="overflow:hidden"><image href="${art.url}" width="${art.width}" height="${art.height}"/></svg></g></g>`;}
 if(art&&item.kind==='rug'){const [sx,sy,sw,sh]=art.rect,o=furnitureLocal(item,-w/2,-d/2,.1),px=furnitureLocal(item,w/2,-d/2,.1),py=furnitureLocal(item,-w/2,d/2,.1);shape=`<g data-yaw="${item.rotation}" data-view="0" transform="matrix(${(px.x-o.x)/sw} ${(px.y-o.y)/sw} ${(py.x-o.x)/sh} ${(py.y-o.y)/sh} ${o.x} ${o.y})"><svg width="${sw}" height="${sh}" viewBox="${sx} ${sy} ${sw} ${sh}" class="illustrated-furniture" data-object-art="rug" preserveAspectRatio="none" style="overflow:hidden"><image href="${art.url}" width="${art.width}" height="${art.height}"/></svg></g>`;}
 if(art&&item.kind==='rug'&&getGroundProjection()?.floor)shape=furnitureFloorArtwork(item,art,w,d,interactive?'edit':'play');
 const ground=[[-w/2,-d/2],[w/2,-d/2],[w/2,d/2],[-w/2,d/2]].map(([x,y])=>furnitureLocal(item,x,y));
 const footprint=selected?`<polygon points="${furniturePoints(ground)}" fill="${invalid?'#df706933':'#f7dd9422'}" stroke="${invalid?'#ff8c80':'#ffe4a0'}" stroke-width="2.5" stroke-dasharray="5 3"/>`:'';
 const xs=ground.map(p=>p.x),ys=ground.map(p=>p.y),right=Math.max(...xs),bottom=Math.max(...ys),top=Math.min(...ys),left=Math.min(...xs),unit=handleScale;
 const handles=selected?[[right+16*unit,bottom+16*unit,'scale','等比縮放','↗'],[right+16*unit,top-16*unit,'width','拉長寬度','↔'],[left-16*unit,bottom+16*unit,'depth','拉長深度','↕']].map(([x,y,mode,label,icon])=>`<circle class="furniture-handle" data-resize="${mode}" cx="${x}" cy="${y}" r="${20*unit}" fill="transparent"><title>${label}</title></circle><circle class="furniture-handle" data-resize="${mode}" cx="${x}" cy="${y}" r="${9*unit}" fill="#f2dcaa" stroke="#384b3b" stroke-width="${unit}"/><text x="${x}" y="${y+3.5*unit}" text-anchor="middle" font-size="${10*unit}" fill="#324735" pointer-events="none">${icon}</text>`).join(''):'';

 const tint=art?[1,3,5].map(i=>Math.min(2,parseInt(item.color.slice(i,i+2),16)/(parseInt(FURNITURE_CATALOG[item.kind].color.slice(i,i+2),16)||1))):[1,1,1],filterId=`furniture-tint-${interactive?'edit':'view'}-${item.id}`,lighting=`<defs><filter id="${filterId}" filterUnits="userSpaceOnUse" x="0" y="0" width="720" height="640" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values="${roomObjectColorMatrix(item,tint)}"/></filter></defs>`;
 const depth=item.kind==='rug'?2:Math.max(...furnitureCorners(item).map(groundDepth));
 return `<svg class="furniture-object${selected?' selected':''}" data-furniture-object="${item.id}" viewBox="0 0 720 640" preserveAspectRatio="none" style="z-index:${selected&&interactive?100000:depth}" aria-hidden="${!interactive}"><g data-furniture-id="${item.id}" class="furniture-shape${interactive?' editable':''}"><title>${FURNITURE_CATALOG[item.kind].name}</title>${footprint}${lighting}<g filter="url(#${filterId})" data-scene-light="room">${shape}</g>${handles}</g></svg>`;
}
export function furnitureMarkup(items,scene,options={}){const visible=items.filter(item=>!item.stored&&item.scene===scene),shadows=visible.filter(item=>!isRoomFurniture(item)&&item.kind!=='rug').map(item=>{const size=furnitureSize(item);return floorObjectShadow({id:item.id,x:item.x,y:item.y,w:size.w,d:size.d,rotation:furnitureFacingAngle(item.rotation),plinth:['bed','large_bed','bench','shelf'].includes(item.kind),scope:options.interactive?'edit':'play'});}).join('');return floorShadowLayer(shadows)+visible.map(item=>furnitureObjectMarkup(item,{...options,selected:item.id===options.selected})).join('');}

// Reflow old layouts against the same full-size footprints used by the new artwork.
export function reconcileFurnitureLayout(items,maps){const accepted=[],originalOrder=new Map(items.map((item,i)=>[item.id,i]));let moved=0,stored=0;const priority=[...items].sort((a,b)=>Number(['bed','large_bed'].includes(b.kind))-Number(['bed','large_bed'].includes(a.kind)));for(const source of priority){const item={...source},map=maps.find(m=>m.id===item.scene);if(isRoomFurniture(item)||item.stored||!map){accepted.push(item);continue;}const reserved=[map.spawn,...map.portals,...map.services],valid=point=>!furniturePlacementError({...item,...point},accepted,map,reserved);if(!valid(item)){const points=[];for(let y=map.bounds.minY;y<=map.bounds.maxY;y+=2)for(let x=map.bounds.minX;x<=map.bounds.maxX;x+=2)points.push({x,y});points.sort((a,b)=>Math.hypot(a.x-item.x,a.y-item.y)-Math.hypot(b.x-item.x,b.y-item.y));const free=points.find(valid);if(free){Object.assign(item,free);moved++;}else{item.stored=true;stored++;}}accepted.push(item);}return {items:accepted.sort((a,b)=>originalOrder.get(a.id)-originalOrder.get(b.id)),moved,stored};}

export function settleFurnitureDirections(state,maps){
 if(state.furnitureDirectionVersion===1)return;
 state.previousFurnitureDirections=structuredClone(state.decor);
 const snapped=state.decor.map(item=>({...item,rotation:furnitureFacingAngle(item.rotation)})),repaired=reconcileFurnitureLayout(snapped,maps);
 state.decor=repaired.items;state.furnitureDirectionVersion=1;
 if(repaired.moved||repaired.stored)state.furnitureLayoutNotice=`家具已改為四方向：${repaired.moved} 件移至附近空位，${repaired.stored} 件放回收納箱。`;
}

export const furniturePosition=item=>isRoomFurniture(item)?{x:item.gridX,y:item.gridY}:{x:item.x,y:item.y};
export function moveFurniture(item,point){if(isRoomFurniture(item)){item.gridX=point.x;item.gridY=point.y;}else Object.assign(item,point);return item;}
