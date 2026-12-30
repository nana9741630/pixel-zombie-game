import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile,mkdtemp} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {bookStore} from './book-store.mjs'
import {sisterTemplate,sisterResult,validateSister} from '../src/sister-model.js'
import {changes,trials} from './book-preview.mjs'
const seed=JSON.parse(await readFile(new URL('../registry/book.json',import.meta.url)))
test('妹妹兩路互不影響，廚師順序、判定邊界與上下限',()=>{
 const s=sisterTemplate()
 s.take.risk=s.roll
 s.take.trust=99
 s.take.order='first'
 s.opinion=-95
 const a=sisterResult(s,'take')
 assert.equal(a.steps[0].actor,'chef')
 assert.equal(a.sick,true)
 assert.equal(a.trust,100)
 s.leave.order='later'
 s.leave.risk=0
 const b=sisterResult(s,'leave')
 assert.equal(b.sick,false)
 assert.equal(b.opinion,-100)
 assert.equal(b.steps[0].actor,'girl')
 assert.equal(b.steps.at(-1).actor,'chef')
 assert.equal(b.trust,25)
 for(const invalid of [{order:'?'},{risk:101},{label:''},{trust:NaN},{opinion:-101}]){
  assert.throws(()=>validateSister({...s,take:{...s.take,...invalid}}))
 }
})
test('舊草稿不變，路線編輯可回讀、停用及獨立試玩',async()=>{
 const root=pathToFileURL(await mkdtemp(join(tmpdir(),'sister12-'))+'/')
 const store=bookStore(root),state=await store.read()
 assert.deepEqual(state.book,seed)
 const sister=sisterTemplate()
 sister.take.scene='她握住了我的手。'
 sister.leave.risk=41
 sister.enabled=false
 state.book.sister=sister
 await store.save(state)
 const saved=await store.read()
 assert.deepEqual(saved.book.sister,sister)
 assert.equal(changes(saved.book).數值.length,1)
 const seen=[]
 const run=trials(root,async copy=>{
  assert.equal(copy.sister.enabled,true)
  seen.push(copy.trialPreset.route)
  return {url:'private',child:{kill(){}}}
 })
 const go=route=>run(saved,{action:'debug',revision:saved.revision,draft:saved.book,preset:{route}})
 await go('take');await go('leave')
 await assert.rejects(go('bad'))
 assert.deepEqual(seen,['take','leave'])
 assert.deepEqual(await store.read(),saved)
})
