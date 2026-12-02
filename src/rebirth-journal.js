// Story access belongs to the travel journal. Daily intel never starts a story.
import {initializeRebirth,rebirthRescueDue,readRebirthDiary,REBIRTH_CARDS} from './rebirth.js';
import {beginRebirthChapter} from './rebirth-chapter.js';
import {REBIRTH_PROLOGUE_STEPS,REBIRTH_CHAPTER_RULES} from '../content/events.js';
export {REBIRTH_PROLOGUE_STEPS};
export function rebirthJournalEntries(state){const c=initializeRebirth(state),step=c.chapter?.step,main=Object.keys(c.owned).some(id=>['police','chef','engineer'].includes(id)),prologueDone=step?!REBIRTH_PROLOGUE_STEPS.includes(step):c.active,rescueDone=step?step==='done':main;const entries=[{id:'prologue',title:'序章・那一天的巷口',summary:'下班路上的相遇，從一個選擇開始。',status:prologueDone?'completed':step?'in-progress':'available'},{id:'rescue',title:'第一章・先救下誰',summary:'重生後的第一支血清與第一位夥伴。',status:rescueDone?'completed':!prologueDone?'locked':step&&step!=='shop'?'in-progress':'available'}];
 if(rescueDone&&rebirthRescueDue(c))entries.push({id:'rescue-next',title:'主線・另一份救援',summary:'手帳留下了另一位夥伴的線索。',status:'available'});
 if(c.claimed.some(id=>id.startsWith('1:'))||c.day===1&&c.daily.won)entries.push({id:'night-1',title:'第一夜・守住的燈火',summary:'守備後留下的一段回憶。',status:'completed'});
 for(const record of c.rescueHistory||[])if(record.day>1)entries.push({id:'rescued-'+record.id,title:'救援紀錄・'+REBIRTH_CARDS.find(x=>x.id===record.id)?.name,summary:`旅程第 ${record.day} 日`,status:'completed'});return entries;}
export function openRebirthJournalStory(state,id){const c=initializeRebirth(state),entry=rebirthJournalEntries(state).find(x=>x.id===id);if(!entry||entry.status==='locked')return {ok:false,message:'前一段旅程尚未讀完。'};if(entry.status==='completed')return {ok:true,replay:true};
 if(id==='prologue'){if(!c.chapter)return beginRebirthChapter(state);return {ok:true};}
 if(id==='rescue'&&!c.chapter){if(!c.daily.read)readRebirthDiary(state);c.serum=Math.max(1,c.serum);c.chapter={step:'dossier',pick:null,helped:c.helped??null,paid:true,position:0,direction:1,left:REBIRTH_CHAPTER_RULES.defaultWindow,window:REBIRTH_CHAPTER_RULES.defaultWindow,retries:0};}
 if(id==='rescue-next'){if(!c.daily.read)readRebirthDiary(state);c.serum=Math.max(1,c.serum);}return {ok:true};}
export function rebirthJournalReplay(state,id){const c=initializeRebirth(state),entry=rebirthJournalEntries(state).find(x=>x.id===id);if(entry?.status!=='completed')return null;let lines;
 if(id==='prologue')lines=[{speaker:'旁白',portrait:'none',text:'實驗室的燈剛熄。巷口，一隻狗被感染者追得縮進紙箱。'},{speaker:'旅人',portrait:'traveler',text:c.dog==='living'?'你伸手救下牠。這個選擇，已經寫進旅程。':'你選擇躲開，繼續跑。這個選擇，已經寫進旅程。'},{speaker:'旁白',portrait:'none',text:'你仍被咬了。倒數歸零，視線一片漆黑。'},{speaker:'旅人',portrait:'traveler',text:'……醒來時，窗外還是那個早晨。'},{speaker:c.dog==='ghost'?'鬼狗店長':'小狗店長',portrait:'none',text:c.dog==='ghost'?'「你醒了。……你以前也沒救我——算了。」':'「汪！我是店長！」牠叼來你的工作證。奇怪，你們像是早已見過。'}];
 else if(id==='night-1')lines=[{speaker:'旁白',portrait:'none',text:'第一波屍潮如期出現。一起留下的夥伴，守住了這一夜。'},{speaker:'旅人',portrait:'traveler',text:'手帳的頁角多了一行潦草的字：「這次，記得……」'},{speaker:'旁白',portrait:'none',text:'先把燈留著吧。明早，還要一起吃飯。'}];
 else{const picked=id.startsWith('rescued-')?id.slice(8):c.chapter?.pick||Object.keys(c.owned).find(k=>['police','chef','engineer'].includes(k)),name=REBIRTH_CARDS.find(x=>x.id===picked)?.name||'夥伴';lines=[{speaker:'旁白',portrait:'none',text:`你循著線索，帶血清找到${name}。救援結果已保存。`},{speaker:name,portrait:'none',text:({police:'「欸，是你啊鄰居。這下欠你一頓飯了。」',chef:'「……我妹妹呢？」',engineer:'「我弟呢？」'})[picked]||'新的夥伴加入了隊伍。'},{speaker:'旁白',portrait:'none',text:c.helped===true?'你記得那個抱著背包的小女孩，和她低聲說的謝謝。':c.helped===false?'那個尋找姐姐的小女孩，仍留在你的記憶裡。':'那一天的選擇，已記在旅行手帳。'}];}
 return {title:entry.title+' · 回顧',lines,choices:[{text:'回到旅行手帳'}]};}

export function travelSideStoryTitle(title){const text=String(title).replace(/^第[一二三四五六七八九十百\d]+章\s*[·・：:、.\-]?\s*/,'');return text.startsWith('日常・')?text:'日常・'+text;}
