import {initialDeck,stats,teamError,validateDeck} from './card-model.js'
const el=(p,t,label='',cls='')=>{
 const n=document.createElement(t);n.textContent=label;n.className=cls;p.append(n);return n
}
function select(p,label,values,value,fn){
 const n=el(el(p,'label',label),'select')
 for(const [id,name] of values)n.add(new Option(name,id))
 n.value=value;n.onchange=()=>fn(n.value);return n
}
function btn(p,t,fn,cls=''){const b=el(p,'button',t,cls);b.onclick=fn;return b}
const artName=(r,kind)=>[r.name,r.g?'男':'女',kind==='normal'?'常服':r.coat+'特別卡'].join(' · ')
const caption=c=>c.name+' · '+c.title+' · '+(c.art.includes('-female-')?'女':'男')
let chosen=location.hash.startsWith('#card=')?location.hash.slice(6):'chef-male-normal',affinity=3
export function cardTest(host,book,sync,deck=book.deck||initialDeck(book),current=chosen){
 const row=el(host,'div','','cardTest')
 el(row,'h3','卡面試玩')
 const pick=select(row,'指定卡片',deck.cards.map(c=>[c.id,caption(c)]),current,()=>{})
 if(!pick.value)pick.selectedIndex=0
 const h=el(el(row,'label','測試好感 ♥'),'input')
 h.type='number';h.min=0;h.max=25;h.value=affinity;h.oninput=()=>affinity=h.valueAsNumber
 const go=btn(row,'同步卡面與編隊至私人試玩',async()=>{
  try{
   validateDeck(deck,book)
   go.disabled=true;out.textContent='正在編譯私人試玩…'
   const url=await sync({card:pick.value,hearts:h.valueAsNumber})
   out.replaceChildren()
   const a=el(out,'a','開啟卡面試玩 ↗');a.href=url;a.target='_blank';a.rel='noopener'
  }catch(e){out.textContent=e.message}finally{go.disabled=false}
 },'accent')
 const out=el(row,'p')
 return pick
}
export async function cardEditor(root,book,mark,sync){
 const deck=book.deck||initialDeck(book)
 const slots=(await (await fetch('/studio/registry/card-art.json')).json()).slots
 const assets=new Map()
 for(const r of slots)for(const kind of ['normal','special']){
  const id=[r.id,r.g?'male':'female',kind].join('-')
  assets.set(id,{url:r[kind],label:artName(r,kind)})
 }
 if(!root.isConnected)return
 const actors=()=>[...book.people,...deck.custom].map(p=>[p.id,p.name])
 function changed(){book.deck=deck;mark()}
 function draw(){
  root.replaceChildren()
  const c=deck.cards.find(x=>x.id===chosen)||deck.cards[0]
  chosen=c.id
  const columns=el(root,'div','','desk cardDesk')
  const left=el(columns,'section'),main=el(columns,'section'),side=el(columns,'section')
  el(left,'small','01　／　卡面圖庫')
  const picker=select(left,'選擇卡片 · '+deck.cards.length,deck.cards.map(x=>[x.id,caption(x)]),c.id,id=>{chosen=id;draw()})
  const art=assets.get(c.art)
  const img=el(left,'div','','cardImg')
  img.style.backgroundImage='url(https://www.spawn.co/'+art.url+')'
  if(c.art.startsWith('hero-')&&c.art.endsWith('normal')){img.style.backgroundSize='400% 400%';img.style.backgroundPosition='0% 100%'}
  const name=el(left,'h2',caption(c))
  el(left,'p','人物 ID · '+c.actor,'hint')
  select(left,'卡圖引用',[...assets].map(([id,a])=>[id,a.label]),c.art,id=>{c.art=id;changed();draw()})
  el(left,'h3','新增卡片')
  const who=select(left,'人物（同人換裝請選原人物）',actors(),c.actor,()=>{})
  function add(actor,label,copy){
   const source=copy?c:deck.cards.find(x=>x.actor===actor)||c
   const next={...structuredClone(source),actor,id:crypto.randomUUID(),name:label,title:copy?c.title.slice(0,36)+' 副本':'新卡'}
   if(!copy){next.bio='';next.stories=[];next.skills=[{name:'普攻',text:'',power:100}]}
   deck.cards.push(next);chosen=next.id;changed();draw()
  }
  const buttons=el(left,'div','','actions')
  btn(buttons,'新增卡片',()=>add(who.value,who.selectedOptions[0].textContent,false))
  btn(buttons,'複製此卡',()=>add(c.actor,c.name,true))
  const actorName=el(el(left,'label','新增人物'),'input');actorName.placeholder='輸入新人物名稱';actorName.maxLength=40
  btn(left,'建立人物與首張卡',()=>{
   const value=actorName.value.trim()
   if(!value||actors().some(([,n])=>n.trim()===value)){actorName.setCustomValidity('請填入新的角色名稱，已有角色請從清單選擇');actorName.reportValidity();return}
   const actor=crypto.randomUUID()
   deck.custom.push({id:actor,name:value});add(actor,value,false)
  })
  actorName.oninput=()=>actorName.setCustomValidity('')
  el(main,'small','02　／　人物與能力')
  function field(parent,label,item,key,max=40,number=false){
   const n=el(el(parent,'label',label),!number&&max>40?'textarea':'input')
   if(number){n.type='number';n.min=key==='hp'?1:0;n.max=max}else n.maxLength=max
   n.value=item[key]
   n.oninput=()=>{
    item[key]=number?n.valueAsNumber:n.value;changed()
    name.textContent=picker.selectedOptions[0].textContent=trial.selectedOptions[0].textContent=caption(c)
    refresh()
   }
  }
  const identity=el(main,'div','','duo')
  field(identity,'顯示名',c,'name');field(identity,'卡名',c,'title')
  field(main,'人物簡介',c,'bio',2000)
  const grid=el(main,'div','','cardStats')
  for(const [k,t] of Object.entries(stats))field(grid,t,c,k,k==='crit'?100:99999,true)
  el(main,'h3','技能')
  c.skills.forEach((skill,i)=>{
   const pair=el(main,'div','','duo')
   field(pair,'技能 '+(i+1),skill,'name');field(pair,'攻擊倍率 %',skill,'power',10000,true)
   field(main,'效果說明',skill,'text',500)
  })
  btn(main,'＋ 新增技能',()=>{c.skills.push({name:'新技能',power:100,text:''});changed();draw()})
  el(side,'small','03　／　試編隊與專屬劇情')
  const team=el(side,'div')
  const feedback=el(side,'p','','hint')
  function refresh(){
   team.replaceChildren()
   el(team,'h3','主角 ＋ 隊友 '+deck.team.length+' / 3')
   for(const id of [deck.hero,...deck.team]){
    const line=el(team,'div','','member')
    el(line,'span',caption(deck.cards.find(x=>x.id===id)))
    if(id===deck.hero)el(line,'small','主角')
    else btn(line,'移出',()=>{deck.team=deck.team.filter(x=>x!==id);changed();refresh();feedback.textContent=''})
   }
   btn(team,c.actor==='hero'?'設為主角卡':'將此卡加入隊伍',()=>{
    if(c.actor==='hero')deck.hero=c.id
    else{
     const error=teamError(deck,[...deck.team,c.id])
     if(error){feedback.textContent=error;return}
     deck.team.push(c.id)
    }
    changed();refresh();feedback.textContent='已更新試編隊'
   })
  }
  refresh()
  const trial=cardTest(side,book,sync,deck,c.id)
  trial.onchange=()=>{chosen=trial.value;draw()}
  el(side,'h3','卡片劇情')
  c.stories.forEach((story,i)=>{
   const pair=el(side,'div','','duo')
   field(pair,'第 '+(i+1)+' 段',story,'title');field(pair,'好感門檻 ♥',story,'hearts',25,true)
   field(side,'劇情內容',story,'text',3000)
  })
  btn(side,'＋ 新增劇情',()=>{c.stories.push({title:'新篇章',hearts:0,text:''});changed();draw()})
 }
 draw()
}
