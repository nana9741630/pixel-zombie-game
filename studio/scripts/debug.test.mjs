import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile,mkdtemp,readdir} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {debugCopy} from '../src/debug-model.js'
import {trials} from './book-preview.mjs'
const book=JSON.parse(await readFile(new URL('../registry/book.json',import.meta.url)))
const preset={episode:32,actor:2,hearts:10,level:10,grade:6,rank:10,
 curves:Array.from({length:3},(_,i)=>Array.from({length:10},(_,j)=>({cores:1,main:j*2+1+i,extra:1})))}
test('三種核心各十級，32 回跳轉不覆蓋來源',()=>{
 const before=structuredClone(book)
 const copy=debugCopy(book,preset)
 assert.equal(copy.trialPreset.episode,32)
 assert.deepEqual(copy.tracks.slice(4,7).map(t=>t.levels[9].main),[19,20,21])
 assert.deepEqual(book,before)
})
test('拒絕不存在的回目、非法等級與破損核心表',()=>{
 for(const invalid of [{episode:0},{episode:33},{level:11},{actor:9},{hearts:-1},{grade:2},{rank:11},{curves:[]},{curves:[[],[],[]]}])
  assert.throws(()=>debugCopy(book,{...preset,...invalid}))
})
test('偵錯只傳至私人預覽，拒絕過期草稿與發布，不留存檔',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'debug11-'))
 let count=0
 const run=trials(pathToFileURL(dir+'/'),async copy=>{
  count++;assert.equal(copy.trialPreset.rank,10)
  return {url:'test',child:{kill(){}}}
 })
 const state={revision:'ok',book},req={revision:'ok',action:'debug',draft:book,preset}
 assert.equal((await run(state,req)).url,'test')
 await assert.rejects(run(state,{...req,revision:'old'}))
 await assert.rejects(run(state,{...req,action:'publish'}))
 assert.equal(count,1)
 assert.deepEqual(await readdir(dir),[])
})
