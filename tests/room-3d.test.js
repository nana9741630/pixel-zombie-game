import test from 'node:test';import assert from 'node:assert/strict';
import {roomCamera,roomProject,roomGround,roomCoordinates,roomWorldCoordinates,roomFurnitureMesh,roomFurnitureFootprint,roomPickFaces,roomRay} from '../src/room-3d.js';
import {furnitureCorners} from '../src/furniture.js';
import {movementFacing} from '../src/character-stage.js';
const bounds={minX:4,maxX:96,minY:18,maxY:99};
test('3D perspective picking returns the same ground positions after camera rotation and zoom',()=>{
 for(const yaw of [0,.6,-1.3,2.5])for(const distance of [10,17,25]){const camera=roomCamera(390,400,{yaw,distance});for(const point of [{x:20,y:35},{x:50,y:60},{x:75,y:85}]){const projected=roomProject(camera,roomCoordinates(point,bounds)),ground=roomGround(camera,projected.x,projected.y),restored=roomWorldCoordinates(ground,bounds);assert(Math.abs(restored.x-point.x)<.0001);assert(Math.abs(restored.y-point.y)<.0001);}}
});
test('furnishings have textured solid geometry and floor rotation preserves height',()=>{
 for(const kind of ['bed','large_bed','table','bench','chair','shelf','rug','planter','wardrobe','kitchen']){const item={id:'f',kind,x:50,y:60,scale:1,stretchX:1,stretchY:1,rotation:0,color:'#ac8861'},front=roomFurnitureMesh(item,bounds),turned=roomFurnitureMesh({...item,rotation:37},bounds);assert(front.length>=(kind==='rug'?6:50));assert.equal(front.length,turned.length);for(const f of turned){assert.equal(f.points.length,4);assert(f.tile>=0&&f.tile<16);assert(f.points.flat().every(Number.isFinite));assert.equal(f.uv.length,4);assert(f.uv.flat().every(v=>v>=0&&v<=1));assert(f.color.every(Number.isFinite));}assert.equal(Math.max(...front.flatMap(f=>f.points.map(p=>p[1]))),Math.max(...turned.flatMap(f=>f.points.map(p=>p[1]))));assert.notDeepEqual(front[0].points,turned[0].points);}
});
test('walking into depth uses the back and preserves it when stopping',()=>{const p={x:50,y:70};assert.equal(movementFacing(p,{x:51,y:65}),'back');assert.equal(movementFacing(p,{x:50,y:75}),'front');assert.equal(movementFacing(p,{x:45,y:70}),'left');assert.equal(movementFacing(p,p,'back'),'back');});
test('selected model footprint shares the exact rotated collision and placement bounds',()=>{const item={kind:'table',x:45,y:55,rotation:37,scale:1.2,stretchX:1.1,stretchY:.8},corners=roomFurnitureFootprint(item,bounds);furnitureCorners(item).forEach((p,i)=>{const restored=roomWorldCoordinates(corners[i],bounds);assert(Math.abs(restored.x-p.x)<1e-8);assert(Math.abs(restored.y-p.y)<1e-8);});});
test('real model picking works from front, side and back and preserves empty space below a tabletop',()=>{
 const item={id:'bed',kind:'bed',x:50,y:60,scale:1,stretchX:1,stretchY:1,rotation:37,color:'#8eaa98'},faces=roomFurnitureMesh(item,bounds).map(f=>({...f,occludes:true})),center=roomCoordinates(item,bounds);
 for(const yaw of [0,Math.PI/2,Math.PI,Math.PI*1.5]){const camera=roomCamera(390,500,{yaw}),p=roomProject(camera,[center[0],.7,center[2]]);assert.equal(roomPickFaces(roomRay(camera,p.x,p.y),faces)?.id,'bed');}
 const table=roomFurnitureMesh({...item,id:'table',kind:'table',rotation:0},bounds).map(f=>({...f,occludes:true}));assert.equal(roomPickFaces({origin:[center[0],.3,center[2]+10],direction:[0,0,-1]},table),null);assert.equal(roomPickFaces({origin:[center[0],10,center[2]],direction:[0,-1,0]},table)?.id,'table');
 const blocked=table.map(f=>({...f,id:null}));assert.equal(roomPickFaces({origin:[center[0],10,center[2]],direction:[0,-1,0]},blocked)?.id,null);
});
test('continuous 44 to 46 degree rotation moves mesh vertices smoothly without a cardinal view swap',()=>{
 const item={id:'f',kind:'bed',x:50,y:60,scale:1,stretchX:1,stretchY:1,color:'#8eaa98'},a=roomFurnitureMesh({...item,rotation:44},bounds),b=roomFurnitureMesh({...item,rotation:46},bounds);for(let i=0;i<a.length;i++){assert.deepEqual(a[i].uv,b[i].uv);for(let j=0;j<4;j++)assert(Math.hypot(...a[i].points[j].map((v,k)=>v-b[i].points[j][k]))<.2);}
});
