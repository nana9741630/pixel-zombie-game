import {camperSceneArt} from './arrival.js';
import {escapeHTML} from './story-content.js';

export function showEntryScreen({host,hasSave,day,background='',character='',name=''}){
 return new Promise(resolve=>{
 host.innerHTML=`<main class="entry-screen"><div class="entry-art" aria-hidden="true"><svg viewBox="0 0 800 1000" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="entry-sky" x2="0" y2="1"><stop stop-color="#283d3c"/><stop offset=".6" stop-color="#b99268"/><stop offset="1" stop-color="#223b32"/></linearGradient></defs><path fill="url(#entry-sky)" d="M0 0h800v1000H0z"/><circle cx="580" cy="310" r="86" fill="#e4c794" opacity=".5"/><path fill="#273c36" d="M0 560h65V380h48v180h30V460h90v120h50V410h60v160h60V480h70v110h60V430h84v130h80V390h40v210h72v400H0z"/><path fill="#182c28" d="M0 750l260-220 250 200v270H0z"/><path fill="#0e211d" d="M0 740l255-230 285 225-30 30-255-195L15 785z"/><path fill="#e9b86c" d="M140 730h70v90h-70zm105 0h70v90h-70z"/><path fill="#122922" d="M650 520l80 160h-45l64 120h-52l90 150H570l86-150h-50l64-120h-45z"/></svg></div><div class="entry-veil" aria-hidden="true"></div><div class="entry-character" aria-hidden="true">${character}</div><header class="entry-heading"><span>AFTERLIGHT HAVEN</span><h1>暮光小鎮</h1><p>穿過最後一段公路，尋找能停下來的地方。</p></header><form class="entry-form"><span class="entry-divider">✦ 逃亡者檔案 ✦</span><label for="traveler-name">旅人，該怎麼稱呼你？</label><input id="traveler-name" name="name" type="text" maxlength="16" autocomplete="nickname" placeholder="輸入你的稱呼" required value="${escapeHTML(name)}"><p class="entry-save">${hasSave?`你的旅程還在這裡 · 第 ${Number(day)||1} 日`:'油量將盡，遠處的村莊亮著燈。'}</p><button class="entry-submit" type="submit">${hasSave?'繼續旅程':'從露營車出發'} <span>→</span></button><p class="entry-error" role="status" aria-live="polite"></p><small>遊客模式 · 進度儲存在目前的瀏覽器<br>此版本尚未提供帳號登入與跨裝置同步</small></form><footer class="entry-footer">公路盡頭，能不能有一個家。</footer></main>`;
 host.querySelector('.entry-art').style.backgroundImage=`url("${background||camperSceneArt('road')}")`;
 host.querySelector('.entry-art svg').hidden=true;
 const form=host.querySelector('form'),input=host.querySelector('input');let submitted=false;
 input.oninput=()=>input.setCustomValidity('');
 form.onsubmit=event=>{event.preventDefault();if(submitted)return;const value=input.value.trim().normalize('NFC');if(!value){input.setCustomValidity('請輸入你的稱呼。');input.reportValidity();return;}submitted=true;form.querySelector('button').disabled=true;resolve(value);};
 });
}
