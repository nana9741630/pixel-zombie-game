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
