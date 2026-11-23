import test from 'node:test';import assert from 'node:assert/strict';
import {roomCamera,roomProject,roomGround,roomCoordinates,roomWorldCoordinates,roomFurnitureMesh} from '../src/room-3d.js';
import {movementFacing} from '../src/character-stage.js';
const bounds={minX:4,maxX:96,minY:18,maxY:99};
test('3D perspective picking returns the same ground positions after camera rotation and zoom',()=>{
 for(const yaw of [0,.6,-1.3,2.5])for(const distance of [10,17,25]){const camera=roomCamera(390,400,{yaw,distance});for(const point of [{x:20,y:35},{x:50,y:60},{x:75,y:85}]){const projected=roomProject(camera,roomCoordinates(point,bounds)),ground=roomGround(camera,projected.x,projected.y),restored=roomWorldCoordinates(ground,bounds);assert(Math.abs(restored.x-point.x)<.0001);assert(Math.abs(restored.y-point.y)<.0001);}}
});
test('furniture uses real textured 3D faces and arbitrary floor rotation preserves height',()=>{
 for(const kind of ['bed','large_bed','table','bench','chair','shelf','rug','planter']){const item={id:'f',kind,x:50,y:60,scale:1,stretchX:1,stretchY:1,rotation:0,color:'#ac8861'},front=roomFurnitureMesh(item,bounds),turned=roomFurnitureMesh({...item,rotation:37},bounds);assert(front.length>=1);assert.equal(front.length,turned.length);for(const f of turned){assert.equal(f.points.length,4);assert(f.tile>=0&&f.tile<16);assert(f.points.flat().every(Number.isFinite));}assert.equal(Math.max(...front.flatMap(f=>f.points.map(p=>p[1]))),Math.max(...turned.flatMap(f=>f.points.map(p=>p[1]))));assert.notDeepEqual(front[0].points,turned[0].points);}
});
test('walking into depth uses the back and preserves it when stopping',()=>{const p={x:50,y:70};assert.equal(movementFacing(p,{x:51,y:65}),'back');assert.equal(movementFacing(p,{x:50,y:75}),'front');assert.equal(movementFacing(p,{x:45,y:70}),'left');assert.equal(movementFacing(p,p,'back'),'back');});
