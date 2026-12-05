import {CHAPTER_BATTLE_CARDS,CHAPTER_BATTLE_RULES} from '../content/cards.js';
import {ROAD_ENCOUNTER} from '../content/zombies.js';
import {chapterCardDamage} from './chapter-card-battle.js';
import {escapeHTML} from './story-content.js';
export function chapterCardBattleMarkup(G,{hero='',enemy='',button}){
 const b=G.chapterCardBattle;
 if(!b)return `<section class="chapter-card-intro"><p>感染者擋住了去路。</p><p>用重擊、格擋、打斷，擊退牠再繼續第一章。</p>${button('迎戰 · 教學戰','card-start','class="rebirth-primary"')}</section>`;
 if(b.status==='won')return `<section class="chapter-card-result"><h3>背包裡，裝著今晚的希望</h3><div class="return-portrait">${hero}<span>▥</span></div><p>你擊退了感染者，在路邊找到可用的物資。</p><p>${ROAD_ENCOUNTER.reward.gold} 金幣 · ${ROAD_ENCOUNTER.reward.wood} 木材 · ${ROAD_ENCOUNTER.reward.carrots} 根蘿蔔</p><p>帶回家，為自己和朋友煮一頓飯吧。</p>${button('繼續第一章','card-return','class="rebirth-primary"')}</section>`;
 if(b.status==='lost')return `<section class="chapter-card-result"><h3>先穩住，再試一次</h3><p>${escapeHTML(b.log)}</p>${button('重新迎戰','card-start','class="rebirth-primary"')}</section>`;
 const charged=b.intent==='charge';
 return `<section class="chapter-card-battle" data-card-turn="${b.turn}" data-card-intent="${b.intent}"><div class="chapter-card-heading"><small>第一章 · 必經教學戰</small><b>第 ${b.turn} 回合</b></div><div class="combat-character-stage"><div class="combat-traveler">${hero}</div><div class="combat-zombie">${enemy}</div></div><div class="chapter-card-health"><span>你的生命 <b>${G.hp}/100</b></span><span>感染者 <b>${b.hp}/${ROAD_ENCOUNTER.hp}</b></span></div><div class="chapter-card-intent ${charged?'is-charged':''}" role="status"><b>${charged?'⚠ 敵人正在蓄力':'敵人正在逼近'}</b><p>${charged?`下一擊 ${ROAD_ENCOUNTER.attackDamage*CHAPTER_BATTLE_RULES.chargedMultiplier} 傷害。打斷可以阻止牠；也可以格擋減傷，或重擊搶攻。`:`下一擊 ${ROAD_ENCOUNTER.attackDamage} 傷害。`}</p></div>${b.turn===1?'<p class="chapter-card-hint">點一張牌就會出招，接著輪到敵人。三張牌都能選，出招後仍會留在手上。</p>':''}<div class="chapter-card-hand">${CHAPTER_BATTLE_CARDS.map(card=>button(`<span aria-hidden="true">${card.symbol}</span><strong>${card.name}</strong><b>${chapterCardDamage(card.id)} 傷害</b><small>${escapeHTML(card.description)}</small>`,'card-play',`data-card="${card.id}" data-attempt="${b.attempt}" data-turn="${b.turn}" aria-label="${card.name}"`)).join('')}</div><p class="chapter-card-log" aria-live="polite">${escapeHTML(b.log)}</p></section>`;
}
