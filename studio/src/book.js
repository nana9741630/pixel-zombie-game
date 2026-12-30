import {cardEditor} from './card-editor.js'
import {branchEditor} from './sister.js'
import {debugPage} from './debug.js'
import {mountStudioNav} from './studio-nav.js';
import {validateBook,addLevel,unlocked,fields,labels} from './book-model.js';
mountStudioNav('story');
const $=s=>document.querySelector(s),menu=$('#index'),edit=$('#editor'),preview=$('#proof'),status=$('#status');
const tabs=['章節表','記事本','個人線','升等設定'],pages=['時間軸','搜刮情報','人物頁'];
let book,seed,revision,tab=location.hash.startsWith('#card=')?6:0,page=0,chapter=0,episode=0,row=0,person=0,track=0,gender='female',branch=0,route=0,hearts=3,dirty=false,changes=0;
function node(parent,tag,text,cls){
 const el=document.createElement(tag);
 if(text!==undefined)el.textContent=text;
 if(cls)el.className=cls;
 parent.append(el);return el;
}
function button(parent,text,click,active=false){
 const b=node(parent,'button',text,active?'active':'');
 b.onclick=click;return b;
}
const box=parent=>node(parent,'div','','box'),pair=parent=>node(parent,'div','','pair');
const heading=(parent,text)=>node(parent,'h3',text);
function message(text,error=false){status.textContent=text;status.className=error?'error':''}
function mark(){$('#reviewPanel').hidden=true;dirty=true;changes++;message('有尚未儲存的變更')}
function change(fn){fn();mark();render()}
function field(parent,title,o,k,kind='text',min=0){
 const l=title?node(parent,'label',title):parent;
 const input=node(l,typeof kind==='number'?'textarea':'input');
 if(typeof kind==='number')input.rows=kind;
 else input.type=kind;
 if(kind==='number'){input.min=min;input.step=1}
 if(!title)input.setAttribute('aria-label',labels[k]||k);
 input.value=o[k]??'';
 input.oninput=()=>{
  o[k]=kind==='number'?(input.value===''?null:input.valueAsNumber):input.value;
  mark();drawPreview();
 };
 if(['name','day','time','title'].includes(k))input.addEventListener('input',drawMenu);
 return input;
}
function dropdown(parent,title,options,value,onchange){
 const sel=node(node(parent,'label',title),'select');
 for(const [id,label] of options)sel.add(new Option(label,id));
 sel.value=value;
 sel.onchange=()=>onchange(sel.value);
 return sel;
}
function actor(parent,o,optional=false){
 const opts=book.people.map(p=>[p.id,p.name]);
 if(optional)opts.unshift(['','未連結人物']);
 dropdown(parent,'關聯人物',opts,o.actor,v=>{o.actor=v;mark();drawPreview()});
}
const name=id=>book.people.find(p=>p.id===id)?.name||'';
const current=()=>book.chapters[chapter].episodes[episode];
const list=()=>[book.timeline,book.clues,book.people][page];
function removable(parent,label,arr,i,min=0){
 const line=node(parent,'div','','row');heading(line,label);
 if(arr.length>min)button(line,'移除',()=>{if(confirm('從草稿移除這筆資料？'))change(()=>arr.splice(i,1))});
}
function render(){
 $('#tabs').replaceChildren();
 tabs.forEach((t,i)=>button($('#tabs'),t,()=>{tab=i;render()},i===tab));
 button($('#tabs'),'偵錯預設',()=>{tab=4;render()},tab===4)
 button($('#tabs'),'分支節點',()=>{tab=5;render()},tab===5)
 button($('#tabs'),'卡面編輯',()=>{tab=6;render()},tab===6)
 $('#board').hidden=tab>=4
 $('#debug').hidden=tab<4
 const runPreset=async preset=>{
  if(testing)throw Error('請等目前的試玩完成')
  testing=true
  try{
   validateBook(book,seed)
   const res=await fetch('/api/book/test',{method:'PUT',headers:{'Content-Type':'application/json','X-Author-Token':$('meta[name=author-token]').content},body:JSON.stringify({action:'debug',revision,preset,draft:book})})
   const result=await res.json()
   if(!res.ok)throw Error(result.error)
   return result.url
  }finally{testing=false}
 }
 if(tab===6){
  const host=document.createElement('div')
  $('#debug').replaceChildren(host)
  return cardEditor(host,book,mark,runPreset).catch(e=>message(e.message,true))
 }
 if(tab===5)return branchEditor($('#debug'),book,mark,runPreset)
 if(tab===4)return debugPage($('#debug'),book,runPreset,index=>{tab=0;chapter=Math.floor(index/8);episode=index%8;branch=0;render()})
 drawMenu();edit.replaceChildren();[story,notebook,personal,levels][tab]();drawPreview();
}
function drawMenu(){
 menu.replaceChildren();
 if(tab===0){
  node(menu,'small','全書  /  04 章　32 回');
  book.chapters.forEach((ch,i)=>{
   button(menu,'第 '+(i+1)+' 章　'+(ch.title||'待命名'),()=>{chapter=i;episode=branch=0;render()},i===chapter);
   if(i===chapter)ch.episodes.forEach((e,j)=>button(menu,String(i*8+j+1).padStart(2,'0')+'　'+(e.title||'待撰寫')+(e.variants.length?' ◇':''),()=>{episode=j;branch=0;render()},j===episode));
  });
 }else if(tab===1){
  pages.forEach((p,i)=>button(menu,p,()=>{page=i;row=route=0;render()},page===i));
  heading(menu,pages[page]+' · '+list().length);
  const entries=list().map((r,i)=>({r,i}));
  if(!page)entries.sort((a,b)=>a.r.day-b.r.day||a.r.time.localeCompare(b.r.time));
  entries.forEach(({r,i})=>button(menu,page?r.name||'待命名':'第 '+r.day+' 日　'+(r.title||'新事件'),()=>{row=i;route=0;render()},row===i));
  if(page<2)button(menu,page?'＋ 新增情報':'＋ 新增事件',()=>change(()=>{
   list().push(page?{name:'',when:'',risk:'',loot:'',hint:''}:{day:1,time:'',actor:'',title:'',place:'',past:'',scene:'',late:'',routes:[{label:'改寫',text:''}]});
   row=list().length-1;route=0;
  }));
 }else if(tab===2){
  node(menu,'small','人物　/　'+book.people.length+' 位');
  book.people.forEach((p,i)=>button(menu,p.name+'　·　'+p.segments.length+' 段',()=>{person=i;render()},i===person));
 }else{
  node(menu,'small','等級表　/　上限');
  book.tracks.forEach((t,i)=>button(menu,t.name+'　Lv.'+t.levels.length,()=>{track=i;render()},track===i));
 }
}
function story(){
 const ch=book.chapters[chapter],e=current();
 node(edit,'small','CHAPTER 0'+(chapter+1)+'　 /　EPISODE '+String(chapter*8+episode+1).padStart(2,'0'));
 const top=pair(edit);
 field(top,'書名',book,'title');field(top,'章名',ch,'title');
 const line=pair(edit);field(line,'本回標題',e,'title').placeholder='第 '+(chapter*8+episode+1)+' 回 · 待撰寫';field(line,'地點',e,'place');
 field(edit,'事件',e,'event',3).placeholder='這一回發生了什麼？';field(edit,'道德兩難',e,'dilemma',2);
 e.choices.forEach((c,i)=>{
  const r=pair(edit);field(r,'選項 '+(i+1),c,'label');field(r,'後果',c,'result');
 });
 button(edit,'＋ 新增選項',()=>change(()=>e.choices.push({label:'',result:''})));
 heading(edit,'隊友反應');
 e.reactions.forEach((r,i)=>{
  const b=box(edit);removable(b,'反應 '+(i+1),e.reactions,i);
  const line=pair(b);actor(line,r);
  dropdown(line,'觸發時機',[[0,'所有選項'],...e.choices.map((c,j)=>[j+1,'選項 '+(j+1)])],r.branch,v=>{r.branch=Number(v);mark();drawPreview()});
  field(b,'反應內容',r,'text',2);
 });
 button(edit,'＋ 新增隊友反應',()=>change(()=>e.reactions.push({actor:'police',branch:0,text:''})));
 heading(edit,'◇ 男女變體段');
 e.variants.forEach((v,i)=>{
  const b=box(edit);removable(b,'變體段 '+(i+1),e.variants,i);actor(b,v);
  const r=pair(b);field(r,'女版',v,'female',4);field(r,'男版',v,'male',4);
 });
 button(edit,'＋ 標記男女變體段',()=>change(()=>e.variants.push({actor:'hero',female:'',male:''})));
}
function notebook(){
 const r=list()[row];
 node(edit,'small','記事本　 /　'+pages[page]);
 if(!page){
  field(edit,'事件名稱',r,'title');
  const d=pair(edit);field(d,'第幾天',r,'day','number',1);field(d,'時間（可留空）',r,'time','time');
  const place=pair(edit);field(place,'地點',r,'place');actor(place,r,true);
  field(edit,'前世紀錄',r,'past',2);field(edit,'本次事件',r,'scene',2);
  r.routes.forEach((v,i)=>{
   const b=box(edit);removable(b,'改命分支 '+(i+1),r.routes,i,1);
   field(b,'行動',v,'label');field(b,'改寫後紀錄',v,'text',2);
  });
  button(edit,'＋ 新增改命分支',()=>change(()=>r.routes.push({label:'',text:''})));
  field(edit,'錯過事件',r,'late',2);
 }else if(page===1){
  for(const [k,t] of Object.entries({name:'地點',when:'刷新時間',risk:'風險',loot:'可能取得',hint:'情報提示'}))field(edit,t,r,k,['risk','loot','hint'].includes(k)?3:'text');
 }else{
  heading(edit,r.id);
  field(edit,'顯示名稱',r,'name');field(edit,'出現地點',r,'place');
  field(edit,'人物簡介',r,'bio',3);field(edit,'前世紀錄',r,'past',3);field(edit,'改命後紀錄',r,'future',3);
  button(edit,'開啟此人的個人線',()=>{tab=2;person=row;render()});
 }
}
function personal(){
 const p=book.people[person];
 node(edit,'small','個人線　 /　'+p.id);
 node(edit,'h2',p.name+' · '+p.segments.length+' 段');
 node(edit,'p','門檻以心為單位，請依序遞增。每段可解鎖多位家人。','hint');
 p.segments.forEach((s,i)=>{
  const b=box(edit);removable(b,'第 '+(i+1)+' 段',p.segments,i,1);
  const r=pair(b);field(r,'好感門檻 ♥',s,'hearts','number');field(r,'段落標題',s,'title');field(b,'故事內容',s,'text',3);
  s.family.forEach((f,j)=>{
   const wrap=box(b);removable(wrap,'家人 '+(j+1),s.family,j);
   const line=pair(wrap);actor(line,f,true);field(line,'姓名或稱謂',f,'name');field(wrap,'解鎖內容',f,'note',2);
  });
  button(b,'＋ 加入家人解鎖',()=>change(()=>s.family.push({actor:'',name:'',note:''})));
 });
 button(edit,'＋ 新增段落',()=>change(()=>p.segments.push({title:'',text:'',family:[],hearts:p.segments.at(-1).hearts+1})),true);
}
function levels(){
 const t=book.tracks[track],keys=fields[t.type];
 node(edit,'small','成長設定　 /　'+t.name);
 node(edit,'h2',t.name+' · 上限 Lv.'+t.levels.length);
 node(edit,'p','每列代表升到該級的成本，最後一列決定上限。修改只套用至工作室。','hint');
 function table(rows,cols,label){
  const el=node(node(edit,'div','','scroll'),'table'),head=node(el,'tr');node(head,'th',label);
  cols.forEach(k=>node(head,'th',labels[k]));
  rows.forEach((r,j)=>{
   const tr=node(el,'tr');node(tr,'td',r.actor?name(r.actor):'Lv.'+(j+1));
   cols.forEach(k=>field(node(tr,'td'),'',r,k,'number'));
  });
 }
 table(t.levels,keys,'等級');
 const bar=node(edit,'div','','actions');
 if(t.type==='core'&&t.levels.length<10)button(bar,'展開至十級',()=>change(()=>{while(t.levels.length<10)addLevel(t)}));
 button(bar,'＋ 新增等級',()=>change(()=>addLevel(t)),true);
 if(t.levels.length>1)button(bar,'降低上限',()=>{if(confirm('移除最高級的數值？'))change(()=>t.levels.pop())});
 const extra=box(edit);
 heading(extra,'額外升級材料');
 const picker=node(extra,'select');picker.setAttribute('aria-label','材料目標等級');
 t.levels.forEach((r,i)=>{
  if(!i)return;
  picker.add(new Option('升至 Lv.'+(i+1),i));
  (r.materials||[]).forEach((m,j)=>{
   const b=box(extra);removable(b,'Lv.'+(i+1)+' 材料',r.materials,j);
   const line=pair(b);field(line,'材料名稱',m,'name');field(line,'數量',m,'qty','number');
  });
 });
 picker.value=String(t.levels.length-1);
 if(t.levels.length>1)button(extra,'＋ 新增材料',()=>change(()=>{
  const lvl=t.levels[Number(picker.value)];
  (lvl.materials??=[]).push({name:'',qty:1});
 }));
 if(t.type==='character'){
  heading(edit,'角色每級成長量');
  table(book.growth,['hp','attack','defense','speed'],'角色');
 }
}
function drawPreview(){
 preview.replaceChildren();
 const title=t=>node(preview,'h2',t||'待命名'),sub=t=>heading(preview,t),say=(t,cls)=>node(preview,'p',t||'待撰寫',cls);
 const option=(label,set,active)=>button(preview,label,()=>{set();drawPreview()},active);
 function rewrite(old,next){node(preview,'del',old||'未記錄');say(next,'ins')}
 node(preview,'small',['本回試讀','記事本預覽','好感解鎖預覽','成長預覽'][tab]);
 if(tab===0){
  const e=current();
  title(e.title);say([book.title,book.chapters[chapter].title,e.place].filter(Boolean).join('　'),'hint');
  say(e.event);
  if(e.dilemma){sub('兩難');say(e.dilemma)}
  if(e.variants.length){
   option('女版',()=>gender='female',gender==='female');option('男版',()=>gender='male',gender==='male');
   for(const v of e.variants){sub('◇ '+name(v.actor));say(v[gender])}
  }
  sub('你的選擇');
  e.choices.forEach((c,i)=>option(c.label||'選項 '+(i+1),()=>branch=i,branch===i));
  if(e.choices[branch]?.result)say(e.choices[branch].result,'ins');
  for(const r of e.reactions)if(!r.branch||r.branch===branch+1){sub(name(r.actor));say(r.text)}
 }else if(tab===1){
  const r=list()[row];
  if(!page){
   title(r.title);say(['第 '+r.day+' 日',r.time,r.place,name(r.actor)].filter(Boolean).join(' · '),'hint');
   say(r.scene);sub('試看改命');
   if(route>=r.routes.length)route=0;
   r.routes.forEach((c,i)=>option(c.label||'分支 '+(i+1),()=>route=i,route===i));
   option('錯過',()=>route=-1,route===-1);
   if(route===-1){say(r.past);say(r.late,'locked')}else rewrite(r.past,r.routes[route].text);
  }else if(page===1){
   title(r.name);say(r.when);sub('風險');say(r.risk);sub('物資');say(r.loot);sub('情報');say(r.hint);
  }else{
   title(r.name);say(r.place);say(r.bio);rewrite(r.past,r.future);
   sub('家人連動');
   const links=[];
   for(const p of book.people)for(const s of p.segments)for(const f of s.family)if(f.actor===r.id||p===r)links.push(p.name+' ♥ '+s.hearts+' → '+(f.name||name(f.actor)));
   say(links.join('\n')||'尚未設定');
  }
 }else if(tab===2){
  const p=book.people[person];
  title(p.name);
  const max=Math.max(10, ...p.segments.map(s=>s.hearts||0));
  const slider=node(node(preview,'label','模擬好感 ♥'),'input');
  slider.type='range';slider.min=0;slider.max=max;slider.value=Math.min(hearts,max);
  const results=node(preview,'div');
  function simulate(){
   results.replaceChildren();hearts=Number(slider.value);
   heading(results,'♥ '+hearts+' / '+max);
   p.segments.forEach((s,i)=>{
    const open=hearts>=s.hearts;
    heading(results,(open?'已解鎖':'未解鎖')+' · '+(s.title||'第 '+(i+1)+' 段'));
    node(results,'p',open?s.text||'待撰寫':'需要 ♥ '+s.hearts,open?'':'locked');
   });
   heading(results,'已解鎖家人');
   const family=unlocked(p,hearts);
   if(!family.length)node(results,'p','尚未解鎖','locked');
   for(const f of family)node(results,'p',[f.name||name(f.actor),f.note].filter(Boolean).join(' · '),'ins');
  }
  slider.oninput=simulate;simulate();
 }else{
  const t=book.tracks[track],arr=t.levels;
  title('Lv.1 → '+arr.length);
  sub('升至上限合計');
  for(const k of fields[t.type].filter(x=>['xp','parts','ink','wood','cores'].includes(x)))
   say(labels[k]+'　'+arr.slice(1).reduce((n,r)=>n+r[k],0).toLocaleString());
  const totals=new Map();
  for(const r of arr.slice(1))for(const m of r.materials||[])
   totals.set(m.name,(totals.get(m.name)||0)+m.qty);
  for(const [key,n] of totals)say((key||'待命名材料')+'　'+n);
  const key=fields[t.type][0],max=Math.max(1,...arr.map(r=>r[key]));
  sub(labels[key]+'曲線');
  arr.forEach((r,i)=>{
   const bar=node(preview,'div','','row');
   node(bar,'span','Lv.'+(i+1));const meter=node(bar,'meter');meter.max=max;meter.value=r[key];node(bar,'b',r[key]);
  });
  if(t.type==='character'){
   sub('滿級累積成長');
   book.growth.forEach(r=>say(name(r.actor)+' · 生命 +'+r.hp*(arr.length-1)+'　攻擊 +'+r.attack*(arr.length-1)));
  }
 }
}
window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue=''}});
function download(){
 const url=URL.createObjectURL(new Blob([JSON.stringify(book,null,2)],{type:'application/json'}));
 const link=document.createElement('a');link.href=url;link.download='暮光小鎮-故事書.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
async function save(){
 const count=changes;
 $('#save').disabled=true;
 try{
  validateBook(book,seed);
  const response=await fetch('/api/book',{method:'PUT',headers:{'Content-Type':'application/json','X-Author-Token':$('meta[name=author-token]').content},body:JSON.stringify({book,revision})});
  const result=await response.json();
  if(!response.ok)throw Error(result.error);
  revision=result.revision;
  dirty=changes!==count;
  message(dirty?'儲存期間有新變更，請再儲存':'已儲存草稿 · '+new Date(result.savedAt).toLocaleTimeString());
 }catch(e){message(e.message,true)}
 finally{$('#save').disabled=false}
}
async function start(){
 const [state,template]=await Promise.all(['/api/book','/studio/registry/book.json'].map(async path=>{
  const r=await fetch(path,{cache:'no-store'});if(!r.ok)throw Error('無法載入故事書');return r.json();
 }));
 seed=template;book=validateBook(state.book,seed);revision=state.revision;
 $('#export').onclick=download;$('#save').onclick=save;
 $('#import').onclick=()=>$('#file').click();
 $('#file').onchange=async e=>{
  try{
   const file=e.target.files[0];if(!file)return;
   if(file.size>8000000)throw Error('備份超過 8 MB');
   const next=validateBook(JSON.parse(await file.text()),seed);
   if(!confirm('匯入備份取代畫面內容？按儲存草稿後才會寫入。'))return;
   book=next;tab=chapter=episode=row=branch=person=page=track=route=0;mark();render();
  }catch(error){message(error.message,true)}
  finally{e.target.value=''}
 };
 message(state.savedAt?'草稿 · '+new Date(state.savedAt).toLocaleString():'範本 · 第一章 8 回已匯入，另 24 回待撰寫');
 render();
}
start().catch(e=>message(e.message,true));

let testing=false
for(const action of ['review','test','restore'])$('#'+action).onclick=()=>trialAction(action)
async function trialAction(action,receipt){
  if(testing)return
  if(dirty||!revision)return message('請先儲存草稿',true)
  if(action==='restore'&&!confirm('還原上一版測試劇情與數值？工作室草稿與美術測試不變。'))return
  testing=true
  const reviewedRevision=revision
  const report=$('#report')
  report.replaceChildren()
  message(['test','restore'].includes(action)?'正在編譯私人測試，請稍候…':'核對演練資料…')
  try{
   const res=await fetch('/api/book/test',{method:'PUT',headers:{'Content-Type':'application/json','X-Author-Token':$('meta[name=author-token]').content},body:JSON.stringify({action,revision,receipt})})
   const result=await res.json()
   if(!res.ok)throw Error(result.error)
   if(dirty||reviewedRevision!==revision)return message('草稿已變更，請重新確認清單及同步版本',true)
   const panel=$('#reviewPanel')
   panel.hidden=false;panel.open=true
   if(result.url){
    const link=node(report,'a','開啟 Spawn 私人試玩 ↗')
    link.href=result.url;link.target='_blank';link.rel='noopener'
   }
   node(report,'p','劇情與數值對照第八階段範本。美術與卡面列出異動及待測草稿，請至角色頁還原。正式發布停用。')
   for(const [name,rows] of Object.entries({...result.list,存檔相容提醒:result.warnings})){
    const group=node(report,'details')
    node(group,'summary',name+' · '+rows.length)
    for(const line of rows)node(group,'p',line)
   }
   if(result.restored){
    node(report,'p','已還原全部演練資料 · 備份校驗一致 '+result.hash.slice(0,12))
    return message('演練已還原 · 草稿不變')
   }
   if(result.pending){
    node(report,'p','隔離演練已套用 · 32 回、9 位隊友、第六級核心。清單依目前草稿顯示，還原僅影響演練副本。')
    button(report,'一次還原全部演練資料',()=>trialAction('undoRun',result.pending))
    return message('演練副本待還原 · 正式發布停用')
   }
   if(result.receipt){
    node(report,'p','只在本機複製範本及模擬存檔，套用圖片引用、卡面、故事與數值。相容提醒仍需處理。')
    button(report,'確認全部並演練遷移',()=>trialAction('dryRun',result.receipt))
   }
   message(action==='review'?'清單已更新':action==='restore'?'已還原測試版本':'私人試玩已就緒')
  }catch(e){message(e.message+'。請重新開啟發布前清單。',true)}
  finally{testing=false}
}
