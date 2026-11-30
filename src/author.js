import {createStudioDraftStore,STUDIO_AUTOSAVE_MS} from './studio-drafts.js';
import {mountStudioNav} from './studio-nav.js';
mountStudioNav('story');
import {mountStoryReader} from './story-reader.js';
import {validateCharacters,resolveCharacterChapters,assertCharacterReferences} from './npc-content.js';
import {parseStory,escapeHTML as esc,portraitSVG,animateStoryText} from './story-content.js';
let previewCharacters={version:1,characters:[]};
let savedStoryText='',mainSaving=false;
const $=q=>document.querySelector(q);let revision=null,dirty=false,preview=[],chapterIndex=0,lineIndex=0;
const message=(text,error=false)=>{const el=$('#editor-result');el.textContent=text;el.className=error?'editor-error':'editor-success';};
async function load(){try{const response=await fetch('/api/story');if(!response.ok)throw new Error('無法讀取專案劇本。');const data=await response.json();const characterResponse=await fetch('/api/characters');if(!characterResponse.ok)throw new Error('角色資料讀取失敗。');previewCharacters=validateCharacters((await characterResponse.json()).config);$('#story-text').value=data.text;savedStoryText=data.text;revision=data.revision;dirty=false;$('#story-text').disabled=false;$('#import-story').disabled=false;$('#preview-story').disabled=false;$('#save-story').disabled=false;message('已載入正式劇本；編輯後先預覽，再儲存至專案。');renderCards();offerMainRecovery();$('#character-list-status').textContent=`已同步角色管理 · ${previewCharacters.characters.length} 位角色`;}catch(e){message(e.message,true);}}
$('#story-text').oninput=()=>{dirty=true;message('尚未儲存的變更。');renderCards();};
$('#reload-story').onclick=()=>{if(dirty&&!confirm('放棄尚未儲存的文字，重新載入專案劇本？'))return;backupMainDraft();load();};
$('#story-file').onchange=async e=>{const file=e.target.files[0];if(!file)return;try{if(file.size>400000)throw new Error('請使用 400 KB 以下的 UTF-8 文字檔。');$('#import-text').value=await file.text();$('#import-result').textContent=`已讀取 ${file.name}，請選擇匯入方式，再匯入草稿。`;}catch(error){$('#import-result').textContent=error.message;}finally{e.target.value='';}};
$('#import-story').onclick=()=>{try{const incoming=$('#import-text').value.trim();const imported=parseStory(incoming);assertCharacterReferences(incoming,previewCharacters);const replacing=$('#import-mode').value==='replace';const text=replacing?incoming:$('#story-text').value.trimEnd()+'\n\n'+incoming;parseStory(text);if(replacing&&!confirm('這會取代下方整份劇本草稿；尚未儲存至專案。要繼續嗎？'))return;$('#story-text').value=text;dirty=true;$('#import-text').value='';$('#author-preview').hidden=true;$('#import-result').textContent=`已${replacing?'取代':'接續'} ${imported.length} 章至草稿，尚未儲存。`;message('匯入完成。請預覽後儲存至專案。');renderCards();}catch(error){$('#import-result').textContent=error.message;}};
$('#export-story').onclick=()=>{const url=URL.createObjectURL(new Blob([$('#story-text').value],{type:'text/plain;charset=utf-8'})),a=document.createElement('a');a.href=url;a.download='story.txt';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
function previewPortrait(kind){if(!kind.startsWith('npc:'))return portraitSVG(kind);const npc=previewCharacters.characters.find(n=>n.id===kind.slice(4));if(!npc)return portraitSVG('unknown');return npc.portrait?`<img class="custom-portrait" src="${npc.portrait}" alt="${esc(npc.name)}立繪">`:portraitSVG(npc.preset==='gardener'?'linmu':npc.preset==='traveler'?'traveler':'unknown');}
function showPreview(){const chapter=preview[chapterIndex],line=chapter.lines[lineIndex];$('#preview-title').textContent=chapter.title;$('#preview-scene').innerHTML=`<div class="novel-stage"><div class="novel-location">開發預覽 · ${lineIndex+1}/${chapter.lines.length}</div><div class="standing ${line.portrait==='none'?'scenery':''}">${line.portrait==='none'?'<div class="scene-symbol">✦</div>':previewPortrait(line.portrait)}</div><div class="dialogue-box"><div class="speaker">${esc(line.speaker)}</div><p>${esc(line.text)}</p></div></div>`;animateStoryText($('#preview-scene .dialogue-box p'),chapter.textEffect);$('#previous-line').disabled=lineIndex===0;$('#next-line').disabled=lineIndex===chapter.lines.length-1;$('#preview-choices').innerHTML=lineIndex===chapter.lines.length-1?chapter.choices.map(o=>`<div class="preview-choice">${esc(o.text)}（${o.reward==='affection'?'好感':'木材'} +${o.amount}）</div>`).join(''):'';}
$('#preview-story').onclick=async()=>{try{const response=await fetch('/api/characters');if(!response.ok)throw new Error('角色資料讀取失敗。');previewCharacters=validateCharacters((await response.json()).config);assertCharacterReferences($('#story-text').value,previewCharacters);preview=resolveCharacterChapters(parseStory($('#story-text').value),previewCharacters);chapterIndex=0;lineIndex=0;$('#preview-chapter').innerHTML=preview.map((c,i)=>`<option value="${i}">${esc(c.title)}</option>`).join('');$('#author-preview').hidden=false;showPreview();message(`格式正確，共 ${preview.length} 章；請在旁邊查看對話與立繪預覽。`);}catch(e){message(e.message,true);}};
$('#fullscreen-preview').onclick=()=>mountStoryReader({chapter:preview[chapterIndex],portrait:previewPortrait,onChoice:()=>message('試讀結束；未更改玩家存檔。')});
$('#preview-chapter').onchange=e=>{chapterIndex=Number(e.target.value);activeChapter=chapterIndex;lineIndex=0;showPreview();};$('#previous-line').onclick=()=>{lineIndex--;showPreview();};$('#next-line').onclick=()=>{lineIndex++;showPreview();};
$('#save-story').onclick=saveMainStory;
let cards=[],activeChapter=Math.max(0,(Number(new URLSearchParams(location.search).get('chapter'))||1)-1),previewTimer;
const castOptions=()=>previewCharacters.characters.map(c=>({id:`{{${c.id}}}`,name:c.name}));
function renderCards(){
 const text=$('#story-text').value;
 const chunks=text.split(/(?=^# )/m).filter(part=>part.trim());
 cards=chunks.map(part=>{const lines=part.trimEnd().split('\n'),title=lines.shift().replace(/^# /,'');let cast=null,effect='none',castLocked=false;const body=[];for(const line of lines){if(line.startsWith('@出場：'))cast=line.slice(4).split('、').filter(Boolean);else if(line.startsWith('@文字特效：'))effect=line.slice(6);else if(line.startsWith('@出場鎖定：'))castLocked=line.slice(6)==='是';else body.push(line);}return {title,body:body.join('\n'),cast:cast??castOptions().filter(c=>part.includes(c.id)).map(c=>c.id),effect,castLocked};});
 const host=$('#chapter-cards');host.innerHTML='';
 cards.forEach((card,index)=>{
  const el=document.createElement('article');el.className='chapter-card';el.dataset.chapter=index;
  el.innerHTML=`<header><strong>第 ${index+1} 章</strong><span class="chapter-count"></span><button type="button" class="chapter-delete">刪除章節</button></header><label for="chapter-title-${index}">章節名稱</label><input class="chapter-title" id="chapter-title-${index}" maxlength="80" value="${esc(card.title)}"><div class="cast-heading"><strong>誰會出場？</strong><button type="button" class="cast-lock" aria-pressed="false">確認並鎖定</button></div><p class="cast-help note"></p><fieldset class="chapter-cast"><legend class="cast-legend">勾選角色管理中的角色</legend>${castOptions().map(c=>`<label><input type="checkbox" value="${esc(c.id)}" ${card.cast.includes(c.id)?'checked':''}>${esc(c.name)}</label>`).join('')}</fieldset><div class="cast-buttons" aria-label="點擊插入出場角色" hidden></div><label for="chapter-effect-${index}">對話文字特效</label><select class="chapter-effect" id="chapter-effect-${index}"><option value="none">直接顯示</option><option value="fade">柔和淡入</option><option value="rise">輕輕浮現</option></select><label for="chapter-body-${index}">對話與結尾選項</label><div class="chapter-body-wrap"><textarea class="chapter-body" id="chapter-body-${index}" spellcheck="false" aria-describedby="chapter-tip-${index}">${esc(card.body)}</textarea><div class="chapter-suggestions" hidden aria-label="角色名稱建議"></div></div><p class="note" id="chapter-tip-${index}">輸入角色名稱的一個字即可選擇。每行一句，最後加上結尾選項。</p><div class="chapter-save-row"><button type="button" class="btn chapter-save">儲存章節</button><span class="chapter-save-status" role="status">修改後請儲存，或等待每 3 分鐘的瀏覽器暫存。</span></div>`;
  host.append(el);el.querySelector('.chapter-save').onclick=()=>saveMainChapter(index);el.querySelector('.chapter-effect').value=card.effect;
  const updateCount=()=>el.querySelector('.chapter-count').textContent=`${el.querySelectorAll('.chapter-cast input:checked').length} 位出場角色`;
  updateCount();
  const update=()=>{activeChapter=index;card.title=el.querySelector('.chapter-title').value;card.body=el.querySelector('.chapter-body').value;card.effect=el.querySelector('.chapter-effect').value;card.cast=[...el.querySelectorAll('.chapter-cast input:checked')].map(c=>c.value);updateCount();el.querySelector('.chapter-save-status').textContent='此章節有未儲存變更。';syncCards();};
  el.querySelector('.chapter-title').oninput=update;el.querySelector('.chapter-effect').onchange=update;el.querySelectorAll('.chapter-cast input').forEach(c=>c.onchange=update);
  const area=el.querySelector('.chapter-body'),list=el.querySelector('.chapter-suggestions');let matches=[],start=0,end=0,composing=false;
  const lock=el.querySelector('.cast-lock'),buttons=el.querySelector('.cast-buttons'),fieldset=el.querySelector('.chapter-cast');
  function showCastLock(){
   lock.textContent=card.castLocked?'🔒 已鎖定出場角色 · 點此修改':'🔓 確認並鎖定出場角色';lock.setAttribute('aria-pressed',String(card.castLocked));
   fieldset.hidden=card.castLocked;fieldset.disabled=card.castLocked;buttons.hidden=!card.castLocked;
   el.querySelector('.cast-help').textContent=card.castLocked?'點姓名按鈕，即可在文字游標處插入角色；修改名單請先解鎖。':'選好本章角色後，按「確認並鎖定」。';
   buttons.replaceChildren();
   for(const character of castOptions().filter(c=>card.cast.includes(c.id))){const button=document.createElement('button');button.type='button';button.className='cast-name';button.textContent=character.name;button.onclick=()=>{
    const from=area.selectionStart,to=area.selectionEnd,atStart=area.value.slice(0,from).split('\n').at(-1).trim()==='',suffix=atStart&&!/^[：:]/.test(area.value.slice(to))?'：':'';
    area.setRangeText(character.id+suffix,from,to,'end');list.hidden=true;area.focus();update();
   };buttons.append(button);}
   if(!buttons.children.length)buttons.textContent='本章沒有勾選出場角色。';
  }
  lock.onclick=()=>{card.castLocked=!card.castLocked;list.hidden=true;showCastLock();update();};showCastLock();
  el.querySelector('.chapter-delete').onclick=()=>{
   if(!confirm(`刪除「${card.title||'未命名章節'}」？此操作先修改草稿，儲存後才更新專案。已發布章節刪除可能影響玩家閱讀進度。`))return;
   cards.splice(index,1);activeChapter=Math.min(index,Math.max(0,cards.length-1));syncCards();renderCards();
   const next=$('#chapter-cards').children[activeChapter];(next?.querySelector('.chapter-title')||$('#add-chapter')).focus();
  };

  const suggest=()=>{list.replaceChildren();list.hidden=true;end=area.selectionStart;const prefix=area.value.slice(0,end),token=prefix.match(/[\p{L}\p{N}_]+$/u)?.[0];if(!token||composing)return;start=end-token.length;matches=castOptions().filter(c=>(!card.castLocked||card.cast.includes(c.id))&&(c.name.includes(token)||c.id.includes(token))).slice(0,8);for(const candidate of matches){const button=document.createElement('button');button.type='button';button.textContent=candidate.name;button.onmousedown=e=>e.preventDefault();button.onclick=()=>{const atLineStart=area.value.slice(0,start).split('\n').at(-1).trim()==='';const suffix=atLineStart&&!/^[：:]/.test(area.value.slice(end))?'：':'';area.setRangeText(candidate.id+suffix,start,end,'end');list.hidden=true;area.focus();const checkbox=[...el.querySelectorAll('.chapter-cast input')].find(c=>c.value===candidate.id);if(checkbox)checkbox.checked=true;update();};list.append(button);}list.hidden=!matches.length;};
  area.oninput=()=>{update();suggest();};area.oncompositionstart=()=>{composing=true;list.hidden=true;};area.oncompositionend=()=>{composing=false;suggest();};area.onkeyup=e=>{if(['ArrowLeft','ArrowRight'].includes(e.key))suggest();};area.onkeydown=e=>{if(e.key==='Escape')list.hidden=true;if(e.key==='ArrowDown'&&!list.hidden){e.preventDefault();list.querySelector('button')?.focus();}};list.onkeydown=e=>{if(e.key==='Escape'){list.hidden=true;area.focus();}if(['ArrowDown','ArrowUp'].includes(e.key)){e.preventDefault();const buttons=[...list.children],i=buttons.indexOf(document.activeElement);buttons[(i+(e.key==='ArrowDown'?1:-1)+buttons.length)%buttons.length]?.focus();}};
  el.addEventListener('focusin',()=>{if(activeChapter!==index){activeChapter=index;schedulePreview();}});
 });
 $('#add-chapter').disabled=false;activeChapter=Math.min(activeChapter,Math.max(0,cards.length-1));schedulePreview();
}
function syncCards(){
 $('#story-text').value=cards.map(c=>`# ${c.title}\n@出場：${c.cast.join('、')}\n@文字特效：${c.effect}\n@出場鎖定：${c.castLocked?'是':'否'}\n${c.body}`).join('\n\n');dirty=true;message('尚未儲存的變更。');schedulePreview();
}
function schedulePreview(){clearTimeout(previewTimer);$('#fullscreen-preview').disabled=true;$('#previous-line').disabled=true;$('#next-line').disabled=true;$('#preview-status').textContent='正在更新草稿預覽……';previewTimer=setTimeout(()=>{
 try{const text=$('#story-text').value;assertCharacterReferences(text,previewCharacters);const next=resolveCharacterChapters(parseStory(text),previewCharacters);preview=next;chapterIndex=Math.min(activeChapter,next.length-1);lineIndex=0;$('#preview-chapter').innerHTML=next.map((c,i)=>`<option value="${i}">${esc(c.title)}</option>`).join('');$('#preview-chapter').value=String(chapterIndex);$('#author-preview').hidden=false;$('#fullscreen-preview').disabled=false;showPreview();$('#preview-status').textContent='草稿即時預覽 · 尚未儲存至專案';}
 catch(error){$('#author-preview').hidden=true;$('#preview-status').textContent='預覽暫停：'+error.message;}
 },250);}
$('#add-chapter').onclick=()=>{if(cards.length>=50){message('一次最多 50 章。',true);return;}cards.push({title:`第 ${cards.length+1} 章 · 新故事`,cast:[],effect:'none',body:'旁白：在這裡開始新的故事。\n選項：繼續旅程｜木材+0'});activeChapter=cards.length-1;syncCards();renderCards();$('#chapter-cards').lastElementChild.querySelector('.chapter-title').focus();};


let refreshingCharacters=false;
async function refreshCharacterList(){
 if(refreshingCharacters||revision===null)return;refreshingCharacters=true;
 try{
  const response=await fetch('/api/characters',{cache:'no-store'});if(!response.ok)throw new Error('角色清單更新失敗，請稍後重試。');
  const next=validateCharacters((await response.json()).config);
  if(JSON.stringify(next)!==JSON.stringify(previewCharacters)){
   const focused=document.activeElement,id=focused?.id,selection=focused?.tagName==='TEXTAREA'?[focused.selectionStart,focused.selectionEnd]:null;
   previewCharacters=next;renderCards();
   const restored=id?document.getElementById(id):null;if(restored){restored.focus({preventScroll:true});if(selection)restored.setSelectionRange(...selection);}
  }
  $('#character-list-status').textContent=`已同步角色管理 · ${next.characters.length} 位角色（包含未在地圖登場的角色）`;
 }catch(error){$('#character-list-status').textContent=error.message;}finally{refreshingCharacters=false;}
}
$('#refresh-character-list').onclick=refreshCharacterList;
window.addEventListener('focus',refreshCharacterList);

window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue='';}});load();
let personalConfig={version:1,characters:[]},personalId=null,personalBaseline=null,personalDraft={biography:'',sideStories:[]},personalDirty=false,personalMode='main',personalPreview=null;
const emptyStories=()=>({biography:'',sideStories:[]});
const personalData=npc=>({...emptyStories(),...npc?.stories,chronicles:structuredClone(npc?.chronicles||[])});
const personalMessage=(text,error=false)=>{const el=$('#personal-story-result');el.textContent=text;el.className=error?'editor-error':'editor-success';};
function markPersonalChanged(){personalDirty=true;personalMessage('角色故事草稿尚未儲存。');}
function updatePersonalPreview(event=null){
 const host=$('#personal-story-preview');host.replaceChildren();personalPreview=null;
 try{
  if(personalMode==='biography'){
   const text=personalDraft.biography,p=document.createElement('p');p.textContent=text||'尚未填寫人物誌。';host.append(p);
   if(text.trim())personalPreview={title:(personalConfig.characters.find(c=>c.id===personalId)?.name||'角色')+' · 人物誌',lines:[{speaker:'旁白',portrait:'none',text}],choices:[{text:'返回工作室'}]};
  }else if(event){
   assertCharacterReferences(event.text,personalConfig);personalPreview=resolveCharacterChapters(parseStory(event.text),personalConfig)[0];const title=document.createElement('h4');title.textContent=event.title+' · '+event.hearts+' 心';host.append(title);
   for(const line of personalPreview.lines){const p=document.createElement('p');p.textContent=line.speaker+'：'+line.text;host.append(p);}
  }else host.textContent='選擇一個支線事件預覽。';
 }catch(error){host.textContent='預覽暫停：'+error.message;}
 $('#read-personal-story').disabled=!personalPreview;
}
function renderPersonalStories(){
 $('#personal-biography').value=personalDraft.biography;renderPersonalChronicles();const host=$('#personal-side-stories');host.replaceChildren();
 personalDraft.sideStories.forEach(event=>{
  const card=document.createElement('article');card.className='personal-event';
  card.innerHTML=`<label>事件名稱<input class="personal-event-title" maxlength="80" value="${esc(event.title)}"></label><label>解鎖心數<input class="personal-event-hearts" type="number" min="0" max="10" step="0.5" value="${event.hearts}"></label><label>支線劇本<textarea class="personal-event-text" spellcheck="false">${esc(event.text)}</textarea></label><div class="editor-toolbar"><button type="button" class="btn secondary" data-event-preview>預覽這個事件</button><button type="button" class="btn secondary" data-event-delete>刪除事件</button></div>`;
  host.append(card);
  card.querySelector('.personal-event-title').oninput=e=>{event.title=e.target.value;markPersonalChanged();updatePersonalPreview(event);};
  card.querySelector('.personal-event-hearts').oninput=e=>{event.hearts=Number(e.target.value);markPersonalChanged();updatePersonalPreview(event);};
  card.querySelector('.personal-event-text').oninput=e=>{event.text=e.target.value;markPersonalChanged();updatePersonalPreview(event);};
  card.querySelector('[data-event-preview]').onclick=()=>updatePersonalPreview(event);
  card.querySelector('[data-event-delete]').onclick=()=>{if(!confirm('刪除「'+event.title+'」的支線草稿？儲存後才更新專案。'))return;personalDraft.sideStories=personalDraft.sideStories.filter(e=>e.id!==event.id);markPersonalChanged();renderPersonalStories();};
 });
 updatePersonalPreview(personalDraft.sideStories[0]);
}
function choosePersonalCharacter(id){personalId=id;const npc=personalConfig.characters.find(c=>c.id===id);personalBaseline=JSON.stringify(personalData(npc));personalDraft=personalData(npc);personalDirty=false;$('#save-personal-stories').disabled=!npc;$('#personal-biography').disabled=!npc;$('#add-personal-side-story').disabled=!npc;renderPersonalStories();offerPersonalRecovery();}
async function loadPersonalStories(){try{const response=await fetch('/api/characters',{cache:'no-store'});if(!response.ok)throw new Error('讀取角色故事失敗。');personalConfig=validateCharacters((await response.json()).config);$('#personal-story-character').replaceChildren(...personalConfig.characters.map(c=>new Option(c.name,c.id)));if(!personalConfig.characters.some(c=>c.id===personalId))personalId=personalConfig.characters[0]?.id||null;$('#personal-story-character').value=personalId||'';choosePersonalCharacter(personalId);personalMessage(personalId?'已載入角色故事，主線與角色故事分開儲存。':'請先到角色管理新增角色。');}catch(error){personalMessage(error.message,true);}}
$('#personal-story-character').onchange=e=>{if(personalDirty&&!confirm('放棄尚未儲存的角色故事，切換角色？')){e.target.value=personalId;return;}backupPersonalDraft();choosePersonalCharacter(e.target.value);personalMessage('已切換角色故事。');};
$('#personal-biography').oninput=e=>{personalDraft.biography=e.target.value;markPersonalChanged();updatePersonalPreview();};
$('#add-personal-side-story').onclick=()=>{if(personalDraft.sideStories.length>=50){personalMessage('每位角色最多 50 個支線事件。',true);return;}const event={id:'event_'+Date.now().toString(36)+'_'+Math.random().toString(36).slice(2,7),title:'新的個人事件',hearts:2,text:'# 新的個人事件\n旁白：在這裡開始角色的故事。\n選項：結束試讀｜木材+0'};personalDraft.sideStories.push(event);markPersonalChanged();renderPersonalStories();};
$('#reload-personal-stories').onclick=()=>{if(personalDirty&&!confirm('放棄未儲存的角色故事？'))return;loadPersonalStories();};
$('#save-personal-stories').onclick=async()=>{
 const button=$('#save-personal-stories');button.disabled=true;try{
  const draft=structuredClone(personalDraft),id=personalId,baseline=personalBaseline,response=await fetch('/api/characters',{cache:'no-store'});if(!response.ok)throw new Error('角色資料讀取失敗。');const latest=await response.json(),config=validateCharacters(latest.config),npc=config.characters.find(c=>c.id===id);if(!npc)throw new Error('角色已被刪除，請先備份文字再重新載入。');
  if(JSON.stringify(personalData(npc))!==baseline)throw new Error('此角色故事已在其他視窗更新；請先備份並重新載入合併。');
  const {chronicles,...stories}=draft;npc.stories=stories;npc.chronicles=chronicles;const normalized=validateCharacters(config),savedDraft=personalData(normalized.characters.find(c=>c.id===id));
  const saved=await fetch('/api/characters',{method:'PUT',headers:{'Content-Type':'application/json','X-Author-Token':document.querySelector('[name=author-token]').content},body:JSON.stringify({config:normalized,revision:latest.revision})}),data=await saved.json();if(!saved.ok)throw new Error(data.error||'角色故事儲存失敗。');
  const cached=personalConfig.characters.find(c=>c.id===id);if(cached){cached.stories=structuredClone(normalized.characters.find(c=>c.id===id).stories);cached.chronicles=structuredClone(savedDraft.chronicles);}if(personalId===id){const edited=JSON.stringify(personalDraft)!==JSON.stringify(draft);personalBaseline=JSON.stringify(savedDraft);if(!edited){personalDraft=savedDraft;renderPersonalStories();}personalDirty=edited;if(personalDirty)backupPersonalDraft();else clearPersonalDraft();}personalMessage('角色故事已儲存並產生玩家版；未更新主線、基礎人設或角色圖片。'+(personalDirty?'仍有新草稿尚未儲存。':''));
 }catch(error){personalMessage(error.message,true);}finally{button.disabled=!personalId;}
};
$('#read-personal-story').onclick=()=>{if(!personalPreview)return;previewCharacters=personalConfig;mountStoryReader({chapter:personalPreview,portrait:previewPortrait});};
for(const tab of document.querySelectorAll('[data-story-mode]'))tab.onclick=()=>{personalMode=tab.dataset.storyMode;$('#main-story-panel').hidden=personalMode!=='main';$('#personal-story-panel').hidden=personalMode==='main';$('#biography-editor').hidden=personalMode!=='biography';$('#side-story-editor').hidden=personalMode!=='side';$('#personal-story-heading').textContent=personalMode==='biography'?'人物誌 · 角色以前的故事':'角色支線 · 幾心事件';document.querySelectorAll('[data-story-mode]').forEach(t=>t.setAttribute('aria-pressed',String(t===tab)));updatePersonalPreview(personalDraft.sideStories[0]);};
window.addEventListener('beforeunload',event=>{if(personalDirty){event.preventDefault();event.returnValue='';}});

function renderPersonalChronicles(){
 const host=$('#personal-chronicles');host.replaceChildren();
 for(const entry of personalDraft.chronicles||[]){const card=document.createElement('article');card.className='personal-event';
 card.innerHTML=`<label>篇章標題<input class="chronicle-title personal-event-title" maxlength="60" value="${esc(entry.title)}"></label><label>解鎖心數<input class="chronicle-hearts" type="number" min="0" max="10" step="0.1" value="${entry.unlockAffection/10}"></label><label>過去的故事<textarea class="chronicle-text" maxlength="1500">${esc(entry.text)}</textarea></label><fieldset class="chapter-cast"><legend>故事相關人物</legend>${personalConfig.characters.filter(c=>c.id!==personalId).map(c=>`<label><input type="checkbox" value="${esc(c.id)}" ${entry.people.includes(c.id)?'checked':''}>${esc(c.name)}</label>`).join('')}</fieldset><div class="editor-toolbar"><button type="button" class="btn secondary" data-chronicle-preview>預覽篇章</button><button type="button" class="btn secondary" data-chronicle-delete>刪除篇章</button></div>`;
 host.append(card);const preview=()=>{const h=$('#personal-story-preview');h.replaceChildren();const title=document.createElement('h4'),text=document.createElement('p');title.textContent=entry.title;text.textContent=entry.text;h.append(title,text);personalPreview={title:entry.title,lines:[{speaker:'旁白',portrait:'none',text:entry.text||'尚未填寫'}],choices:[{text:'返回工作室'}]};$('#read-personal-story').disabled=false;};
 const change=()=>{entry.title=card.querySelector('.chronicle-title').value;entry.text=card.querySelector('.chronicle-text').value;entry.unlockAffection=Math.round(Number(card.querySelector('.chronicle-hearts').value)*10);entry.people=[...card.querySelectorAll('input[type=checkbox]:checked')].map(c=>c.value);markPersonalChanged();preview();};
 card.querySelectorAll('input,textarea').forEach(input=>input.oninput=change);card.querySelector('[data-chronicle-preview]').onclick=preview;card.querySelector('[data-chronicle-delete]').onclick=()=>{if(!confirm('刪除此人物誌篇章？儲存後才更新專案。'))return;personalDraft.chronicles=personalDraft.chronicles.filter(c=>c!==entry);markPersonalChanged();renderPersonalChronicles();updatePersonalPreview();};
 }
}
$('#add-personal-chronicle').onclick=()=>{if(!personalId)return;if(personalDraft.chronicles.length>=20){personalMessage('每位角色最多 20 篇人物誌。',true);return;}personalDraft.chronicles.push({title:'新的往事',text:'在這裡寫下過去的故事。',people:[],unlockAffection:0});markPersonalChanged();renderPersonalChronicles();};
loadPersonalStories();

// All story textareas share the same live, registry-backed insertion controls.
let shortcutCharacters=[],shortcutMaps=[];
const shortcutEditors=new Set();let shortcutLoading=false;
function shortcutOptions(select,items,placeholder){const selected=select.value;select.replaceChildren(new Option(placeholder,''),...items.map(item=>new Option(item.label,item.value)));if(items.some(item=>item.value===selected))select.value=selected;}
function populateStoryShortcuts(editor){
 const chapter=editor.area.closest('.chapter-card'),locked=chapter?.querySelector('.cast-lock')?.getAttribute('aria-pressed')==='true',allowed=locked?new Set([...chapter.querySelectorAll('.chapter-cast input:checked')].map(input=>input.value)):null;
 shortcutOptions(editor.npc,shortcutCharacters.filter(c=>!allowed||allowed.has(c.value)),locked?'選擇本章出場角色':'選擇角色管理中的角色');
 shortcutOptions(editor.map,shortcutMaps,'選擇地圖與場景中的地名');editor.npcButton.disabled=!editor.npc.value;editor.mapButton.disabled=!editor.map.value;
}
async function refreshStoryShortcuts(){
 if(shortcutLoading)return;shortcutLoading=true;
 const responses=await Promise.allSettled([fetch('/api/characters',{cache:'no-store'}).then(async r=>{if(!r.ok)throw new Error('角色清單讀取失敗');return validateCharacters((await r.json()).config).characters.map(c=>({value:`{{${c.id}}}`,label:c.name+' · '+c.id}));}),fetch('/api/world',{cache:'no-store'}).then(async r=>{if(!r.ok)throw new Error('地點清單讀取失敗');const data=await r.json();if(!Array.isArray(data.config?.maps))throw new Error('地點清單格式不正確');return data.config.maps.filter(m=>typeof m.id==='string'&&typeof m.title==='string').map(m=>({value:m.id,label:m.title}));})]);
 shortcutCharacters=responses[0].status==='fulfilled'?responses[0].value:[];shortcutMaps=responses[1].status==='fulfilled'?responses[1].value:[];
 for(const editor of shortcutEditors){if(!editor.area.isConnected){shortcutEditors.delete(editor);continue;}populateStoryShortcuts(editor);editor.status.textContent=responses.some(r=>r.status==='rejected')?'部分名單讀取失敗；請按更新名單重試。':'角色與地點已同步。';}
 shortcutLoading=false;
}
function mountStoryShortcuts(area){
 if(area.dataset.storyShortcuts)return;area.dataset.storyShortcuts='true';
 const bar=document.createElement('div');bar.className='story-shortcuts';bar.setAttribute('role','group');bar.setAttribute('aria-label','劇情輸入快捷');
 bar.innerHTML='<div class="shortcut-row"><label>角色<select class="shortcut-npc"></select></label><button type="button" class="btn secondary shortcut-insert-npc">插入角色 ID</button><label>地點<select class="shortcut-map"></select></label><button type="button" class="btn secondary shortcut-insert-map">插入地點名稱</button></div><div class="shortcut-row"><label>屬性<input class="shortcut-attribute" value="好感" maxlength="24" placeholder="自填屬性"></label><label>數值<input class="shortcut-amount" type="number" value="1" min="0" max="999999" step="1"></label><button type="button" class="btn secondary shortcut-plus">插入 ｜屬性 + n</button><button type="button" class="btn secondary shortcut-minus">插入 ｜屬性 - n</button><button type="button" class="btn secondary shortcut-refresh">更新名單</button></div><p class="note">加減按鈕用來快速寫入文字。目前結尾選項可執行「好感、木材 +0～20」；自訂屬性與減法尚未接入遊戲效果，不能當成有效的結尾選項。</p><p class="shortcut-status" role="status" aria-live="polite"></p>';
 const parent=area.parentElement; if(parent.tagName==='LABEL')parent.before(bar);else area.before(bar);
 const editor={area,bar,npc:bar.querySelector('.shortcut-npc'),map:bar.querySelector('.shortcut-map'),npcButton:bar.querySelector('.shortcut-insert-npc'),mapButton:bar.querySelector('.shortcut-insert-map'),status:bar.querySelector('.shortcut-status')};shortcutEditors.add(editor);populateStoryShortcuts(editor);
 const insert=text=>{
  if(area.disabled||area.readOnly){editor.status.textContent='請先等待這個欄位載入。';return;}
  const start=area.selectionStart,end=area.selectionEnd;if(area.maxLength>=0&&area.value.length-(end-start)+text.length>area.maxLength){editor.status.textContent=`插入後會超過這個欄位的 ${area.maxLength} 字上限。`;return;}
  const scroll=area.scrollTop;area.setRangeText(text,start,end,'end');area.focus({preventScroll:true});area.scrollTop=scroll;area.dispatchEvent(new Event('input',{bubbles:true}));editor.status.textContent='已插入：'+text;
 };
 editor.npc.onchange=()=>editor.npcButton.disabled=!editor.npc.value;editor.map.onchange=()=>editor.mapButton.disabled=!editor.map.value;
 editor.npcButton.onclick=()=>{if(shortcutCharacters.some(c=>c.value===editor.npc.value))insert(editor.npc.value);};
 editor.mapButton.onclick=()=>{const map=shortcutMaps.find(m=>m.value===editor.map.value);if(map)insert('（'+map.label+'）');};
 for(const [selector,sign] of [['.shortcut-plus','+'],['.shortcut-minus','-']])bar.querySelector(selector).onclick=()=>{
  const attribute=bar.querySelector('.shortcut-attribute').value.trim(),amount=bar.querySelector('.shortcut-amount').value;
  if(!attribute||/[｜|+\-：:\r\n]/.test(attribute)||!/^\d{1,6}$/.test(amount)){editor.status.textContent='請填寫屬性名稱與 0～999999 的整數；屬性名稱不可含分隔符號。';return;}
  insert('｜'+attribute+sign+Number(amount));
 };
 bar.querySelector('.shortcut-refresh').onclick=refreshStoryShortcuts;
}
function discoverStoryShortcuts(root=document){if(root instanceof HTMLTextAreaElement)mountStoryShortcuts(root);root.querySelectorAll?.('textarea').forEach(mountStoryShortcuts);}
discoverStoryShortcuts();
new MutationObserver(records=>{for(const record of records){if(record.type==='attributes'&&record.target.matches('.cast-lock')){for(const editor of shortcutEditors)if(editor.area.closest('.chapter-card')===record.target.closest('.chapter-card'))populateStoryShortcuts(editor);}else for(const node of record.addedNodes)if(node.nodeType===1)discoverStoryShortcuts(node);}for(const editor of shortcutEditors)if(!editor.area.isConnected)shortcutEditors.delete(editor);}).observe(document.querySelector('.author-main'),{childList:true,subtree:true,attributes:true,attributeFilter:['aria-pressed']});
window.addEventListener('focus',refreshStoryShortcuts);refreshStoryShortcuts();

const draftStorage=(()=>{try{return localStorage;}catch(error){return {getItem(){throw error;},setItem(){throw error;},removeItem(){throw error;}};}})();
const draftStore=createStudioDraftStore(draftStorage,'afterlight-studio-draft-v1:'+(globalThis.__studioDemo?'demo':'project'));
const draftTime=record=>new Date(record.savedAt).toLocaleTimeString('zh-TW',{timeZone:'Asia/Taipei',hour:'2-digit',minute:'2-digit',second:'2-digit'});
function reportDraft(result,selector,label){$(selector).textContent=result.ok?`${label}已暫存於此瀏覽器 · ${draftTime(result.record)}（尚未儲存至專案）`:result.error;}
function backupMainDraft(){if(!dirty||revision===null)return;reportDraft(draftStore.write('main',{text:$('#story-text').value,baseRevision:revision,baseText:savedStoryText}),'#main-autosave-status','章節草稿');}
function backupPersonalDraft(){if(!personalDirty||!personalId)return;reportDraft(draftStore.write('personal:'+personalId,{draft:structuredClone(personalDraft),baseline:personalBaseline}),'#personal-autosave-status','角色故事');}
function clearMainDraft(){const result=draftStore.remove('main');$('#main-draft-recovery').hidden=true;$('#main-autosave-status').textContent=result.ok?'已儲存至專案；後續修改仍會每 3 分鐘暫存。':result.error;}
function clearPersonalDraft(){const result=draftStore.remove('personal:'+personalId);$('#personal-draft-recovery').hidden=true;$('#personal-autosave-status').textContent=result.ok?'角色故事已儲存；後續修改仍會每 3 分鐘暫存。':result.error;}
function offerDraft(host,record,description,restore,discard){host.replaceChildren();const p=document.createElement('p'),actions=document.createElement('div'),yes=document.createElement('button'),no=document.createElement('button');p.textContent=`找到 ${draftTime(record)} 的暫存。${description}`;actions.className='editor-toolbar';for(const button of [yes,no]){button.type='button';button.className='btn secondary';}yes.textContent='恢復暫存草稿';no.textContent='捨棄此暫存';yes.onclick=()=>{restore();host.hidden=true;};no.onclick=()=>{if(!confirm('確定捨棄這份瀏覽器暫存？'))return;discard();host.hidden=true;};actions.append(yes,no);host.append(p,actions);host.hidden=false;}
function offerMainRecovery(){
 const result=draftStore.read('main'),host=$('#main-draft-recovery');host.hidden=true;if(!result.ok){$('#main-autosave-status').textContent=result.error;return;}const record=result.record,payload=record?.payload;if(!payload||typeof payload.text!=='string'||sameMainDraft(payload.text,$('#story-text').value))return;
 const stale=payload.baseText!==savedStoryText;offerDraft(host,record,stale?'正式劇本已更新；恢復後請先下載備份並比對合併，直接儲存會被版本檢查拒絕。':'恢復只會放回編輯器，不會覆蓋正式劇本。',()=>{if(dirty&&!confirm('以暫存取代目前未儲存的編輯內容？'))return;$('#story-text').value=payload.text;if(stale){revision=payload.baseRevision||'stale-browser-draft';savedStoryText=typeof payload.baseText==='string'?payload.baseText:'';}dirty=true;renderCards();message(stale?'已恢復較舊版本草稿，請先備份並合併最新版，避免覆蓋其他人的更新。':'已恢復章節暫存，請檢查後按儲存。',stale);},()=>draftStore.remove('main'));
}
function offerPersonalRecovery(){
 const result=draftStore.read('personal:'+personalId),host=$('#personal-draft-recovery');host.hidden=true;if(!result.ok){$('#personal-autosave-status').textContent=result.error;return;}const record=result.record,payload=record?.payload;if(!payload?.draft||typeof payload.draft.biography!=='string'||!Array.isArray(payload.draft.sideStories)||!Array.isArray(payload.draft.chronicles)||JSON.stringify(payload.draft)===JSON.stringify(personalDraft))return;
 offerDraft(host,record,payload.baseline===personalBaseline?'可恢復此角色的支線與人物誌草稿。':'角色故事已有更新；恢復後請先比對合併，過期寫入會被拒絕。',()=>{personalDraft=structuredClone(payload.draft);personalBaseline=payload.baseline;personalDirty=true;renderPersonalStories();personalMessage('已恢復角色故事暫存，尚未儲存至專案。');},()=>draftStore.remove('personal:'+personalId));
}
function chapterBlocks(text){return text.replace(/^\uFEFF/,'').split(/(?=^# )/m).filter(block=>block.trim());}
function chapterText(card){return `# ${card.title}\n@出場：${card.cast.join('、')}\n@文字特效：${card.effect}\n@出場鎖定：${card.castLocked?'是':'否'}\n${card.body}`;}
function sameMainDraft(left,right){
 try{const normalize=text=>{const blocks=chapterBlocks(text);return parseStory(text).map((chapter,i)=>({title:chapter.title,lines:chapter.lines,choices:chapter.choices,cast:chapter.cast??castOptions().filter(c=>blocks[i]?.includes(c.id)).map(c=>c.id),textEffect:chapter.textEffect||'none',castLocked:chapter.castLocked||false}));};return JSON.stringify(normalize(left))===JSON.stringify(normalize(right));}catch{return left.trim()===right.trim();}
}
async function commitMainStory(text){
 if(mainSaving){message('劇本正在儲存，請稍候。');backupMainDraft();return false;}mainSaving=true;$('#save-story').disabled=true;
 try{parseStory(text);assertCharacterReferences(text,previewCharacters);const response=await fetch('/api/story',{method:'PUT',headers:{'Content-Type':'application/json','X-Author-Token':document.querySelector('[name=author-token]').content},body:JSON.stringify({text,revision})}),data=await response.json();if(!response.ok)throw new Error(data.error||'儲存失敗。');revision=data.revision;savedStoryText=text;dirty=!sameMainDraft($('#story-text').value,text);if(dirty)backupMainDraft();else clearMainDraft();return data;}
 catch(error){message(error.message,true);backupMainDraft();return false;}finally{mainSaving=false;$('#save-story').disabled=false;}
}
async function saveMainStory(){const data=await commitMainStory($('#story-text').value);if(data)message(`已儲存 content/story.txt，並產生含 ${data.chapters} 章的 play.html。${dirty?'還有新變更尚未儲存。':''}尚未部署或發布。`);}
async function saveMainChapter(index){
 const card=cards[index],blocks=chapterBlocks(savedStoryText),status=$('#chapter-cards').children[index]?.querySelector('.chapter-save-status');if(!card||!status)return;
 const appending=index===blocks.length&&cards.length===blocks.length+1&&cards.slice(0,-1).every((c,i)=>blocks[i]?.split('\n')[0].replace(/^# /,'').trim()===c.title.trim());
 if(!appending&&(blocks.length!==cards.length||cards.some((c,i)=>i!==index&&blocks[i]?.split('\n')[0].replace(/^# /,'').trim()!==c.title.trim()))){status.textContent='章節數量或順序有變更，請先按「儲存完整劇本」。';backupMainDraft();return;}
 const button=$('#chapter-cards').children[index].querySelector('.chapter-save'),snapshot=chapterText(card);button.disabled=true;status.textContent='正在儲存此章節……';blocks[index]=snapshot;
 const data=await commitMainStory(blocks.map(block=>block.trimEnd()).join('\n\n'));button.disabled=false;
 if(data){status.textContent=cards[index]&&chapterText(cards[index])===snapshot?'此章節已儲存至專案。':'已儲存此章節的快照，仍有新修改尚未儲存。';message(`第 ${index+1} 章已儲存；其他章節的未儲存修改保留在編輯器。`);}else status.textContent='尚未儲存成功，請查看錯誤訊息；草稿已嘗試暫存。';
}
setInterval(()=>{backupMainDraft();backupPersonalDraft();},STUDIO_AUTOSAVE_MS);
window.addEventListener('pagehide',()=>{backupMainDraft();backupPersonalDraft();});
window.addEventListener('beforeunload',()=>{backupMainDraft();backupPersonalDraft();});
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden'){backupMainDraft();backupPersonalDraft();}});
