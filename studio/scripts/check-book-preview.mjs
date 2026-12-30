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
click('手帳  ☰');click('改命');click('改命 ›');if(!text.join().includes('警笛再次響起'))click('翻頁 1 / 2');assert(text.join().includes('警笛再次響起'))
click('手帳  ☰');click('夜話');click('下一段 ›',3);click('好感 +1',9);assert(text.join().includes('尚未解鎖'))
click('好感 +1');assert(text.join().includes('家人解鎖 · 妹妹'))
click('手帳  ☰');click('升等')
for(const t of b.tracks){
 for(let j=1;j<t.levels.length;j++){click('補足素材');click('升級 ↑')}
 console.log(t.name,t.levels.length);assert(text.join().includes('已達等級上限'));click('下一筆 ›')
}

// Feed a projected copy to the unmodified previous runtime.
const {exercise,fixture,forOld}=await import('./rehearsal.mjs')
const expanded=exercise({...save,...fixture()})
const projected=forOld(expanded)
assert.equal(core.getCore(projected,1).lv,5)
assert.equal(neu.decode(1,expanded.data.cores[0],expanded.ranks[0]).lv,6)
const oldGrowth=await original('growth.js')
assert.equal(oldGrowth.progress(projected,1).lv,10)
assert.equal(projected.filmAt.length,8)
assert.equal(projected.bond.length,3)
console.log('v2 → v1：隔離存檔載入舊核心及升等模組成功')

// Run the previous studio renderer with its unmodified Spawn dependencies.
const {writeFile,mkdtemp}=await import('node:fs/promises')
const {tmpdir}=await import('node:os')
const legacyDir=await mkdtemp(join(tmpdir(),'old-reader-'))
const previous=file=>execFileSync('git',['show','3b1b953:studio/'+file],{cwd:new URL('../../',import.meta.url)})
for(const f of ['growth.js','skills.js','fleet.js','cores.js'])await writeFile(join(legacyDir,f),git('show','HEAD:'+f))
await writeFile(join(legacyDir,'trial.mjs'),previous('scripts/book-game.js'))
await writeFile(join(legacyDir,'model.mjs'),previous('src/book-model.js'))
const {validateBook}=await import(pathToFileURL(join(legacyDir,'model.mjs')).href)
const {testBook:oldUI}=await import(pathToFileURL(join(legacyDir,'trial.mjs')).href)
const draft=structuredClone(b)
draft.chapters[3].episodes[7].title='第三十二回'
validateBook(draft,JSON.parse(previous('registry/book.json')))
const before=JSON.stringify(draft)
function oldScreen(){
 buttons=new Map();text=[]
 oldUI(draft,(x,y,w,h,style,t)=>{text.push(t);return t},()=>16,(q,f)=>buttons.set(q,f),()=>{},()=>{})
}
oldScreen()
buttons.get('‹ 上一筆')();oldScreen()
assert(text.includes('第三十二回'))
for(const label of ['改命','情報','人物','夜話','升等']){
 buttons.get(label)();oldScreen()
 assert(text.length>8)
}
assert.equal(JSON.stringify(draft),before)
console.log('第九階段舊介面可讀第 32 回，六頁開啟成功，未改寫草稿')
function checkDebug(renderGame,book){
 let actions,text
 function render(){
  actions=new Map();text=[]
  renderGame(book,(x,y,w,h,style,t)=>{text.push(t);return t},()=>16,(q,f)=>actions.set(q,f),()=>{},()=>{})
 }
 function click(label){assert(actions.has(label));actions.get(label)();render()}
 render()
 assert(text.join().includes('晨光再臨'))
 click('手帳  ☰');click('夜話')
 assert(text.join().includes('工程師    ♥ 10'))
 click('手帳  ☰');click('升等')
 assert(text.join().includes('史詩   Lv.10'))
 assert(text.join().includes('主詞條 21'))
 click('下一筆 ›');click('下一筆 ›')
 assert(text.join().includes('角色等級   Lv.10'))
 click('手帳  ☰');click('章節')
 assert(text.join().includes('晨光再臨'))
 console.log('第 32 回、工程師 10 心、史詩核心 Lv.10 主詞條 21、角色 Lv.10 已確認')
}
const {debugCopy}=await import('../src/debug-model.js')
const debug=debugCopy(b,{actor:2,level:10,hearts:10,rank:10,episode:32,grade:6,
 curve:Array.from({length:10},(_,i)=>({cores:1,main:3+i*2,extra:5}))})
debug.chapters[3].episodes[7].title='晨光再臨'
const trialURL=pathToFileURL(join(dir,'trial.js'))
trialURL.search='preset'
checkDebug((await import(trialURL.href)).testBook,debug)
function verifyRoute(game,story){
 let buttons,lines
 function render(){
  buttons=new Map();lines=[]
  game(story,(x,y,w,h,style,t)=>{lines.push(t);return t},()=>16,(q,f)=>buttons.set(q,f),()=>{},()=>{})
 }
 function tap(label){assert(buttons.has(label));buttons.get(label)();render()}
 render()
 for(const take of [story.trialPreset.route==='take',story.trialPreset.route!=='take']){
  assert(lines.includes(take?'松林巷口':'廚師'))
  tap('繼續 ›');assert(lines.includes(take?'帶走':'放生'))
  tap('繼續 ›');assert(lines.includes(take?'平安':'病倒'))
  tap('繼續 ›')
  const end=lines.join()
  assert(end.includes(take?'信任 71　觀感 20':'信任 25　觀感 -20'))
  console.log(take?'帶走 71 +20 平安':'放生 25 -20 病倒')
  tap('重新選擇');tap(take?'放生':'帶走')
 }
}
const {sisterTemplate}=await import('../src/sister-model.js')
for(const route of ['take','leave']){
 const sister=sisterTemplate()
 sister.take.trust=31
 sister.leave.risk=35
 trialURL.search=route
 verifyRoute((await import(trialURL.href)).testBook,{...b,sister,trialPreset:{...debug.trialPreset,route,episode:6,actor:1}})
}
