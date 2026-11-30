import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {mkdtemp,mkdir,readFile,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {COMPOSED_ROOM,COMPOSED_OBSTACLES,COMPOSED_HOTSPOTS,composedRoomEnabled,composedRoomMetrics,composedRoomGeometry,composedRoomFreePoint,composedRoomWalkable,composedForegroundMarkup} from '../src/composed-room.js';
import {setRoomView,setRoomProjection,project,unproject,roomActorLayout} from '../src/room-grid.js';
import {planMovementPath,advancePosition} from '../src/movement.js';
import {validateVisualPack} from '../src/visual-system.js';
import {initializeStudioVisuals} from '../scripts/studio-content.mjs';
const pack=JSON.parse(readFileSync(new URL('../content/visuals.json',import.meta.url))),atlas=pack.composedRoom;
test('complete room covers every viewport without stretching the artwork',()=>{
 assert.equal(validateVisualPack(pack),pack);assert.equal(atlas.characterScaleBasis,'original-chibi');
 for(const [w,h]of [[320,568],[390,844],[768,900],[844,390]]){const m=composedRoomMetrics(w,h,atlas),b=m.imageBox;assert(b.x<=1e-8&&b.y<=1e-8&&b.x+b.width>=720-1e-8&&b.y+b.height>=640-1e-8);assert(Math.abs((b.width*w/720)/(b.height*h/640)-atlas.width/atlas.height)<1e-9);}
});
test('original chibi scales uniformly against the room and feet picking round-trips in every viewport',t=>{
 t.after(()=>{setRoomProjection(null);setRoomView(0);});setRoomView(0);
 for(const[w,h]of [[320,568],[390,844],[768,900],[844,390]]){const m=composedRoomMetrics(w,h,atlas);setRoomProjection(m);for(const point of [COMPOSED_ROOM.spawn,...COMPOSED_HOTSPOTS.map(h=>h.anchor)]){const p=project(point.x,point.y),q=unproject(p),a=roomActorLayout(point);assert(Math.hypot(q.x-point.x,q.y-point.y)<1e-8);const physicalWidth=a.w/100*w,physicalHeight=a.h/100*h;assert(Math.abs(physicalWidth/physicalHeight-.8)<1e-9);assert(Math.abs(a.h/100*640/m.imageBox.height-COMPOSED_ROOM.actorImageHeight*p.scale)<1e-9);}}
});
test('painted furniture blocks feet and every functional hotspot is reachable through the aisle',()=>{
 const map=composedRoomGeometry({id:'house',portals:[{id:'door',target:'home'}]});assert(composedRoomWalkable(map.spawn));assert.equal(map.portals[0].target,'home');
 for(const rect of COMPOSED_OBSTACLES)assert(!composedRoomWalkable({x:rect.x+rect.w/2,y:rect.y+rect.h/2}));
 for(const h of COMPOSED_HOTSPOTS){assert(composedRoomWalkable(h.anchor),h.id);const path=planMovementPath(map.spawn,h.anchor,map,{radius:.2});assert(path,h.id);for(const point of path)assert(composedRoomWalkable(point),h.id);}
 let point={x:3,y:6.3};for(let i=0;i<100;i++)point=advancePosition(point,{x:0,y:-1},.05,'house',true,map);assert(point.y>5.7);assert(composedRoomWalkable(point));
 const spawn=composedRoomFreePoint({x:3,y:1});assert(composedRoomWalkable(spawn));assert(Math.hypot(composedRoomFreePoint(spawn,[spawn]).x-spawn.x,composedRoomFreePoint(spawn,[spawn]).y-spawn.y)>.7);
});
test('foreground pieces use the same image and Y-sort while custom room records stay untouched',()=>{
 const state={roomView:270,roomPan:11,decor:[{id:'kept',type:'bed',gridX:1,gridY:3,rotation:90}],gold:99},before=structuredClone(state);assert(composedRoomEnabled(state,pack));composedRoomMetrics(390,844,atlas);const html=composedForegroundMarkup(composedRoomMetrics(390,844,atlas).imageBox,'blob:full-scene');assert.equal((html.match(/href="blob:full-scene"/g)||[]).length,3);assert.match(html,/clip-path/);assert.deepEqual(state,before);assert(!composedRoomEnabled({...state,roomPresentation:'custom'},pack));assert(!composedRoomEnabled(state,{}));
});
async function studio(t,pack){const dir=await mkdtemp(join(tmpdir(),'composed-room-'));t.after(()=>rm(dir,{recursive:true,force:true}));await mkdir(join(dir,'content'));await writeFile(join(dir,'content/visuals.json'),JSON.stringify(pack));return dir;}
const source=fileURLToPath(new URL('../',import.meta.url));
test('existing factory studio receives a separate complete scene once, backed up, with all character art retained',async t=>{
 const before=structuredClone(pack);delete before.composedRoom;delete before.composedObjects;const dir=await studio(t,before);await initializeStudioVisuals(dir,source);const first=await readFile(join(dir,'content/visuals.json'),'utf8'),after=JSON.parse(first);assert.deepEqual(after.composedRoom,atlas);for(const k of ['walk','heads','backs','sidesFemale','sidesMale','room','roomBack','roomScene'])assert.deepEqual(after[k],before[k]);assert.deepEqual(JSON.parse(await readFile(join(dir,'composed-room-migration.json'),'utf8')),before);await initializeStudioVisuals(dir,source);assert.equal(await readFile(join(dir,'content/visuals.json'),'utf8'),first);
});
test('custom studio backgrounds and an explicitly authored composed scene are never replaced',async t=>{
 for(const change of [p=>p.roomScene.floor[1]+=.01,p=>p.room.frames[0][0]=1,p=>p.composedRoom={...atlas,source:'custom'}]){const before=structuredClone(pack);delete before.composedRoom;delete before.composedObjects;change(before);const dir=await studio(t,before);await initializeStudioVisuals(dir,source);assert.deepEqual(JSON.parse(await readFile(join(dir,'content/visuals.json'),'utf8')),before);}
});
test('old factory composed room gains rest poses with a backup and retains original walking art',async t=>{const before=structuredClone(pack);delete before.camperRest;const dir=await studio(t,before);await initializeStudioVisuals(dir,source);const after=JSON.parse(await readFile(join(dir,'content/visuals.json'),'utf8'));assert.deepEqual(after.camperRest,pack.camperRest);for(const key of ['walk','heads','backs','sidesFemale','sidesMale','composedRoom'])assert.deepEqual(after[key],before[key]);assert.deepEqual(JSON.parse(await readFile(join(dir,'camper-routine-migration.json'),'utf8')),before);});
test('a custom player binding or custom bed poses do not receive a different sleeping character',async t=>{for(const mode of ['binding','poses']){const before=structuredClone(pack);if(mode==='binding'){delete before.camperRest;before.bindings.traveler='authored-character';}else before.camperRest={...pack.camperRest,frames:pack.camperRest.frames.map(r=>[r[0],r[1],r[2]-1,r[3]])};const dir=await studio(t,before);await initializeStudioVisuals(dir,source);assert.deepEqual(JSON.parse(await readFile(join(dir,'content/visuals.json'),'utf8')),before);}});
function previousPlantedRoom(){const value=JSON.parse(readFileSync(new URL('./fixtures/composed-before-empty.json',import.meta.url)));value.image='data:image/webp;base64,'+readFileSync(new URL('../'+value.imageFile,import.meta.url)).toString('base64');delete value.imageFile;return value;}
test('the exact shipped planted room upgrades to empty soil and growth poses once, retaining all original walking art',async t=>{const before=structuredClone(pack);before.composedRoom=previousPlantedRoom();delete before.camperClimb;delete before.gardenGrowth;const dir=await studio(t,before);await initializeStudioVisuals(dir,source);const file=join(dir,'content/visuals.json'),first=await readFile(file,'utf8'),after=JSON.parse(first);for(const key of ['composedRoom','camperClimb','gardenGrowth'])assert.deepEqual(after[key],pack[key]);for(const key of ['walk','heads','backs','sidesFemale','sidesMale','camperRest'])assert.deepEqual(after[key],before[key]);assert.deepEqual(JSON.parse(await readFile(join(dir,'garden-base-migration.json'),'utf8')),before);await initializeStudioVisuals(dir,source);assert.equal(await readFile(file,'utf8'),first);});
test('authored crops, room images and sprite poses survive the factory empty-soil update',async t=>{for(const mode of ['room','climb','growth']){const before=structuredClone(pack);if(mode==='room'){before.composedRoom=previousPlantedRoom();before.composedRoom.source='my-custom-room';delete before.gardenGrowth;delete before.camperClimb;}else before[mode==='climb'?'camperClimb':'gardenGrowth'].frames[0][2]--;const dir=await studio(t,before);await initializeStudioVisuals(dir,source);assert.deepEqual(JSON.parse(await readFile(join(dir,'content/visuals.json'),'utf8')),before);}});
