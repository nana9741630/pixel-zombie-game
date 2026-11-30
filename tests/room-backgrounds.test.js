import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {mkdtemp,mkdir,writeFile,readFile,rm} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';
import {validateVisualPack} from '../src/visual-system.js';
import {roomCoverBox,settleRoomView,roomSceneMetrics,setRoomProjection,setRoomView,setRoomPan,roomViewFootprint,roomAnchor,roomViewPoint,roomScreenRotation,roomWalkable,project,unproject,createRoomFurniture} from '../src/room-grid.js';
import {initializeStudioVisuals} from '../scripts/studio-content.mjs';
const pack=JSON.parse(readFileSync(new URL('../content/visuals.json',import.meta.url))),wallKeys=['roomBack','roomLeft','roomRight'];
const oldScene={mode:'flat-illustration',floor:[.08,.42,.92,.91],views:{0:{mirror:false},90:{mirror:true},180:{mirror:true},270:{mirror:false}}};
const previousPack=()=>{const value=structuredClone(pack);for(const key of wallKeys)delete value[key];value.roomScene=structuredClone(oldScene);return value;};
function view(t,angle,w=390,h=844){t.after(()=>{setRoomProjection(null);setRoomView(0);setRoomPan(null);});setRoomView(angle);setRoomPan(null);const m=roomSceneMetrics(w,h,pack.roomScene);setRoomProjection(m);return m;}
test('all four muted walls share exact atlas pixels while selecting distinct non-overlapping frames',()=>{
 assert.equal(validateVisualPack(pack),pack);assert.equal(pack.roomScene.style,'muted-natural-pixel');const keys=['room',...wallKeys],frames=[];
 for(const [angle,key]of [[0,'room'],[180,'roomBack'],[90,'roomLeft'],[270,'roomRight']]){const wall=pack[key],config=pack.roomScene.views[angle];assert.equal(config.background,key);assert.equal(config.mirror,false);assert.equal(wall.image,pack.room.image);assert.deepEqual(config.imageSize,wall.frames[0].slice(2));frames.push(wall.frames[0]);}
 for(let i=0;i<frames.length;i++)for(let j=i+1;j<frames.length;j++){const a=frames[i],b=frames[j];assert(a[0]+a[2]<=b[0]||b[0]+b[2]<=a[0]||a[1]+a[3]<=b[1]||b[1]+b[3]<=a[1]);}
 assert.equal(validateVisualPack(previousPack()).roomScene.views[90].mirror,true);
});
test('wall references, image bounds and per-view floor calibration reject invalid authored content',()=>{
 for(const patch of [{background:'missing'},{floor:[.8,.3,.2,.9]},{imageSize:[100,100]}]){const bad=structuredClone(pack);Object.assign(bad.roomScene.views[90],patch);assert.throws(()=>validateVisualPack(bad),/房車方向/);}
 const bad=structuredClone(pack);bad.roomRight.frames[0][3]++;assert.throws(()=>validateVisualPack(bad),/邊界/);
});
test('cover keeps physical image proportions and calibrates the floor below each painted wall',t=>{
 for(const [w,h]of [[390,844],[320,568],[844,390]])for(const angle of [0,90,180,270]){const config=pack.roomScene.views[angle],wall=pack[config.background],box=roomCoverBox(w,h,wall.width,wall.height),m=view(t,angle,w,h);assert(Math.abs((box.width*w/720)/(box.height*h/640)-wall.width/wall.height)<1e-9);assert(box.x<=1e-9&&box.y<=1e-9);assert(box.width>=720-1e-9&&box.height>=640-1e-9);if(config.imageSize){const expected=Math.max(.16,Math.min(.8,(box.y+box.height*config.floor[1])/640));assert(Math.abs(m.y/640-expected)<1e-9);}else assert.equal(m.y,640*.42);assert(m.height>0&&m.y+m.height<=640*.94+1e-9);}
});
test('the bed maps to exact corresponding front/rear/left/right cells without modifying its saved record',t=>{
 const bed=createRoomFurniture('bed','same-bed',0,4),saved=structuredClone(bed),expected={0:{x:0,y:4,w:2,h:4},90:{x:7,y:0,w:4,h:2},180:{x:4,y:7,w:2,h:4},270:{x:4,y:4,w:4,h:2}};
 for(const angle of [0,90,180,270]){view(t,angle);assert.deepEqual(roomViewFootprint(bed),expected[angle]);const r=expected[angle],anchor=roomAnchor(bed),screenAnchor=roomViewPoint(anchor),back=unproject(project(anchor.x,anchor.y));assert.equal(screenAnchor.x,r.x+r.w/2);assert.equal(screenAnchor.y,r.y+r.h);assert(Math.hypot(back.x-anchor.x,back.y-anchor.y)<1e-8);assert.equal(roomScreenRotation(bed.rotation),angle);assert.equal(roomWalkable({x:1,y:5},[bed]),false);assert.equal(roomWalkable({x:3,y:5},[bed]),true);assert.deepEqual(bed,saved);}
});
test('rotated furniture retains the same canonical occupancy while the displayed long edge rotates',t=>{
 const bed=createRoomFurniture('bed','turned-bed',0,4,{rotation:90}),expected={0:{x:0,y:4,w:4,h:2},90:{x:9,y:0,w:2,h:4},180:{x:2,y:9,w:4,h:2},270:{x:4,y:2,w:2,h:4}};
 for(const angle of [0,90,180,270]){view(t,angle);assert.deepEqual(roomViewFootprint(bed),expected[angle]);assert.equal(bed.rotation,90);assert.equal(bed.gridX,0);assert.equal(bed.gridY,4);}
});
async function studio(t,value){const dir=await mkdtemp(join(tmpdir(),'room-walls-studio-'));t.after(()=>rm(dir,{recursive:true,force:true}));await mkdir(join(dir,'content'));await writeFile(join(dir,'content/visuals.json'),JSON.stringify(value));return dir;}
const sourceDir=fileURLToPath(new URL('../',import.meta.url));
test('existing factory studios gain the new walls once with a backup and keep all other art',async t=>{
 const previous=previousPack(),dir=await studio(t,previous);await initializeStudioVisuals(dir,sourceDir);const file=join(dir,'content/visuals.json'),first=await readFile(file,'utf8'),next=JSON.parse(first);for(const key of wallKeys)assert.deepEqual(next[key],pack[key]);assert.deepEqual(next.roomScene,pack.roomScene);for(const key of ['room','walk','heads','viewsA','viewsB'])assert.deepEqual(next[key],previous[key]);assert.deepEqual(JSON.parse(await readFile(join(dir,'visuals-migration.json'),'utf8')),previous);await initializeStudioVisuals(dir,sourceDir);assert.equal(await readFile(file,'utf8'),first);
});
test('studio upgrades retain custom front art, floor calibration and authored direction settings',async t=>{
 for(const mode of ['image','floor','direction']){const previous=previousPack();if(mode==='image')previous.room.image+='custom';if(mode==='floor')previous.roomScene.floor[1]=.45;if(mode==='direction')previous.roomScene.views[90].mirror=false;const dir=await studio(t,previous);await initializeStudioVisuals(dir,sourceDir);const after=JSON.parse(await readFile(join(dir,'content/visuals.json'),'utf8'));assert.deepEqual(after,previous);}
});

test('looking left faces the canonical left wall and looking right faces the canonical right wall',t=>{
 view(t,90);assert.equal(roomViewPoint({x:0,y:7.5}).y,0);assert.equal(roomViewPoint({x:6,y:7.5}).y,6);assert(roomViewPoint({x:1,y:4}).x>roomViewPoint({x:1,y:10}).x);
 view(t,270);assert.equal(roomViewPoint({x:6,y:7.5}).y,0);assert.equal(roomViewPoint({x:0,y:7.5}).y,6);assert(roomViewPoint({x:1,y:4}).x<roomViewPoint({x:1,y:10}).x);
});

test('old side-view camera centers migrate once while furniture, ownership and resources stay unchanged',()=>{
 for(const roomView of [90,270]){const state={roomView,roomPan:12,decor:[createRoomFurniture('bed','owned',0,4)],wood:42,gold:100},before=structuredClone(state);settleRoomView(state);assert.equal(state.roomView,roomView);assert.equal(state.roomPan,3);assert.equal(state.roomViewBasis,1);assert.deepEqual(state.decor,before.decor);assert.equal(state.wood,42);assert.equal(state.gold,100);const once=structuredClone(state);settleRoomView(state);assert.deepEqual(state,once);}const front={roomView:0,roomPan:3};settleRoomView(front);assert.equal(front.roomPan,3);
});
function naturalPredecessor(){const value=structuredClone(pack),previous=JSON.parse(readFileSync(new URL('./fixtures/room-before-natural.json',import.meta.url),'utf8'));for(const [key,entry]of Object.entries(previous)){value[key]=structuredClone(entry);if(entry.imageFile){value[key].image='data:image/webp;base64,'+readFileSync(new URL('../'+entry.imageFile,import.meta.url)).toString('base64');delete value[key].imageFile;}}delete value.dogPortrait;return value;}
test('the complete prior factory room gains new four-view art and dog once, with a dedicated backup',async t=>{const before=naturalPredecessor(),dir=await studio(t,before);await initializeStudioVisuals(dir,sourceDir);const file=join(dir,'content/visuals.json'),first=await readFile(file,'utf8'),after=JSON.parse(first);for(const key of ['room','roomBack','roomLeft','roomRight','roomScene','dogPortrait'])assert.deepEqual(after[key],pack[key]);assert.deepEqual(after.viewsA,before.viewsA);assert.deepEqual(after.walk,before.walk);assert.deepEqual(JSON.parse(await readFile(join(dir,'room-natural-migration.json'),'utf8')),before);await initializeStudioVisuals(dir,sourceDir);assert.equal(await readFile(file,'utf8'),first);});
test('a custom prior background, frame or floor is kept instead of replaced by the new palette',async t=>{for(const patch of [p=>p.roomScene.floor[1]+=.01,p=>p.roomBack.frames[0][0]=1,p=>p.room.image+='custom']){const before=naturalPredecessor();patch(before);const dir=await studio(t,before);await initializeStudioVisuals(dir,sourceDir);const after=JSON.parse(await readFile(join(dir,'content/visuals.json'),'utf8'));for(const key of ['room','roomBack','roomLeft','roomRight','roomScene'])assert.deepEqual(after[key],before[key]);assert.equal(after.dogPortrait,undefined);}});
