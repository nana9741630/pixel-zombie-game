import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {inspect,chefAction} from './chef-preview.mjs';

function image(width,alpha){
 return execFileSync('python3',['-c',`
from PIL import Image
import sys
im=Image.new('RGBA',(${width},300),(0,0,0,${alpha}))
im.putpixel((100,100),(255,255,255,255))
im.save(sys.stdout.buffer,'PNG')`]);
}
test('廚師立繪檢查格式、尺寸、透明背景及穩定雜湊',async()=>{
 const valid=image(220,0);
 assert.deepEqual(await inspect(valid),await inspect(valid));
 await assert.rejects(inspect(Buffer.from('broken')),/解碼/);
 await assert.rejects(inspect(image(221,0)),/11:15/);
 await assert.rejects(inspect(image(220,255)),/透明/);
 assert.throws(()=>inspect(null,'../other'),/CDN/);
});
test('過期草稿與發布請求不會啟動測試或發布',async()=>{
 await assert.rejects(chefAction({action:'sync',sha:'stale'}),/草稿/);
 await assert.rejects(chefAction({action:'publish'}));
});

import {slot,prepare} from './chef-preview.mjs';
import {mkdtemp,copyFile,mkdir,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';

test('五位角色各自有男女兩個獨立版本，拒絕不明路徑',()=>{
 const slots=['chef','police','engineer','dog','hero'].flatMap(id=>['female','male'].map(v=>slot(id,v)));
 assert.equal(new Set(slots.map(s=>s.folder)).size,10);
 assert.equal(new Set(slots.map(s=>s.backup)).size,10);
 assert.throws(()=>slot('unknown','male'));
 assert.throws(()=>slot('chef','../'));
 assert.throws(()=>prepare('','',slots[0],slots[0].original));
});

test('隔離測試：確認綁定測試版本，還原草稿保留新版，舊確認失效',async()=>{
 const root=await mkdtemp(join(tmpdir(),'studio-test-'));
 for(const dir of ['scripts','registry'])await mkdir(join(root,'studio',dir),{recursive:true});
 for(const name of ['chef-preview.mjs','portrait-check.py','card-scene.mjs','../registry/card-art.json','../registry/images.json']){
  await copyFile(new URL(name,import.meta.url),join(root,'studio/scripts',name));
 }
 const {chefAction:run,slot:local}=await import(pathToFileURL(join(root,'studio/scripts/chef-preview.mjs')));
 const act=(action,fields={})=>run({actor:'hero',variant:'male',action,...fields});
 const a=(await act('save',{image:image(220,0).toString('base64')})).draft;
 const b=(await act('save',{sha:a.sha,image:image(225,0).toString('base64')})).draft;
 assert.equal((await act('state')).versions.length,2);
 assert.equal((await run({actor:'hero',variant:'female',action:'state'})).draft,null);
 const target=local('hero','male');
 const test={base:(await act('state')).base,revision:b.revision,original:target.original,at:'test',sha:b.sha,url:'cdn/value.'+b.sha+'.png'};
 await writeFile(join(root,'.studio-data/portraits/images.json'),JSON.stringify({slots:{[target.id]:test}}));
 await assert.rejects(act('review',{sha:b.sha,testedAt:'old'}));
 await act('review',{sha:b.sha,testedAt:'test'});
 assert.equal((await act('state')).reviewed,true);
 await assert.rejects(act('publish',{sha:b.sha}));
 await assert.rejects(act('rollback',{sha:b.sha,version:'../'}));
 await act('rollback',{sha:b.sha,version:a.sha});
 assert.equal((await act('state')).draft.sha,a.sha);
 assert.equal((await act('state')).reviewed,false);
 await act('rollback',{sha:a.sha,version:b.sha});
 assert.equal((await act('state')).draft.sha,b.sha);
 await assert.rejects(act('review',{sha:b.sha,testedAt:'test'}));
});
