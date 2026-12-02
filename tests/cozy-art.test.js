import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {mkdtemp,mkdir,readFile,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {initializeStudioVisuals} from '../scripts/studio-content.mjs';
import {visualFingerprint} from '../src/visual-system.js';
import {composedRoomMetrics,composedForegroundMarkup} from '../src/composed-room.js';
const root=new URL('../',import.meta.url).pathname;
const seed=JSON.parse(readFileSync(join(root,'content/visuals.json')));
const previous=JSON.parse(readFileSync(new URL('./fixtures/pre-chibi-composed.json',import.meta.url)));
const oldRoom={...previous.room,image:'data:image/webp;base64,'+readFileSync(join(root,'assets/rv/interactive-bed/room-detailed.webp')).toString('base64')};
test('room and cloth retain their art revision; integrated soil and object masks match their sources',()=>{
 assert.equal(seed.composedRoom.style,'muted-chibi-single-v3');assert.equal(seed.gardenGrowth.paletteBasis,seed.composedRoom.style);assert.equal(seed.gardenGrowth.style,'integrated-soil-v1');assert.equal(seed.gardenGrowth.image,'data:image/webp;base64,'+readFileSync(join(root,'assets/garden/integrated-soil/states.webp')).toString('base64'));assert.equal(seed.quiltCloth.style,seed.composedRoom.style);
 assert.equal(seed.composedRoom.image,'data:image/webp;base64,'+readFileSync(join(root,'assets/rv/interactive-bed/room.webp')).toString('base64'));
 assert.equal(seed.composedObjects.sourceHash,visualFingerprint(seed.composedRoom.image));
 for(const layer of seed.composedObjects.layers)assert.equal(layer.assetHash,createHash('sha256').update(readFileSync(join(root,layer.asset.slice(1)))).digest('hex'));
});
test('new foreground registration is opt-in, preserving the camera of existing authored scenes',()=>{
 const box=composedRoomMetrics(390,844,seed.composedRoom).imageBox;
 const previous=composedForegroundMarkup(box,'blob:room');
 assert.equal(composedForegroundMarkup(box,'blob:room','',{},'authored-room'),previous);
 const updated=composedForegroundMarkup(box,'blob:room','',{},'cozy-chibi-pixel-v1');
 assert.notEqual(updated,previous);assert(!/NaN|Infinity/.test(updated));
 assert.equal((updated.match(/href="blob:room"/g)||[]).length,3);
});
test('the detailed factory room and masks upgrade atomically, while authored room or object artwork stays intact',async t=>{
 for(const mode of ['factory','no-objects','custom-background','custom-source','custom-mask','custom-PNG']){
  const dir=await mkdtemp(join(tmpdir(),'cozy-art-'));t.after(()=>rm(dir,{recursive:true,force:true}));await mkdir(join(dir,'content'));
  const before=structuredClone(seed);before.composedRoom=structuredClone(oldRoom);before.composedObjects=structuredClone(previous.objects);
  if(mode==='no-objects')delete before.composedObjects;
  if(mode==='custom-background')before.composedRoom.image=seed.composedRoom.image;
  if(mode==='custom-source')before.composedRoom.source='author-custom.png';
  if(mode==='custom-mask')before.composedObjects.layers[0].rows[0]=[3,1];
  if(mode==='custom-PNG')before.composedObjects.layers[0].image='data:image/png;base64,YXV0aG9y';
  const original=JSON.stringify(before),file=join(dir,'content/visuals.json');await writeFile(file,original);await initializeStudioVisuals(dir,root);
  const saved=await readFile(file,'utf8'),after=JSON.parse(saved);
  if(['factory','no-objects'].includes(mode)){assert.deepEqual(after.composedRoom,seed.composedRoom);assert.deepEqual(after.composedObjects,seed.composedObjects);assert.equal(await readFile(join(dir,'cozy-chibi-migration.json'),'utf8'),original);}
  else assert.equal(saved,original,mode);
  for(const key of ['walk','heads','backs','sidesFemale','sidesMale','camperRest','camperClimb','gardenGrowth','bindings'])assert.deepEqual(after[key],before[key],key);
  await initializeStudioVisuals(dir,root);assert.equal(await readFile(file,'utf8'),saved,mode+' is idempotent');
 }
});
test('the saturated chibi map upgrades to the muted art without replacing custom crops',async t=>{
 const oldMap={...seed.travel,image:'data:image/webp;base64,'+readFileSync(join(root,'assets/region-map/pine-region-chibi.webp')).toString('base64')};delete oldMap.style;
 for(const custom of [false,true]){
  const dir=await mkdtemp(join(tmpdir(),'cozy-map-'));t.after(()=>rm(dir,{recursive:true,force:true}));await mkdir(join(dir,'content'));
  const before=structuredClone(seed);before.travel=structuredClone(oldMap);if(custom)before.travel.frames[0][0]=1;
  const original=JSON.stringify(before),file=join(dir,'content/visuals.json');await writeFile(file,original);await initializeStudioVisuals(dir,root);
  const after=JSON.parse(await readFile(file,'utf8'));assert.deepEqual(after.travel,custom?before.travel:seed.travel);
  if(!custom)assert.equal(await readFile(join(dir,'visuals-migration.json'),'utf8'),original);
 }
});
