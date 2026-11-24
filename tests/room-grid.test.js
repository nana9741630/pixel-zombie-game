import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {ROOM_GRID,project,unproject,roomActorLayout,roomSceneMetrics,setRoomPan,setRoomView,getRoomView,roomViewPoint,roomWorldPoint,roomScreenFacing,roomScreenRotation,roomYSort,roomSize,roomFootprint,roomCells,roomAnchor,createRoomFurniture,normalizeRoomFurniture,migrateRoomState,roomPlacementError,roomWalkable,roomObstacles,roomInteractionPoint,roomGeometry} from '../src/room-grid.js';
import {roomProjectionMetrics,setGroundProjection} from '../src/depth-world.js';
import {furnitureObjectMarkup,furnitureMarkup,furnitureDraftCost,normalizeFurniture} from '../src/furniture.js';
import {setObjectArtProvider} from '../src/visual-system.js';
import {advancePosition,planMovementPath,nearestInteraction} from '../src/movement.js';
import {housingCapacity,purchaseLargeBed} from '../src/relationships.js';
const pack=JSON.parse(readFileSync(new URL('../content/visuals.json',import.meta.url))),a=pack.roomLayout;
const piece=(type='bed',id='bed',x=0,y=5,extra={})=>createRoomFurniture(type,id,x,y,{color:'#8eaa98',...extra});
function camera(t,w=390,h=844){t.after(()=>setGroundProjection(null));setRoomView(0);setRoomPan(null);const m=roomSceneMetrics(w,h,pack.roomScene);setGroundProjection(m);return m;}
test('grid projection is invertible, vertical height keeps artwork upright with only 0.85 to 1.0 linear depth scaling',t=>{
 camera(t);for(const x of [.2,1,3,5.8])for(const y of [.2,3,8,14.8]){const p=project(x,y),back=unproject(p);assert(Math.hypot(back.x-x,back.y-y)<1e-8);const top=project(x,y,1.7),layout=roomActorLayout({x,y});assert.equal(top.x,p.x);assert(top.y<p.y);assert(Math.abs(layout.h/100*640-(p.y-top.y))<1e-9);assert.equal(layout.worldHeight,1.7);}
 const far=project(3,1).y-project(3,1,1.7).y,near=project(3,14).y-project(3,14,1.7).y;assert(near>far&&near/far<1/.85);assert.equal(project(3,0).scale,.85);assert.equal(project(3,15).scale,1);assert(Math.abs(project(3,7.5).scale-.925)<1e-12);assert.equal(ROOM_GRID.actorHeight,1.7);
});
test('play and editor viewports use the same grid data and normalized project(x,y,z)',t=>{
 const points=[];for(const [w,h]of [[390,844],[390,340],[390,694],[320,568],[844,280]]){const m=camera(t,w,h),p=project(2.4,9.2);points.push({x:(p.x-m.x)/m.width,y:(p.y-m.y)/m.height});}for(const p of points)assert(Math.hypot(p.x-points[0].x,p.y-points[0].y)<1e-9);
});
test('bed is 2x4 cells, table is 2x2, and quarter turns swap occupied width and depth',()=>{
 const bed=piece(),table=piece('table');assert.deepEqual(roomSize(bed),{w:2,d:4,h:.65});assert.deepEqual(roomSize(table),{w:2,d:2,h:.9});for(const rotation of [0,90,180,270]){const item={...bed,rotation},size=roomSize(item);assert.equal(size.w,rotation%180?4:2);assert.equal(size.d,rotation%180?2:4);assert.equal(roomCells(item).length,8);assert.equal(new Set(roomCells(item).map(p=>p.x+','+p.y)).size,8);}
});
test('the requested minimal grid record loads without requiring legacy version or kind fields',()=>{
 const item=normalizeFurniture([{id:'simple-bed',type:'bed',gridX:1,gridY:3,rotation:90,stored:false}])[0];assert.equal(item.version,3);assert.equal(item.type,'bed');assert.equal(item.scene,'house');assert.equal(roomFootprint(item).w,4);assert.equal(roomFootprint(item).h,2);assert(!('x'in item||'y'in item||'kind'in item));
});
test('shared cell collision blocks walking and pathfinding but stored furniture releases its cells',()=>{
 const bed=piece(),items=[bed],g={...roomGeometry({portals:[]},items),obstacles:roomObstacles(items)};for(const c of roomCells(bed))assert(!roomWalkable({x:c.x+.5,y:c.y+.5},items));assert.equal(planMovementPath({x:3.5,y:10.5},{x:.5,y:6.5},g),null);let p={x:2.5,y:7};for(let i=0;i<30;i++)p=advancePosition(p,{x:-1,y:0},.05,'house',true,g);assert(p.x>=2.1);assert(p.x<2.5);const path=planMovementPath({x:3.5,y:12.5},{x:3.5,y:1.5},g);assert(path?.length);assert(roomWalkable({x:.5,y:6.5},[{...bed,stored:true}]));
});
test('placement rejects overlap, outside/fractional coordinates, occupied doors and a sealed aisle',()=>{
 const bed=piece();assert.equal(roomPlacementError(bed,[bed]),'');assert.match(roomPlacementError({...bed,gridX:-1},[]),/範圍/);assert.match(roomPlacementError({...bed,gridX:.5},[]),/格位/);assert.match(roomPlacementError(piece('bed','b',1,6),[bed]),/重疊/);assert.match(roomPlacementError(bed,[],[{x:1,y:6}]),/通道/);const wall=[piece('bench','a',0,7),piece('bench','b',2,7)];assert.match(roomPlacementError(piece('bench','c',4,7),wall),/走道/);assert.equal(roomPlacementError(piece('rug','r',0,5),[bed]),'');
});
test('all furniture interactions use a free adjacent cell; inaccessible objects do not offer distant interaction',()=>{
 for(const type of ['bed','table','chair','kitchen']){const item=piece(type),point=roomInteractionPoint(item,[item],{x:3.5,y:12.5});assert(point);assert(roomWalkable(point,[item]));const rect=roomFootprint(item);assert(!(point.x>rect.x&&point.x<rect.x+rect.w&&point.y>rect.y&&point.y<rect.y+rect.h));assert(nearestInteraction(point,[{grid:true,radius:.8,anchor:point}])!==null);assert.equal(nearestInteraction({x:point.x+2,y:point.y},[{grid:true,anchor:point}]),null);}
 const item=piece('chair','seat',2,6),walls=[piece('bench','front',1,7),piece('bench','back',1,5),piece('chair','left',1,6),piece('chair','right',3,6)];assert.equal(roomInteractionPoint(item,[item,...walls]),null);
});
test('Y-sort uses near-edge grid y rather than a competing screen coordinate system',t=>{
 camera(t);assert(roomYSort(10)>roomYSort(9));const item=piece(),html=furnitureObjectMarkup(item);assert.match(html,/data-sort-y="9"/);assert.match(html,/z-index:9100/);assert.equal(roomActorLayout({x:5,y:8}).depth,8101);assert.equal(roomActorLayout({x:1,y:10}).depth,10101);
});
test('sprites keep a floor contact anchor and selected occupied cells turn red for invalid placement',t=>{
 camera(t);setObjectArtProvider(()=>({url:'blob:bed',rect:[0,0,100,140],width:400,height:560,view:0,anchor:[.5,1]}));t.after(()=>setObjectArtProvider(null));const item=piece(),p=project(...Object.values(roomAnchor(item))),html=furnitureObjectMarkup(item,{selected:true,invalid:true,interactive:true});assert(html.includes(`data-contact-x="${p.x}"`));assert(html.includes(`data-contact-y="${p.y}"`));assert.match(html,/data-anchor="0.5,1"/);assert.equal((html.match(/data-grid-cell=/g)||[]).length,8);assert.match(html,/data-grid-valid="false"/);assert.match(html,/#df5d4d66/);assert.equal(furnitureMarkup([{...item,stored:true}],'house'),'');
});
test('legacy room migration preserves ownership, appearance, resources, backups and idempotence',()=>{
 const raw=normalizeFurniture([{version:2,id:'old-bed',kind:'bed',scene:'house',x:23,y:57,color:'#81985c',rotation:37},{version:2,id:'boxed',kind:'chair',scene:'house',stored:true,x:40,y:60,color:'#995588'}]),original=structuredClone(raw),state={decor:raw,wood:42,gold:600};migrateRoomState(state);assert.deepEqual(state.previousRoomGrid,original);assert.equal(state.wood,42);assert.equal(state.gold,600);for(const i of original)assert(state.decor.some(n=>n.id===i.id&&n.color===i.color));assert(state.decor.find(i=>i.id==='boxed').stored);assert.equal(state.decor.filter(i=>i.fixture).length,2);for(const i of state.decor){assert.equal(i.version,3);assert([0,90,180,270].includes(i.rotation));assert(!('x'in i||'y'in i||'kind'in i));if(!i.stored)assert.equal(roomPlacementError(i,state.decor,[{x:3.5,y:14.5}]),'');}const once=structuredClone(state);migrateRoomState(state);assert.deepEqual(state,once);assert.equal(furnitureDraftCost(state.decor.filter(i=>!i.fixture),original),0);
});
test('an overfilled old room stores overflow without losing owned pieces or custom sizes',()=>{
 const items=Array.from({length:20},(_,i)=>({version:2,id:'large-'+i,kind:'large_bed',scene:'house',x:30,y:60,scale:1.8,stretchX:1.8,stretchY:1.8,rotation:0,color:'#557799'})),state={decor:normalizeFurniture(items)};migrateRoomState(state);assert.equal(state.decor.filter(i=>!i.fixture).length,20);assert(state.decor.some(i=>i.stored));assert(state.decor.filter(i=>!i.fixture).every(i=>i.scale===1.8&&i.color==='#557799'));
});
test('grid saves and large-bed purchases use the same schema without changing dating/housing rules',()=>{
 const state={roomGridVersion:1,gold:500,decor:[piece()]};assert.equal(housingCapacity(state).romance,1);assert(purchaseLargeBed(state,'grid-order').ok);const bed=state.decor.find(i=>i.type==='large_bed');assert(bed?.stored);assert(!('x'in bed||'y'in bed));const saved=normalizeRoomFurniture({...bed,stored:false,gridX:0,gridY:9});state.decor=state.decor.map(i=>i.id===saved.id?saved:i);assert.equal(housingCapacity(state).romance,2);assert.equal(purchaseLargeBed(state,'grid-order').ok,false);assert.equal(state.gold,380);
});

test('four views rotate canonical grid coordinates and picking, without changing saved furniture',t=>{
 camera(t);const item=piece(),original=structuredClone(item);for(const angle of [0,90,180,270]){setRoomView(angle);setGroundProjection(roomSceneMetrics(390,844,pack.roomScene));for(const p of [{x:.2,y:.2},{x:2.3,y:6.7},{x:5.8,y:14.8}]){const rotated=roomViewPoint(p),world=roomWorldPoint(rotated),back=unproject(project(p.x,p.y));assert(Math.hypot(world.x-p.x,world.y-p.y)<1e-9);assert(Math.hypot(back.x-p.x,back.y-p.y)<1e-9);}const anchor=roomAnchor(item),seen=roomViewPoint(anchor),corners=roomFootprint(item).polygon.map(roomViewPoint);assert.equal(seen.y,Math.max(...corners.map(p=>p.y)));assert.equal(roomScreenRotation(item.rotation),(360-angle)%360);assert.deepEqual(item,original);}setRoomView(0);
});
test('Y-sort and walking direction follow the selected view while collision stays in world cells',t=>{
 camera(t);setRoomView(90);assert(roomYSort(4,1)>roomYSort(4,5));assert.equal(roomScreenFacing('front'),'right');assert.equal(roomScreenFacing('left'),'front');setRoomView(180);assert(roomYSort(2,3)>roomYSort(12,3));assert.equal(roomScreenFacing('front'),'back');setRoomView(270);assert.equal(roomScreenFacing('front'),'left');setRoomView(0);
});
test('all sprite art including rugs uses undistorted rectangles, no triangle mesh or skew',t=>{
 camera(t);setObjectArtProvider(()=>({url:'blob:art',rect:[0,0,100,140],width:400,height:560,view:0,anchor:[.5,1]}));t.after(()=>setObjectArtProvider(null));for(const type of ['bed','table','rug']){const html=furnitureObjectMarkup(piece(type),{selected:true});assert(!/data-floor-patch|matrix\(|skew|data-floor-mesh/.test(html));assert.match(html,/image-rendering:pixelated/);}setRoomView(0);
});

test('side views preserve sprite size and panning keeps inverse picking in canonical grid cells',t=>{
 camera(t);const front=roomActorLayout({x:3,y:7.5}).h;for(const angle of [90,270]){setRoomView(angle);for(const pan of [3,7.5,12]){setRoomPan(pan);setGroundProjection(roomSceneMetrics(390,844,pack.roomScene));const p=roomWorldPoint({x:pan,y:3}),layout=roomActorLayout(p),back=unproject(project(p.x,p.y));assert(Math.abs(layout.h-front)<1e-9);assert(Math.hypot(back.x-p.x,back.y-p.y)<1e-9);assert(Math.abs(project(p.x,p.y).x-360)<1e-8);}}setRoomView(0);setRoomPan(null);
});
