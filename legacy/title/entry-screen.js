import {camperSceneArt} from '../../src/arrival.js';
import {escapeHTML} from '../../src/story-content.js';
import {DEFAULT_ART} from '../../src/art-config.js';
import {gameBuildLabel} from '../../src/build-info.js';

export const ENTRY_PROVIDERS=[{id:'google',name:'Google'},{id:'line',name:'LINE'},{id:'facebook',name:'Facebook'},{id:'phone',name:'手機'}];
// Replace this adapter when real OAuth / SMS services are available. No tokens or identities are fabricated.
export async function previewEntryLogin(provider){if(!ENTRY_PROVIDERS.some(p=>p.id===provider))throw new Error('不支援的登入方式。');return {provider,mode:'preview',authenticated:false};}
const providerIcon=id=>({google:'<span class="provider-google">G</span>',line:'<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M27 14c0-6-5-10-12-10S3 8 3 14s5 10 12 10h2l-1 5 7-6c3-2 4-5 4-9Z" fill="currentColor"/><text x="15" y="17" text-anchor="middle" font-size="8" font-family="sans-serif" fill="#fff">LINE</text></svg>',facebook:'<span class="provider-facebook">f</span>',phone:'<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="9" y="3" width="15" height="26" rx="3"/><path d="M14 7h5m-4 18h3"/></svg>'}[id]);

export function showEntryScreen({host,hasSave,day,background='',name='',disposable=false,entry=DEFAULT_ART.entry,requestLogin=previewEntryLogin,listProfiles=()=>[],createProfile=()=>{throw new Error('旅人儲存尚未準備好。');},renderProfile=()=>''}){
 return new Promise(resolve=>{
  const settings={...DEFAULT_ART.entry,...entry},slides=settings.slides.length?settings.slides:[{title:'公路盡頭',caption:'尋找能停下來的地方。',image:background||camperSceneArt('road'),focusX:50,focusY:50}];
  host.innerHTML=`<main class="entry-screen entry-cg-screen" data-login-phase="idle"><div class="entry-art" aria-hidden="true">${slides.map((s,i)=>`<img class="entry-cg${i?'':' is-active'}" alt="" ${i?'loading="lazy"':'fetchpriority="high"'} decoding="async">`).join('')}</div><div class="entry-veil" aria-hidden="true"></div><span class="entry-edition">DEVELOPMENT PREVIEW</span><header class="entry-heading"><span>${escapeHTML(settings.subtitle)}</span><h1>${escapeHTML(settings.title)}</h1><p>${escapeHTML(settings.tagline)}</p></header><div class="entry-bottom"><section class="entry-slideshow" aria-label="遊戲 CG 輪播"><p class="entry-cg-label"></p><p class="entry-cg-caption"></p><div class="entry-carousel-controls"><button type="button" class="entry-slide-prev" aria-label="上一張 CG">‹</button><div class="entry-dots">${slides.map((s,i)=>`<button type="button" data-entry-slide="${i}" aria-label="查看${escapeHTML(s.title)}" aria-pressed="${!i}"><span></span></button>`).join('')}</div><button type="button" class="entry-slide-next" aria-label="下一張 CG">›</button><button type="button" class="entry-slide-pause" aria-label="暫停輪播">Ⅱ</button></div></section><form class="entry-form"><p class="entry-save">${hasSave?`你的旅程還在這裡 · 第 ${Number(day)||1} 日`:'從這裡開始，尋找下一個家。'}</p><button class="entry-submit" type="submit"><span class="entry-submit-label">登入遊戲</span><span aria-hidden="true">→</span></button><p class="entry-login-status" role="status" aria-live="polite">選擇一種方式，開始旅程。</p><div class="entry-profile-row"><button class="entry-change-login" type="button" hidden>更換登入方式</button></div><small>測試登入 · 不會連結外部帳號<br>${disposable?'本次測試暫存，重新開啟即重備':'進度儲存於目前瀏覽器'}</small></form><section class="entry-travelers" hidden aria-label="選擇旅人"><div class="entry-travelers-heading"><div><small>YOUR JOURNEYS</small><h2>選擇旅人</h2></div><button type="button" class="entry-travelers-back">返回</button></div><div class="entry-traveler-list"></div><button type="button" class="entry-add-traveler">＋ 建立新旅人</button><form class="entry-create-traveler" hidden><label for="traveler-name">旅人，該怎麼稱呼你？</label><input id="traveler-name" name="name" maxlength="16" autocomplete="nickname" placeholder="輸入旅人稱呼" required><button class="entry-traveler-start" type="submit">建立並開始旅程 <span>→</span></button></form><p class="entry-traveler-error" role="status" aria-live="polite"></p><small>${disposable?'本次可分別測試多位旅人。<br>重新開啟後，測試內容會重新準備。':'每位旅人的故事、外觀與生活進度分開保存。<br>目前儲存在此瀏覽器。'}</small></section></div><dialog class="entry-login-dialog" aria-labelledby="entry-login-title"><button type="button" class="entry-login-close" aria-label="關閉登入選單">×</button><span class="entry-dialog-eyebrow">WELCOME, TRAVELER</span><h2 id="entry-login-title">登入遊戲</h2><p>選擇登入方式</p><div class="entry-providers">${ENTRY_PROVIDERS.map(p=>`<button type="button" data-login-provider="${p.id}"><span class="provider-icon provider-${p.id}-icon" aria-hidden="true">${providerIcon(p.id)}</span><span>使用 ${p.name} 登入</span><span class="provider-arrow" aria-hidden="true">↗</span></button>`).join('')}</div><p class="entry-login-error" role="status" aria-live="polite"></p><small>目前為測試通道，點選即可繼續。<br>不會要求帳號、手機號碼或驗證碼。</small></dialog></main>`;
  const root=host.querySelector('.entry-screen'),dialog=root.querySelector('dialog'),form=root.querySelector('form'),input=root.querySelector('input'),submit=root.querySelector('.entry-submit'),status=root.querySelector('.entry-login-status'),change=root.querySelector('.entry-change-login'),pause=root.querySelector('.entry-slide-pause');
  root.insertAdjacentHTML('beforeend',gameBuildLabel('title'));
  let phase='idle',selection=null,index=0,finished=false,paused=matchMedia('(prefers-reduced-motion: reduce)').matches;
  root.querySelectorAll('.entry-cg').forEach((img,i)=>{img.src=slides[i].image;img.style.objectPosition=`${slides[i].focusX??50}% ${slides[i].focusY??50}%`;});
  function showSlide(next){index=(next+slides.length)%slides.length;root.dataset.entrySlide=String(index);root.querySelectorAll('.entry-cg').forEach((img,i)=>img.classList.toggle('is-active',i===index));root.querySelector('.entry-cg-label').textContent=slides[index].title;root.querySelector('.entry-cg-caption').textContent=slides[index].caption;root.querySelectorAll('[data-entry-slide]').forEach((dot,i)=>dot.setAttribute('aria-pressed',String(i===index)));}
  function pauseLabel(){pause.textContent=paused?'▷':'Ⅱ';pause.setAttribute('aria-label',paused?'播放輪播':'暫停輪播');pause.setAttribute('aria-pressed',String(paused));}
  const timer=setInterval(()=>{if(!root.isConnected){clean();return;}if(!document.hidden&&!paused&&!dialog.open&&root.dataset.entryStage!=='profiles'&&document.activeElement!==input)showSlide(index+1);},settings.interval);
  const clean=()=>{clearInterval(timer);observer.disconnect();if(dialog.open)dialog.close();};
  const observer=new MutationObserver(()=>{if(!root.isConnected){finished=true;clean();}});observer.observe(host,{childList:true});
  root.querySelector('.entry-slide-prev').onclick=()=>showSlide(index-1);root.querySelector('.entry-slide-next').onclick=()=>showSlide(index+1);
  root.querySelectorAll('[data-entry-slide]').forEach(button=>button.onclick=()=>showSlide(Number(button.dataset.entrySlide)));
  pause.onclick=()=>{paused=!paused;pauseLabel();};showSlide(0);pauseLabel();
  const openLogin=()=>{root.querySelector('.entry-login-error').textContent='';dialog.showModal();};
  root.querySelector('.entry-login-close').onclick=()=>{if(phase!=='pending')dialog.close();};dialog.addEventListener('cancel',event=>{if(phase==='pending')event.preventDefault();});
  dialog.onclick=event=>{if(event.target===dialog&&phase!=='pending'){const r=dialog.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)dialog.close();}};
  change.onclick=openLogin;
  root.querySelectorAll('[data-login-provider]').forEach(button=>button.onclick=async()=>{
   if(phase==='pending'||finished)return;phase='pending';root.dataset.loginPhase=phase;submit.disabled=true;root.querySelectorAll('[data-login-provider]').forEach(b=>b.disabled=true);
   try{
    const result=await requestLogin(button.dataset.loginProvider);if(finished||!root.isConnected)return;
    if(result?.provider!==button.dataset.loginProvider||result.mode!=='preview')throw new Error('登入通道尚未準備完成。');
    selection=ENTRY_PROVIDERS.find(p=>p.id===result.provider);phase='ready';root.dataset.loginProvider=selection.id;root.querySelector('.entry-submit-label').textContent='進入遊戲';status.textContent=selection.name+' · 測試登入已就緒';change.hidden=false;dialog.close();
   }catch(error){if(!finished){phase=selection?'ready':'idle';root.querySelector('.entry-login-error').textContent=error.message||'登入未完成，請再試一次。';}}
   finally{if(!finished){root.dataset.loginPhase=phase;submit.disabled=false;root.querySelectorAll('[data-login-provider]').forEach(b=>b.disabled=false);}}
  });
  const picker=root.querySelector('.entry-travelers'),profileError=root.querySelector('.entry-traveler-error'),createForm=root.querySelector('.entry-create-traveler');
  const choose=profile=>{if(finished)return;finished=true;clean();resolve(profile);};
  const openCreate=()=>{createForm.hidden=false;root.querySelector('.entry-add-traveler').hidden=true;input.focus({preventScroll:true});};
  function showProfiles(){
   root.dataset.entryStage='profiles';form.hidden=true;root.querySelector('.entry-slideshow').hidden=true;picker.hidden=false;profileError.textContent='';
   const profiles=listProfiles(),list=root.querySelector('.entry-traveler-list');list.innerHTML=profiles.map(p=>`<button type="button" data-traveler-id="${escapeHTML(p.id)}"><span class="entry-traveler-portrait">${renderProfile(p)}</span><span><b>${escapeHTML(p.name)}</b><small>${p.hasSave?'第 '+p.day+' 日 · 繼續旅程':'新的旅程'}</small></span><span class="entry-traveler-arrow">→</span></button>`).join('');
   list.querySelectorAll('[data-traveler-id]').forEach(button=>button.onclick=()=>choose(profiles.find(p=>p.id===button.dataset.travelerId)));
   createForm.hidden=true;root.querySelector('.entry-add-traveler').hidden=false;if(!profiles.length)openCreate();
  }
  root.querySelector('.entry-add-traveler').onclick=openCreate;
  root.querySelector('.entry-travelers-back').onclick=()=>{picker.hidden=true;form.hidden=false;root.querySelector('.entry-slideshow').hidden=false;root.dataset.entryStage='login';};
  createForm.onsubmit=async event=>{event.preventDefault();const button=createForm.querySelector('button');if(finished||button.disabled)return;button.disabled=true;try{const profile=await createProfile(input.value);choose(profile);}catch(error){profileError.textContent=error.message||'無法儲存旅人，請保留原有瀏覽器資料。';}finally{button.disabled=false;}};
  form.onsubmit=event=>{event.preventDefault();if(finished||phase==='pending')return;if(phase!=='ready'){openLogin();return;}showProfiles();};
 });
}
