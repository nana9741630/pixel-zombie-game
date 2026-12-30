import {validateBook,labels,fields,addLevel} from './book-model.js'
import {initialDeck,teamError,stats} from './card-model.js'
import {branchList,newBranch,resolveBranch} from './sister-model.js'
import {backgrounds,portraits,scene,connect,removeNode} from './desk-model.js'

const $=s=>document.querySelector(s),form=$('#form'),view=$('#preview'),modal=$('#modal')
const offline=window.studioPreview
function readLocal(){try{return JSON.parse(localStorage.getItem(localKey))}catch{return null}}
const modes=['劇情章節','角色卡面','分支節點','數值','美術']
const paths=[
'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
'M4 3h16v18H4z M15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0 M7 18q5-8 10 0',
'M9 2h6v5H9z M12 7v5M5 17v-5h14v5M2 17h6v5H2zM16 17h6v5h-6z',
'M3 6h9m4 0h5M3 18h4m4 0h10M12 4h4v4h-4zM7 16h4v4H7zM3 12h18',
'M3 4h18v16H3zM3 17l6-7 5 6 3-3 4 4M16 8h.2',
'M4 3h13l4 4v14H3V3h1M7 3v6h9V3M7 21v-8h10v8',
'M4 4l16 8-16 8z','M4 4v7h7M4 11a9 9 0 1 1 1 6']
function icon(b,i){
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg')
 svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('width',21);svg.setAttribute('height',21)
 svg.innerHTML='<path d="'+paths[i]+'" stroke="currentColor" stroke-width="1.65" stroke-linejoin="round" stroke-linecap="round" fill="none"/>'
 b.prepend(svg)
}
function el(p,t,text='',cls=''){const n=document.createElement(t);n.className=cls;n.textContent=text;p.append(n);return n}
function div(p,c){return el(p,'div','',c)}
function btn(p,t,fn,c=''){const b=el(p,'button',t,c);b.onclick=()=>{try{fn()}catch(e){say(e.message)}};return b}
const say=t=>$('#status').textContent=t
function popup(t){modal.replaceChildren();el(modal,'h2',t);$('dialog').showModal();$('#more').open=false}
const copy=x=>structuredClone(x)
let book,seed,saved,rev,deck,nodes,art,assets,mode=0,pos=0,way=0,query='',pending='',dirty=false,busy=false,undo=[],hearts=3,lastField=null
const episodes=()=>book.chapters.flatMap(c=>c.episodes)
function init(b){
 book=b;deck=b.deck||initialDeck(b);nodes=branchList(b);art=b.scenes||[]
 if(!art.length)art.push({id:'default',name:'松林巷口',bg:'alley',actor:'dog'})
}
function rows(){return [episodes(),deck.cards,nodes,book.tracks,art][mode]}
function title(o,i){
 if(mode===0)return String(i+1).padStart(2,'0')+'　'+(o.title||'待撰寫')
 if(mode===1)return o.name+' · '+o.title+' '+(o.art.includes('-male-')?'男':'女')
 if(mode===2)return o.name+' · 第 '+o.episode+' 回'+(o.enabled?'':'（停用）')
 return o.name
}
function before(field){
 if(!field||lastField!==field){
  undo.push({book:copy(book),mode,pos});if(undo.length>25)undo.shift()
 }
 lastField=field
}
function mark(){
 if(mode===1)book.deck=deck
 if(mode===2){book.branches=nodes;delete book.sister}
 if(mode===4)book.scenes=art
 dirty=true;say('尚未儲存')
}
function change(fn){before();try{fn()}catch(e){undo.pop();throw e}mark();draw()}
function field(p,t,o,k,type='text',max=99999){
 const n=el(el(p,'label',t),type==='long'?'textarea':'input')
 n.value=o[k]??'';n.dataset.field=k
 if(type==='long')n.rows=3
 else n.type=type
 if(type==='number'){n.max=max;n.min=['trust','opinion','minOpinion','bond'].includes(k)?-100:0}
 n.oninput=()=>{before(n);o[k]=type==='number'?n.valueAsNumber:n.value;mark();paint();list()}
 return n
}
function pick(p,t,opts,val,fn){
 const sel=el(el(p,'label',t),'select')
 for(const [v,l] of opts)sel.add(new Option(l,v))
 sel.value=val;sel.onchange=()=>{try{fn(sel.value)}catch(e){sel.value=val;say(e.message)}}
 return sel
}
function go(m,i=0){
 mode=m;pos=i;way=0;pending='';query='';lastField=null
 document.body.classList.remove('open');draw();$('main').scrollTop=0;window.scrollTo(0,0)
}
function list(){
 const wrap=$('#entries');wrap.replaceChildren()
 rows().forEach((o,i)=>{
  if(query&&!JSON.stringify(o).toLowerCase().includes(query.toLowerCase())&&!title(o,i).includes(query))return
  if(mode===0&&i%8===0&&!query)el(wrap,'small','第 '+(i/8+1)+' 章　'+(book.chapters[i/8].title||'待命名'))
  btn(wrap,title(o,i),()=>{pos=i;way=0;pending='';draw();$('main').scrollTop=0;document.body.classList.remove('open');window.scrollTo(0,0)},i===pos?'on':'')
 })
 if(!wrap.children.length)el(wrap,'small','找不到符合的項目')
}
function create(duplicate=false){
 const a=rows(),o=a[pos],x=copy(o),id=crypto.randomUUID()
 if(mode===0){
  const i=a.findIndex(e=>!e.title&&!e.event&&!e.place&&!e.dilemma&&!e.sceneId&&!e.reactions.length&&!e.variants.length&&e.choices.every(c=>!c.label&&!c.result))
  if(i<0)return say('32 回都已有內容，請先清空一回')
  change(()=>{pos=i;const e=a[i];if(duplicate)Object.assign(e,x);e.title=duplicate?(o.title||'新回目')+' 副本':'新回目'})
 }else if(mode===1){
  change(()=>{
   const next={...x,id,title:duplicate?x.title.slice(0,35)+' 副本':'新卡'}
   if(!duplicate){next.bio='';next.skills=[{name:'普攻',power:100,text:''}];next.stories=[]}
   pos=a.push(next)-1
  })
 }else if(mode===2){
  const free=episodes().map((_,i)=>i+1).filter(i=>!nodes.some(n=>n.enabled&&n.episode===i))
  const ep=free.find(i=>i>o.episode)||free[0]
  if(!ep)return say('每回只能啟用一個節點')
  change(()=>{
   const n=duplicate?x:newBranch(id,ep)
   n.episode=ep;n.id=id;n.enabled=true;n.requires='';n.take.next=n.leave.next=''
   if(duplicate)n.name=n.name.slice(0,12)+' 副本'
   pos=a.push(n)-1
  })
 }else if(mode===3)change(()=>duplicate?o.levels.push(copy(o.levels.at(-1))):addLevel(o))
 else change(()=>{pos=a.push({...x,id,name:duplicate?x.name+' 副本':'新場景'})-1})
}
function remove(){
 const o=rows()[pos],base=mode===1&&initialDeck(seed).cards.find(x=>x.id===o.id)
 if(mode===3&&o.levels.length<=1)return say('請保留第一級')
 if(mode===1&&[deck.hero,...deck.team].includes(o.id)&&!base)return say('請先從隊伍移出這張卡')
 const action=['清空本回內容，保留回目編號',base?'還原這張原始卡的設定':'刪除這張卡','刪除節點及相連箭頭','刪除最高一級','刪除場景並讓引用的章節使用原圖'][mode]
 if(!confirm(action+'？'))return
 change(()=>{
  if(!mode)book.chapters[Math.floor(pos/8)].episodes[pos%8]=copy(seed.chapters[3].episodes[7])
  if(mode===1){if(base)deck.cards[pos]=base;else deck.cards.splice(pos,1)}
  if(mode===2){removeNode(nodes,o.id);if(!nodes.length)nodes.push({...newBranch(crypto.randomUUID(),1),enabled:false})}
  if(mode===3)o.levels.pop()
  if(mode===4){for(const e of episodes())if(e.sceneId===o.id)delete e.sceneId;art.splice(pos,1);if(!art.length)art.push({id:'default',name:'松林巷口',actor:'dog',bg:'alley'})}
  pos=Math.max(0,Math.min(pos,rows().length-1));way=0;pending=''
 })
}
const people=()=>book.people.map(x=>[x.id,x.name])
function routeTabs(names){
 const line=div(form,'row')
 names.forEach((t,i)=>btn(line,t,()=>{way=i;draw()},way===i?'primary':''))
}
function story(o){
 const pair=div(form,'pair')
 field(pair,'章名',book.chapters[Math.floor(pos/8)],'title')
 field(pair,'第 '+(pos+1)+' 回標題',o,'title')
 const place=div(form,'pair')
 field(place,'地點',o,'place')
 pick(place,'場景',[['','沿用遊戲畫面'],...art.map(s=>[s.id,s.name])],o.sceneId||'',id=>change(()=>{if(id){book.scenes=art;o.sceneId=id}else delete o.sceneId}))
 field(form,'劇情對話',o,'event','long').placeholder='在這裡寫下第一句對話…'
 field(form,'玩家面臨的選擇',o,'dilemma')
 el(form,'h2','選項與結果')
 o.choices.forEach((c,i)=>{
  const row=div(form,'pair')
  field(row,'選項 '+(i+1),c,'label')
  field(row,'選擇後的對話',c,'result')
  if(i>=2)btn(form,'移除選項 '+(i+1),()=>change(()=>{
   o.choices.splice(i,1);o.reactions=o.reactions.filter(r=>r.branch!==i+1)
   o.reactions.forEach(r=>{if(r.branch>i+1)r.branch--});way=0
  }))
 })
 btn(form,'＋ 新增選項',()=>change(()=>o.choices.push({label:'',result:''})))
 el(form,'h2','隊友反應')
 o.reactions.forEach(r=>{
  const a=div(form,'pair')
  pick(a,'人物',people(),r.actor,v=>change(()=>r.actor=v))
  pick(a,'出現時機',[[0,'所有選項'],...o.choices.map((v,i)=>[i+1,v.label||'選項 '+(i+1)])],r.branch,v=>change(()=>r.branch=+v))
  field(form,'台詞',r,'text')
 })
 btn(form,'＋ 新增反應',()=>change(()=>o.reactions.push({actor:'chef',branch:0,text:''})))
}
function cards(o){
 const p=div(form,'pair')
 field(p,'人物名稱',o,'name');field(p,'卡名',o,'title')
 const original=initialDeck(seed).cards.some(c=>c.id===o.id)
 const who=pick(form,'所屬角色',[...people(),...deck.custom.map(c=>[c.id,c.name])],o.actor,v=>change(()=>{
  const prev=o.actor;o.actor=v
  if(teamError(deck)){o.actor=prev;say('隊伍已經有這個人');return}
  o.name=[...book.people,...deck.custom].find(a=>a.id===v).name
 }))
 who.disabled=original
 if(!original)btn(form,'＋ 建立新人物',()=>{
  const name=prompt('新人物名稱')?.trim()
  if(!name)return
  if([...book.people,...deck.custom].some(p=>p.name===name))return say('請選擇已有的人物')
  change(()=>{const id=crypto.randomUUID();deck.custom.push({id,name});o.name=name;o.actor=id})
 })
 pick(form,'卡圖',Object.entries(assets).filter(([,x])=>x.label).map(([k,x])=>[k,x.label]),o.art,v=>change(()=>o.art=v))
 field(form,'人物簡介',o,'bio','long')
 const team=div(form,'block')
 el(team,'strong','隊伍 · '+[deck.hero,...deck.team].map(id=>deck.cards.find(c=>c.id===id).name).join('、'))
 const added=deck.team.includes(o.id)
 btn(team,o.actor==='hero'?'設為主角卡':added?'移出隊伍':'加入隊伍',()=>{
  const a=added?deck.team.filter(id=>id!==o.id):[...deck.team,o.id]
  if(o.actor!=='hero'&&teamError(deck,a))return say(teamError(deck,a))
  change(()=>o.actor==='hero'?deck.hero=o.id:deck.team=a)
 })
 const trio=div(form,'trio')
 for(const [k,t] of Object.entries(stats))field(trio,t,o,k,'number',k==='crit'?100:99999)
 for(const [key,label] of [['skills','技能'],['stories','劇情']]){
  el(form,'h2',label)
  o[key].forEach((x,i)=>{
   const box=div(form,'block'),r=div(box,'pair')
   if(key==='skills'){field(r,'技能名稱',x,'name');field(r,'攻擊倍率 %',x,'power','number',10000)}
   else{field(r,'篇名',x,'title');field(r,'需要幾顆心',x,'hearts','number',25)}
   field(box,'內容',x,'text','long')
   if(key==='stories'||o[key].length>1)btn(box,'移除',()=>change(()=>o[key].splice(i,1)))
  })
  btn(form,'＋ 新增'+label,()=>change(()=>o[key].push(key==='skills'?{name:'新技能',power:100,text:''}:{title:'新篇章',hearts:0,text:''})))
 }
}
function branch(s){
 const pair=div(form,'pair')
 field(pair,'節點名稱',s,'name')
 pick(pair,'出現回目',episodes().map((e,i)=>[i+1,'第 '+(i+1)+' 回 '+e.title]),s.episode,v=>change(()=>s.episode=+v))
 const a=div(form,'pair')
 pick(a,'出場人物',[['','自訂人物'],...people()],s.actor,v=>change(()=>s.actor=v))
 pick(a,'關聯隊友',people(),s.partner,v=>change(()=>s.partner=v))
 btn(form,s.enabled?'停用節點':'啟用節點',()=>change(()=>s.enabled=!s.enabled))
 const numbers=div(form,'trio')
 for(const [k,t] of [['trust','起始信任'],['opinion','起始觀感'],['roll','病倒判定值']])field(numbers,t,s,k,'number',100)
 el(form,'h2','編輯路線')
 routeTabs([s.take.label,s.leave.label])
 const key=way?'leave':'take',r=s[key]
 field(form,'選項文字',r,'label')
 const order=div(form,'pair')
 pick(order,'相遇順序',[['later','分支人物先'],['first','隊友先']],r.order,v=>change(()=>r.order=v))
 pick(order,'誰加入隊伍',[['none','都不加入'],['both','兩人都加入'],['partner','只有隊友'],['actor','只有分支人物']],r.join,v=>change(()=>r.join=v))
 field(form,'人物反應',r,'scene','long');field(form,'隊友回應',r,'chef','long')
 const effects=div(form,'trio')
 for(const [k,t] of [['trust','信任增減'],['opinion','觀感增減'],['risk','病倒機率 %']])field(effects,t,r,k,'number',100)
 const limits=div(form,'trio')
 field(limits,'最低信任',r,'minTrust','number',100);field(limits,'最低觀感',r,'minOpinion','number',100)
 pick(limits,'健康條件',[['any','不限'],['well','平安'],['sick','病倒']],r.health,v=>change(()=>r.health=v))
 const unlock=div(form,'pair')
 field(unlock,'解鎖功能',r,'feature');field(unlock,'好感增減',r,'bond','number',25)
 field(form,'達標後的故事',r,'bonus','long')
 field(form,'進入本節點需要的功能',s,'requires')
 for(const [k,t] of [['first','先遇隊友'],['later','先遇分支人物'],['sick','病倒時'],['safe','平安時']])field(form,t,s,k,'long')
}
function numbers(o){
 el(form,'p','下方可直接修改每一級需要的材料與數值。','hint')
 o.levels.forEach((lv,i)=>{
  const box=div(form,'block');el(box,'strong','第 '+(i+1)+' 級')
  const g=div(box,'pair')
  for(const k of fields[o.type])field(g,labels[k],lv,k,'number')
  ;(lv.materials||[]).forEach(m=>{field(g,'材料',m,'name');field(g,'數量',m,'qty','number')})
  btn(box,'＋ 材料',()=>change(()=>{(lv.materials??=[]).push({name:'新材料',qty:1})}))
 })
}
function artwork(o){
 field(form,'場景名稱',o,'name')
 pick(form,'背景',backgrounds.map(k=>[k,assets[k].name]),o.bg,v=>change(()=>o.bg=v))
 pick(form,'人物立繪',portraits.map(k=>[k,k?assets[k].name:'無人物']),o.actor,v=>change(()=>o.actor=v))
 el(form,'h2','套用到章節')
 const sel=pick(form,'選擇回目',episodes().map((e,i)=>[i,'第 '+(i+1)+' 回 '+e.title]),0,()=>{})
 btn(form,'套用場景',()=>change(()=>episodes()[+sel.value].sceneId=o.id),'primary')
 episodes().forEach((e,i)=>{if(e.sceneId===o.id)btn(form,'第 '+(i+1)+' 回 · '+e.title,()=>go(0,i))})
 const gallery=div(form,'pair')
 backgrounds.forEach(k=>{
  const b=btn(gallery,assets[k].name,()=>change(()=>o.bg=k),'swatch')
  b.style.backgroundImage='linear-gradient(transparent,#0b1525bd),url("'+url(k)+'")'
 })
}
function draw(){
 const a=rows(),o=a[pos]
 $('nav').replaceChildren()
 modes.forEach((t,i)=>icon(btn($('nav'),t,()=>go(i),mode===i?'on':''),i))
 const catalog=$('#catalog')
 catalog.replaceChildren()
 const search=el(catalog,'input');search.type='search';search.value=query;search.placeholder='搜尋'+modes[mode];search.setAttribute('aria-label',search.placeholder)
 search.oninput=()=>{query=search.value;list()}
 div(catalog).id='entries';list()
 const head=$('#heading');head.replaceChildren()
 el(head,'small',modes[mode]+'　 /　'+(pos+1)+' / '+a.length)
 el(head,'h1',title(o,pos))
 const bar=$('#commands');bar.replaceChildren()
 const noun=['回目','卡片','節點','等級','場景'][mode]
 btn(bar,'＋ 新增'+noun,()=>{query='';create()})
 btn(bar,mode===3?'複製最高級':'複製',()=>{query='';create(true)})
 btn(bar,mode===0?'刪除內容':mode===1&&initialDeck(seed).cards.some(c=>c.id===o.id)?'重設此卡':mode===3?'刪除最高級':'刪除',remove,'danger')
 btn(bar,'看預覽 ↓',()=>$('#right').scrollIntoView({block:'start'})).id='previewLink'
 form.replaceChildren()
 ;[story,cards,branch,numbers,artwork][mode](o)
 paint()
}
function graph(o){
 const choose=n=>go(2,nodes.indexOf(n))
 const parent=nodes.filter(n=>[n.take,n.leave].some(r=>r.next===o.id))
 parent.forEach(n=>{btn(view,'來自 '+n.name,()=>choose(n),'node');el(view,'span','↓','arrow')})
 el(view,'strong',o.name+'　·　第 '+o.episode+' 回'+(o.enabled?'':'（停用）'),'node focus')
 const fork=div(view,'fork')
 for(const [i,k] of ['take','leave'].entries()){
  const r=o[k],col=div(fork),next=nodes.find(n=>n.id===r.next)
  el(col,'span',i?'↘':'↙','arrow')
  const b=btn(col,r.label,()=>{way=i;draw()},'node'+(way===i?' on':''))
  const a=resolveBranch(o,k,book.people)
  el(b,'small',a.sick?'病倒':'平安')
  el(b,'small','信任 '+a.trust+' · 觀感 '+a.opinion)
  el(b,'small',a.unlocked?a.feature||'達標':'未達標')
  if(a.joined.length)el(b,'small',a.joined.join(' → '))
  el(col,'span','↓','arrow')
  if(next)btn(col,next.name+' · '+next.episode+' 回',()=>choose(next),'node focus')
  btn(col,next?'更改連線':'＋ 連接節點',()=>{pending=pending===k?'':k;paint()},'linkTarget')
 }
 if(pending){
  const box=div(view,'block')
  el(box,'strong','「'+o[pending].label+'」接到哪裡？')
  for(const n of nodes.filter(n=>n.episode>o.episode))btn(box,n.name+' · '+n.episode+' 回',()=>change(()=>{connect(nodes,o,pending,n.id);pending=''}))
  btn(box,'＋ 建立下一個節點',()=>{
   const i=episodes().findIndex((e,j)=>j+1>o.episode&&!nodes.some(n=>n.episode===j+1))
   if(i<0)return say('後面沒有空白節點位置')
   const name=prompt('新節點名稱，例如弟弟')?.trim()
   if(!name)return
   change(()=>{
    const n=newBranch(crypto.randomUUID(),i+1);n.name=name
    connect([...nodes,n],o,pending,n.id);nodes.push(n);pending=''
   })
  })
  if(o[pending].next)btn(box,'解除連線',()=>change(()=>{connect(nodes,o,pending,'');pending=''}),'danger')
  btn(box,'取消',()=>{pending='';paint()})
 }
 el(view,'p','選路線可編輯內容。點箭頭下方的按鈕，可接到後面的回目。','hint')
 const result=resolveBranch(o,way?'leave':'take',book.people)
 const lines=div(view,'block')
 for(const step of result.steps){el(lines,'h3',step.title);el(lines,'p',step.text)}
}
function url(k){
 const path=assets[k]?.url
 return offline?.images[path]||'https://www.spawn.co/'+path
}
function paint(){
 view.replaceChildren()
 const o=rows()[pos];$('#heading h1').textContent=title(o,pos)
 $('#previewHeading').textContent=mode===2?'分支路線圖':mode===3?'等級變化':'即時預覽'
 if(mode===2)return graph(o)
 if(mode===3){
  const col=fields[o.type][0],max=Math.max(1,...o.levels.map(l=>l[col]||0))
  el(view,'h2',o.name+' · '+labels[col])
  o.levels.forEach((lv,i)=>{
   const line=div(view,'block');el(line,'strong','Lv.'+(i+1)+'　'+lv[col]);div(line,'meter').style.width=100*lv[col]/max+'%'
   el(line,'small',fields[o.type].slice(1).map(k=>labels[k]+' '+lv[k]).join(' · '))
  });return
 }
 const screen=div(view,'screen')
 const setting=mode===4?o:mode===1?{bg:'campNight',actor:o.art}:scene(book,pos)
 screen.style.backgroundImage='url("'+url(setting.bg)+'")'
 if(setting.actor){
  const pic=div(screen,'portrait')
  pic.style.backgroundImage='url("'+url(setting.actor)+'")'
  if(setting.actor==='dog')pic.style.inset='14% 9% 44%'
  if(setting.actor.startsWith('hero-')&&setting.actor.endsWith('normal')){pic.style.backgroundSize='400% 400%';pic.style.backgroundPosition='0 100%'}
 }
 el(screen,'span',mode===0?'第 '+(pos+1)+' 回　'+o.place:mode===1?'人物手帳':'場景試看')
 const dialog=div(screen,'dialogue')
 el(dialog,'strong',mode===0?o.title||'待撰寫':mode===1?o.name+' · '+o.title:o.name)
 if(mode===0){
  el(dialog,'p',o.event)
  const picked=o.choices[way-1]
  if(picked){
   el(dialog,'p',picked.result||picked.label)
   o.reactions.filter(r=>!r.branch||r.branch===way).forEach(r=>el(dialog,'p',r.text))
   btn(dialog,'重新選擇',()=>{way=0;paint()})
  }else{
   el(dialog,'p',o.dilemma)
   o.choices.forEach((c,i)=>{if(c.label)btn(dialog,c.label,()=>{way=i+1;paint()})})
  }
 }
 if(mode===1){
  el(dialog,'p',Object.entries(stats).map(([k,t])=>t+' '+o[k]).join('　'))
  el(dialog,'p',o.bio)
  o.skills.forEach(s=>el(dialog,'p',s.name+' · '+s.power+'%　'+s.text))
  o.stories.forEach(s=>el(dialog,'p','♥ '+s.hearts+' '+s.title+'　'+s.text))
  const h=el(el(view,'label','試玩好感 ♥'),'input');h.type='number';h.value=hearts;h.min=0;h.max=25;h.oninput=()=>hearts=h.valueAsNumber
 }
 const row=div(view,'row')
 btn(row,'‹ 上一個',()=>go(mode,(pos+rows().length-1)%rows().length))
 btn(row,'下一個 ›',()=>go(mode,(pos+1)%rows().length))
}
const localKey='twilight.preview.v2'
async function api(path,body){
 const res=await fetch(path,body?{method:'PUT',headers:{'Content-Type':'application/json','X-Author-Token':$('meta[name=author-token]').content},body:JSON.stringify(body)}:{cache:'no-store'})
 const result=await res.json()
 if(!res.ok)throw Error(result.error||'讀取失敗')
 return result
}
async function save(){
 validateBook(book,seed)
 const snapshot=copy(book)
 if(offline)localStorage.setItem(localKey,JSON.stringify(snapshot))
 else rev=(await api('/api/book',{revision:rev,book:snapshot})).revision
 saved=snapshot;dirty=JSON.stringify(book)!==JSON.stringify(saved)
 say(dirty?'還有新變更':offline?'已存到此瀏覽器':'已儲存')
}
function task(fn){
 return async()=>{if(busy)return;busy=true;$('#more').open=false
  try{await fn()}catch(e){popup('請檢查');el(modal,'p',e.message);say('操作未完成')}finally{busy=false}}
}
async function test(){
 validateBook(book,seed)
 if(offline){
  popup('本機預覽')
  el(modal,'p','下載版可直接試讀右側畫面。要送到 Spawn 私人試玩，請在連線版工作室操作。')
  return
 }
 say('正在準備試玩…')
 const o=rows()[pos]
 let result
 if(mode===1||mode===2){
  const preset=mode===1?{card:o.id,hearts}:{nodeId:o.id,route:way?'leave':'take'}
  result=await api('/api/book/test',{action:'debug',revision:rev,draft:book,preset})
 }else{
  if(dirty)await save()
  if(dirty)throw Error('內容已改動，請再試一次')
  if(mode===0||mode===4){
   const trial=copy(book)
   if(mode===4){trial.scenes=art;trial.chapters[0].episodes[0].sceneId=o.id}
   const preset={episode:mode===4?1:pos+1,actor:0,level:1,grade:4,rank:1,hearts:0,curve:[]}
   const t=copy(book.tracks[4]);while(t.levels.length<10)addLevel(t)
   preset.curve=t.levels.slice(0,10)
   result=await api('/api/book/test',{action:'debug',revision:rev,draft:trial,preset})
  }else result=await api('/api/book/test',{action:'test',revision:rev})
 }
 say('試玩已就緒');popup('私人試玩')
 const a=el(modal,'a','開啟遊戲 ↗','primary');a.href=result.url;a.target='_blank';a.rel='noopener'
}
async function review(){
 validateBook(book,seed)
 if(offline){
  popup('發布前清單 · 本機檢查')
  for(const key of new Set([...Object.keys(book),...Object.keys(seed)]))if(JSON.stringify(book[key])!==JSON.stringify(seed[key]))el(modal,'p',({chapters:'劇情章節',deck:'角色卡面',branches:'分支節點',tracks:'數值',scenes:'美術'})[key]||key)
  el(modal,'p','本機格式檢查通過，完整清單請在連線版查看。正式發布未啟用。');return
 }
 if(dirty)throw Error('請先儲存，再查看發布前清單。')
 const r=await api('/api/book/test',{action:'review',revision:rev})
 popup('發布前清單')
 for(const [t,list] of Object.entries({...r.list,相容提醒:r.warnings})){
  const d=el(modal,'details');el(d,'summary',t+' · '+list.length)
  list.forEach(l=>el(d,'p',l))
 }
 el(modal,'p','正式發布未啟用。')
}
async function start(){
 const data=offline||await Promise.all(['/api/book','/studio/registry/book.json','/studio/registry/images.json','/studio/registry/card-art.json'].map(path=>api(path)))
 const [state,template,images,catalog]=offline?[{book:readLocal()||data.seed},data.seed,data.art,data.cards]:data
 seed=template;saved=copy(state.book);rev=state.revision
 assets=Object.fromEntries(images.map(x=>[x.spawnId?.slice(4),x]))
 for(const r of catalog.slots)for(const kind of ['normal','special']){
  const sex=r.g?'male':'female'
  assets[[r.id,sex,kind].join('-')]={url:r[kind],label:r.name+' · '+(r.g?'男':'女')+' · '+(kind==='normal'?'常服':r.coat)}
 }
 init(state.book)
 if(location.hash.startsWith('#card=')){mode=1;pos=Math.max(0,deck.cards.findIndex(c=>c.id===location.hash.slice(6)))}
 if(offline)document.querySelectorAll('.online').forEach(n=>n.remove())
 ;['save','test','undo'].forEach((k,i)=>icon($('#'+k),5+i))
 $('#save').onclick=task(save);$('#test').onclick=task(test);$('#review').onclick=task(review)
 $('#undo').onclick=()=>{
  const prev=undo.pop()
  if(!prev)return say('沒有可還原的操作')
  init(prev.book);go(prev.mode,prev.pos);dirty=JSON.stringify(book)!==JSON.stringify(saved);say(dirty?'已還原一步，尚未儲存':'已回到儲存時的內容')
 }
 $('#import').onclick=()=>{$('#more').open=false;$('#file').click()}
 $('#file').onchange=task(async()=>{
  const f=$('#file').files[0];$('#file').value=''
  if(!f)return
  if(f.size>8000000)throw Error('檔案超過 8 MB')
  const b=validateBook(JSON.parse(await f.text()),seed)
  if(confirm('用匯入檔取代畫面內容？可按還原回到上一步。')){before();init(b);go(0);mark()}
 })
 $('#export').onclick=task(()=>{
  validateBook(book,seed)
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(book,null,2)],{type:'application/json'}));a.download='暮光小鎮.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
 })
 $('#hamburger').onclick=()=>document.body.classList.toggle('open')
 document.addEventListener('click',e=>{
  if(!e.target.closest('#more'))$('#more').open=false
  if(!e.target.closest('aside,#hamburger'))document.body.classList.remove('open')
 })
 window.onbeforeunload=e=>{if(dirty){e.preventDefault();e.returnValue=''}}
 draw();say(offline?'本機預覽':state.savedAt?'已儲存':'可開始編輯')
}
start().catch(e=>say(e.message))
