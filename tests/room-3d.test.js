import test from 'node:test';import assert from 'node:assert/strict';
import {roomCamera,roomProject,roomGround,roomCoordinates,roomWorldCoordinates,roomFurnitureMesh,roomIllustrationLayout} from '../src/room-3d.js';
import {furnitureCorners} from '../src/furniture.js';
import {movementFacing} from '../src/character-stage.js';
const bounds={minX:4,maxX:96,minY:18,maxY:99};
test('3D perspective picking returns the same ground positions after camera rotation and zoom',()=>{
 for(const yaw of [0,.6,-1.3,2.5])for(const distance of [10,17,25]){const camera=roomCamera(390,400,{yaw,distance});for(const point of [{x:20,y:35},{x:50,y:60},{x:75,y:85}]){const projected=roomProject(camera,roomCoordinates(point,bounds)),ground=roomGround(camera,projected.x,projected.y),restored=roomWorldCoordinates(ground,bounds);assert(Math.abs(restored.x-point.x)<.0001);assert(Math.abs(restored.y-point.y)<.0001);}}
});
test('legacy furniture proxy geometry remains finite and floor rotation preserves height',()=>{
 for(const kind of ['bed','large_bed','table','bench','chair','shelf','rug','planter']){const item={id:'f',kind,x:50,y:60,scale:1,stretchX:1,stretchY:1,rotation:0,color:'#ac8861'},front=roomFurnitureMesh(item,bounds),turned=roomFurnitureMesh({...item,rotation:37},bounds);assert(front.length>=1);assert.equal(front.length,turned.length);for(const f of turned){assert.equal(f.points.length,4);assert(f.tile>=0&&f.tile<16);assert(f.points.flat().every(Number.isFinite));}assert.equal(Math.max(...front.flatMap(f=>f.points.map(p=>p[1]))),Math.max(...turned.flatMap(f=>f.points.map(p=>p[1]))));assert.notDeepEqual(front[0].points,turned[0].points);}
});
test('walking into depth uses the back and preserves it when stopping',()=>{const p={x:50,y:70};assert.equal(movementFacing(p,{x:51,y:65}),'back');assert.equal(movementFacing(p,{x:50,y:75}),'front');assert.equal(movementFacing(p,{x:45,y:70}),'left');assert.equal(movementFacing(p,p,'back'),'back');});
test('illustrated furniture shares the placement footprint and stays upright while orbiting',()=>{
 const item={kind:'table',x:45,y:55,rotation:37,scale:1.2,stretchX:1.1,stretchY:.8};
 for(const yaw of [0,.7,2.5]){const layout=roomIllustrationLayout(item,bounds,yaw,1.4,1.2);furnitureCorners(item).forEach((p,i)=>{const restored=roomWorldCoordinates(layout.corners[i],bounds);assert(Math.abs(restored.x-p.x)<1e-8);assert(Math.abs(restored.y-p.y)<1e-8);});assert.equal(layout.points[0][1],0);assert.equal(layout.points[2][1],layout.height);assert.equal(layout.points[0][0],layout.points[3][0]);assert.equal(layout.points[0][2],layout.points[3][2]);}
 const fixed={...item,_width:16,_height:18,rotation:0},layout=roomIllustrationLayout(fixed,bounds,0,1);assert.deepEqual(layout.foot,roomCoordinates(fixed,bounds));
});
