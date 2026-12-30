import {sisterTemplate,sisterResult,validateSister} from './sister-model.js'

export function sisterButtons(host,sync){
 const line=document.createElement('div')
 line.className='sister-tests'
 const status=document.createElement('div')
 status.setAttribute('role','status')
 for(const [route,label] of [['take','帶走'],['leave','放生']]){
  const btn=document.createElement('button')
  btn.textContent='妹妹 · '+label+' ↗'
  btn.onclick=async()=>{
   line.querySelectorAll('button').forEach(b=>b.disabled=true)
   status.textContent='正在編譯私人試玩…'
   try{
    const url=await sync({route})
    const a=document.createElement('a')
    a.href=url;a.target='_blank';a.rel='noopener';a.textContent='開啟「'+label+'」私人試玩 ↗'
    status.replaceChildren(a)
   }catch(e){status.textContent=e.message}
   finally{line.querySelectorAll('button').forEach(b=>b.disabled=false)}
  }
  line.append(btn)
 }
 host.append(line,status)
}

export function sisterEditor(root,book,mark,sync){
 const s=book.sister??sisterTemplate()
 const enabled=()=>book.sister&&s.enabled!==false
 root.innerHTML=`<div class="desk sisters"><section><small>第六回　／　她的背包</small><h2>松林巷口</h2>
 <p class="hint">兩條路線共用起始值。更改或採用後，儲存草稿即可保留。原章節選項仍保留。</p>
 <div class="duo" id="startValues"></div><div id="commonText"></div>
 <button id="enableSister"></button></section>
 <section id="take"><small>路線 01　／　同行</small><h2>帶走妹妹</h2></section>
 <section id="leave"><small>路線 02　／　分開</small><h2>讓她離開</h2></section></div>
 <div class="sister-foot"><div>病倒機率達到或超過判定值時觸發。信任範圍 0 至 100，廚師觀感 −100 至 100。</div><div id="sisterLaunch"></div></div>`
 const $=id=>root.querySelector('#'+id)
 const toggle=$('enableSister')
 function refresh(){
  toggle.textContent=enabled()?'停用分支，回到原章節選項':'採用這組分支'
  for(const k of ['take','leave']){
   const result=sisterResult(s,k)
   const panel=$(k).querySelector('output')
   panel.textContent=(s[k].order==='first'?'廚師 → 妹妹':'妹妹 → 廚師')+'　·　'+(result.sick?'病倒':'平安')+'\n信任 '+result.trust+'　／　廚師觀感 '+result.opinion
   try{validateSister(s)}catch(e){panel.textContent=e.message}
  }
 }
 toggle.onclick=()=>{
  s.enabled=!enabled()
  book.sister=s
  mark();refresh()
 }
 function field(host,o,k,title,type='text',min=0){
  const label=document.createElement('label')
  label.textContent=title
  const el=document.createElement(type==='order'?'select':type==='long'?'textarea':'input')
  if(type==='order'){
   el.add(new Option('先遇廚師，再遇妹妹','first'))
   el.add(new Option('先遇妹妹，再遇廚師','later'))
  }else if(type==='long'){el.rows=2;el.maxLength=500}
  else if(type==='number'){el.type=type;el.min=min;el.max=100}
  else el.maxLength=10
  el.value=o[k];el.dataset.key=k
  el.oninput=()=>{
   o[k]=type==='number'?el.valueAsNumber:el.value
   book.sister=s;mark();refresh()
  }
  label.append(el);host.append(label)
 }
 field($('startValues'),s,'trust','起始信任','number')
 field($('startValues'),s,'opinion','起始觀感','number',-100)
 field($('commonText'),s,'roll','病倒判定值（1–100）','number',1)
 for(const [k,title] of [['first','先遇廚師 · 開場'],['later','先遇妹妹 · 開場'],['sick','病倒時'],['safe','平安時']])field($('commonText'),s,k,title,'long')
 for(const k of ['take','leave']){
  const panel=$(k),r=s[k]
  field(panel,r,'label','選項名稱')
  field(panel,r,'order','相遇順序','order')
  field(panel,r,'scene','妹妹的反應','long')
  field(panel,r,'chef','廚師的回應','long')
  const grid=document.createElement('div')
  grid.className='metrics';panel.append(grid)
  field(grid,r,'trust','信任增減','number',-100)
  field(grid,r,'risk','病倒 %','number')
  field(grid,r,'opinion','觀感增減','number',-100)
  panel.append(document.createElement('output'))
 }
 sisterButtons($('sisterLaunch'),sync)
 refresh()
}
