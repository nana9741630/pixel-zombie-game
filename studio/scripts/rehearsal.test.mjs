import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtemp,readFile,writeFile} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {exercise,migrate,fixture,forOld,rehearsal} from './rehearsal.mjs'
test('回目 32、九人好感與六級核心隔離保存，原檔未變',()=>{
 const old=fixture(),v=exercise(old)
 assert.equal(v.data.filmRead,2147483903)
 assert.equal(v.data.filmAt.length,32)
 assert.equal(v.data.bond.length,9)
 assert.deepEqual(old,fixture())
 assert.deepEqual(forOld(v),old)
 assert.throws(()=>migrate(v.data))
 assert.throws(()=>migrate({...old,bond:[]}))
 assert.throws(()=>forOld({...v,version:3}))
})
test('一次確認及還原，拒絕過期清單、重送與損壞的備份',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'release10-')),run=rehearsal(dir)
 const file=join(dir,'release-rehearsal.json'),read=async()=>JSON.parse(await readFile(file))
 const plan={base:{title:'old',xp:1},book:{title:'new',xp:2},list:{美術:['portrait'],卡面:['card']}}
 const {receipt}=await run('review',plan)
 await assert.rejects(run('dryRun',{...plan,warnings:['changed']},receipt))
 const {pending}=await run('dryRun',plan,receipt)
 const stage=await read()
 assert.deepEqual(stage.current.book,plan.book)
 assert.deepEqual(stage.current.美術,['portrait'])
 assert.deepEqual(stage.current.卡面,['card'])
 assert.equal(stage.current.save.ranks[0],6)
 await assert.rejects(run('dryRun',plan,receipt))
 await assert.rejects(run('undoRun',plan,'wrong'))
 await run('undoRun',plan,pending)
 assert.deepEqual((await read()).current,stage.backup)
 await assert.rejects(run('undoRun',plan,pending))
 stage.backup.book.xp=9
 await writeFile(file,JSON.stringify(stage))
 await assert.rejects(run('undoRun',plan,pending),/校驗/)
})
