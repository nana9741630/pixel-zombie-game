import {createInventoryService} from './inventory.js';
import {performScavenge,advanceSurvivalTime,restSurvival} from './survival.js';
export const REBIRTH_PHASES=Object.freeze({prologue:'死亡以前',diary:'今日情報',rescue:'教學救援',day:'白天出征',supplies:'招募與補給',prepare:'守夜準備',night:'夜晚守家',report:'戰報與明早'});
export const REBIRTH_CARDS=Object.freeze([
 {id:'police',name:'警察',role:'前排',rarity:'主線',power:2.6,skill:'掩護：本路敵人減速',symbol:'🛡'},
 {id:'chef',name:'廚師',role:'支援',rarity:'主線',power:.8,skill:'暖餐：每六秒修復基地',symbol:'♨'},
 {id:'engineer',name:'工程師',role:'範圍',rarity:'主線',power:2,skill:'機關：本路追加範圍傷害',symbol:'⚙'},
 {id:'scout',name:'斥候',role:'速攻',rarity:'普通',power:1.6,weight:35,symbol:'➶'},
 {id:'guard',name:'守衛',role:'前排',rarity:'普通',power:1.7,weight:35,symbol:'◈'},
 {id:'medic',name:'醫護',role:'支援',rarity:'稀有',power:1.6,weight:12.5,symbol:'✚'},
 {id:'mechanic',name:'修理師',role:'範圍',rarity:'稀有',power:2.4,weight:12.5,symbol:'⚒'},
 {id:'ranger',name:'巡林者',role:'遠程',rarity:'特別',power:3.1,weight:2.5,symbol:'✦'},
 {id:'artisan',name:'製械師',role:'範圍',rarity:'特別',power:3.2,weight:2.5,symbol:'❖'}
]);
const rebirthMain=['police','chef','engineer'],rebirthCard=id=>REBIRTH_CARDS.find(c=>c.id===id),rebirthFail=message=>({ok:false,message});
export function initializeRebirth(state){
 const raw=state.rebirth;if(raw&&raw.version!==1)throw new Error('重生日程版本不支援，請保留原存檔。');if(raw)return raw;
 return state.rebirth={version:1,active:false,dog:null,day:1,seed:((state.survival?.seed||42)^219641)>>>0,draws:0,pity:0,tickets:1,serum:0,owned:{},formation:[null,null,null],daily:{worldDay:state.day,read:false,actions:0,reviewed:false,prepared:false,won:false},attempt:0,battle:null,claimed:[],lastDraw:null};
}
export function rebirthRescueDue(c){const n=rebirthMain.filter(id=>c.owned[id]).length;return n<3&&c.day>=[1,3,5][n];}
export function rebirthPhase(state){const c=initializeRebirth(state);if(!c.active)return 'prologue';if(!c.daily.read)return 'diary';if(rebirthRescueDue(c))return 'rescue';if(c.daily.actions<1)return 'day';if(!c.daily.reviewed)return 'supplies';if(!c.daily.prepared)return 'prepare';if(!c.daily.won)return 'night';return 'report';}
export function startRebirth(state,dog){const c=initializeRebirth(state);if(c.active||!['living','ghost'].includes(dog))return rebirthFail('這次選擇已記錄。');c.active=true;c.dog=dog;return {ok:true};}
export function readRebirthDiary(state){const c=initializeRebirth(state);if(!c.active||c.daily.read)return rebirthFail('今日情報已讀取。');c.daily.read=true;if(rebirthRescueDue(c))c.serum=1;return {ok:true};}
export function rebirthDiary(state){const c=initializeRebirth(state);return [{id:'night',confidence:'高',title:c.day===1?'入夜會有第一波屍潮':'今晚仍有感染者靠近',detail:'留下隊員守家，先完成白天準備。'},{id:'supplies',confidence:'中',title:c.day%2?'雜貨店還可能找到飲水':'林間仍有可帶回的材料',detail:'派一位隊員出門；情報只做準備參考。'},{id:'memory',confidence:'低',title:'這頁有一行被擦掉的字',detail:c.day===1?'「記得先……」後半句不見了。':'筆跡很熟悉，現在還拼不起來。'}];}
export function rescueRebirthCard(state,id){const c=initializeRebirth(state);if(rebirthPhase(state)!=='rescue'||!rebirthMain.includes(id)||c.owned[id]||c.serum<1)return rebirthFail('目前沒有可用的救援名額。');c.serum--;if(state.survival.minute<960)advanceSurvivalTime(state,960-state.survival.minute,{resting:true,reason:'等待救援時段'});c.owned[id]={level:1,shards:0};const slot=c.formation.indexOf(null);if(slot>=0)c.formation[slot]=id;return {ok:true,card:rebirthCard(id),message:({police:'鄰居警察鬆了一口氣：「這下欠你一頓飯了。」',chef:'廚師醒來，第一句話是：「我妹妹呢？」',engineer:'工程師撐起身體：「我弟呢？」'})[id]};}
export function dispatchRebirth(state,catalog,siteId,cardId,token){
 const c=initializeRebirth(state);if(!c.active||!c.daily.read||rebirthRescueDue(c)||!c.owned[cardId]||c.daily.prepared||c.daily.actions>=2)return rebirthFail('先選好隊員，今日最多出征兩次。');
 const trial=JSON.parse(JSON.stringify(state)),result=performScavenge(trial,catalog,siteId,token);if(!result.ok)return result;
 trial.rebirth.daily.actions++;trial.rebirth.daily.lastDispatch={siteId,cardId};
 if(cardId==='police'&&result.injury){const refund=Math.ceil(result.injury/2);trial.hp=Math.min(100,trial.hp+refund);result.injury-=refund;}
 if(cardId==='chef')trial.energy=Math.min(100,trial.energy+3);
 if(cardId==='engineer'){const inv=createInventoryService(trial,catalog,{canUseWarehouse:()=>false});const extra=inv.receive('wood',1);if(extra.ok)result.loot.push({id:'wood',quantity:1,pending:extra.pending});}
 for(const key of ['inventory','survival','day','hp','energy','rebirth'])state[key]=trial[key];if(trial.inventoryOverflowNotice)state.inventoryOverflowNotice=true;
 return {...result,message:'隊伍已帶回物資。'};
}
export function drawRebirthCard(state,token){const c=initializeRebirth(state);if(!c.active||!Object.keys(c.owned).length||c.tickets<1||token!==c.draws)return rebirthFail('救援券不足，或本次招募已處理。');c.seed=(Math.imul(c.seed,1664525)+1013904223)>>>0;let roll=c.seed/4294967296*100;if(c.pity>=9)roll=70+roll*.3;const pool=REBIRTH_CARDS.filter(x=>x.weight),card=pool.find(x=>{roll-=x.weight;return roll<0;})||pool.at(-1);c.tickets--;c.draws++;c.pity=card.rarity==='普通'?c.pity+1:0;const duplicate=!!c.owned[card.id];if(duplicate)c.owned[card.id].shards++;else{c.owned[card.id]={level:1,shards:0};const slot=c.formation.indexOf(null);if(slot>=0)c.formation[slot]=card.id;}c.lastDraw={id:card.id,duplicate,number:c.draws};return {ok:true,card,duplicate,message:duplicate?'重複隊友化為一枚碎片。':'新隊友已加入。'};}
export function reviewRebirthSupplies(state){const c=initializeRebirth(state);if(!c.active||c.daily.actions<1)return rebirthFail('先完成一次白天出征。');c.daily.reviewed=true;return {ok:true};}
export function upgradeRebirthCard(state,id){const c=initializeRebirth(state),owned=c.owned[id];if(!owned||owned.level>=5||c.battle?.status==='running')return rebirthFail('目前無法升級。');const cost=owned.level*25;if(owned.shards>=2)owned.shards-=2;else{if(state.gold<cost)return rebirthFail('金幣不足。');state.gold-=cost;}owned.level++;return {ok:true};}
export function setRebirthFormation(state,slot,id){const c=initializeRebirth(state);if(!Number.isInteger(slot)||slot<0||slot>2||id&&!c.owned[id]||c.battle?.status==='running')return rebirthFail('目前無法更換隊伍。');if(id&&c.formation.some((x,i)=>x===id&&i!==slot))return rebirthFail('同一位隊友只能配置一路。');c.formation[slot]=id||null;return {ok:true};}
export function prepareRebirthNight(state){const c=initializeRebirth(state);if(rebirthPhase(state)!=='prepare'||!c.formation.some(Boolean))return rebirthFail('至少安排一位隊友，並完成白天準備。');const wait=Math.max(0,1080-state.survival.minute);advanceSurvivalTime(state,wait,{resting:true,reason:'基地整備'});c.daily.prepared=true;return {ok:true};}
export function startRebirthDefense(state){const c=initializeRebirth(state);if(rebirthPhase(state)!=='night'||!c.formation.some(Boolean))return rebirthFail('先安排隊伍並準備守夜。');if(c.battle?.status==='running')return {ok:true,battle:c.battle};c.attempt++;c.battle={id:`${c.day}:${c.attempt}`,status:'running',elapsed:0,base:12,spawned:0,enemies:[],defeated:0,skillAt:-8,healAt:0};return {ok:true,battle:c.battle};}
export function useRebirthDefenseSkill(state){const c=initializeRebirth(state),b=c.battle;if(!b||b.status!=='running'||b.elapsed-b.skillAt<8)return rebirthFail('支援尚在準備中。');b.skillAt=b.elapsed;for(const e of b.enemies)e.hp-=6;return {ok:true};}
export function stepRebirthDefense(state,dt){
 const c=initializeRebirth(state),b=c.battle;if(!b||b.status!=='running'||!Number.isFinite(dt)||dt<=0||dt>.5)return b;
 b.elapsed+=dt;const hp=16+Math.min(8,Math.max(0,c.day-1))*1.5;
 while(b.spawned<9&&b.elapsed>=Math.floor(b.spawned/3)*8+b.spawned%3){const i=b.spawned++;b.enemies.push({id:i,lane:i%3,x:1,hp,maxHp:hp});}
 for(let lane=0;lane<3;lane++){const id=c.formation[lane],card=rebirthCard(id),level=c.owned[id]?.level||1,targets=b.enemies.filter(e=>e.lane===lane&&e.hp>0).sort((a,z)=>a.x-z.x),dps=1.2+(card?.power||0)*(1+(level-1)*.18);if(targets[0])targets[0].hp-=dps*dt;if(['engineer','mechanic','artisan'].includes(id))for(const e of targets.slice(1))e.hp-=dps*.35*dt;for(const e of targets)e.x-=dt/(c.day===1?24:22)*(id==='police'?.7:1);}
 if(b.elapsed-b.healAt>=6){b.healAt=b.elapsed;if(c.formation.includes('chef')||c.formation.includes('medic'))b.base=Math.min(12,b.base+1);}
 for(const e of b.enemies){if(e.hp<=0)b.defeated++;else if(e.x<=.08)b.base=Math.max(0,b.base-2);}
 b.enemies=b.enemies.filter(e=>e.hp>0&&e.x>.08);
 if(b.base<=0)b.status='lost';else if(b.spawned===9&&!b.enemies.length)b.status='won';else if(b.elapsed>=75)b.status='lost';return b;
}
export function settleRebirthDefense(state,token){const c=initializeRebirth(state),b=c.battle;if(!b||b.id!==token||b.status!=='won'||c.daily.won)return rebirthFail('戰報尚未完成，或已經記錄。');c.daily.won=true;advanceSurvivalTime(state,60,{reason:'夜間守備'});return {ok:true};}
export function claimRebirthMorning(state,catalog,token){const c=initializeRebirth(state);if(!c.daily.won||c.battle?.id!==token||c.claimed.includes(token))return rebirthFail('這份戰報已領取，或尚未守住。');const trial=JSON.parse(JSON.stringify(state)),inv=createInventoryService(trial,catalog,{canUseWarehouse:()=>false}),reward=inv.receive('wood',6);if(!reward.ok)return rebirthFail('物資資料尚未準備好。');trial.rebirth.claimed.push(token);trial.rebirth.tickets++;trial.gold+=20;restSurvival(trial);trial.rebirth.day++;trial.rebirth.daily={worldDay:trial.day,read:false,actions:0,reviewed:false,prepared:false,won:false};trial.rebirth.battle=null;for(const key of ['inventory','survival','day','hp','energy','gold','rebirth'])state[key]=trial[key];if(trial.inventoryOverflowNotice)state.inventoryOverflowNotice=true;return {ok:true,message:'戰報已記下，新的早晨到了。'};}
