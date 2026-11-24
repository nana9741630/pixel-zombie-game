// The camper's only world coordinate system: cells across, cells toward camera, height up.
export const ROOM_GRID=Object.freeze({width:6,depth:15,actorHeight:1.7,walkSpeed:2.4});
export const ROOM_FURNITURE={
 bed:{w:2,d:4,h:.65,interaction:'rest'},large_bed:{w:3,d:4,h:.65,interaction:'rest'},
 table:{w:2,d:2,h:.9,interaction:'table'},bench:{w:2,d:1,h:1,interaction:'chair'},
 chair:{w:1,d:1,h:1,interaction:'chair'},shelf:{w:2,d:1,h:1.6,interaction:'wardrobe'},
 rug:{w:3,d:4,h:.015},planter:{w:1,d:1,h:.7},
 kitchen:{w:2,d:2,h:1.15,interaction:'cook'},wardrobe:{w:1,d:2,h:1.8,interaction:'wardrobe'}
};
let roomCamera=null;
export const furnitureType=item=>item?.type||item?.kind;
export const isRoomFurniture=item=>(item?.version===3||typeof item?.type==='string')&&Number.isFinite(item.gridX)&&Number.isFinite(item.gridY);
const roomClamp=(n,a,b)=>Math.max(a,Math.min(b,n));
export const roomFacing=a=>((Math.round((Number.isFinite(a)?a:0)/90)*90)%360+360)%360;
export function setRoomProjection(metrics){
 if(!metrics?.grid||!metrics.floor){roomCamera=null;return;}
 const H=metrics.floor.matrix,aspect=metrics.imageAspect,px=.5,vu=H[0]/H[6],vv=H[1]/H[7],f2=-(vu-px)*(vv-px),f=Number.isFinite(f2)?Math.sqrt(Math.max(.0001,f2)):0;
 // Recover one vertical cell from the same camera metric as a horizontal cell.
 const heightUnit=Math.hypot(H[0]-px*H[6],f*H[6])/(ROOM_GRID.width*aspect);
 roomCamera={...metrics,H,inverse:metrics.floor.inverse,heightUnit};
}
export const getRoomProjection=()=>roomCamera;
export function project(x,y,z=0){
 const m=roomCamera;if(!m)throw new Error('房車投影尚未設定。');const u=x/ROOM_GRID.width,v=y/ROOM_GRID.depth,H=m.H,d=Math.max(.05,H[6]*u+H[7]*v+1);
 return {x:m.x+m.width*(H[0]*u+H[1]*v+H[2])/d,y:m.y+m.height*(H[3]*u+H[4]*v+H[5]-m.heightUnit*z)/d,scale:1/d,depth:roomYSort(y)};
}
export function unproject(point){const m=roomCamera;if(!m)throw new Error('房車投影尚未設定。');const x=(point.x-m.x)/m.width,y=(point.y-m.y)/m.height,H=m.inverse,d=H[6]*x+H[7]*y+H[8];return {x:(H[0]*x+H[1]*y+H[2])/d*ROOM_GRID.width,y:(H[3]*x+H[4]*y+H[5])/d*ROOM_GRID.depth};}
export const roomYSort=y=>100+Math.round(y*1000);
export function roomActorLayout(point,height=ROOM_GRID.actorHeight){const foot=project(point.x,point.y),head=project(point.x,point.y,height),h=foot.y-head.y;return {x:foot.x/720*100,y:foot.y/640*100,w:h*roomCamera.pixelAspect*.8/720*100,h:h/640*100,depth:roomYSort(point.y)+1,worldHeight:height};}
export function roomSize(item){const b=ROOM_FURNITURE[furnitureType(item)]||ROOM_FURNITURE.bench,scale=Number.isFinite(item.scale)?item.scale:1,w=Math.max(1,Math.round(b.w*scale*(item.stretchX||1))),d=Math.max(1,Math.round(b.d*scale*(item.stretchY||1)));return roomFacing(item.rotation)%180?{w:d,d:w,h:b.h*scale}:{w,d,h:b.h*scale};}
export function roomFootprint(item){const s=roomSize(item),x=item.gridX,y=item.gridY;return {x,y,w:s.w,h:s.d,polygon:[{x,y},{x:x+s.w,y},{x:x+s.w,y:y+s.d},{x,y:y+s.d}]};}
export function roomCells(item){if(item.stored)return [];const r=roomFootprint(item),cells=[];for(let y=Math.floor(r.y);y<Math.ceil(r.y+r.h);y++)for(let x=Math.floor(r.x);x<Math.ceil(r.x+r.w);x++)cells.push({x,y});return cells;}
export const roomAnchor=item=>{const r=roomFootprint(item);return {x:r.x+r.w/2,y:r.y+r.h};};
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
