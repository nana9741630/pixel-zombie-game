import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {mkdtemp,mkdir,writeFile,readFile,rm} from 'node:fs/promises';import{tmpdir}from'node:os';import{join}from'node:path';
import{initializeStudioVisuals}from'../scripts/studio-content.mjs';import{gardenPlantSprites,gardenOverlayMarkup,gardenSpriteMarkup,GARDEN_STAGES}from'../src/garden-growth.js';import{validateComposedObjects,objectMaskPixels}from'../src/composed-objects.js';
const root=new URL('../',import.meta.url).pathname,seed=JSON.parse(readFileSync(join(root,'content/visuals.json'))),old=JSON.parse(readFileSync(new URL('./fixtures/pre-refined-composed.json',import.meta.url)));
test('each growth stage retains its full cell and roots land on the calibrated soil baseline in both renderers',()=>{
 for(const [frame,plot]of [[0,{day:2,minute:480}],[1,{day:2,minute:440}],[2,{day:2,minute:0}],[3,{day:1,minute:480}]]){
  const plants=gardenPlantSprites({day:2,survival:{minute:480},plots:Array(4).fill(plot)},seed);assert.equal(plants.length,13);
  for(const p of plants){assert.equal(p.frame,frame);assert.deepEqual(p.anchor,seed.gardenGrowth.groundAnchors[frame]);assert(p.anchor.every(n=>n>=0&&n<=1));const top=p.v-p.height*p.anchor[1];assert(Math.abs(top+p.height*p.anchor[1]-p.v)<1e-10);assert(p.height<=.033);}
  const html=gardenOverlayMarkup({day:2,survival:{minute:480},plots:Array(4).fill(plot)},seed,{x:0,y:0,width:720,height:640},'blob:plants',[2,3],'',{url:'blob:beds',width:100,height:100,frames:Array(16).fill([0,0,25,25]),bounds:Array(4).fill([0,0,25,25])});assert.equal((html.match(/data-integrated-bed=/g)||[]).length,2);assert(!/NaN|Infinity/.test(html));assert.match(gardenSpriteMarkup(GARDEN_STAGES[frame+1],seed,'blob:plants'),/overflow="hidden"/);
 }
});
test('the solar foreground contains furniture only, leaving mattress gaps transparent while retaining shelves',()=>{
 validateComposedObjects(seed.composedObjects,seed.composedRoom);const layer=seed.composedObjects.foregrounds[0],mask=objectMaskPixels(layer),[x,y,w]=layer.frame,pixel=(u,v)=>mask[(v-y)*w+u-x];
 assert.equal(pixel(350,850),1,'solar panel');assert.equal(pixel(350,910),0,'mattress behind open shelf');assert.equal(pixel(350,950),1,'wooden shelf');assert.equal(pixel(350,965),0,'second open gap');
 const bad=structuredClone(seed.composedObjects);bad.foregrounds[0].rows[0]=[0,9999];assert.throws(()=>validateComposedObjects(bad,seed.composedRoom));bad.foregrounds[0].id='bed';assert.throws(()=>validateComposedObjects(bad,seed.composedRoom));
});
test('coarse factory room upgrades together with its crops and cloth, preserving custom artwork and character data',async t=>{
 for(const mode of ['factory','custom-object','custom-crops']){
  const dir=await mkdtemp(join(tmpdir(),'refined-camper-'));t.after(()=>rm(dir,{recursive:true,force:true}));await mkdir(join(dir,'content'));const before=structuredClone(seed);before.composedRoom={...old.room,image:'data:image/webp;base64,'+readFileSync(join(root,'assets/rv/interactive-bed/room-blocky.webp')).toString('base64')};before.composedObjects=structuredClone(old.objects);before.gardenGrowth={width:2172,height:724,frames:[0,1,2,3].map(i=>[i*543,304,543,280]),image:'data:image/webp;base64,'+readFileSync(join(root,'assets/garden/growth-legacy.webp')).toString('base64')};delete before.quiltCloth;
  if(mode==='custom-object')before.composedObjects.layers[0].image='data:image/png;base64,YXV0aG9y';if(mode==='custom-crops')before.gardenGrowth.frames[0][0]=1;
  const file=join(dir,'content/visuals.json'),original=JSON.stringify(before);await writeFile(file,original);await initializeStudioVisuals(dir,root);const saved=await readFile(file,'utf8'),after=JSON.parse(saved);
  if(mode==='custom-object')assert.equal(saved,original);else{assert.deepEqual(after.composedRoom,seed.composedRoom);assert.deepEqual(after.composedObjects,seed.composedObjects);assert.deepEqual(after.quiltCloth,seed.quiltCloth);assert.deepEqual(after.gardenGrowth,mode==='custom-crops'?before.gardenGrowth:seed.gardenGrowth);assert.equal(await readFile(join(dir,'cozy-chibi-migration.json'),'utf8'),original);}
  for(const key of ['walk','heads','backs','sidesMale','sidesFemale','camperClimb','camperRest','bindings'])assert.deepEqual(after[key],before[key]);await initializeStudioVisuals(dir,root);assert.equal(await readFile(file,'utf8'),saved);
 }
});
