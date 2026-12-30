import test from 'node:test'
import assert from 'node:assert/strict'
import {connect,removeNode,scene,validateScenes} from '../src/desk-model.js'
import {newBranch} from '../src/sister-model.js'
test('連線啟用兩端，禁止回跳，刪除節點時解除引用',()=>{
 const a=newBranch('a',6),b=newBranch('b',7),nodes=[a,b]
 connect(nodes,a,'take','b')
 assert.ok(a.enabled&&b.enabled)
 assert.equal(a.take.next,'b')
 assert.throws(()=>connect(nodes,b,'take','a'))
 removeNode(nodes,'unknown')
 assert.equal(nodes.length,2)
 removeNode(nodes,'b')
 assert.equal(a.take.next,'')
 assert.deepEqual(nodes,[a])
})
test('場景預覽與缺圖防護',()=>{
 const b={chapters:[{episodes:[{sceneId:'night'}]}],scenes:[{id:'night',bg:'campNight',actor:'chef',name:'夜晚'}]}
 validateScenes(b)
 assert.equal(scene(b,0).actor,'chef')
 b.scenes[0].bg='missing'
 assert.throws(()=>validateScenes(b))
 b.scenes=[]
 assert.throws(()=>validateScenes(b))
})
