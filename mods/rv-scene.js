import {CORE_RULES,isUnifiedCore} from '../core/game.js';
import {CAMPER_STATIONS} from '../src/camper-routine.js';
import {COMPOSED_HOTSPOTS,composedHotspotMarkup} from '../src/composed-room.js';
import {escapeHTML as esc} from '../src/story-content.js';
import {restSurvival,survivalRestQuote,survivalTime} from './survival-state.js';
const RV_STATIONS=COMPOSED_HOTSPOTS.map(station=>station.id==='door'?{...station,action:'world',label:'大地圖'}:station);
export function camperHotspotsMarkup(box,atlas=null,hidden=[]){return composedHotspotMarkup(box,atlas,RV_STATIONS.filter(s=>!hidden.includes(s.id)));}
export function sleepCamper(G,{expectedDay=G.day}={}){return restSurvival(G,{expectedDay,token:'bed:'+expectedDay});}
function camperScreen(G,{view='scene',quote=survivalRestQuote(G),composed=false,title='',background='',hotspots='',objects='',foreground='',actors='',bed='',firelight=false,placing=false,hint=''}={}){
 if(view==='rest')return `<div class="rest-panel"><div class="survival-clock"><div><small>第 ${G.day} 日 ${survivalTime(G)} → 第 ${quote.day} 日 08:00</small><strong>☾ 休息</strong></div></div><div class="rest-costs"><span>◒ −${Math.ceil(quote.satietyCost)} 飽食</span><span>♧ −${Math.ceil(quote.hydrationCost)} 水分</span><span>ϟ ${isUnifiedCore(G)?'回復 '+CORE_RULES.sleepRecovery:'恢復至 100'}</span></div><p>補給充足時恢復生命；缺糧或缺水時只恢復少量生命。</p><button class="btn" data-do="sleep">${composed?'上床睡覺':'休息到明早'}</button><button class="btn secondary" data-do="nap">小憩 · 不推進隔日</button></div>`;
 return `<section class="mobile-scene" aria-label="${esc(title)}互動場景"><div class="scene-plane"><canvas id="world" width="720" height="640" aria-label="${esc(title)}像素場景"></canvas>${background?`<img class="art-scene-image" src="${background}" alt="${esc(title)}場景美術">`:""}<div class="hotspot-layer">${hotspots}</div><div class="character-layer">${objects}${foreground}${actors}${bed}</div>${firelight?'<div class="scene-firelight" aria-hidden="true"></div><div class="scene-embers" aria-hidden="true">·<br>·</div>':''}</div>${placing?'<button class="cancel-placing btn secondary" data-action="decorate">取消布置</button>':''}</section><p class="scene-hint">✧ ${placing?'點步道下方的草地放置長椅。':esc(hint)}</p>`;
}
export const MOD_rv_scene={data:{stations:RV_STATIONS,animationStations:CAMPER_STATIONS},state:()=>({version:1}),screen:camperScreen,hooks:{}};

// A saved legacy editor camera must never replace the player's living camper.
export function restoreCamperPresentation(G,available=true){if(!available)return false;const changed=G.roomPresentation!=='composed'||G.roomView!==0;if(G.roomPresentation==='custom')G.legacyRoomPresentation??={mode:G.roomPresentation,view:G.roomView,pan:G.roomPan};G.roomPresentation='composed';G.roomView=0;return changed;}
