import {CHAPTER_BATTLE_CARDS,CHAPTER_BATTLE_RULES} from '../content/cards.js';
import {ROAD_ENCOUNTER} from '../content/zombies.js';
import {advanceSurvivalTime} from './survival.js';
import {coreTransaction} from '../core/game.js';
const chapterCardFail=message=>({ok:false,message});
export function chapterCardBattleComplete(G){const b=G.chapterCardBattle;return b?.status==='won'&&b.claimed===true&&b.returned===true;}
export function chapterCardDamage(id){return id==='heavy'?ROAD_ENCOUNTER.attack:id==='guard'?ROAD_ENCOUNTER.guard:Math.floor(ROAD_ENCOUNTER.attack*CHAPTER_BATTLE_RULES.interruptRatio);}
// Both the original road encounter and this one tutorial use the same reward path.
export function awardRoadEncounterLoot(G){G.gold+=ROAD_ENCOUNTER.reward.gold;G.wood+=ROAD_ENCOUNTER.reward.wood;G.carrots+=ROAD_ENCOUNTER.reward.carrots;G.kills++;G.returning=true;}
export function beginChapterCardBattle(G){
 if(G.rebirth?.chapter?.step!=='outcome'||chapterCardBattleComplete(G))return chapterCardFail('目前沒有待完成的第一章教學戰。');
 const previous=G.chapterCardBattle;if(previous?.status==='playing'||previous?.status==='won')return {ok:true,resumed:true};
 if(!(G.hp>0))return chapterCardFail('先恢復生命，再繼續這場教學戰。');
 return coreTransaction(G,()=>{advanceSurvivalTime(G,ROAD_ENCOUNTER.minutes,{reason:'第一章教學戰'});G.chapterCardBattle={version:1,status:'playing',attempt:(previous?.attempt||0)+1,turn:1,hp:ROAD_ENCOUNTER.hp,intent:'attack',claimed:false,returned:false,log:ROAD_ENCOUNTER.startLine};return {ok:true};});
}
export function playChapterCard(G,id,attempt,turn){
 const b=G.chapterCardBattle,card=CHAPTER_BATTLE_CARDS.find(c=>c.id===id);
 if(G.rebirth?.chapter?.step!=='outcome'||b?.status!=='playing'||b.attempt!==attempt||b.turn!==turn||!card)return chapterCardFail('這個回合已處理，請使用目前畫面上的牌。');
 return coreTransaction(G,()=>{
  const charged=b.intent==='charge',damage=chapterCardDamage(id);b.hp=Math.max(0,b.hp-damage);
  if(b.hp===0){awardRoadEncounterLoot(G);b.status='won';b.claimed=true;b.log='你擊退了感染者，在路邊找到可用的物資。';return {ok:true,won:true,damage,received:0};}
  const interrupted=charged&&id==='interrupt',received=interrupted?0:(id==='guard'?ROAD_ENCOUNTER.guardDamage:ROAD_ENCOUNTER.attackDamage)*(charged?CHAPTER_BATTLE_RULES.chargedMultiplier:1);
  G.hp=Math.max(0,G.hp-received);b.log=`${card.name}造成 ${damage} 傷害。${interrupted?'蓄力已打斷，敵人這回合無法攻擊。':charged?`蓄力重擊命中${id==='guard'?'，格擋減輕了傷害':''}，受到 ${received} 傷害。`:`${id==='guard'?'擋住大部分攻擊，':'感染者撲了上來，'}受到 ${received} 傷害。`}`;
  b.turn++;b.intent=charged?'attack':'charge';
  if(G.hp===0){b.status='lost';G.hp=ROAD_ENCOUNTER.rescueHp;b.log=`避難所的巡邏隊把你帶回了家。生命恢復到 ${ROAD_ENCOUNTER.rescueHp}，沒有獲得戰利品。`;}
  return {ok:true,damage,received,interrupted,lost:b.status==='lost'};
 });
}
export function returnFromChapterCardBattle(G){if(G.rebirth?.chapter?.step!=='outcome'||G.chapterCardBattle?.status!=='won'||!G.chapterCardBattle.claimed||G.chapterCardBattle.returned)return chapterCardFail('先完成教學戰，再繼續第一章。');G.chapterCardBattle.returned=true;return {ok:true};}
