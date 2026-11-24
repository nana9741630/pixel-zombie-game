// The camper's only world coordinate system: cells across, cells toward camera, height up.
export const ROOM_GRID=Object.freeze({width:6,depth:15,actorHeight:1.7,walkSpeed:2.4});
export const ROOM_FURNITURE={
 bed:{w:2,d:4,h:.65,interaction:'rest'},large_bed:{w:3,d:4,h:.65,interaction:'rest'},
 table:{w:2,d:2,h:.9,interaction:'table'},bench:{w:2,d:1,h:1,interaction:'chair'},
 chair:{w:1,d:1,h:1,interaction:'chair'},shelf:{w:2,d:1,h:1.6,interaction:'wardrobe'},
 rug:{w:3,d:4,h:.015},planter:{w:1,d:1,h:.7},
 kitchen:{w:2,d:2,h:1.15,interaction:'cook'},wardrobe:{w:1,d:2,h:1.8,interaction:'wardrobe'}
};
let roomCamera=null,roomView=0,roomPan=null;
export const furnitureType=item=>item?.type||item?.kind;
export const isRoomFurniture=item=>(item?.version===3||typeof item?.type==='string')&&Number.isFinite(item.gridX)&&Number.isFinite(item.gridY);
const roomClamp=(n,a,b)=>Math.max(a,Math.min(b,n));
export const roomFacing=a=>((Math.round((Number.isFinite(a)?a:0)/90)*90)%360+360)%360;
export const setRoomView=angle=>roomView=roomFacing(angle);
export const getRoomView=()=>roomView;
export function settleRoomView(state){if(state.roomViewBasis===1)return;state.roomView=roomFacing(Number(state.roomView)||0);if(state.roomView%180&&Number.isFinite(state.roomPan))state.roomPan=ROOM_GRID.depth-state.roomPan;state.roomViewBasis=1;}

export const setRoomPan=center=>roomPan=Number.isFinite(center)?center:null;
export const getRoomPan=()=>roomClamp(roomPan??roomViewSize().width/2,3,Math.max(3,roomViewSize().width-3));
export const roomViewSize=()=>roomView%180?{width:ROOM_GRID.depth,depth:ROOM_GRID.width}:{width:ROOM_GRID.width,depth:ROOM_GRID.depth};
// Rotate logical coordinates only. Pixel artwork is never rotated or skewed.
export function roomViewPoint({x,y}){switch(roomView){case 90:return {x:ROOM_GRID.depth-y,y:x};case 180:return {x:ROOM_GRID.width-x,y:ROOM_GRID.depth-y};case 270:return {x:y,y:ROOM_GRID.width-x};default:return {x,y};}}
export function roomWorldPoint({x,y}){switch(roomView){case 90:return {x:y,y:ROOM_GRID.depth-x};case 180:return {x:ROOM_GRID.width-x,y:ROOM_GRID.depth-y};case 270:return {x:ROOM_GRID.width-y,y:x};default:return {x,y};}}
export const roomScreenRotation=rotation=>roomFacing(rotation+roomView);
export function roomScreenFacing(facing){const angles={front:0,left:90,back:180,right:270};return ['front','left','back','right'][roomScreenRotation(angles[facing]??0)/90];}
// The same aspect-preserving cover rectangle drives the wall image and floor calibration.
export function roomCoverBox(viewWidth,viewHeight,imageWidth,imageHeight){const cover=Math.max(viewWidth/imageWidth,viewHeight/imageHeight),width=imageWidth*cover/viewWidth*720,height=imageHeight*cover/viewHeight*640;return {x:(720-width)/2,y:(640-height)/2,width,height};}
export function roomSceneMetrics(viewWidth,viewHeight,config={}){
 const view=config.views?.[roomView]||{},f=view.floor||config.floor||[.08,.42,.92,.91],pixelAspect=viewHeight*720/(viewWidth*640),size=roomViewSize();let top=f[1],bottom=f[3];
 if(view.imageSize){const box=roomCoverBox(viewWidth,viewHeight,...view.imageSize);top=roomClamp((box.y+box.height*f[1])/640,.16,.8);bottom=roomClamp((box.y+box.height*f[3])/640,top+.12,.94);}
 const cellWidth=(f[2]-f[0])*720/ROOM_GRID.width;return {grid:true,camera:'room-flat',view:roomView,x:360-cellWidth*getRoomPan(),y:top*640,width:cellWidth*size.width,height:(bottom-top)*640,pixelAspect,cellWidth,minScale:.85,maxScale:1};
}
export function setRoomProjection(metrics){roomCamera=metrics?.grid?metrics:null;}
export const getRoomProjection=()=>roomCamera;
// An affine screen mapping; no perspective matrix or projective denominator.
export function project(x,y,z=0){const m=roomCamera;if(!m)throw new Error('房車場景尚未設定。');const p=roomViewPoint({x,y}),size=roomViewSize(),v=p.y/size.depth,scale=.85+.15*roomClamp(v,0,1);return {x:m.x+m.width*p.x/size.width,y:m.y+m.height*v-z*m.cellWidth/m.pixelAspect*scale,scale,depth:roomYSort(y,x)};}
export function unproject(point){const m=roomCamera;if(!m)throw new Error('房車場景尚未設定。');const size=roomViewSize();return roomWorldPoint({x:(point.x-m.x)/m.width*size.width,y:(point.y-m.y)/m.height*size.depth});}
export const roomYSort=(y,x=0)=>100+Math.round(roomViewPoint({x,y}).y*1000);
export function roomActorLayout(point,height=ROOM_GRID.actorHeight){const foot=project(point.x,point.y),head=project(point.x,point.y,height),h=foot.y-head.y;return {x:foot.x/720*100,y:foot.y/640*100,w:h*roomCamera.pixelAspect*.8/720*100,h:h/640*100,depth:roomYSort(point.y,point.x)+1,worldHeight:height};}
export function roomSize(item){const b=ROOM_FURNITURE[furnitureType(item)]||ROOM_FURNITURE.bench,scale=Number.isFinite(item.scale)?item.scale:1,w=Math.max(1,Math.round(b.w*scale*(item.stretchX||1))),d=Math.max(1,Math.round(b.d*scale*(item.stretchY||1)));return roomFacing(item.rotation)%180?{w:d,d:w,h:b.h*scale}:{w,d,h:b.h*scale};}
export function roomFootprint(item){const s=roomSize(item),x=item.gridX,y=item.gridY;return {x,y,w:s.w,h:s.d,polygon:[{x,y},{x:x+s.w,y},{x:x+s.w,y:y+s.d},{x,y:y+s.d}]};}
export function roomCells(item){if(item.stored)return [];const r=roomFootprint(item),cells=[];for(let y=Math.floor(r.y);y<Math.ceil(r.y+r.h);y++)for(let x=Math.floor(r.x);x<Math.ceil(r.x+r.w);x++)cells.push({x,y});return cells;}
export function roomViewFootprint(item){const points=roomFootprint(item).polygon.map(roomViewPoint),xs=points.map(p=>p.x),ys=points.map(p=>p.y),x=Math.min(...xs),y=Math.min(...ys);return {x,y,w:Math.max(...xs)-x,h:Math.max(...ys)-y};}
export const roomAnchor=item=>{const r=roomViewFootprint(item);return roomWorldPoint({x:r.x+r.w/2,y:r.y+r.h});};
export function normalizeRoomFurniture(raw,i=0){const type=ROOM_FURNITURE[furnitureType(raw)]?furnitureType(raw):'bench';return {version:3,id:typeof raw.id==='string'&&/^[\w-]{1,64}$/.test(raw.id)?raw.id:'grid-'+i,type,scene:raw.scene==='home'?'home':'house',gridX:roomClamp(Number.isFinite(raw.gridX)?Math.round(raw.gridX):0,0,ROOM_GRID.width),gridY:roomClamp(Number.isFinite(raw.gridY)?Math.round(raw.gridY):0,0,ROOM_GRID.depth),rotation:roomFacing(raw.rotation),stored:raw.stored===true,...(raw.fixture?{fixture:true}:{}),scale:roomClamp(Number.isFinite(raw.scale)?raw.scale:1,.5,1.8),stretchX:roomClamp(Number.isFinite(raw.stretchX)?raw.stretchX:1,.5,2),stretchY:roomClamp(Number.isFinite(raw.stretchY)?raw.stretchY:1,.5,2),color:/^#[0-9a-f]{6}$/i.test(raw.color)?raw.color:'#aa8961'};}
export function createRoomFurniture(type,id,gridX=0,gridY=0,extra={}){return normalizeRoomFurniture({version:3,id,type,scene:'house',gridX,gridY,rotation:0,stored:false,...extra});}
export const legacyToRoom=p=>({x:roomClamp(p.x/100*ROOM_GRID.width,0,ROOM_GRID.width),y:roomClamp((p.y-18)/82*ROOM_GRID.depth,0,ROOM_GRID.depth)});
export const roomToLegacy=p=>({x:p.x/ROOM_GRID.width*100,y:18+p.y/ROOM_GRID.depth*82});
export function toRoomFurniture(item){if(isRoomFurniture(item))return normalizeRoomFurniture(item);const p=legacyToRoom(item),candidate=createRoomFurniture(furnitureType(item),item.id,0,0,item),size=roomSize(candidate);candidate.gridX=roomClamp(Math.round(p.x-size.w/2),0,Math.max(0,ROOM_GRID.width-size.w));candidate.gridY=roomClamp(Math.round(p.y-size.d/2),0,Math.max(0,ROOM_GRID.depth-size.d));return candidate;}
export function roomObstacles(items){return items.filter(i=>!i.stored&&i.scene==='house'&&furnitureType(i)!=='rug').map(roomFootprint);}
export function roomWalkable(point,items,padding=.12){return point.x>=.16&&point.x<=ROOM_GRID.width-.16&&point.y>=.16&&point.y<=ROOM_GRID.depth-.16&&!roomObstacles(items).some(r=>point.x>r.x-padding&&point.x<r.x+r.w+padding&&point.y>r.y-padding&&point.y<r.y+r.h+padding);}
function roomConnected(items){const blocked=new Set(items.filter(i=>!i.stored&&i.scene==='house'&&furnitureType(i)!=='rug').flatMap(roomCells).map(p=>p.x+','+p.y)),open=(x,y)=>x>=0&&x<6&&y>=0&&y<15&&!blocked.has(x+','+y),queue=[{x:3,y:14}],seen=new Set(['3,14']);if(!open(3,14))return false;for(let i=0;i<queue.length;i++){const p=queue[i];if(p.y===0)return true;for(const[dx,dy]of [[1,0],[-1,0],[0,1],[0,-1]]){const x=p.x+dx,y=p.y+dy,k=x+','+y;if(open(x,y)&&!seen.has(k)){seen.add(k);queue.push({x,y});}}}return false;}
export function roomPlacementError(item,items,reserved=[]){if(item.stored)return '';const r=roomFootprint(item);if(!Number.isInteger(r.x)||!Number.isInteger(r.y)||r.x<0||r.y<0||r.x+r.w>6||r.y+r.h>15)return '家具超出地板格位，請移回可用範圍。';if(furnitureType(item)==='rug')return '';const other=items.filter(i=>i.id!==item.id&&!i.stored&&i.scene==='house'&&furnitureType(i)!=='rug');if(other.some(i=>{const b=roomFootprint(i);return r.x<b.x+b.w&&r.x+r.w>b.x&&r.y<b.y+b.h&&r.y+r.h>b.y;}))return '家具佔用的格子重疊了。';if(reserved.some(p=>p.x>r.x-.12&&p.x<r.x+r.w+.12&&p.y>r.y-.12&&p.y<r.y+r.h+.12))return '請為角色和車門留出通道。';if(!roomConnected([...other,item]))return '請留出能通往車頭的走道。';return '';}
export function findRoomPlacement(item,items,reserved=[]){const s=roomSize(item),points=[];for(let y=0;y<=15-s.d;y++)for(let x=0;x<=6-s.w;x++)points.push({gridX:x,gridY:y});points.sort((a,b)=>Math.hypot(a.gridX-item.gridX,a.gridY-item.gridY)-Math.hypot(b.gridX-item.gridX,b.gridY-item.gridY));return points.find(p=>!roomPlacementError({...item,...p,stored:false},items,reserved))||null;}
export function roomFreePoint(preferred,items,occupied=[]){const points=[preferred];for(let y=.5;y<15;y++)for(let x=.5;x<6;x++)points.push({x,y});points.sort((a,b)=>Math.hypot(a.x-preferred.x,a.y-preferred.y)-Math.hypot(b.x-preferred.x,b.y-preferred.y));return points.find(p=>roomWalkable(p,items)&&occupied.every(q=>Math.hypot(q.x-p.x,q.y-p.y)>.65))||{x:3.5,y:14.5};}
export function roomInteractionPoint(item,items,from={x:3.5,y:14}){const r=roomFootprint(item),points=[];for(let x=r.x+.5;x<r.x+r.w;x++){points.push({x,y:r.y+r.h+.45},{x,y:r.y-.45});}for(let y=r.y+.5;y<r.y+r.h;y++)points.push({x:r.x-.45,y},{x:r.x+r.w+.45,y});points.sort((a,b)=>Math.hypot(a.x-from.x,a.y-from.y)-Math.hypot(b.x-from.x,b.y-from.y));return points.find(p=>roomWalkable(p,items))||null;}
export function roomGeometry(map,items=[]){return {...map,coordinateSystem:'room-grid',padding:.12,walkSpeed:ROOM_GRID.walkSpeed,bounds:{minX:.16,maxX:5.84,minY:.16,maxY:14.84},placementBounds:{minX:0,maxX:6,minY:0,maxY:15},spawn:roomFreePoint({x:3.5,y:12.5},items),obstacles:[],portals:(map.portals||[]).map((p,i)=>({...p,...(i===0?{x:3.5,y:14.5}:legacyToRoom(p))})),services:[]};}
export function migrateRoomState(state){if(state.roomGridVersion===1&&state.decor.filter(i=>i.scene==='house').every(isRoomFurniture))return;state.previousRoomGrid??=structuredClone(state.decor);const room=state.decor.filter(i=>i.scene==='house').map(toRoomFurniture),other=state.decor.filter(i=>i.scene!=='house');for(const [type,x,y]of [['kitchen',4,6],['wardrobe',5,1]])if(!room.some(i=>furnitureType(i)===type)){let id='camper-'+type,n=1;while(room.some(i=>i.id===id))id='camper-'+type+'-'+n++;room.unshift(createRoomFurniture(type,id,x,y,{fixture:true,color:'#aa8961'}));}const accepted=[],order=new Map(room.map((i,n)=>[i.id,n]));room.sort((a,b)=>Number(!!b.fixture)-Number(!!a.fixture)||Number(['bed','large_bed'].includes(b.type))-Number(['bed','large_bed'].includes(a.type)));let moved=0,stored=0;for(const item of room){if(item.stored){accepted.push(item);continue;}const before=[item.gridX,item.gridY],point=findRoomPlacement(item,accepted,[{x:3.5,y:14.5}]);if(point){Object.assign(item,point);if(item.gridX!==before[0]||item.gridY!==before[1])moved++;}else{item.stored=true;stored++;}accepted.push(item);}accepted.sort((a,b)=>order.get(a.id)-order.get(b.id));state.decor=[...other,...accepted];state.roomGridVersion=1;if(moved||stored)state.furnitureLayoutNotice=`房車格位已校正：${moved} 件移至鄰近空位，${stored} 件保留在收納箱。`;}
