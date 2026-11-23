import {mountStoryReader} from './story-reader.js';
import {validateCharacters,resolveCharacterChapters,assertCharacterReferences} from './npc-content.js';
import {parseStory,escapeHTML as esc,portraitSVG,animateStoryText} from './story-content.js';
let previewCharacters={version:1,characters:[]};
const $=q=>document.querySelector(q);let revision=null,dirty=false,preview=[],chapterIndex=0,lineIndex=0;
const message=(text,error=false)=>{const el=$('#editor-result');el.textContent=text;el.className=error?'editor-error':'editor-success';};
async function load(){try{const response=await fetch('/api/story');if(!response.ok)throw new Error('無法讀取專案劇本。');const data=await response.json();const characterResponse=await fetch('/api/characters');if(!characterResponse.ok)throw new Error('角色資料讀取失敗。');previewCharacters=validateCharacters((await characterResponse.json()).config);$('#story-text').value=data.text;revision=data.revision;dirty=false;$('#story-text').disabled=false;$('#import-story').disabled=false;$('#preview-story').disabled=false;$('#save-story').disabled=false;message('已載入正式劇本；編輯後先預覽，再儲存至專案。');renderCards();$('#character-list-status').textContent=`已同步角色管理 · ${previewCharacters.characters.length} 位角色`;}catch(e){message(e.message,true);}}
$('#story-text').oninput=()=>{dirty=true;message('尚未儲存的變更。');renderCards();};
$('#reload-story').onclick=()=>{if(dirty&&!confirm('放棄尚未儲存的文字，重新載入專案劇本？'))return;load();};
$('#story-file').onchange=async e=>{const file=e.target.files[0];if(!file)return;try{if(file.size>400000)throw new Error('請使用 400 KB 以下的 UTF-8 文字檔。');$('#import-text').value=await file.text();$('#import-result').textContent=`已讀取 ${file.name}，請選擇匯入方式，再匯入草稿。`;}catch(error){$('#import-result').textContent=error.message;}finally{e.target.value='';}};
$('#import-story').onclick=()=>{try{const incoming=$('#import-text').value.trim();const imported=parseStory(incoming);assertCharacterReferences(incoming,previewCharacters);const replacing=$('#import-mode').value==='replace';const text=replacing?incoming:$('#story-text').value.trimEnd()+'\n\n'+incoming;parseStory(text);if(replacing&&!confirm('這會取代下方整份劇本草稿；尚未儲存至專案。要繼續嗎？'))return;$('#story-text').value=text;dirty=true;$('#import-text').value='';$('#author-preview').hidden=true;$('#import-result').textContent=`已${replacing?'取代':'接續'} ${imported.length} 章至草稿，尚未儲存。`;message('匯入完成。請預覽後儲存至專案。');renderCards();}catch(error){$('#import-result').textContent=error.message;}};
$('#export-story').onclick=()=>{const url=URL.createObjectURL(new Blob([$('#story-text').value],{type:'text/plain;charset=utf-8'})),a=document.createElement('a');a.href=url;a.download='story.txt';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
function previewPortrait(kind){if(!kind.startsWith('npc:'))return portraitSVG(kind);const npc=previewCharacters.characters.find(n=>n.id===kind.slice(4));if(!npc)return portraitSVG('unknown');return npc.portrait?`<img class="custom-portrait" src="${npc.portrait}" alt="${esc(npc.name)}立繪">`:portraitSVG(npc.preset==='gardener'?'linmu':npc.preset==='traveler'?'traveler':'unknown');}
function showPreview(){const chapter=preview[chapterIndex],line=chapter.lines[lineIndex];$('#preview-title').textContent=chapter.title;$('#preview-scene').innerHTML=`<div class="novel-stage"><div class="novel-location">開發預覽 · ${lineIndex+1}/${chapter.lines.length}</div><div class="standing ${line.portrait==='none'?'scenery':''}">${line.portrait==='none'?'<div class="scene-symbol">✦</div>':previewPortrait(line.portrait)}</div><div class="dialogue-box"><div class="speaker">${esc(line.speaker)}</div><p>${esc(line.text)}</p></div></div>`;animateStoryText($('#preview-scene .dialogue-box p'),chapter.textEffect);$('#previous-line').disabled=lineIndex===0;$('#next-line').disabled=lineIndex===chapter.lines.length-1;$('#preview-choices').innerHTML=lineIndex===chapter.lines.length-1?chapter.choices.map(o=>`<div class="preview-choice">${esc(o.text)}（${o.reward==='affection'?'好感':'木材'} +${o.amount}）</div>`).join(''):'';}
$('#preview-story').onclick=async()=>{try{const response=await fetch('/api/characters');if(!response.ok)throw new Error('角色資料讀取失敗。');previewCharacters=validateCharacters((await response.json()).config);assertCharacterReferences($('#story-text').value,previewCharacters);preview=resolveCharacterChapters(parseStory($('#story-text').value),previewCharacters);chapterIndex=0;lineIndex=0;$('#preview-chapter').innerHTML=preview.map((c,i)=>`<option value="${i}">${esc(c.title)}</option>`).join('');$('#author-preview').hidden=false;showPreview();message(`格式正確，共 ${preview.length} 章；請在旁邊查看對話與立繪預覽。`);}catch(e){message(e.message,true);}};
$('#fullscreen-preview').onclick=()=>mountStoryReader({chapter:preview[chapterIndex],portrait:previewPortrait,onChoice:()=>message('試讀結束；未更改玩家存檔。')});
$('#preview-chapter').onchange=e=>{chapterIndex=Number(e.target.value);activeChapter=chapterIndex;lineIndex=0;showPreview();};$('#previous-line').onclick=()=>{lineIndex--;showPreview();};$('#next-line').onclick=()=>{lineIndex++;showPreview();};
$('#save-story').onclick=async()=>{const button=$('#save-story');try{const text=$('#story-text').value;parseStory(text);button.disabled=true;const response=await fetch('/api/story',{method:'PUT',headers:{'Content-Type':'application/json','X-Author-Token':document.querySelector('[name=author-token]').content},body:JSON.stringify({text,revision})});const data=await response.json();if(!response.ok)throw new Error(data.error||'儲存失敗。');revision=data.revision;dirty=$('#story-text').value!==text;message(`已儲存 content/story.txt，並產生含 ${data.chapters} 章的 play.html。${dirty?'編輯器中還有新變更尚未儲存。':'重新整理開發遊戲即可讀到更新。'}尚未部署或發布。`);}catch(e){message(e.message,true);}finally{button.disabled=false;}};
let cards=[],activeChapter=Math.max(0,(Number(new URLSearchParams(location.search).get('chapter'))||1)-1),previewTimer;
const castOptions=()=>previewCharacters.characters.map(c=>({id:`{{${c.id}}}`,name:c.name}));
function renderCards(){
 const text=$('#story-text').value;
 const chunks=text.split(/(?=^# )/m).filter(part=>part.trim());
 cards=chunks.map(part=>{const lines=part.trimEnd().split('\n'),title=lines.shift().replace(/^# /,'');let cast=null,effect='none',castLocked=false;const body=[];for(const line of lines){if(line.startsWith('@出場：'))cast=line.slice(4).split('、').filter(Boolean);else if(line.startsWith('@文字特效：'))effect=line.slice(6);else if(line.startsWith('@出場鎖定：'))castLocked=line.slice(6)==='是';else body.push(line);}return {title,body:body.join('\n'),cast:cast??castOptions().filter(c=>part.includes(c.id)).map(c=>c.id),effect,castLocked};});
 const host=$('#chapter-cards');host.innerHTML='';
 cards.forEach((card,index)=>{
  const el=document.createElement('article');el.className='chapter-card';el.dataset.chapter=index;
  el.innerHTML=`<header><strong>第 ${index+1} 章</strong><span class="chapter-count"></span><button type="button" class="chapter-delete">刪除章節</button></header><label for="chapter-title-${index}">章節名稱</label><input class="chapter-title" id="chapter-title-${index}" maxlength="80" value="${esc(card.title)}"><div class="cast-heading"><strong>誰會出場？</strong><button type="button" class="cast-lock" aria-pressed="false">確認並鎖定</button></div><p class="cast-help note"></p><fieldset class="chapter-cast"><legend class="cast-legend">勾選角色管理中的角色</legend>${castOptions().map(c=>`<label><input type="checkbox" value="${esc(c.id)}" ${card.cast.includes(c.id)?'checked':''}>${esc(c.name)}</label>`).join('')}</fieldset><div class="cast-buttons" aria-label="點擊插入出場角色" hidden></div><label for="chapter-effect-${index}">對話文字特效</label><select class="chapter-effect" id="chapter-effect-${index}"><option value="none">直接顯示</option><option value="fade">柔和淡入</option><option value="rise">輕輕浮現</option></select><label for="chapter-body-${index}">對話與結尾選項</label><div class="chapter-body-wrap"><textarea class="chapter-body" id="chapter-body-${index}" spellcheck="false" aria-describedby="chapter-tip-${index}">${esc(card.body)}</textarea><div class="chapter-suggestions" hidden aria-label="角色名稱建議"></div></div><p class="note" id="chapter-tip-${index}">輸入角色名稱的一個字即可選擇。每行一句，最後加上結尾選項。</p>`;
  host.append(el);el.querySelector('.chapter-effect').value=card.effect;
  const updateCount=()=>el.querySelector('.chapter-count').textContent=`${el.querySelectorAll('.chapter-cast input:checked').length} 位出場角色`;
  updateCount();
  const update=()=>{activeChapter=index;card.title=el.querySelector('.chapter-title').value;card.body=el.querySelector('.chapter-body').value;card.effect=el.querySelector('.chapter-effect').value;card.cast=[...el.querySelectorAll('.chapter-cast input:checked')].map(c=>c.value);updateCount();syncCards();};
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
