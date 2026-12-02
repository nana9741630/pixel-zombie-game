import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {mkdtemp,mkdir,writeFile,readFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {initializeStudioVisuals} from '../scripts/studio-content.mjs';
import {validateVisualPack} from '../src/visual-system.js';
const root=new URL('../',import.meta.url).pathname,seed=JSON.parse(readFileSync(join(root,'content/visuals.json')));
test('empty-planter art upgrades factory gardens once without replacing authored plant or planter artwork',async t=>{
 for(const mode of ['factory','custom-growth','custom-planter']){
  const dir=await mkdtemp(join(tmpdir(),'garden-planter-'));t.after(()=>rm(dir,{recursive:true,force:true}));await mkdir(join(dir,'content'));
  const before=structuredClone(seed);delete before.gardenPlanter;
  if(mode==='custom-growth')before.gardenGrowth.frames[0][0]=1;
  if(mode==='custom-planter')before.gardenPlanter={...seed.gardenPlanter,style:'authored'};
  const original=JSON.stringify(before),file=join(dir,'content/visuals.json');await writeFile(file,original);await initializeStudioVisuals(dir,root);
  const saved=await readFile(file,'utf8'),after=JSON.parse(saved);
  if(mode==='factory'){assert.deepEqual(after.gardenPlanter,seed.gardenPlanter);assert.equal(await readFile(join(dir,'garden-planter-migration.json'),'utf8'),original);}else assert.equal(saved,original);
  for(const key of ['gardenGrowth','composedRoom','composedObjects','walk','heads'])assert.deepEqual(after[key],before[key]);
  await initializeStudioVisuals(dir,root);assert.equal(await readFile(file,'utf8'),saved);
 }
});
test('planter artwork is optional for old packs and malformed replacement frames are rejected',()=>{
 const legacy=structuredClone(seed);delete legacy.gardenPlanter;assert.equal(validateVisualPack(legacy),legacy);
 const bad=structuredClone(seed);bad.gardenPlanter.frames[0][2]++;assert.throws(()=>validateVisualPack(bad));
});
