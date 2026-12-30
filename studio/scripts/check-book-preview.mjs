// Explicit integration check. Requires read access to the pinned Spawn snapshot.
import {prepareTrial} from './book-preview.mjs'
import {readFile} from 'node:fs/promises'
import {execFileSync} from 'node:child_process'
import {pathToFileURL} from 'node:url'
import {join} from 'node:path'
import assert from 'node:assert/strict'
const b=JSON.parse(await readFile(new URL('../registry/book.json',import.meta.url)))
b.people[0].segments.push({title:'重逢',hearts:10,text:'測試',family:[{name:'妹妹',actor:'',note:''}]})
b.timeline[0].routes[0].text='警笛再次響起'
b.tracks[0].levels.push({xp:150,parts:2})
for(const t of b.tracks.slice(1))t.levels.push({...t.levels.at(-1)})
const dir=await prepareTrial(b)
const load=name=>import(pathToFileURL(join(dir,name)).href)
const {testBook}=await load('trial.js')
const next=await load('story.js'),neu=await load('cores.js'),gr=await load('growth.js')
const git=(...args)=>execFileSync('git',args,{cwd:dir,encoding:'utf8'})
assert.equal(git('diff','HEAD','--','story.js','traveler.yml','world.yml'),'')
const original=async name=>import('data:text/javascript;base64,'+Buffer.from(git('show','HEAD:'+name)).toString('base64'))
const old=await original('story.js'),core=await original('cores.js')
assert.deepEqual(old.schema,next.schema)
assert.deepEqual(old.STEPS,next.STEPS)
const save={}
for(const [id,type] of Object.entries(old.schema)){
 const n=type.match(/\[(\d+)\]/)?.[1]
 if(n)save[id]=Array(+n).fill(0)
}
Object.assign(save,{step:5,bookSeen:19,invited:2})
save.cards[1]=10;save.bond[1]=90;save.experience[1]=150;save.upg[2]=2
const copy=structuredClone(save)
assert(gr.advance(copy,1,10))
assert.equal(copy.cards[1],11)
assert.equal(copy.upg[2],0)
assert.equal(copy.experience[1],0)
copy.cards[1]=10;copy.upg[2]=2;copy.experience[1]=150
assert.deepEqual(save,copy)
let n=0
for(let i=1;i<=9000;i++){
 const a=core.decode(1,i),b=neu.decode(1,i)
 if(a.lv>a.top)continue
 assert.deepEqual({...a,top:b.top},b);n++
}
console.log('schema',Object.keys(old.schema).length,'arrays',Object.values(old.schema).filter(t=>t.includes('[')).length,'cores',n)
let buttons,text
function render(){
 buttons=new Map();text=[]
 testBook(b,(x,y,w,h,style,t)=>{text.push(t);return t},()=>16,(q,f)=>buttons.set(q,f),()=>{},()=>{})
}
function click(s,n=1){while(n--){assert(buttons.has(s),s+' '+text);buttons.get(s)();render()}}
render()
click('改命');click('改命 ›');assert(text.join().includes('警笛再次響起'))
click('夜話');click('下一段 ›',3);click('好感 +1',9);assert(text.join().includes('尚未解鎖'))
click('好感 +1');assert(text.join().includes('家人解鎖 · 妹妹'))
click('升等')
for(const t of b.tracks){
 for(let j=1;j<t.levels.length;j++){click('補足素材');click('升級 ↑')}
 console.log(text[8]);assert(text.join().includes('已達等級上限'));click('下一筆 ›')
}
