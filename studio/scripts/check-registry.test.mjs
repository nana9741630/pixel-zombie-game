import test from 'node:test';
import assert from 'node:assert/strict';
import {checkRefs,checkRoutes,checkItems,checkImage,audit} from './check-registry.mjs';

test('人物關係、出場名單、刪除角色與台詞',()=>{
 const ids=new Set(['test_actor']);
 assert.deepEqual(checkRefs({actor:'test_actor',text:'test_actor'},ids,'story'),[]);
 assert.equal(checkRefs({knows:['x'],people:['y'],cast:['{{z}}'],text:'{{deleted}}'},ids,'story').length,4);
});
test('遺失檔案、空白圖片及無效 CDN',()=>{
 for(const value of ['assets/no-such-image.png','','cdn/missing.png','data:image/png;base64,???'])
  assert.ok(checkImage(value,'test'));
});
test('不存在的跳轉與無下一步',()=>{
 assert.match(checkRoutes({a:['missing'],b:[],end:[]},['end']).join(),/跳轉不存在/);
 assert.match(checkRoutes({a:[],end:[]},['end']).join(),/無下一步/);
});
test('封閉循環、自循環及有出口的重試',()=>{
 assert.deepEqual(checkRoutes({a:['b'],b:['a','end'],end:[]},['end']),[]);
 assert.match(checkRoutes({a:['b'],b:['a'],c:['c'],end:[]},['end']).join(),/a, b, c/);
});
test('顯示排序獨立，重複或調換固定索引會失敗',()=>{
 const slots=['wood','cloth'];
 const rows=slots.map((legacyId,save)=>({legacyId,save,spawnId:'ITEMS['+save+']'}));
 assert.deepEqual(checkItems([...rows].reverse(),slots),[]);
 assert.match(checkItems([rows[0],rows[0]],slots).join(),/重複/);
 assert.ok(checkItems(rows,[...slots].reverse()).length);
});
test('現有內容不應產生阻斷錯誤',()=>assert.deepEqual(audit().errors,[]));
