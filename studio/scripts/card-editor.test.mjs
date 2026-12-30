import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile,mkdtemp} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {initialDeck,teamError,validateDeck} from '../src/card-model.js'
import {bookStore} from './book-store.mjs'
import {trials} from './book-preview.mjs'
import {cardTrial} from './card-game.js'
const book=JSON.parse(await readFile(new URL('../registry/book.json',import.meta.url)))
const id='chef-male-normal'
test('40 張卡面資料獨立，所有男女與服裝組合依角色擋重複',()=>{
 const deck=initialDeck(book)
 assert.equal(deck.cards.length,40)
 validateDeck(deck,book)
 for(const a of deck.cards)for(const b of deck.cards){
  const blocked=a.actor==='hero'||b.actor==='hero'||a.actor===b.actor
  assert.equal(!!teamError(deck,[a.id,b.id]),blocked)
 }
 deck.team=[id]
 const copy=structuredClone(deck.cards.find(x=>x.id===id))
 copy.id='new';copy.name='改名';copy.skills[0].name='新技能'
 deck.cards.push(copy)
 assert(teamError(deck,[id,copy.id]))
 assert.notEqual(deck.cards.find(c=>c.id===id).skills[0].name,copy.skills[0].name)
 assert(teamError(deck,['missing']))
 assert(teamError(deck,[id,id,id,id]))
})
test('新增人物、技能及劇情回讀，後端拒絕重複隊伍與偽造角色',async()=>{
 const root=pathToFileURL(await mkdtemp(join(tmpdir(),'card-test-'))+'/')
 const storage=bookStore(root),state=await storage.read()
 const deck=state.book.deck=initialDeck(book)
 const c=structuredClone(deck.cards[0])
 c.id='summer';c.actor='summer';c.name='小夏'
 deck.custom.push({id:c.actor,name:c.name});deck.cards.push(c)
 c.skills.push({name:'夕陽',power:155,text:'夕陽'})
 c.stories.push({title:'回家',hearts:7,text:'等我'})
 deck.team=[id,c.id]
 await storage.save(state)
 const saved=await storage.read()
 assert.deepEqual(saved.book.deck,deck)
 const run=trials(root,async()=>{throw Error('不應啟動')})
 const req={revision:saved.revision,action:'debug',draft:saved.book,preset:{card:id,hearts:2}}
 saved.book.deck.team.push('chef-female-special')
 await assert.rejects(run(saved,req),/同一人/)
 await assert.rejects(storage.save(saved),/同一人/)
 saved.book.deck.team.pop();saved.book.deck.cards[0].actor='chef'
 await assert.rejects(storage.save(saved),/角色 ID/)
})
test('試玩套用技能倍率、好感門檻及編隊，未入隊卡只供展示',()=>{
 const deck=initialDeck(book)
 const c=deck.cards.find(x=>x.id===id)
 c.atk=25;c.skills=[{name:'營火晚餐',text:'技能說明',power:160}]
 c.stories=[{title:'夜歸',hearts:7,text:'熱湯'}]
 const boot={lineup:[c,deck.cards.find(x=>x.id===deck.hero)],team:[deck.hero],hearts:6}
 let text,buttons
 function render(){
  text=[];buttons=new Map()
  cardTrial(boot,(x,y,w,h,style,t)=>{text.push(t);return t},()=>16,(q,fn)=>buttons.set(q,fn),render,()=>{})
 }
 render()
 buttons.get('技能')();buttons.get('試擊')()
 assert.match(text.join(),/累計 40/)
 buttons.get('劇情')();assert.match(text.join(),/尚未解鎖/)
 buttons.get('好感 +1')();assert.match(text.join(),/熱湯/)
 buttons.get('隊伍')();assert.match(text.join(),/未編入隊伍/)
})
