import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {roomProjectionMetrics,roomFloorVanishingPoints,setGroundProjection,projectWorld,projectRoomSurface,unprojectWorld} from '../src/depth-world.js';
import {drawRoomTexturePlane,validateVisualPack} from '../src/visual-system.js';
const pack=JSON.parse(readFileSync(new URL('../content/visuals.json',import.meta.url)));
const layout=pack.roomLayout;
const cross=(a,b,c)=>(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);
test('layout is a genuine two-point camera with distinct offscreen vanishing points on one horizontal horizon',()=>{
 const vp=roomFloorVanishingPoints(layout.ground.corners);assert(vp);assert(Math.min(...vp.map(p=>p[0]))<0);assert(Math.max(...vp.map(p=>p[0]))>1);assert(Math.abs(vp[0][1]-vp[1][1])<1e-8);assert(Math.abs(vp[0][0]-vp[1][0])>2);
 assert.equal(validateVisualPack(pack),pack);const old=structuredClone(pack);delete old.roomLayout;assert.equal(validateVisualPack(old),old);
 for(const corners of [[[.2,.4],[.8,.4],[.98,.98],[.02,.98]],[[.13,.385],[.83,.435],[.975,.99],[.028,.93]]]){const invalid=structuredClone(pack);invalid.roomLayout.ground.corners=corners;assert.throws(()=>validateVisualPack(invalid),/消失點/);}
});
test('the complete floor remains visible and picking stays accurate when phone controls change viewport size',t=>{
 t.after(()=>setGroundProjection(null));
 for(const[w,h]of [[390,320],[390,694],[320,280],[844,260]]){
  const m=roomProjectionMetrics(w,h,...layout.viewSize,layout.ground,layout.fit);setGroundProjection(m);
  for(let u=0;u<=1.01;u+=.1)for(let v=0;v<=1.01;v+=.1){const p=projectRoomSurface(u,v),world={x:u*100,y:18+v*82},q=projectWorld(world),back=unprojectWorld(p);assert(p.x>=-1e-8&&p.x<=720+1e-8&&p.y>=-1e-8&&p.y<=640+1e-8);assert(Math.hypot(p.x-q.x,p.y-q.y)<1e-8);assert(Math.hypot(back.x-world.x,back.y-world.y)<1e-8);}
 }
});
test('both textured wall directions meet the ground horizon while all upright wall edges remain vertical',t=>{
 t.after(()=>setGroundProjection(null));const m=roomProjectionMetrics(390,694,...layout.viewSize,layout.ground,layout.fit);setGroundProjection(m);const vp=roomFloorVanishingPoints(layout.ground.corners).map(([x,y])=>({x:m.x+x*m.width,y:m.y+y*m.height}));
 for(const u of [0,.5,1])for(const v of [0,.5,1]){const floor=projectRoomSurface(u,v),top=projectRoomSurface(u,v,layout.wallHeight);assert(Math.abs(top.x-floor.x)<1e-8);assert(top.y<floor.y);}
 for(const height of [0,layout.wallHeight]){assert(Math.abs(cross(projectRoomSurface(0,0,height),projectRoomSurface(1,0,height),vp[0]))<1e-7);assert(Math.abs(cross(projectRoomSurface(1,0,height),projectRoomSurface(1,1,height),vp[1]))<1e-7);}
});
test('illustrated surfaces are drawn onto the same projected grid with finite texture transforms',t=>{
 t.after(()=>setGroundProjection(null));setGroundProjection(roomProjectionMetrics(390,694,...layout.viewSize,layout.ground,layout.fit));const matrices=[],images=[],vertices=[];const ctx={save(){},restore(){},beginPath(){},moveTo(x,y){vertices.push([x,y]);},lineTo(x,y){vertices.push([x,y]);},closePath(){},clip(){},transform(...m){matrices.push(m);},drawImage(...args){images.push(args);}};
 const image={};drawRoomTexturePlane(ctx,image,layout.frames[0],(u,v)=>projectRoomSurface(u,v),2,3);assert.equal(images.length,12);assert(matrices.every(m=>m.length===6&&m.every(Number.isFinite)));assert(vertices.every(p=>p.every(Number.isFinite)));for(const args of images){assert.equal(args[0],image);assert.deepEqual(args.slice(1,5),layout.frames[0]);}
});
test('layout camera validation rejects cropped or malformed workspaces',()=>{
 for(const [key,value]of [['fit','cover'],['viewSize',[0,800]],['viewSize',[730]],['wallHeight',NaN],['cabHeight',0]]){const invalid=structuredClone(pack);invalid.roomLayout[key]=value;assert.throws(()=>validateVisualPack(invalid));}
 const invalid=structuredClone(pack);invalid.roomLayout.frames.pop();assert.throws(()=>validateVisualPack(invalid),/圖集/);
});
