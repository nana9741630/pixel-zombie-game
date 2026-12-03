import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdtempSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {gameBuildRevision,gameBuildLabel} from '../src/build-info.js';
import {resolveBuildRevision} from '../scripts/build-version.mjs';

const htmlRevision=revision=>({querySelector:selector=>selector==='meta[name="game-build"]'?{content:revision}:null});
test('title and decor identify the revision embedded in their HTML rather than another browser save',()=>{
 const doc=htmlRevision('07ff7c9');
 assert.equal(gameBuildRevision(doc),'07ff7c9');
 for(const screen of ['title','decor'])assert(gameBuildLabel(screen,doc).includes('data-game-version="07ff7c9"'));
 assert(gameBuildLabel('decor',doc).includes('簡易佈置'));
});
test('missing or malformed build metadata is visibly unversioned and never becomes HTML',()=>{
 assert.equal(gameBuildRevision(), '開發版');
 for(const revision of [undefined,'','unversioned','07ff7c9"><script>','not-a-commit']){
  const doc=htmlRevision(revision);assert.equal(gameBuildRevision(doc),'開發版');assert(!gameBuildLabel('decor',doc).includes('<script>'));
 }
});
test('build revision follows the actual checked-out commit and works without a Git checkout',()=>{
 const dir=mkdtempSync(join(tmpdir(),'game-build-')),git=args=>execFileSync('git',args,{cwd:dir,encoding:'utf8',stdio:['ignore','pipe','ignore']}).trim();
 try{
  assert.equal(resolveBuildRevision(dir),'unversioned');git(['init','-q']);writeFileSync(join(dir,'source.js'),'one');git(['add','source.js']);
  const commit=()=>git(['-c','user.name=Build Test','-c','user.email=build@example.invalid','commit','-qm','source']);commit();
  const first=git(['rev-parse','--short=7','HEAD']);assert.equal(resolveBuildRevision(dir),first);
  writeFileSync(join(dir,'source.js'),'two');git(['add','source.js']);commit();assert.notEqual(resolveBuildRevision(dir),first);assert.equal(resolveBuildRevision(dir),git(['rev-parse','--short=7','HEAD']));
 }finally{rmSync(dir,{recursive:true,force:true});}
});
