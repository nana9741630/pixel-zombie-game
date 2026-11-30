import {advanceSurvivalTime} from './survival.js';
import {startRebirth,rescueRebirthCard,initializeRebirth} from './rebirth.js';
import {REBIRTH_CHAPTER_LINES} from './rebirth-content.js';
const chapterFail=message=>({ok:false,message});
export function beginRebirthChapter(state){const c=initializeRebirth(state);if(c.active||c.chapter)return chapterFail('已有旅程進度，保留原本故事。');c.chapter={step:'alley',pick:null,helped:null,paid:false,position:0,direction:1,left:10,window:10,retries:0};return {ok:true};}
export function rebirthChapterScene(state){const c=initializeRebirth(state),s=c.chapter;if(!s||s.step==='done')return null;const key=s.step;if(REBIRTH_CHAPTER_LINES[key])return REBIRTH_CHAPTER_LINES[key];
 if(key==='dog')return {speaker:c.dog==='ghost'?'鬼狗店長':'小狗店長',actor:'dog',scene:'shop',text:c.dog==='ghost'?'「……你醒了。這裡是商城，別亂摸。」牠忽然低聲說：「你以前也沒救我——算了，當我沒說。」':'「汪！我是店長！」牠叼來你的工作證。你望著牠：「奇怪，我們以前……見過嗎？」'};
 if(key==='girl-result')return {speaker:'小女孩',actor:'girl',scene:'alley',text:s.helped?'她把餅乾分你一半，小聲說：「謝謝。」她似乎知道一條近路。':s.pick==='chef'?'你繞了遠路，路邊找到一袋零錢（已收下 30 金幣）。她還在找姐姐。':'她點點頭，一個人走進巷子。你記住了她的樣子。'};
 if(key==='jab')return {speaker:'救援 · '+({police:'鄰居警察',chef:'廚師',engineer:'工程師'})[s.pick],actor:s.pick,scene:'alley',text:'血清已準備好。看準亮色區域，按下注射。教學可重試；關閉、切到背景都會暫停。'};
 if(key==='rescued')return {speaker:({police:'警察',chef:'廚師',engineer:'工程師'})[s.pick],actor:s.pick,scene:'alley',text:({police:'「欸，是你啊鄰居。這下欠你一頓飯了。」他又低聲補了一句：「……這次你來得比較快。」',chef:'「……我妹妹呢？」她醒來後，第一眼仍在找人。',engineer:'「我弟呢？」他勉強撐起身體，指向角落那些孩子塗鴉般的圖紙。'})[s.pick]};
 if(key==='reunion')return {speaker:'廚師',actor:'chef',scene:'camper',text:s.helped?'「姐姐！！」小女孩撲了上去。兩個人抱在一起，你終於鬆了一口氣。':'廚師仍四處找妹妹。妹妹的故事還沒有結束，之後仍有重逢與修補信任的機會。'};return null;
}
export function advanceRebirthChapter(state,choice='next'){
 const c=initializeRebirth(state),s=c.chapter;if(!s||s.step==='done')return chapterFail('這段故事已記錄。');const key=s.step;
 if(key==='alley'){if(!['living','ghost'].includes(choice))return chapterFail('選擇是否救狗。');const result=startRebirth(state,choice);if(!result.ok)return result;s.step='bitten';}
 else if(key==='bitten'&&choice==='next')s.step='waking';else if(key==='waking'&&choice==='next')s.step='dog';else if(key==='dog'&&choice==='next')s.step='shop';
 else if(key==='shop'){if(s.paid)return chapterFail('血清已領取。');if(choice==='buy'){if(state.gold<60)return chapterFail('金幣不足，可使用教學援助。');state.gold-=60;}else if(choice!=='relief'||state.gold>=60)return chapterFail('請先取得血清。');s.paid=true;c.serum=1;c.daily.read=true;s.step='dossier';}
 else if(key==='dossier'){if(!['police','chef','engineer'].includes(choice))return chapterFail('選擇一位救援對象。');s.pick=choice;if(state.survival.minute<960)advanceSurvivalTime(state,960-state.survival.minute,{resting:true,reason:'前往教學救援'});s.step=choice==='chef'?'girl':'jab';}
 else if(key==='girl'){if(!['help','leave'].includes(choice))return chapterFail('先回應小女孩。');s.helped=choice==='help';c.helped=s.helped;if(!s.helped&&s.pick==='chef')state.gold+=30;s.window=s.pick==='chef'&&!s.helped?7:10;s.left=s.window;s.step='girl-result';}
 else if(key==='girl-result'&&choice==='next')s.step=s.pick==='chef'?'jab':'outcome';
 else if(key==='rescued'&&choice==='next')s.step=s.pick==='chef'?'reunion':'girl';
 else if(key==='reunion'&&choice==='next')s.step='outcome';
 else if(key==='outcome'&&choice==='next'){s.step='done';c.daily.read=true;}
 else return chapterFail('先完成畫面中的動作。');return {ok:true};
}
export function stepRebirthInjection(state,dt){const s=state.rebirth?.chapter;if(s?.step!=='jab'||!Number.isFinite(dt)||dt<=0||dt>.25)return;let p=s.position+s.direction*dt*.9;if(p>1){p=2-p;s.direction=-1;}if(p<0){p=-p;s.direction=1;}s.position=p;s.left-=dt;if(s.left<=0){s.left=s.window;s.retries++;}}
export function injectRebirthSerum(state){const s=state.rebirth?.chapter;if(s?.step!=='jab')return chapterFail('目前沒有需要注射的對象。');if(s.position<.38||s.position>.62)return chapterFail('再靠近亮色區域一些；教學不會消耗額外血清。');const result=rescueRebirthCard(state,s.pick,{chapter:true});if(result.ok)s.step='rescued';return result;}
