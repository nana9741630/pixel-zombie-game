import {rebirthPrice} from './market.js';
import {activateRebirthLifecycle} from './state.js';
import {REBIRTH_EVENTS,REBIRTH_DIARY_CONTENT} from '../content/events.js';
import {LEGACY_LIFE_RULES,ITEM_CATALOG,REBIRTH_MARKET} from '../content/items.js';
import {anonymousNotesMarkup} from '../src/player-navigation.js';
import {initializeRebirth,rebirthRescueDue,rebirthFail} from './state.js';
export function readRebirthDiary(state){const c=initializeRebirth(state);if(!c.active||c.daily.read)return rebirthFail('今日情報已讀取。');c.daily.read=true;if(rebirthRescueDue(c))c.serum=1;return {ok:true};}
export function rebirthDiary(state){const c=state.core?.version===1?{day:state.day}:state.rebirth||{day:1},content=REBIRTH_DIARY_CONTENT,forecast=REBIRTH_EVENTS.find(e=>c.day>=e.day&&c.day<=e.day+content.eventExtraDays)||REBIRTH_EVENTS.find(e=>e.day>=c.day&&e.day<=c.day+content.forecastDays),night=content.night,supplies=content.supplies,values=forecast&&{...forecast,itemName:ITEM_CATALOG.items.find(i=>i.id===forecast.item)?.name||forecast.item,base:REBIRTH_MARKET.find(i=>i.id===forecast.item)?.base,price:rebirthPrice(forecast.item,forecast.day),until:forecast.day+content.eventExtraDays},format=text=>text.replace(/\{(\w+)\}/g,(_,key)=>values[key]);return [{id:night.id,confidence:night.confidence,title:c.day===1?night.firstTitle:night.title,detail:night.detail},{id:supplies.id,confidence:forecast?.confidence||supplies.confidence,title:forecast?format(supplies.eventTitle):c.day%2?supplies.oddTitle:supplies.evenTitle,detail:forecast?format(supplies.eventDetail):supplies.detail}];}

export const MOD_diary={data:{events:REBIRTH_EVENTS,notes:REBIRTH_DIARY_CONTENT},state(G){activateRebirthLifecycle(G,'diary');return {version:1};},screen(G){return anonymousNotesMarkup(G,rebirthDiary(G));},hooks:{onDayEnd(G){const c=G.rebirth;if(c?.active&&c.dog==='ghost')c.wish=Math.min(LEGACY_LIFE_RULES.ghostWishMax,(c.wish||0)+LEGACY_LIFE_RULES.ghostWishGain);}}};
