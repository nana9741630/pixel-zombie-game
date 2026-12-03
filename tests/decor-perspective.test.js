import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {ROOM_FURNITURE} from '../content/furniture.js';
import {decorFloorPoint,decorItemLayout,decorFurnitureMarkup} from '../src/decor-scene.js';
import {composedRoomMetrics} from '../src/composed-room.js';
import {setRoomProjection,roomActorLayout,roomSize} from '../src/room-grid.js';
const pack=JSON.parse(readFileSync(new URL('../content/visuals.json',import.meta.url)));
function picture(kind,angle=0){const row={bed:0,large_bed:0,bench:1,chair:1,kitchen:2,wardrobe:3}[kind]??0,a=pack.decorDirections;return {url:'data:image/webp;base64,UklGRgAAAABXRUJQ',rect:a.frames[row*4+angle/90],referenceRect:a.frames[row*4],sceneAspect:941/1671,width:a.width,height:a.height};}
const item=(kind,x=0,y=0,rotation=0)=>({version:3,id:'fixture',type:kind,gridX:x,gridY:y,rotation,scale:1,scene:'house',stored:false,color:'#a1b5a5'});
test('all six rows share a vanishing point and magnify continuously toward the camera',()=>{
 let previous=decorFloorPoint(3,0);for(let y=1;y<=6;y++){const p=decorFloorPoint(3,y);assert(p.v>previous.v);assert(p.scale>previous.scale);const left=decorFloorPoint(0,y),right=decorFloorPoint(6,y);assert(Math.abs((right.u-left.u)/p.scale-.52)<1e-12);previous=p;}
 assert.equal(previous.v,.865);assert.equal(previous.scale,1);
});
test('furniture enlarges with depth and keeps every native direction aspect ratio',()=>{
 for(const kind of ['bed','chair','kitchen','wardrobe'])for(const rotation of [0,90,180,270]){const a=picture(kind,rotation),base=item(kind,0,0,rotation),d=roomSize(base),near=decorItemLayout({...base,gridY:6-d.d},a),far=decorItemLayout(base,a);assert(near.w>far.w);for(const l of [near,far]){assert(Math.abs(l.h/l.w/(941/1671)-a.rect[3]/a.rect[2])<1e-12);assert(l.v+l.h<=.865+1e-12);assert(l.depth>0);}}
});
test('turning the narrow kitchen and cabinet side-on preserves their source pixel scale',()=>{
 for(const kind of ['kitchen','wardrobe']){const base=item(kind,2,0),front=decorItemLayout(base,picture(kind)),side=decorItemLayout({...base,rotation:90,gridY:roomSize(base).d-roomSize({...base,rotation:90}).d},picture(kind,90));assert(Math.abs(front.h/side.h-picture(kind).rect[3]/picture(kind,90).rect[3])<1e-12);assert(side.w<front.w);}
});
test('every valid saved footprint stays above the bottom dock and inside the camper strip without mutating saves',()=>{
 for(const kind of Object.keys(ROOM_FURNITURE))for(const rotation of [0,90,180,270]){const base=item(kind,0,0,rotation),d=roomSize(base);for(let y=0;y<=6-d.d;y++)for(let x=0;x<=6-d.w;x++){const i={...base,gridX:x,gridY:y},before=JSON.stringify(i),l=decorItemLayout(i,picture(kind,rotation));assert(l.u>=.29-1e-12);assert(l.u+l.w<=.84+1e-12);assert(l.v+l.h<=.865+1e-12);assert.equal(JSON.stringify(i),before);}}
});
test('foreground avatar retains its original proportions while the rear avatar follows furniture perspective',()=>{
 const metrics=composedRoomMetrics(390,844,pack.composedRoom);setRoomProjection(metrics);const original=roomActorLayout({x:3.25,y:12.5});const arranged={...metrics,spritePerspective:{vanishV:.05,nearV:.865,nearScale:.975}};setRoomProjection(arranged);try{const near=roomActorLayout({x:3.25,y:12.5});assert.equal(near.h,original.h);assert.equal(near.w,original.w);for(const y of [4,7,10]){const far=roomActorLayout({x:3.25,y});assert(far.h<near.h);assert(Math.abs(far.w/far.h-near.w/near.h)<1e-12);}}finally{setRoomProjection(null);}
});
test('contact shadow and real sprite are present without rewriting layout or economic state',()=>{
 const G={decor:[item('bed',1,1)],wood:45,gold:500,stamina:65},before=JSON.stringify(G),html=decorFurnitureMarkup(G,{x:0,y:0,width:720,height:640},picture);assert(html.includes('data-decor-shadow="fixture"'));assert(html.includes('data-decor-room-piece="fixture"'));assert(html.includes('preserveAspectRatio="xMidYMid meet"'));assert.equal(JSON.stringify(G),before);
});
