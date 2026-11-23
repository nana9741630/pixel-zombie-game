import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {roomProjectionMetrics,setGroundProjection,projectWorld,unprojectWorld,validRoomFloorCorners,roomSpriteSlope,roomPixelSlope,groundDepth,actorDepthLayout,roomObjectColorMatrix} from '../src/depth-world.js';
import {actorView,npcActorView} from '../src/character-stage.js';
import {furnitureObjectMarkup,furnitureSize,normalizeFurniture} from '../src/furniture.js';
import {setObjectArtProvider,validateVisualPack} from '../src/visual-system.js';
const pack=JSON.parse(readFileSync(new URL('../content/visuals.json',import.meta.url)));
const ground=pack.room.ground;
const useRoom=()=>setGroundProjection(roomProjectionMetrics(390,844,640,960,ground));
const piece=(kind='bed')=>normalizeFurniture([{version:2,id:'kept',kind,scene:'house',x:40,y:65}])[0];
test('two-point floor corners, grid and inverse picking agree across portrait, landscape and editor resize',t=>{
 t.after(()=>setGroundProjection(null));assert(validRoomFloorCorners(ground.corners));
 for(const [w,h] of [[390,844],[320,568],[844,390],[390,400]]){
  const m=roomProjectionMetrics(w,h,640,960,ground);setGroundProjection(m);
  for(const [i,p]of [{x:0,y:18},{x:100,y:18},{x:100,y:100},{x:0,y:100}].entries()){
   const screen=projectWorld(p);assert(Math.abs(screen.x-m.x-ground.corners[i][0]*m.width)<1e-8);assert(Math.abs(screen.y-m.y-ground.corners[i][1]*m.height)<1e-8);
  }
  for(let x=4;x<=96;x+=8)for(let y=18;y<=100;y+=4){const p={x,y},restored=unprojectWorld(projectWorld(p));assert(Math.hypot(restored.x-x,restored.y-y)<1e-8);}
 }
});
test('both floor axes recede while each grid line stays straight, and screen depth includes lateral slope',t=>{
 t.after(()=>setGroundProjection(null));useRoom();
 for(const axis of ['x','y']){
  const points=[.1,.5,.9].map(v=>projectWorld({x:axis==='x'?v*100:50,y:axis==='y'?18+v*82:60}));
  const [a,b,c]=points;assert(Math.abs((b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x))<1e-7);
 }
 const far=roomSpriteSlope({x:50,y:20}),near=roomSpriteSlope({x:50,y:95});assert(far>0&&near>0);assert(Math.abs(far-near)>1e-8);
 // Subpixel lateral differences may share a depth bucket in the corrected level view.
 assert(groundDepth({x:80,y:60})>=groundDepth({x:20,y:60}));assert(actorDepthLayout({x:50,y:95}).h>actorDepthLayout({x:50,y:20}).h*1.15);
 const custom={...ground,corners:[[.13,.385],[.83,.435],[.975,.99],[.028,.93]]};setGroundProjection(roomProjectionMetrics(390,844,640,960,custom));assert(groundDepth({x:80,y:60})>groundDepth({x:20,y:60}),'authored sloped rooms must still sort lateral depth correctly');
});
test('corrected camera keeps the floor and furniture level while retaining distance scaling',t=>{
 t.after(()=>setGroundProjection(null));
 for(const[w,h]of [[390,844],[320,568],[390,400],[844,390]]){
  setGroundProjection(roomProjectionMetrics(w,h,640,960,ground));
  for(const x of [8,30,50,70,92])for(const y of [20,40,60,80,95])assert(Math.abs(Math.atan(roomPixelSlope({x,y}))*180/Math.PI)<1,'floor must not resemble a sideways ramp');
  const left=projectWorld({x:5,y:60}),right=projectWorld({x:95,y:60});assert(Math.abs((right.y-left.y)/640*h)<w*.02,'same-depth feet must remain at nearly the same height');
  assert(actorDepthLayout({x:50,y:95}).h>actorDepthLayout({x:50,y:20}).h*1.35);
 }
});
test('invalid or crossed floor calibration is rejected; custom single-point and affine floors remain supported',t=>{
 t.after(()=>setGroundProjection(null));
 for(const corners of [null,[],[[0,0],[1,1],[1,0],[0,1]],[[0,0],[1,0],[1,.01],[0,.01]],[[0,NaN],[1,0],[1,1],[0,1]]]){
  assert(!validRoomFloorCorners(corners));const bad=structuredClone(pack);bad.room.ground.corners=corners;assert.throws(()=>validateVisualPack(bad),/地板/);
 }
 const affine=[[.1,.4],[.9,.4],[.9,1],[.1,1]];assert(validRoomFloorCorners(affine));setGroundProjection(roomProjectionMetrics(390,844,640,960,{...ground,corners:affine}));assert(Math.abs(roomSpriteSlope({x:50,y:60}))<1e-8);
 const {corners,...legacy}=ground;setGroundProjection(roomProjectionMetrics(390,844,640,960,legacy));assert.equal(roomSpriteSlope({x:50,y:60}),0);
});
test('new furniture follows floor slope with upright vertical edges and keeps four direction data',t=>{
 t.after(()=>{setGroundProjection(null);setObjectArtProvider(null);});useRoom();
 setObjectArtProvider((kind,rotation)=>({url:'blob:art',rect:[0,0,100,140],width:400,height:560,view:rotation/90,roomPerspective:'two-point'}));
 const item=piece(),before=structuredClone(item);
 for(const rotation of [0,90,180,270]){const html=furnitureObjectMarkup({...item,rotation}),matrix=html.match(/transform="matrix\(1 ([^ ]+) 0 1 0 ([^)]+)\)"/);assert(matrix);assert(Math.abs(Number(matrix[1])-roomSpriteSlope(item))<1e-10);assert.match(html,new RegExp('data-yaw="'+rotation+'"'));assert.doesNotMatch(html,/rotate\(/);}
 assert.deepEqual(item,before);
});
test('rug mesh touches the projected fourth corner instead of a three-corner parallelogram',t=>{
 t.after(()=>{setGroundProjection(null);setObjectArtProvider(null);});useRoom();setObjectArtProvider(()=>({url:'blob:rug',rect:[0,0,100,80],width:400,height:320,view:0}));
 const html=furnitureObjectMarkup(piece('rug'));assert.match(html,/data-floor-mesh="two-point"/);assert.equal((html.match(/data-floor-patch/g)||[]).length,32);assert(!/NaN|Infinity/.test(html));
 const ids=new Set([...html.matchAll(/<clipPath id="([^"]+)"/g)].map(m=>m[1]));for(const match of furnitureObjectMarkup(piece('rug'),{interactive:true}).matchAll(/<clipPath id="([^"]+)"/g))assert(!ids.has(match[1]),'editor and play rugs must not share viewport-dependent clipping');
 const points=[...html.matchAll(/<polygon points="([^"]+)"/g)].flatMap(m=>m[1].split(' ').map(p=>p.split(',').map(Number))),item=piece('rug');
 const size=furnitureSize(item),corner=projectWorld({x:item.x+size.w/2,y:item.y+size.d/2});assert(points.some(([x,y])=>Math.abs(x-corner.x)<.0051&&Math.abs(y-(corner.y-.72*corner.scale))<.0051));
});
test('player and NPC share room light without changing their portraits, and outdoor actors keep source colors',t=>{
 t.after(()=>setGroundProjection(null));useRoom();const position={x:45,y:70},layout=actorDepthLayout(position),portrait='<canvas data-custom-portrait></canvas>',escape=x=>x;
 const player=actorView({position,portrait,layout:()=>layout,escape}),npc=npcActorView({position,portrait,layout:()=>layout,escape,id:'player',name:'同行者'});
 for(const html of [player,npc]){assert.match(html,/data-room-light="true"/);assert(html.includes(roomObjectColorMatrix(position)));assert(html.includes(portrait));}
 assert.match(player,/id="actor-room-light-player"/);assert.match(npc,/id="actor-room-light-npc-player"/);setGroundProjection(null);assert.equal(actorDepthLayout(position).roomLight,false);
});
