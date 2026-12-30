import {branchList,newBranch,resolveBranch,validateBranches} from './sister-model.js'
const el=(parent,tag,text='',cls='')=>{
 const n=document.createElement(tag);n.textContent=text;n.className=cls;parent.append(n);return n
}
function button(parent,text,fn){
 const b=el(parent,'button',text);b.onclick=fn;return b
}
function select(parent,options,value,onchange){
 const input=el(parent,'select')
 for(const [id,title] of options)input.add(new Option(title,id))
 input.value=value;input.onchange=()=>onchange(input.value)
 return input
}
export function branchButtons(host,sync,book,only){
 const nodes=only?[only]:branchList(book)
 const bar=el(host,'div','','sister-tests'),status=el(host,'div')
 status.setAttribute('role','status')
 let current=nodes[0]
 if(!only)select(bar,nodes.map(s=>[s.id,s.name+' · 第 '+s.episode+' 回']),current.id,id=>{
  current=nodes.find(s=>s.id===id);draw()
 }).setAttribute('aria-label','偵錯節點')
 const actions=el(bar,'div','','actions')
 function draw(){
  actions.replaceChildren()
  for(const route of ['take','leave']){
   button(actions,'試玩 '+current[route].label+' ↗',async()=>{
    const label=current.name+' · '+current[route].label
    status.textContent='正在編譯私人試玩…'
    try{
     const url=await sync({route,nodeId:current.id})
     const a=document.createElement('a')
     a.href=url;a.target='_blank';a.rel='noopener';a.textContent='開啟 '+label+' ↗'
     status.replaceChildren(a)
    }catch(e){status.textContent=e.message}
   })
  }
 }
 draw()
}
export function branchEditor(root,book,mark,sync){
 const nodes=branchList(book)
 let s=nodes[0]
 const persist=()=>{book.branches=nodes;delete book.sister;mark()}
 const partnerName=()=>book.people.find(p=>p.id===s.partner)?.name||'隊友'
 function draw(){
  root.replaceChildren()
  const bar=el(root,'div','','actions branchbar')
  const picker=select(bar,nodes.map(n=>[n.id,n.name+' · 第 '+n.episode+' 回']),s.id,id=>{s=nodes.find(n=>n.id===id);draw()})
  picker.setAttribute('aria-label','選擇節點')
  function add(copy){
   const episode=Array.from({length:32},(_,i)=>i+1).find(i=>!nodes.some(n=>n.episode===i))
   const id=crypto.randomUUID()
   s=copy?{...structuredClone(s),id,episode:episode||1,name:s.name.slice(0,12)+' 副本',requires:''}:newBranch(id,episode||1)
   s.enabled=!!episode
   nodes.push(s);persist();draw()
  }
  button(bar,'＋ 新增節點',()=>add(false))
  button(bar,'複製此節點',()=>add(true))
  button(bar,s.enabled?'停用節點':'啟用節點',()=>{s.enabled=!s.enabled;persist();draw()})
  const error=el(root,'div','','branch-error')
  const desk=el(root,'div','','desk sisters')
  const base=el(desk,'section')
  el(base,'small','01　／　角色與起始條件')
  const heading=el(base,'h2')
  const routes=[]
  function update(){
   heading.textContent=s.name+' · 第 '+s.episode+' 回'
   picker.selectedOptions[0].textContent=heading.textContent
   try{validateBranches(nodes,book.people);error.textContent=''}
   catch(e){error.textContent=e.message}
   for(const [k,out,title] of routes){
    title.textContent=s[k].label
    const r=resolveBranch(s,k,book.people)
    out.textContent='加入　'+(r.joined.join(' → ')||'無')+'\n信任 '+r.trust+'　觀感 '+r.opinion+'　'+(r.sick?'病倒':'平安')+'\n'+
     (r.unlocked?['達標',r.feature,r.bond?'好感 '+(r.bond>0?'+':'')+r.bond:'',r.steps.length>4?'追加劇情':''].filter(Boolean).join(' · '):'未達標 · 功能與好感不變')
   }
  }
  function field(parent,obj,key,label,kind='text',min=0,max=100){
   const l=el(parent,'label',label)
   const input=Array.isArray(kind)?select(l,kind,obj[key],v=>{
    obj[key]=key==='episode'?Number(v):v
    if(key==='actor'&&v)s.name=book.people.find(p=>p.id===v).name
    persist();draw()
   }):el(l,kind==='long'?'textarea':'input')
   input.dataset.key=key
   if(Array.isArray(kind))return
   if(kind==='number'){input.type=kind;input.min=min;input.max=max}
   else{input.maxLength=kind==='long'?500:key==='name'?16:key==='label'?10:30;if(kind==='long')input.rows=2}
   input.value=obj[key]
   input.oninput=()=>{obj[key]=kind==='number'?input.valueAsNumber:input.value;persist();update()}
   if(key==='label')input.onchange=()=>launch()
  }
  const pair=parent=>el(parent,'div','','duo')
  const actors=book.people.map(p=>[p.id,p.name])
  const people=pair(base)
  field(people,s,'actor','分支角色',[['','自訂角色'],...actors])
  field(people,s,'name','稱呼或新角色名')
  const link=pair(base)
  field(link,s,'partner','關聯隊友',actors)
  field(link,s,'episode','觸發回目',book.chapters.flatMap((ch,i)=>ch.episodes.map((e,j)=>[i*8+j+1,'第 '+(i*8+j+1)+' 回 '+e.title])))
  field(base,s,'requires','前置功能名稱（留空即可直接進入）')
  const state=el(base,'div','','metrics')
  field(state,s,'trust','起始信任','number')
  field(state,s,'opinion','起始觀感','number',-100)
  field(state,s,'roll','病倒判定','number',1)
  for(const [k,t] of [['first','先遇隊友 · 開場'],['later','先遇分支角色 · 開場'],['safe','平安時'],['sick','病倒時']])field(base,s,k,t,'long')
  for(const [k,i] of [['take',2],['leave',3]]){
   const panel=el(desk,'section'),r=s[k]
   panel.id=k
   el(panel,'small','0'+i+'　／　路線 '+(i-1))
   const title=el(panel,'h2')
   field(panel,r,'label','選項名稱')
   const join=pair(panel)
   field(join,r,'order','相遇及加入順序',[['first','隊友優先'],['later','分支角色優先']])
   field(join,r,'join','加入名單',[['none','不加入'],['both','兩人都加入'],['actor','只有分支角色'],['partner','只有隊友']])
   field(panel,r,'scene','分支角色反應','long')
   field(panel,r,'chef',partnerName()+'的回應','long')
   const values=el(panel,'div','','metrics')
   field(values,r,'trust','信任增減','number',-100)
   field(values,r,'risk','病倒 %','number')
   field(values,r,'opinion','觀感增減','number',-100)
   el(panel,'h3','解鎖條件與影響')
   const limits=el(panel,'div','','metrics')
   field(limits,r,'minTrust','最低信任','number')
   field(limits,r,'minOpinion','最低觀感','number',-100)
   field(limits,r,'health','健康條件',[['any','不限'],['well','平安'],['sick','病倒']])
   const effects=pair(panel)
   field(effects,r,'feature','解鎖功能名稱')
   field(effects,r,'bond','隊友好感增減','number',-25,25)
   field(panel,r,'bonus','達標後追加劇情（選填）','long')
   routes.push([k,el(panel,'output'),title])
  }
  const foot=el(root,'div','','sister-foot')
  el(foot,'div','病倒機率 ≥ 判定值即病倒。填入相同功能名稱可連動後續回目。試玩按鈕直接進入本節點。','hint')
  const target=el(foot,'div')
  function launch(){target.replaceChildren();branchButtons(target,sync,book,s)}
  launch();update()
 }
 draw()
}
