import {camperSceneArt} from './arrival.js';
import {escapeHTML} from './story-content.js';
import {DEFAULT_ART} from './art-config.js';

export const ENTRY_PROVIDERS=[{id:'google',name:'Google'},{id:'line',name:'LINE'},{id:'facebook',name:'Facebook'},{id:'phone',name:'手機'}];
// Replace this adapter when real OAuth / SMS services are available. No tokens or identities are fabricated.
export async function previewEntryLogin(provider){if(!ENTRY_PROVIDERS.some(p=>p.id===provider))throw new Error('不支援的登入方式。');return {provider,mode:'preview',authenticated:false};}
const providerIcon=id=>({google:'<span class="provider-google">G</span>',line:'<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M27 14c0-6-5-10-12-10S3 8 3 14s5 10 12 10h2l-1 5 7-6c3-2 4-5 4-9Z" fill="currentColor"/><text x="15" y="17" text-anchor="middle" font-size="8" font-family="sans-serif" fill="#fff">LINE</text></svg>',facebook:'<span class="provider-facebook">f</span>',phone:'<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="9" y="3" width="15" height="26" rx="3"/><path d="M14 7h5m-4 18h3"/></svg>'}[id]);

export function showEntryScreen({host,hasSave,day,background='',name='',entry=DEFAULT_ART.entry,requestLogin=previewEntryLogin}){
 return new Promise(resolve=>{
  const settings={...DEFAULT_ART.entry,...entry},slides=settings.slides.length?settings.slides:[{title:'公路盡頭',caption:'尋找能停下來的地方。',image:background||camperSceneArt('road'),focusX:50,focusY:50}];
  host.innerHTML=`<main class="entry-screen entry-cg-screen" data-login-phase="idle"><div class="entry-art" aria-hidden="true">${slides.map((s,i)=>`<img class="entry-cg${i?'':' is-active'}" alt="" ${i?'loading="lazy"':'fetchpriority="high"'} decoding="async">`).join('')}</div><div class="entry-veil" aria-hidden="true"></div><span class="entry-edition">DEVELOPMENT PREVIEW</span><header class="entry-heading"><span>${escapeHTML(settings.subtitle)}</span><h1>${escapeHTML(settings.title)}</h1><p>${escapeHTML(settings.tagline)}</p></header><div class="entry-bottom"><section class="entry-slideshow" aria-label="遊戲 CG 輪播"><p class="entry-cg-label"></p><p class="entry-cg-caption"></p><div class="entry-carousel-controls"><button type="button" class="entry-slide-prev" aria-label="上一張 CG">‹</button><div class="entry-dots">${slides.map((s,i)=>`<button type="button" data-entry-slide="${i}" aria-label="查看${escapeHTML(s.title)}" aria-pressed="${!i}"><span></span></button>`).join('')}</div><button type="button" class="entry-slide-next" aria-label="下一張 CG">›</button><button type="button" class="entry-slide-pause" aria-label="暫停輪播">Ⅱ</button></div></section><form class="entry-form"><p class="entry-save">${hasSave?`你的旅程還在這裡 · 第 ${Number(day)||1} 日`:'從這裡開始，尋找下一個家。'}</p><button class="entry-submit" type="submit"><span class="entry-submit-label">登入遊戲</span><span aria-hidden="true">→</span></button><p class="entry-login-status" role="status" aria-live="polite">選擇一種方式，開始旅程。</p><div class="entry-profile-row"><details class="entry-profile"><summary>旅人稱呼 <span>⌄</span></summary><label for="traveler-name">你的稱呼</label><input id="traveler-name" name="name" maxlength="16" autocomplete="nickname" placeholder="旅人" value="${escapeHTML(name)}"></details><button class="entry-change-login" type="button" hidden>更換登入方式</button></div><small>測試登入 · 不會連結外部帳號<br>進度儲存於目前瀏覽器</small></form></div><dialog class="entry-login-dialog" aria-labelledby="entry-login-title"><button type="button" class="entry-login-close" aria-label="關閉登入選單">×</button><span class="entry-dialog-eyebrow">WELCOME, TRAVELER</span><h2 id="entry-login-title">登入遊戲</h2><p>選擇登入方式</p><div class="entry-providers">${ENTRY_PROVIDERS.map(p=>`<button type="button" data-login-provider="${p.id}"><span class="provider-icon provider-${p.id}-icon" aria-hidden="true">${providerIcon(p.id)}</span><span>使用 ${p.name} 登入</span><span class="provider-arrow" aria-hidden="true">↗</span></button>`).join('')}</div><p class="entry-login-error" role="status" aria-live="polite"></p><small>目前為測試通道，點選即可繼續。<br>不會要求帳號、手機號碼或驗證碼。</small></dialog></main>`;
  const root=host.querySelector('.entry-screen'),dialog=root.querySelector('dialog'),form=root.querySelector('form'),input=root.querySelector('input'),submit=root.querySelector('.entry-submit'),status=root.querySelector('.entry-login-status'),change=root.querySelector('.entry-change-login'),pause=root.querySelector('.entry-slide-pause');
  let phase='idle',selection=null,index=0,finished=false,paused=matchMedia('(prefers-reduced-motion: reduce)').matches;
  root.querySelectorAll('.entry-cg').forEach((img,i)=>{img.src=slides[i].image;img.style.objectPosition=`${slides[i].focusX??50}% ${slides[i].focusY??50}%`;});
  function showSlide(next){index=(next+slides.length)%slides.length;root.dataset.entrySlide=String(index);root.querySelectorAll('.entry-cg').forEach((img,i)=>img.classList.toggle('is-active',i===index));root.querySelector('.entry-cg-label').textContent=slides[index].title;root.querySelector('.entry-cg-caption').textContent=slides[index].caption;root.querySelectorAll('[data-entry-slide]').forEach((dot,i)=>dot.setAttribute('aria-pressed',String(i===index)));}
  function pauseLabel(){pause.textContent=paused?'▷':'Ⅱ';pause.setAttribute('aria-label',paused?'播放輪播':'暫停輪播');pause.setAttribute('aria-pressed',String(paused));}
  const timer=setInterval(()=>{if(!root.isConnected){clean();return;}if(!document.hidden&&!paused&&!dialog.open&&document.activeElement!==input)showSlide(index+1);},settings.interval);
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
  form.onsubmit=event=>{event.preventDefault();if(finished||phase==='pending')return;if(phase!=='ready'){openLogin();return;}finished=true;submit.disabled=true;clean();resolve(input.value.trim().normalize('NFC').slice(0,16)||'旅人');};
 });
}
