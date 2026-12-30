import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {branchList,newBranch,sisterTemplate,resolveBranch,completed} from '../src/sister-model.js'
import {validateBook} from '../src/book-model.js'
const seed=JSON.parse(await readFile(new URL('../registry/book.json',import.meta.url)))
test('舊妹妹故事保留原始台詞、數值與啟用狀態',()=>{
 const sister=sisterTemplate()
 sister.take.trust=39
 sister.leave.chef='舊回應'
 const [s]=branchList({sister})
 assert.equal(s.enabled,true)
 assert.equal(resolveBranch(s,'take',seed.people).trust,79)
 assert.equal(resolveBranch(s,'leave',seed.people).steps.at(-1).text,'舊回應')
 assert(!branchList(seed)[0].enabled)
})
test('自訂節點順序、信任、病倒及連動解鎖可逆',()=>{
 const a=newBranch('a',9),b=newBranch('b',10)
 a.name='弟弟'
 Object.assign(a.take,{minTrust:50,trust:20,health:'well',bond:3,feature:'工坊',bonus:'門開了'})
 b.requires='工坊'
 b.take.feature='新據點'
 const nodes=[b,a],choices=new Map([['a','take'],['b','take']])
 const compute=()=>completed(nodes,choices,seed.people)
 validateBook({...seed,branches:nodes},seed)
 const result=compute().effects.get('a')
 assert.deepEqual(result.joined,['弟弟','工程師'])
 assert.equal(result.bond,3)
 assert.equal(result.steps.at(-1).text,'門開了')
 assert(compute().flags.has('新據點'))
 a.take.order='first'
 assert.deepEqual(compute().effects.get('a').joined,['工程師','弟弟'])
 a.take.risk=100
 assert(!compute().effects.has('b'))
 a.take.risk=0;a.take.minOpinion=1
 assert(!compute().effects.get('a').unlocked)
 choices.set('a','leave')
 assert.equal(compute().flags.size,0)
})
test('阻擋重複回目、循環前置條件、無效角色與越界數值',()=>{
 const a=newBranch('a',9)
 for(const bad of [{id:'a'},{partner:'missing'},{episode:9},{requires:'未知'},{take:{...a.take,bond:99}}]){
  assert.throws(()=>validateBook({...seed,branches:[a,{...newBranch('b',10),...bad}]},seed))
 }
})
