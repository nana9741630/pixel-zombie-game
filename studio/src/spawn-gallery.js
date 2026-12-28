const host=document.querySelector('#spawn-gallery');
const select=document.querySelector('#npc-select');
function element(tag,text){
 const node=document.createElement(tag);
 if(text)node.textContent=text;
 return node;
}
async function registry(name){
 const response=await fetch('/studio/registry/'+name+'.json');
 if(!response.ok)throw new Error(name);
 return response.json();
}
async function mount(){
 const [rows,actors]=await Promise.all(['images','characters'].map(registry));
 const images=new Map();
 for(const row of rows){
  if(!row.spawnId||!/^cdn\/value\.[a-f0-9]{64}\.(png|webp|jpg|jpeg)$/i.test(row.url))continue;
  if(!images.has(row.url))images.set(row.url,[]);
  images.get(row.url).push(row);
 }
 const names=new Map(actors.map(a=>[a.studioId,a.name]));
 const title=element(select?'h3':'summary','Spawn 既有資源 · '+images.size+' 張（唯讀）');
 const info=element('p'),search=element('input'),grid=element('div'),more=element('button','顯示更多');
 search.type='search';
 search.placeholder='搜尋角色、畫面、資源鍵';
 search.setAttribute('aria-label',search.placeholder);
 grid.style.cssText='display:grid;grid-template-columns:repeat(auto-fit,minmax(min(150px,100%),1fr));gap:12px';
 more.type='button';
 host.style.cssText='padding:12px;margin:12px 0;border:1px solid #99805b;border-radius:10px;overflow-wrap:anywhere';
 host.append(title,info,search,grid,more);
 let matches,offset;
 function append(){
  for(const [url,label] of matches.slice(offset,offset+12)){
   const link=element('a'),img=element('img');
   link.href='https://www.spawn.co/'+url;
   link.target='_blank';
   link.rel='noopener noreferrer';
   link.style.cssText='color:inherit;font-size:13px';
   img.style.cssText='display:block;width:100%;height:132px;object-fit:contain;background:#242823;border-radius:6px';
   img.alt=label;
   img.loading='lazy';
   img.onerror=()=>img.replaceWith(element('strong','圖片載入失敗 · '));
   img.src=link.href;
   link.append(img,label);
   grid.append(link);
  }
  offset+=12;
  more.hidden=offset>=matches.length;
 }
 function render(){
  const actor=select&&actors.find(a=>a.studioId===select.value);
  if(select){
   host.hidden=!actor;
   if(!actor)return;
   title.textContent='Spawn 快照 · '+actor.name+' · '+actor.codes.join(' / ');
   const card=actor.card;
   info.textContent=(actor.save||'無獨立存檔')+(card?' ｜ '+card.rarity+' · '+card.role+' · 戰力 '+card.power+' '+(card.skill||'無獨立 bond 或 invited 位元'):'');
  }
  matches=[];
  for(const [url,group] of images){
   const uses=group.filter(r=>!select||r.characters.includes(actor.studioId));
   if(!uses.length)continue;
   const label=uses.map(r=>[...r.characters.map(id=>names.get(id)),r.screen,r.spawnId].join(' · ')).join(' / ');
   if(label.toLowerCase().includes(search.value.trim().toLowerCase()))matches.push([url,label]);
  }
  if(actor?.studioId==='hero')matches.sort(([a],[b])=>Number(images.get(b)[0].spawnId==='ART.hero4')-Number(images.get(a)[0].spawnId==='ART.hero4'));
  grid.replaceChildren();
  offset=0;
  if(!matches.length)grid.append(element('p',search.value?'查無圖片':'快照未提供專屬圖片'));
  search.hidden=!!select&&!search.value&&matches.length<=12;
  append();
 }
 search.oninput=render;
 more.onclick=append;
 if(select){
  const refresh=()=>{search.value='';render()};
  select.addEventListener('change',refresh);
  new MutationObserver(refresh).observe(select,{childList:true});
  refresh();
 }else host.ontoggle=()=>{if(host.open)render()};
}
mount().catch(()=>{host.textContent='無法讀取 Spawn 資源表，請重新載入。'});
