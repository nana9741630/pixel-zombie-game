import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile,mkdtemp} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {changes,compatibility,trials} from './book-preview.mjs'
const seed=JSON.parse(await readFile(new URL('../registry/book.json',import.meta.url)))
test('story and numeric changes, save constraints',()=>{
 const b=structuredClone(seed)
 b.people[0].segments[0].hearts=4
 b.timeline[0].past='測試'
 assert.equal(changes(b).數值.length,1)
 assert.equal(changes(b).劇情.length,1)
 assert.deepEqual(compatibility(b),[])
 b.tracks[6].levels.push(b.tracks[6].levels.at(-1))
 b.tracks[0].levels[1].xp=65536
 b.chapters[1].episodes[0].title='九'
 assert.match(compatibility(b).join(),/u16.*filmMemo.*核心編碼/)
})
test('failed test keeps last working preview, restore toggles and publish is rejected',async()=>{
 const root=pathToFileURL(await mkdtemp(join(tmpdir(),'book9-'))+'/')
 const stopped=[]
 const run=trials(root,async b=>{
  if(b.title==='fail')throw Error('fail')
  return {url:b.title,child:{kill:()=>stopped.push(b.title)}}
 })
 const state={revision:'1',book:structuredClone(seed)}
 const go=action=>run(state,{action,revision:'1'})
 await assert.rejects(go('restore'))
 await assert.rejects(go('publish'))
 await assert.rejects(run(state,{action:'test',revision:'0'}))
 state.book.title='draft'
 await go('test')
 state.book.title='fail'
 await assert.rejects(go('test'))
 assert.deepEqual(stopped,[])
 assert.equal((await go('restore')).url,seed.title)
 assert.deepEqual(stopped,['draft'])
 assert.equal((await go('restore')).url,'draft')
})
