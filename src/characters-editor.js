import {validateArt} from './art-config.js';
import {BOND_DEFAULTS} from './relationships.js';
import {validateCharacters} from './npc-content.js';
import {portraitSVG,characterChapterUsage} from './story-content.js';
const $=q=>document.querySelector(q);let config={version:1,characters:[]},revision=null,selected=null,dirty=false,loaded=false;
const current=()=>config.characters.find(n=>n.id===selected);
function message(text,error=false){$('#npc-result').textContent=text;$('#npc-result').className=error?'editor-error':'editor-success';}
function changed(){renderChapterUsage();dirty=true;message('角色變更尚未儲存。');}
function options(){const select=$('#npc-select');select.replaceChildren(...config.characters.map(n=>new Option((n.active?'':'（未登場）')+(n.name||'未命名')+' · '+n.id,n.id)));if(!current())selected=config.characters[0]?.id||null;select.value=selected||'';}
function picture(){const n=current(),el=$('#npc-portrait-preview'),back=$('#npc-back-preview');back.replaceChildren();if(n?.backPortrait){const img=document.createElement('img');img.src=n.backPortrait;img.alt=n.name+'背面預覽';back.append(img);}else back.textContent='使用內建背面範本';el.replaceChildren();if(!n)return;if(n.portrait){const img=document.createElement('img');img.src=n.portrait;img.alt=n.name+'立繪預覽';el.append(img);}else el.innerHTML=portraitSVG(n.preset==='gardener'?'linmu':n.preset==='traveler'?'traveler':'unknown');}
function render(){options();renderChapterUsage();const n=current();$('#npc-form').hidden=!n;$('#delete-npc').disabled=!n;if(!n)return;n.bond={...BOND_DEFAULTS,...n.bond};for(const field of ['id','name','role','bio','scene','x','y','preset'])$('#npc-'+field).value=n[field];$('#npc-active').checked=n.active;for(const key of ['greeting','friendly','close'])$('#npc-'+key).value=n.dialogue[key];$('#npc-story-example').textContent=`劇本引用方式：{{${n.id}}}：這裡寫對話。名稱與立繪會跟著角色設定更新。`;for(const key of ['ageGroup','route','confessionBy','moveInAt','acceptsResidents','jealousyStyle','confessionText','datingText','jealousText','returnText'])$('#npc-'+key).value=n.bond[key];$('#npc-requiresDating').checked=n.bond.requiresDating;$('#npc-knows').value=(n.bond.knows||[]).join(', ');picture();}
async function load(){try{const r=await fetch('/api/characters');if(!r.ok)throw new Error('讀取角色資料失敗。');const data=await r.json();const worldResponse=await fetch('/api/world');if(!worldResponse.ok)throw new Error('地圖清單讀取失敗。');const world=await worldResponse.json();$('#npc-scene').replaceChildren(...world.config.maps.map(map=>new Option(map.title+' · '+map.id,map.id)));config=validateCharacters(data.config);revision=data.revision;dirty=false;loaded=true;$('#save-npcs').disabled=false;render();message('已載入專案角色。可直接將範例居民改成自己的角色，或新增角色。');}catch(e){message(e.message,true);}}
for(const key of ['ageGroup','route','confessionBy','moveInAt','acceptsResidents','jealousyStyle','confessionText','datingText','jealousText','returnText'])$('#npc-'+key).onchange=e=>{const n=current();if(!n)return;n.bond[key]=['moveInAt','acceptsResidents'].includes(key)?Number(e.target.value):e.target.value;if(n.bond.ageGroup==='child'){n.bond.route='family';n.bond.requiresDating=false;}if(n.bond.route==='family')n.bond.requiresDating=false;render();changed();};
$('#npc-requiresDating').onchange=e=>{if(current()){current().bond.requiresDating=e.target.checked;changed();}};$('#npc-knows').onchange=e=>{if(current()){current().bond.knows=e.target.value.trim()?e.target.value.split(/[,，]/).map(v=>v.trim()).filter(Boolean):null;changed();}};
$('#npc-select').onchange=e=>{selected=e.target.value;render();};
for(const field of ['name','role','bio','scene','x','y','preset'])$('#npc-'+field).oninput=e=>{const n=current();if(!n)return;n[field]=['x','y'].includes(field)?Number(e.target.value):e.target.value;options();if(field==='preset')picture();changed();};
$('#npc-active').onchange=e=>{if(current()){current().active=e.target.checked;options();changed();}};
for(const key of ['greeting','friendly','close'])$('#npc-'+key).oninput=e=>{if(current()){current().dialogue[key]=e.target.value;changed();}};
$('#add-npc').onclick=()=>{if(!loaded)return;if(config.characters.length>=20){message('最多 20 位角色。',true);return;}let count=1,id;do{id='npc_'+String(count++).padStart(2,'0');}while(config.characters.some(n=>n.id===id));config.characters.push({id,name:'新角色',role:'待設定',bio:'',active:true,scene:'street',x:Math.min(88,27+(config.characters.length%4)*17),y:74,preset:'unknown',portrait:'',dialogue:{greeting:'你好，我是這裡的新居民。',friendly:'今天也一起努力吧。',close:'能遇見你，真好。'}});selected=id;render();changed();};
$('#delete-npc').onclick=()=>{const n=current();if(!n||!confirm(`從待儲存清單刪除「${n.name}」？若劇本仍引用 ${n.id}，必須先修改劇本才能儲存刪除。`))return;config.characters=config.characters.filter(c=>c.id!==selected);selected=null;render();changed();};
$('#reset-npc-portrait').onclick=()=>{if(current()){current().portrait='';picture();changed();}};
$('#npc-portrait-file').onchange=async e=>{const file=e.target.files[0],id=selected;if(!file||!id)return;try{if(file.size>2*1024*1024)throw new Error('每張圖片最多 2 MB。');if(!['image/png','image/jpeg','image/webp'].includes(file.type))throw new Error('請使用 PNG、JPEG 或 WebP。');const uri=await new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=()=>reject(new Error('讀取圖片失敗。'));r.readAsDataURL(file);});const img=new Image();img.src=uri;await img.decode();if(img.naturalWidth>8192||img.naturalHeight>8192)throw new Error('圖片長寬最多 8192 像素。');const n=config.characters.find(c=>c.id===id);if(!n)return;n.portrait=uri;if(selected===id)picture();changed();}catch(error){message(error.message,true);}finally{e.target.value='';}};
$('#npc-back-file').onchange=async e=>{const file=e.target.files[0],id=selected;if(!file||!id)return;try{if(file.size>2*1024*1024)throw new Error('每張圖片最多 2 MB。');if(!['image/png','image/jpeg','image/webp'].includes(file.type))throw new Error('請使用 PNG、JPEG 或 WebP。');const uri=await new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=()=>reject(new Error('讀取圖片失敗。'));r.readAsDataURL(file);});const img=new Image();img.src=uri;await img.decode();if(img.naturalWidth>8192||img.naturalHeight>8192)throw new Error('圖片長寬最多 8192 像素。');const n=config.characters.find(c=>c.id===id);if(!n)return;n.backPortrait=uri;if(selected===id)picture();changed();}catch(error){message(error.message,true);}finally{e.target.value='';}};
$('#reset-npc-back').onclick=()=>{if(current()){current().backPortrait='';picture();changed();}};
$('#reload-npcs').onclick=()=>{if(dirty&&!confirm('放棄尚未儲存的角色變更並重新載入？'))return;load();};
$('#export-npcs').onclick=()=>{const uri=URL.createObjectURL(new Blob([JSON.stringify(config,null,2)],{type:'application/json'})),a=document.createElement('a');a.href=uri;a.download='characters.json';a.click();setTimeout(()=>URL.revokeObjectURL(uri),1000);};
$('#import-npcs').onchange=async e=>{const file=e.target.files[0];if(!file)return;try{if(file.size>18000000)throw new Error('設定檔過大。');if(dirty&&!confirm('以備份取代尚未儲存的角色變更？'))return;config=validateCharacters(JSON.parse(await file.text()));selected=null;render();changed();}catch(error){message(error.message,true);}finally{e.target.value='';}};
$('#save-npcs').onclick=async()=>{const button=$('#save-npcs');try{const normalized=validateCharacters(config),snapshot=JSON.stringify(config);button.disabled=true;const r=await fetch('/api/characters',{method:'PUT',headers:{'Content-Type':'application/json','X-Author-Token':document.querySelector('[name=author-token]').content},body:JSON.stringify({config:normalized,revision})});const data=await r.json();if(!r.ok)throw new Error(data.error||'角色儲存失敗。');revision=data.revision;dirty=JSON.stringify(config)!==snapshot;if(!dirty){config=normalized;render();}message(`已儲存 ${normalized.characters.length} 位角色至 content/characters.json，並產生玩家版。${dirty?'仍有新變更尚未儲存。':''}尚未發布。`);}catch(e){message(e.message,true);}finally{button.disabled=false;}};

let usageText=null,usageError='',usageLoading=false;
function renderChapterUsage(){
 const host=$('#npc-chapter-usage');host.replaceChildren();
 if(usageError){$('#npc-usage-status').textContent=usageError;return;}
 if(usageText===null)return;
 let usage;try{usage=characterChapterUsage(usageText,config.characters.map(c=>c.id));}catch(error){$('#npc-usage-status').textContent='章節清單無法解析：'+error.message;return;}
 $('#npc-usage-status').textContent=`${usage.length} 位角色 · 已儲存劇本的章節引用`;
 for(const item of usage){
  const character=config.characters.find(c=>c.id===item.id),row=document.createElement('article');row.className='npc-usage-row';
  const heading=document.createElement('h3'),button=document.createElement('button');button.type='button';button.textContent=character.name+' · '+character.id;button.onclick=()=>{selected=item.id;render();$('#npc-name').focus();};heading.append(button);row.append(heading);
  if(!item.chapters.length){const empty=document.createElement('p');empty.className='npc-usage-empty';empty.textContent='尚未出現在任何已儲存章節。';row.append(empty);}
  else{const list=document.createElement('ul');for(const chapter of item.chapters){const li=document.createElement('li'),link=document.createElement('a'),note=document.createElement('small');link.href='/?chapter='+(chapter.index+1)+'#story-workspace';link.target='_blank';link.rel='noopener';link.textContent=`第 ${chapter.index+1} 章 · ${chapter.title}`;note.textContent=chapter.kinds.join('、');li.append(link,note);list.append(li);}row.append(list);}
  host.append(row);
 }
}
async function refreshChapterUsage(){
 if(usageLoading)return;usageLoading=true;
 try{const response=await fetch('/api/story',{cache:'no-store'});if(!response.ok)throw new Error('讀取劇本失敗，無法確認出場章節。');usageText=(await response.json()).text;usageError='';}
 catch(error){usageError=error.message;}
 finally{usageLoading=false;renderChapterUsage();}
}
$('#refresh-npc-usage').onclick=refreshChapterUsage;
window.addEventListener('focus',refreshChapterUsage);

window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue='';}});$('#npc-form').hidden=true;load();refreshChapterUsage();

let templateArt=null,templateRevision=null,templateDirty=false;
function templateMessage(text,error=false){const el=$('#template-result');el.textContent=text;el.className=error?'editor-error':'editor-success';}
function renderTemplates(){for(const key of ['linmu','traveler']){const host=$('#portrait-'+key);host.replaceChildren();if(templateArt.portraits[key]){const image=document.createElement('img');image.src=templateArt.portraits[key];image.alt=key==='traveler'?'主角立繪':'共用園丁範本';host.append(image);}else host.innerHTML=portraitSVG(key);}}
async function loadTemplates(){try{const response=await fetch('/api/art',{cache:'no-store'});if(!response.ok)throw new Error('主角與共用立繪讀取失敗。');const data=await response.json();templateArt=validateArt(data.config);templateRevision=data.revision;renderTemplates();$('#save-templates').disabled=false;templateMessage('主角與共用立繪在此統一管理，個別角色圖片請使用上方角色設定。');}catch(error){templateMessage(error.message,true);}}
for(const key of ['linmu','traveler'])$('#portrait-file-'+key).onchange=async event=>{const file=event.target.files[0];if(!file||!templateArt)return;try{
 if(file.size>2*1024*1024||!['image/png','image/jpeg','image/webp'].includes(file.type))throw new Error('請使用 2 MB 以下的 PNG、JPEG 或 WebP。');
 const uri=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(new Error('圖片讀取失敗。'));reader.readAsDataURL(file);});const image=new Image();image.src=uri;await image.decode();if(image.naturalWidth>8192||image.naturalHeight>8192)throw new Error('圖片長寬最多 8192 像素。');
 const next=structuredClone(templateArt);next.portraits[key]=uri;templateArt=validateArt(next);templateDirty=true;renderTemplates();templateMessage('立繪變更尚未儲存。');
 }catch(error){templateMessage(error.message,true);}finally{event.target.value='';}};
for(const button of document.querySelectorAll('[data-clear-portrait]'))button.onclick=()=>{if(!templateArt)return;templateArt.portraits[button.dataset.clearPortrait]='';templateDirty=true;renderTemplates();templateMessage('還原立繪尚未儲存。');};
$('#save-templates').onclick=async()=>{if(!templateArt)return;const button=$('#save-templates');button.disabled=true;try{const snapshot=JSON.stringify(templateArt),response=await fetch('/api/art',{method:'PUT',headers:{'Content-Type':'application/json','X-Author-Token':document.querySelector('[name=author-token]').content},body:JSON.stringify({config:validateArt(templateArt),revision:templateRevision})}),data=await response.json();if(!response.ok)throw new Error(data.error||'立繪儲存失敗。');templateRevision=data.revision;templateDirty=JSON.stringify(templateArt)!==snapshot;templateMessage('主角與共用立繪已儲存，並產生玩家版。'+(templateDirty?'仍有新立繪變更尚未儲存。':'')+'尚未發布。');}catch(error){templateMessage(error.message,true);}finally{button.disabled=false;}};
window.addEventListener('beforeunload',event=>{if(templateDirty){event.preventDefault();event.returnValue='';}});loadTemplates();
