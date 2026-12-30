import {scene as pageScene} from './desk-model.js'
import {cardTrial} from './card-game.js'
import {branchList,resolveBranch,completed} from './sister-model.js'
let route=null,stage=0,activeId=null
const decisions=new Map()
// Injected only in the detached Spawn preview. Never write to own.story.
import {progress as inspectLevel,advance as promote} from './growth.js'
import {learn} from './skills.js'
import {refit} from './fleet.js'
import {decode} from './cores.js'
import {ART} from './art.js'
let started=false,menu=false,tab=0,row=0,path=0,male=false,pageNo=0
const hearts={},levels={},stock={}
export function testBook(book,el,fs,listen,refresh,background){
 const boot=book.trialPreset
 if(boot?.card)return cardTrial(boot,el,fs,listen,refresh,background)
 if(!started&&boot){
  started=true;route=boot.route||null
  row=boot.episode-1
  hearts[boot.actor]=boot.hearts
  levels[0]=boot.level
  levels[boot.grade]=boot.rank
 }
 const tabs=['章節','改命','情報','人物','夜話','升等']
 function box(x,y,w,h,text,fn,active=false){
  const style='display:flex;align-items:center;justify-content:center;text-align:center;font:600 '+fs(.9)+' serif;z-index:750;text-shadow:0 1px 4px #100e18;color:'+(active?'#ffd997':'#fff5df')
  const q=el(x,y,w,h,style,text,!!fn)
  if(fn)listen(q,()=>{if(!text.startsWith('翻頁'))pageNo=0;fn();refresh()})
 }
 const setting=tab===0?pageScene(book,row):{}
 background([setting.bg,'alley','campNoon','camp','campNight','camp'][tab])
 const nodes=branchList(book)
 const {effects,flags}=completed(nodes,decisions,book.people)
 const branch=tab===0&&nodes.find(n=>n.enabled&&n.episode===row+1)
 if(branch&&activeId!==branch.id){
  if(activeId!==null)route=null
  stage=0;activeId=branch.id
 }
 const locked=branch&&branch.requires.trim()&&!flags.has(branch.requires.trim())
 const run=branch&&!locked&&route?resolveBranch(branch,route,book.people):null
 const affection=i=>Math.max(0,Math.min(25,(hearts[i]||0)+[...effects.values()].filter(e=>e.partner===book.people[i].id).reduce((n,e)=>n+e.bond,0)))
 const actor=run?run.steps[stage].actor:branch?branch.actor:tab===0?setting.actor:tab===1?book.timeline[row].actor:tab===3||tab===4?book.people[row].id:''
 if(actor&&typeof ART[actor]==='string'){
  const dog=actor==='dog'
  el(.04,dog?.24:.09,.92,dog?.36:.64,'background:url('+ART[actor]+') center bottom/contain no-repeat;z-index:690')
 }
 el(0,0,1,1,'background:linear-gradient(180deg,rgba(16,14,28,.75),transparent 17%,transparent 36%,rgba(12,13,24,.91) 65%,#10111c 100%);z-index:700')
 if(menu){
  el(0,0,1,.225,'background:rgba(15,17,29,.92);z-index:720')
  tabs.forEach((t,i)=>box(.03+i*.157,.12,.155,.07,t,()=>{tab=i;path=0;menu=false
   row=!boot?0:i===0?boot.episode-1:i===3||i===4?boot.actor:i===5?boot.grade:0
   if(boot&&i===4)path=Math.max(0,book.people[row].segments.filter(s=>s.hearts<=affection(row)).length-1)},tab===i))
 }
 box(.69,.028,.28,.067,menu?'收起  ×':'手帳  ☰',()=>menu=!menu,true)
 const episodes=book.chapters.flatMap(c=>c.episodes.map(e=>({...e,chapter:c.title})))
 const rows=[episodes,book.timeline,book.clues,book.people,book.people,book.tracks][tab]
 const r=rows[row],name=id=>book.people.find(p=>p.id===id)?.name||id
 let title=r.title||r.name||'待撰寫',body='',action='',act,other='',alt
 if(branch){
  if(locked){
   title=branch.name;body='尚未解鎖 · '+branch.requires
  }else if(!run){
   title=branch.name
   body=[r.event,r.dilemma].join('\n')
   other=branch.take.label;alt=()=>{route='take';stage=0}
   action=branch.leave.label;act=()=>{route='leave';stage=0}
  }else{
   const step=run.steps[stage],last=stage===run.steps.length-1
   title=step.title;body=step.text
   if(last)body+='\n信任 '+run.trust+'　觀感 '+run.opinion+'　'+(run.sick?'病倒':'平安')
   if(last){
    decisions.set(branch.id,route)
    if(run.joined.length)body+='\n加入 · '+run.joined.join(' → ')
    if(!run.unlocked)body+='\n未達解鎖條件'
    if(run.feature)body+='\n解鎖 · '+run.feature
    if(run.bond)body+='\n好感 '+(run.bond>0?'+':'')+run.bond
   }
   other='重新選擇';alt=()=>{
    decisions.delete(branch.id)
    const valid=completed(nodes,decisions,book.people).effects
    for(const id of decisions.keys())if(!valid.has(id))decisions.delete(id)
    stage=0;route=null
   }
   const next=last&&nodes.find(n=>n.enabled&&n.id===branch[route].next)
   action=next?'前往第 '+next.episode+' 回 ›':last?'再讀一次':'繼續 ›'
   act=()=>{if(next){row=next.episode-1;path=0;route=null}stage=last?0:stage+1}
  }
 }else if(tab===0){
  const c=r.choices[path]
  if(!r.title)title='第 '+(row+1)+' 回 · 待撰寫'
  body=[r.event||'這一頁還留著空白。',r.dilemma,c?.label,c?.result,...r.reactions.filter(a=>a.branch===path+1||!a.branch).map(a=>name(a.actor)+' · '+a.text),...r.variants.map(v=>v[male?'male':'female'])].filter(Boolean).join('\n')
  if(c?.label){action='選擇 '+(path+1)+'  ›';act=()=>path=(path+1)%r.choices.length}
  if(r.variants.length)other=male?'男版 ⇄':'女版 ⇄';alt=()=>male=!male
 }else if(tab===1){
  body='第 '+r.day+' 日   '+r.time+'   '+r.place+'\n'+r.scene+'\n前世 · '+r.past+'\n'+(path?'改寫 · '+r.routes[path-1].label+'\n'+r.routes[path-1].text:r.late)
  action=path?'切換結局 ›':'改命 ›';act=()=>path=(path+1)%(r.routes.length+1)
 }else if(tab===2)body=[r.when,r.risk,r.loot,r.hint].join('\n')
 else if(tab===3||tab===4){
  const h=affection(row),s=r.segments[path]
  title+='    ♥ '+h
  body=tab===3?[r.place,r.bio,r.past,r.future,...book.people.flatMap((p,i)=>p.segments.filter(x=>x.hearts<=(hearts[i]||0)&&x.family.some(f=>f.actor===r.id)).map(x=>'家人 · '+p.name))].join('\n'):
   '夜話 '+(path+1)+' / '+r.segments.length+'  ♥ '+s.hearts+'\n'+(h<s.hearts?'尚未解鎖':(s.title||'待撰寫')+'\n'+s.text+'\n'+s.family.map(f=>'家人解鎖 · '+(f.name||name(f.actor))+' '+f.note).join('\n'))
  if(tab===3){
   const companions=[...effects.values()].filter(e=>e.partner===r.id).flatMap(e=>e.joined)
   if(companions.length)body+='\n同行 · '+[...new Set(companions)].join('、')
  }
  action='好感 +1';act=()=>hearts[row]=(hearts[row]||0)+1
  other=tab===4?'下一段 ›':'重置好感';alt=()=>{if(tab===4)path=(path+1)%r.segments.length;else hearts[row]=0}
 }else{
  const lv=levels[row]||1,next=r.levels[lv],now=r.levels[lv-1]
  const labels={xp:'經驗',parts:'零件',ink:'技頁',wood:'木材',cores:'核心',hearts:'好感',points:'車隊點數',main:'主詞條',extra:'副詞條'}
  const stats=x=>Object.keys(labels).filter(k=>x[k]!=null).map(k=>labels[k]+' '+x[k]).join('　')
  title+='   Lv.'+lv+' / '+r.levels.length
  const costs=next?[...['xp','parts','ink','wood','cores','hearts'].filter(k=>next[k]).map(k=>[labels[k],next[k]]),...(next.materials||[]).map(m=>[m.name,m.qty])]:[]
  const bag=stock[row]||(stock[row]=new Map()),amount=k=>bag.get(k)||0
  const need=new Map()
  for(const [k,n] of costs)need.set(k,(need.get(k)||0)+n)
  const ready=[...need].every(([k,n])=>amount(k)>=n)
  body='目前  ·  '+stats(now)+'\n'+(next?'下一級  ·  '+stats(next)+'\n'+[...need].map(([k,n])=>k+'   '+amount(k)+' / '+n).join('\n'):'已達等級上限')
  if(!row){
   const who=book.people[boot?.actor??0],g=book.growth.find(g=>g.actor===who.id)
   if(g)body+='\n'+who.name+'累計加成 · Lv.'+lv+'\n生命 +'+g.hp*(lv-1)+'  攻擊 +'+g.attack*(lv-1)+'\n防禦 +'+g.defense*(lv-1)+'  速度 +'+g.speed*(lv-1)
  }
  if(next){
   other='補足素材';alt=()=>need.forEach((n,k)=>bag.set(k,n))
   action=ready?'升級 ↑':'素材不足';act=()=>{
    if(!ready)return
    if(!row){
     const state={cards:[lv],experience:[next.xp],upg:[0,0,next.parts]}
     if(!inspectLevel(state,0).ready||!promote(state,0,lv))return
     levels[row]=state.cards[0]
    }else if(r.type==='skill'){
     const st={cards:[1],technique:[lv,lv,lv],skillInk:next.ink,bond:[next.hearts*10]}
     if(!learn(st,0,row-1,lv))return
     levels[row]=st.technique[row-1]
    }else if(r.type==='rv'){
     const st={cards:[1],rvKind:[1],rvLevel:[lv],items:[next.wood],upg:[0,0,next.parts],skillInk:next.ink}
     if(!refit(st,0,1))return
     levels[row]=st.rvLevel[0]
    }else levels[row]=decode(1,1+25*(row-4),lv+1).lv
    need.forEach((n,k)=>{if(k!=='好感')bag.set(k,amount(k)-n)})
   }
  }
 }
 const caption=tab===0?'第 '+(row+1)+' 回'+(r.place?'   ·   '+r.place:''):tabs[tab]+'   /   '+(row+1)+ ' · '+rows.length
 el(.07,.048,.60,.05,'font:600 '+fs(.82)+' serif;color:#ffe0ab;text-shadow:0 1px 4px #111;z-index:741',caption)
 const lines=body.split('\n').flatMap(t=>t.match(/.{1,18}/gu)||[''])
 const pages=Math.ceil(lines.length/5)
 const top=.8-Math.min(5,lines.length)*.042
 el(.078,top-.087,.86,.06,'font:700 '+fs(1.25)+' serif;color:#ffdf9f;text-shadow:0 2px 5px #110f1c;z-index:740',title)
 el(.08,top-.024,.105,.002,'background:#cfa86d;z-index:741')
 el(.08,top,.84,.221,'white-space:pre-wrap;color:#fff6e8;text-shadow:0 2px 4px #12111b;z-index:740;font:500 '+fs(.98)+' serif;line-height:1.58',lines.slice(pageNo*5,pageNo*5+5).join('\n'))
 if(pages>1)box(.61,top-.099,.34,.067,'翻頁 '+(pageNo+1)+' / '+pages,()=>{pageNo=(pageNo+1)%pages},true)
 el(.07,.831,.86,.0015,'background:rgba(255,225,177,.35);z-index:741')
 if(other)box(.045,.845,.42,.062,other,alt)
 if(action)box(.52,.845,.42,.062,action,act,true)
 function move(d){row=(row+d+rows.length)%rows.length;path=0}
 box(.04,.912,.28,.061,tab===0?'‹ 上一回':'‹ 上一筆',()=>move(-1))
 box(.33,.912,.34,.061,(row+1)+'  ·  '+rows.length,null,true)
 box(.68,.912,.28,.061,tab===0?'下一回 ›':'下一筆 ›',()=>move(1))
}
