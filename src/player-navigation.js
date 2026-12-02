import {escapeHTML} from './story-content.js';
export const PLAYER_DOCK={people:'人物',decor:'佈置',story:'劇情',life:'生活'};
const DOCK_PATHS={tasks:'M8 3h8v3H8ZM6 4H4v18h16V4h-2M8 11l1 1 2-2M13 11h3M8 17l1 1 2-2M13 17h3',people:'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM4 22v-3c0-7 16-7 16 0v3',decor:'M4 11h16v9H4ZM7 11V6h10v5M7 20v3M17 20v3M2 9v7M22 9v7',story:'M3 4h6c2 0 3 2 3 2s1-2 3-2h6v16h-6c-2 0-3 2-3 2s-1-2-3-2H3ZM12 6v16',life:'M4 22V10l8-7 8 7v12ZM9 22v-7h6v7M3 10h18'};
export function playerMenuGroups({inside=true,testing=false}={}){return [
 ['people','人物',[['status','角色狀態'],['avatar','捏角色'],['wardrobe','衣櫃','page'],...(testing?[['expressions','表情試看']]:[])]],
 ['decor','佈置',[['composed-room','生活場景'],['custom-room','自訂空間'],['decorate','簡易佈置'],['world-skins','場景外觀']]],
 ['story','劇情',[['read-story','旅行手帳'],['intel','無署名手札']]],
 ['life','生活',[['campaign','據點管理'],['inventory','背包與倉庫'],['outing','出門走走'],...(!inside?[['house','回房車','page']]:[])]]
 ];}
export function dockLogoMarkup(key,icons={}){return `<span class="dock-emblem" aria-hidden="true">${icons[key]?`<img src="${escapeHTML(icons[key])}" alt="">`:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round"><path d="${DOCK_PATHS[key]||DOCK_PATHS.life}"/></svg>`}</span>`;}
export function anonymousNotesMarkup(state,notes){return `<section class="anonymous-notes"><div class="notes-provenance"><small>拾得物 · 松林一帶</small><h3>字跡未乾，落款空白。</h3><p>夾在舊地圖裡的散頁。有些數字被圈起，箭頭指向尚未發生的事。</p><span>內容待核實</span></div><div class="rebirth-notes">${notes.map((n,i)=>`<article data-confidence="${escapeHTML(n.confidence)}"><div class="notes-record"><small>殘頁 ${String((state.rebirth?.day||1)*7+i+1).padStart(3,'0')}</small><span>${n.confidence==='高'?'筆跡清晰':n.confidence==='中'?'部分模糊':'難以辨認'}</span></div><h3>${escapeHTML(n.title)}</h3><p>${escapeHTML(n.detail)}</p><footer>頁邊註記 · 尚待印證</footer></article>`).join('')}</div></section>`;}
