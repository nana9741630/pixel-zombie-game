import {ROOM_FURNITURE} from '../content/furniture.js';
import {roomSize,furnitureType,roomYSort} from './room-grid.js';
import {COMPOSED_OBSTACLES,COMPOSED_ROOM,composedRoomFreePoint} from './composed-room.js';
import {COMPOSED_BASE_COLORS} from './composed-objects.js';
export const decorSceneActive=(G,pack)=>!!(G?.decorModule?.sceneApplied&&!G.decorModule.migrationBlocked&&pack?.decorRoom&&pack?.decorDirections);
export const decorSceneItems=G=>(G.decor||[]).filter(i=>!i.stored&&i.scene==='house'&&ROOM_FURNITURE[furnitureType(i)]);
const decorWorld=(u,v)=>({x:u*6,y:(v-COMPOSED_ROOM.floorTop)/(COMPOSED_ROOM.floorBottom-COMPOSED_ROOM.floorTop)*15});
// One camera for the entire editable floor. Grid depth is measured away from the rear wall.
// The floorboards converge above the back door; the nearest row ends before the dock.
export const DECOR_FLOOR_CAMERA=Object.freeze({vanishU:.565,vanishV:.05,nearLeft:.31,nearWidth:.52,nearV:.865,farReciprocal:2/3,nearScale:.975,minScale:.6});
export function decorFloorPoint(x,y){
 const c=DECOR_FLOOR_CAMERA,t=Math.max(0,Math.min(1,y/6)),scale=1/(1+(1-t)*c.farReciprocal);
 return {u:c.vanishU+(c.nearLeft+c.nearWidth*x/6-c.vanishU)*scale,v:c.vanishV+(c.nearV-c.vanishV)*scale,scale};
}
const DECOR_RENDER_WIDTH={bed:.24,large_bed:.29,kitchen:.23,wardrobe:.16,bench:.19,chair:.16,table:.22,shelf:.22,rug:.32,planter:.12};
export function decorItemLayout(item,art){
 const size=roomSize(item),ground=decorFloorPoint(item.gridX+size.w/2,item.gridY+size.d),reference=art?.referenceRect||art?.rect||[0,0,1,1],viewWidth=(art?.rect?.[2]||1)/(reference[2]||1),scale=Number.isFinite(item.scale)?item.scale:1;
 const w=Math.min(.46,(DECOR_RENDER_WIDTH[furnitureType(item)]||.2)*viewWidth*scale*ground.scale),u=Math.max(.29+w/2,Math.min(.84-w/2,ground.u)),v=ground.v,h=w*(art?.rect?.[3]||1)/(art?.rect?.[2]||1)*(art?.sceneAspect||941/1671),foot=decorWorld(u,v);
 const polygon=[[item.gridX,item.gridY],[item.gridX+size.w,item.gridY],[item.gridX+size.w,item.gridY+size.d],[item.gridX,item.gridY+size.d]].map(([x,y])=>decorFloorPoint(x,y));
 return {u:u-w/2,v:v-h,w,h,foot,anchor:decorWorld(u,Math.min(.895,v+.032)),depth:roomYSort(foot.y,foot.x),ground:{...ground,u},polygon};
}
export function decorBedItem(G){return decorSceneItems(G).find(i=>i.id===G.camperBedId&&['bed','large_bed'].includes(furnitureType(i)))||decorSceneItems(G).find(i=>['bed','large_bed'].includes(furnitureType(i)));}
export function decorSceneObstacles(G,art){return [...COMPOSED_OBSTACLES.filter(r=>!['bed','kettle-kitchen','wicker-chair'].includes(r.id)),...decorSceneItems(G).filter(i=>furnitureType(i)!=='rug').map(i=>{const l=decorItemLayout(i,art(furnitureType(i),i.rotation)),p=decorWorld(l.u,l.v+l.h-.035);return {id:i.id,x:p.x,y:p.y,w:l.w*6,h:.65};})];}
export function decorSceneStation(G,id,art,fallback,preferredId=null){
 const kinds={bed:['bed','large_bed'],kitchen:['kitchen'],chair:['bench','chair','table'],wardrobe:['wardrobe','shelf'],plants:['planter']},preferred=decorSceneItems(G).find(i=>i.id===preferredId&&kinds[id]?.includes(furnitureType(i))),item=preferred||(id==='bed'?decorBedItem(G):id==='plants'?null:decorSceneItems(G).find(i=>kinds[id]?.includes(furnitureType(i))));
 if(!item)return fallback;const l=decorItemLayout(item,art(furnitureType(item),item.rotation));return {...fallback,anchor:composedRoomFreePoint(l.anchor,[],decorSceneObstacles(G,art))};
}
export function decorBedMetrics(metrics,G,art,atlas){
 const item=decorBedItem(G);if(!item)return metrics;const l=decorItemLayout(item,art(furnitureType(item),item.rotation)),b=metrics.imageBox,ref=[.445,.37,.36,.235],width=b.width*l.w/ref[2],height=b.height*l.h/ref[3];
 const facing=((item.rotation||0)%360+360)%360;return {...metrics,bedDepth:l.depth,imageBox:{x:b.x+b.width*l.u-ref[0]*width,y:b.y+b.height*l.v-ref[1]*height,width,height},actorImageHeight:COMPOSED_ROOM.actorImageHeight*b.height/height*l.ground.scale,bedLayout:{...atlas.bedLayout,centerU:.445+(facing===90?.36:facing===270?.64:.5)*.36,actorBottom:facing===180?.52:.53,actorHeight:(atlas.bedLayout?.actorHeight||.12)*b.height/height*l.ground.scale,quiltOffset:.032,quiltRegion:{x:.445,y:.37,w:.36,h:.28}}};
}
export function decorFurnitureMarkup(G,box,art){return decorSceneItems(G).map(item=>{
 const type=furnitureType(item),a=art(type,item.rotation);if(!a)return '';const l=decorItemLayout(item,a),[x,y,w,h]=a.rect,key=item.id.replace(/[^\w-]/g,''),base=COMPOSED_BASE_COLORS[{bed:'bed',kitchen:'kitchen',bench:'chair',chair:'chair'}[type]]||'#aa8961',rgb=[1,3,5].map(i=>parseInt((item.color||base).slice(i,i+2),16)/(parseInt(base.slice(i,i+2),16)||1));
 const style=`position:absolute;left:${(box.x+box.width*l.u)/7.2}%;top:${(box.y+box.height*l.v)/6.4}%;width:${box.width*l.w/7.2}%;height:${box.height*l.h/6.4}%;pointer-events:none`,picture=suffix=>`<svg viewBox="0 0 ${w} ${h}" width="100%" height="100%" preserveAspectRatio="xMidYMid meet"><defs><filter id="room-tint-${key}${suffix}" color-interpolation-filters="sRGB"><feColorMatrix values="${rgb[0]} 0 0 0 0 0 ${rgb[1]} 0 0 0 0 0 ${rgb[2]} 0 0 0 0 0 1 0"/></filter></defs><svg viewBox="${x} ${y} ${w} ${h}" width="${w}" height="${h}" overflow="hidden"><image href="${a.url}" width="${a.width}" height="${a.height}" filter="url(#room-tint-${key}${suffix})"/></svg></svg>`;
 const front={0:'polygon(0 79%,100% 79%,100% 100%,0 100%)',90:'polygon(88% 38%,100% 38%,100% 100%,88% 100%)',180:'polygon(0 25%,100% 25%,100% 100%,0 100%)',270:'polygon(0 38%,12% 38%,12% 100%,0 100%)'}[item.rotation||0];
 const shadow=`<svg class="decor-contact-shadow" data-decor-shadow="${key}" viewBox="0 0 720 640" preserveAspectRatio="none" aria-hidden="true" style="position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:${l.depth-2}"><ellipse cx="${box.x+box.width*(l.u+l.w/2)}" cy="${box.y+box.height*(l.v+l.h-.004)}" rx="${box.width*l.w*.43}" ry="${box.height*.009*l.ground.scale}" fill="#66543a" opacity=".22"/></svg>`;
 return shadow+`<div class="decor-room-piece" data-decor-room-piece="${key}" data-rotation="${item.rotation}" style="${style};z-index:${l.depth};filter:drop-shadow(0 2px 1px #63583c38)">${picture('')}</div>`+(['bed','large_bed'].includes(type)?`<div data-decor-bed-front="${key}" aria-hidden="true" style="${style};z-index:${l.depth+35};clip-path:${front}">${picture('-front')}</div>`:'');
 }).join('');}
export function decorHotspotsMarkup(G,box,art){return decorSceneItems(G).map(item=>{const kind=furnitureType(item),id=['bed','large_bed'].includes(kind)?'bed':kind==='kitchen'?'kitchen':['bench','chair','table'].includes(kind)?'chair':['wardrobe','shelf'].includes(kind)?'wardrobe':kind==='planter'?'plants':null;if(!id)return '';const action={bed:'rest',kitchen:'cook',chair:'read-story',wardrobe:'wardrobe',plants:'garden'}[id],l=decorItemLayout(item,art(kind,item.rotation));return `<button class="scene-hotspot composed-hotspot" data-room-piece="${item.id}" data-composed-object="${id}" data-${id==='wardrobe'?'page':'action'}="${action}" style="left:${(box.x+box.width*l.u)/7.2}%;top:${(box.y+box.height*l.v)/6.4}%;width:${box.width*l.w/7.2}%;height:${box.height*l.h/6.4}%" aria-label="${{bed:'床鋪 · 休息',kitchen:'小廚房 · 料理',chair:'藤椅 · 旅行手帳',wardrobe:'衣櫃',plants:'菜園'}[id]}"><span>${{bed:'休息',kitchen:'料理',chair:'旅行手帳',wardrobe:'衣櫃',plants:'菜園'}[id]}</span></button>`;}).join('');}
