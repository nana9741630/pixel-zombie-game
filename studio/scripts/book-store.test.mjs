import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,readFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {bookStore} from './book-store.mjs';
import {addLevel,validateBook,unlocked} from '../src/book-model.js';
const seed=JSON.parse(await readFile(new URL('../registry/book.json',import.meta.url)));
const check=b=>validateBook(b,seed);
test('四章三十二回，預設人物各三段，禁止壞引用及跳號',()=>{
 check(seed);
 assert.equal(seed.chapters.flatMap(c=>c.episodes).length,32);
 assert.ok(seed.people.every(p=>p.segments.length===3));
 for(const edit of [
  b=>b.chapters[1].episodes.pop(),
  b=>b.chapters[0].episodes[6].reactions[1].branch=9,
  b=>b.chapters[0].episodes[6].variants[0].actor='gone',
  b=>b.people[0].segments[1].hearts=2,
  b=>b.people[0].segments[0].family.push({actor:'gone',name:'',note:''}),
  b=>b.tracks[0].levels[1].xp=-1,
  b=>b.tracks[7].levels[1].materials=[{name:'燃油',qty:-2}],
  b=>b.timeline[0].time='24:45'
 ]){const b=structuredClone(seed);edit(b);assert.throws(()=>check(b))}
});
test('新增好感段落及多名家人，達標才解鎖',()=>{
 const b=structuredClone(seed),p=b.people[1];
 p.segments.push({hearts:12,title:'重逢',text:'',family:[{actor:'girl',name:'妹妹',note:''},{actor:'',name:'父親',note:''}]});
 check(b);assert.equal(unlocked(p,11).length,0);assert.equal(unlocked(p,12).length,2);
});
test('所有升等表可延伸，新增材料不會回寫前一級',()=>{
 const b=structuredClone(seed);
 for(const t of b.tracks){
  const n=t.levels.length;
  t.levels.at(-1).materials=[{name:'鋼板',qty:2}];addLevel(t);
  t.levels.at(-1).materials[0].qty=5;
  assert.equal(t.levels[n-1].materials[0].qty,2);
  assert.equal(t.levels.length,n+1);
 }
 check(b);
});
test('隔離草稿可重讀，舊版本及錯誤資料不覆蓋新內容',async()=>{
 const root=pathToFileURL(await mkdtemp(join(tmpdir(),'book8-test-'))+'/');
 const store=bookStore(root),a=await store.read();
 a.book.chapters[3].episodes[7].title='最後一回';
 const updated=await store.save(a);
 assert.equal((await bookStore(root).read()).book.chapters[3].episodes[7].title,'最後一回');
 await assert.rejects(store.save(a),/視窗/);
 updated.book.timeline[0].day=-1;
 await assert.rejects(store.save(updated));
 assert.equal((await store.read()).revision,updated.revision);
});
