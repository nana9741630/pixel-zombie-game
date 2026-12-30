import {cardTest} from './card-editor.js'
import {branchButtons} from './sister.js'
import {addLevel} from './book-model.js'
import {debugCopy} from './debug-model.js'
const key='twilight.debug.11'
export function debugPage(root,book,sync,jump){
 root.innerHTML=`
 <div class="desk"><section><small>01　／　起始狀態</small><h2>從哪一幕開始？</h2>
 <div class="actions"><button data-case="0">初遇</button><button data-case="1">營地夜話</button><button data-case="2">終章滿級</button></div>
 <label>跳至回目<select id="episode"></select></label>
 <div class="duo"><label>隊友<select id="actor"></select></label><label>好感 ♥<input id="hearts" type="number" min="0" max="25"></label>
 <label>角色等級<select id="level"></select></label><label>核心品質<select id="grade"></select></label></div>
 <label>核心等級<input type="range" min="1" max="10" id="rank"></label>
 <p id="summary"></p>
 <div class="actions"><button id="jump">編輯這一回</button><button id="remember">儲存預設</button></div>
 <button class="accent" id="send">一鍵同步至 Spawn 私人試玩 ↗</button>
 <div id="out" role="status">使用畫面中的草稿副本，僅在此瀏覽器保存預設。</div></section>
 <section><small>02　／　核心成長</small><h2 id="curveName"></h2>
 <table><thead><tr><th>等級</th><th>耗用</th><th>主詞條</th><th>副詞條</th></tr></thead><tbody></tbody></table>
 <p class="hint">第 1 至 10 級可獨立調整。超過原上限的數值由前級推算，僅供偵錯。</p></section>
 <section><small>03　／　大地圖預覽</small><h2>松林地區 · 屍潮</h2>
 <div id="atlas"><svg viewBox="0 0 768 768" aria-hidden="true"><defs>
 <g id="walker"><ellipse rx="11" ry="5" fill="#1a111a" opacity=".65"/><path fill="#281728" stroke="#d24c42" stroke-width="2" d="M-7 0v-16l-4 -6v-11h19v11l-3 5 9 7 -4 5 -6 -4v9z"/><path stroke="#ffc477" stroke-width="4" d="M-7 -25h5m3 0h5"/></g></defs>
 <path d="M788 675H408L348 696H210L122 540V448L221 430" stroke="#f18e66" stroke-dasharray="9 10" opacity=".75" stroke-width="4" fill="none"/><g id="wave"></g></svg>
 <span>松林營地</span><strong>屍潮逼近</strong></div>
 <div class="duo"><label>屍潮規模<select id="size"><option value="0">無</option><option value="8">零星</option><option selected value="20">群聚</option><option value="38">大規模</option></select></label>
 <label>行進速度<select id="speed"><option value="24">緩慢</option><option value="14" selected>一般</option><option value="7">快速</option></select></label>
 <label>字體<select id="font"><option value="serif">明體</option><option value="sans-serif">黑體</option><option value="monospace">等寬</option></select></label>
 <label>字級 <output id="px"></output><input id="scale" type="range" min="12" max="24" value="16"></label></div>
 <button id="pause">暫停行進</button>　<span class="hint">地圖與字體只在工作室預覽</span></section></div>`
 const $=q=>root.querySelector(q),get=id=>$('#'+id)
 branchButtons($('section'),sync,book)
 cardTest($('section'),book,sync)
 const options=(id,arr,start)=>arr.forEach((x,i)=>get(id).add(new Option(x,start+i)))
 options('episode',book.chapters.flatMap((ch,i)=>ch.episodes.map((e,j)=>'第 '+(i+1)+' 章 · '+String(i*8+j+1).padStart(2,'0')+'　'+(e.title||'待撰寫'))),1)
 options('actor',book.people.slice(0,9).map(p=>p.name),0)
 options('grade',book.tracks.slice(4,7).map(t=>t.name),4)
 const max=book.tracks[0].levels.length
 options('level',book.tracks[0].levels.map((_,i)=>'Lv. '+(i+1)),1)
 const curves=book.tracks.slice(4,7).map(track=>{
  const copy=structuredClone(track)
  while(copy.levels.length<10)addLevel(copy)
  return copy.levels.slice(0,10)
 })
 const ids=['episode','actor','hearts','level','grade','rank']
 const preset=()=>({...Object.fromEntries(ids.map(k=>[k,get(k).type==='number'?get(k).valueAsNumber:Number(get(k).value)])),curve:curves[Number(get('grade').value)-4]})
 const note=text=>get('out').textContent=text
 function summary(){
  const p=preset()
  get('summary').textContent=book.people[p.actor].name+'　♥ '+p.hearts+'　·　角色 Lv.'+p.level+'　·　核心 Lv.'+p.rank
  $('tbody').querySelectorAll('tr').forEach((r,i)=>r.classList.toggle('selected',i+1===p.rank))
 }
 function table(){
  const p=preset()
  get('curveName').textContent=book.tracks[p.grade].name
  $('tbody').replaceChildren()
  p.curve.forEach((r,i)=>{
   const tr=$('tbody').insertRow()
   tr.insertCell().textContent='Lv.'+(i+1)
   for(const k of ['cores','main','extra']){
    const input=document.createElement('input')
    input.type='number';input.min=0;input.max=65535;input.value=r[k]
    input.setAttribute('aria-label',(i+1)+' 級 '+k)
    input.oninput=()=>r[k]=input.valueAsNumber
    tr.insertCell().append(input)
   }
  })
  summary()
 }
 function apply(values){ids.forEach((k,i)=>get(k).value=values[i]);table()}
 const cases=[[1,0,0,1,4,1],[8,1,8,Math.min(5,max),5,4],[32,2,10,max,6,10]]
 root.querySelectorAll('[data-case]').forEach(b=>b.onclick=()=>apply(cases[b.dataset.case]))
 ids.forEach(k=>get(k).oninput=k==='grade'?table:summary)
 get('jump').onclick=()=>jump(preset().episode-1)
 const display=['size','speed','font','scale']
 function map(){
  const atlas=get('atlas'),n=Number(get('size').value),duration=Number(get('speed').value)
  atlas.style.fontFamily=get('font').value
  get('px').textContent=atlas.style.fontSize=get('scale').value+'px'
  $('#atlas strong').hidden=!n
  $('#atlas path[stroke-dasharray]').style.display=n?'':'none'
  get('wave').innerHTML=Array.from({length:n},(_,i)=>`<g transform="translate(${(i*19)%27-13} ${(i*31)%42-21})"><use href="#walker"><animateMotion dur="${duration}s" begin="-${duration*i/n}s" repeatCount="indefinite" path="M788 675H408L348 696H210L122 540V448L221 430"/></use></g>`).join('')
 }
 display.forEach(k=>get(k).oninput=map)
 const svg=$('svg')
 get('pause').onclick=()=>{
  if(svg.animationsPaused())svg.unpauseAnimations();else svg.pauseAnimations()
  get('pause').textContent=svg.animationsPaused()?'繼續行進':'暫停行進'
 }
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)get('pause').click()
 apply(cases[1])
 try{
  const saved=JSON.parse(localStorage.getItem(key))
  if(saved){
   saved.curves.forEach((curve,i)=>debugCopy(book,{...saved.p,grade:i+4,curve}))
   curves.splice(0,3,...saved.curves)
   apply(ids.map(k=>saved.p[k]))
   display.forEach(k=>get(k).value=saved.display[k])
  }
 }catch{note('舊預設不適用，目前使用營地夜話。')}
 map()
 get('remember').onclick=()=>{
  try{
   const p=preset()
   curves.forEach((curve,i)=>debugCopy(book,{...p,grade:i+4,curve}))
   localStorage.setItem(key,JSON.stringify({p,curves,display:Object.fromEntries(display.map(k=>[k,get(k).value]))}))
   note('已儲存在此瀏覽器')
  }catch(e){note(e.message)}
 }
 get('send').onclick=async()=>{
  const btn=get('send')
  try{
   const p=preset()
   debugCopy(book,p)
   btn.disabled=true;note('編譯私人試玩中…')
   const url=await sync({...p,curves})
   const a=document.createElement('a')
   a.href=url;a.target='_blank';a.rel='noopener';a.textContent='開啟第 '+p.episode+' 回私人試玩 ↗'
   get('out').replaceChildren(a)
  }catch(e){note(e.message)}finally{btn.disabled=false}
 }
}
