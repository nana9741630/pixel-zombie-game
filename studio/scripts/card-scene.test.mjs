import test from 'node:test';
import assert from 'node:assert/strict';
import {rows,sources,resolveCards,cardSlot,cardBase} from './card-scene.mjs';

test('九張隊員卡和主角按原本索引分為男女、常服及新衣',()=>{
 const order='police chef engineer scout guard medic mechanic ranger artisan hero'.split(' ');
 const ids=new Set();
 for(const [i,actor] of order.entries())for(const [g,variant] of ['female','male'].entries()){
  for(const kind of ['normal','special']){
   const s=cardSlot(actor,variant,kind);
   assert.equal(s.row.i,i);
   assert.equal(s.row.g,g);
   assert.equal(s.row.coat,i===9||i<3?'星夜':'夜雨');
   ids.add(s.id);
  }
 }
 assert.equal(ids.size,40);
 assert.equal(sources.length,47);
 assert.throws(()=>cardSlot('dog','male','normal'));
 assert.throws(()=>cardSlot('chef','other','special'));
 assert.throws(()=>cardSlot('chef','male','../'));
});
test('編隊列缺少男廚師戰鬥圖時使用男版立繪，反向也有備用圖',()=>{
 const r=rows[3];
 const withMissing=url=>resolveCards({},new Set([url]));
 assert.equal(withMissing(r.battle).team[3],r.portrait);
 assert.equal(withMissing(r.portrait).team[3],r.battle);
 assert.equal(withMissing(r.portrait).cards[6],r.battle);
 assert.equal(withMissing(r.special).cards[7],r.normal);
 assert.throws(()=>resolveCards({},new Set([r.battle,r.normal,r.portrait])),/保留/);
});
test('新衣與常服可同時套用，其他角色、性別和服裝保持原樣',()=>{
 const before=resolveCards({});
 for(const r of rows)for(const kind of ['normal','special']){
  const {id}=cardSlot(r.id,['female','male'][r.g],kind);
  const url='cdn/value.'+'a'.repeat(64)+'.png';
  const after=resolveCards({[id]:{base:cardBase,sha:'new',url}});
  const expected=before.cards.slice();
  expected[4*r.i+2*r.g+Number(kind==='special')]=url;
  assert.deepEqual(after.cards,expected);
 }
});
