import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {mkdtemp,mkdir,writeFile,readFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {gardenPlantSprites,gardenRims,gardenOverlayMarkup} from '../src/garden-growth.js';
import {validateVisualPack} from '../src/visual-system.js';
import {initializeStudioVisuals} from '../scripts/studio-content.mjs';
const root=new URL('../',import.meta.url).pathname,seed=JSON.parse(readFileSync(join(root,'content/visuals.json')));
// Measured against the original 941 x 1671 painting, independently of layout data.
const soil=[[[0,796],[221,687],[292,692],[54,838],[0,838]],[[43,991],[178,883],[251,885],[249,895],[149,1003],[43,1003]],[[308,927],[379,927],[377,941],[296,941]],[[307,981],[379,981],[376,996],[296,996]]];
const inside=([x,y],q)=>{let hit=false;for(let i=0,j=q.length-1;i<q.length;j=i++){const[a,b]=q[i],[c,d]=q[j];if((b>y)!==(d>y)&&x<(c-a)*(y-b)/(d-b)+a)hit=!hit;}return hit;};
test('roots and contact footprint stay inside the painted soil at every growth stage; far plants are smaller',()=>{
 for(const plot of [{day:2,minute:480},{day:2,minute:440},{day:2,minute:180},{day:1,minute:480}]){
  const state={day:2,survival:{minute:480},plots:Array(4).fill(plot)},plants=gardenPlantSprites(state,seed);assert.equal(plants.length,13);
  for(const p of plants){const x=p.u*941,y=p.v*1671;for(const[dx,dy]of[[0,0],[-2,0],[2,0],[0,2]])assert(inside([x+dx,y+dy],soil[p.plot]),`plot ${p.plot}: ${x},${y} outside actual soil`);}
  for(const id of [0,1]){const row=plants.filter(p=>p.plot===id);assert(row[0].v<row.at(-1).v);assert(row[0].height<row.at(-1).height*.85);}
 }
});
test('rim occlusion follows only planted plots and the foreground shares the same layout',()=>{
 const state={day:2,survival:{minute:480},plots:[null,null,{day:1},null]};assert.deepEqual(gardenRims(state,seed).map(r=>r.plot),[2]);assert.equal(gardenRims(state,seed,[0,1]).length,0);
 const html=gardenOverlayMarkup(state,seed,{x:0,y:0,width:720,height:640},'blob:growth',[2,3],'blob:room');assert.match(html,/data-garden-rim="2"/);assert(!html.includes('data-garden-rim="3"'));assert(!/NaN|Infinity/.test(html));
});
test('invalid soil coordinates and depth scales are rejected without affecting legacy custom point layouts',()=>{
 for(const change of [p=>p.soil[0][0]=NaN,p=>p.slots=[2],p=>p.farScale=-1,p=>p.rim=[]]){const p=structuredClone(seed);change(p.gardenGrowth.planters[0]);assert.throws(()=>validateVisualPack(p));}
 const legacy=structuredClone(seed);legacy.gardenGrowth=JSON.parse(readFileSync(join(root,'tests/fixtures/pre-soil-planters.json')));legacy.gardenGrowth.image=seed.gardenGrowth.image;assert.equal(validateVisualPack(legacy),legacy);
});
test('only the exact factory crop layout upgrades, with a backup; authored roots and room artwork survive',async t=>{
 const old=JSON.parse(readFileSync(join(root,'tests/fixtures/pre-soil-planters.json')));
 for(const mode of ['factory','custom-roots','custom-room']){const dir=await mkdtemp(join(tmpdir(),'soil-plane-'));t.after(()=>rm(dir,{recursive:true,force:true}));await mkdir(join(dir,'content'));const before=structuredClone(seed);before.gardenGrowth={...old,image:'data:image/webp;base64,'+readFileSync(join(root,'assets/garden/growth.webp')).toString('base64')};if(mode==='custom-roots')before.gardenGrowth.planters[0].points[0][0]+=.001;if(mode==='custom-room')before.composedRoom.source='authored';const original=JSON.stringify(before),file=join(dir,'content/visuals.json');await writeFile(file,original);await initializeStudioVisuals(dir,root);const saved=await readFile(file,'utf8'),after=JSON.parse(saved);if(mode==='factory'){assert.deepEqual(after.gardenGrowth,seed.gardenGrowth);assert.equal(await readFile(join(dir,'garden-soil-migration.json'),'utf8'),original);}else assert.equal(saved,original);for(const key of ['composedRoom','gardenPlanter','walk','heads','quiltCloth'])assert.deepEqual(after[key],before[key]);await initializeStudioVisuals(dir,root);assert.equal(await readFile(file,'utf8'),saved);}
});
