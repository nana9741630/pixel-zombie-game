import {validateScenes} from './desk-model.js'
import {validateDeck} from './card-model.js'
import {validateSister,validateBranches} from './sister-model.js'
export const fields={
 character:['xp','parts'],skill:['ink','hearts'],core:['cores','main','extra'],rv:['wood','parts','ink','points']
};
export const labels={xp:'所需經驗',parts:'武器零件',ink:'鐘樓技頁',hearts:'好感 ♥',cores:'消耗核心',main:'主詞條基值',extra:'副詞條基值',wood:'木材',points:'車隊點數',hp:'生命',attack:'攻擊',defense:'防禦',speed:'速度'};
export function unlocked(person,hearts){
 return person.segments.filter(s=>s.hearts<=hearts).flatMap(s=>s.family);
}
export function addLevel(track){
 const levels=track.levels,last=levels.at(-1),next=structuredClone(last);
 if(track.type==='character'&&levels.length>1)next.xp+=Math.max(0,last.xp-levels.at(-2).xp);
 if(track.type==='core'){next.main++;next.extra=Math.ceil((levels.length+1)/2)}
 if(track.type==='rv')next.points++;
 levels.push(next);
}
export function validateBook(b,seed){
 const check=(ok,message)=>{if(!ok)throw Error(message)};
 const text=(v)=>check(typeof v==='string','文字欄位格式錯誤');
 const num=v=>check(Number.isSafeInteger(v)&&v>=0,'門檻、材料與等級數值須為非負整數');
 const list=(v,min=0)=>{check(Array.isArray(v)&&v.length>=min,'清單缺少必要項目');return v};
 const strings=(o,keys)=>keys.split(' ').forEach(k=>text(o[k]));
 const ids=new Set(seed.people.map(p=>p.id));
 const ref=(id,optional=false)=>check(ids.has(id)||(optional&&id===''),'角色引用已失效');
 check(b?.version===1,'工作室版本不相符');
 text(b.title);
 check(list(b.chapters).length===4,'需要四章');
 for(const chapter of b.chapters){
  text(chapter.title);
  check(list(chapter.episodes).length===8,'每章需要八回');
  for(const e of chapter.episodes){
   strings(e,'title place event dilemma');
   list(e.choices,2).forEach(c=>strings(c,'label result'));
   list(e.variants).forEach(v=>{ref(v.actor);strings(v,'female male')});
   list(e.reactions).forEach(r=>{ref(r.actor);text(r.text);check(Number.isInteger(r.branch)&&r.branch>=0&&r.branch<=e.choices.length,'隊友反應引用無效選項')});
  }
 }
 list(b.timeline,1).forEach(e=>{
  num(e.day);check(e.day>0,'事件日期從第 1 天開始');ref(e.actor,true);
  strings(e,'time title place past scene late');
  check(!e.time||/^([01]\d|2[0-3]):[0-5]\d$/.test(e.time),'事件時間格式錯誤');
  list(e.routes,1).forEach(r=>strings(r,'label text'));
 });
 list(b.clues,1).forEach(c=>strings(c,'name when risk loot hint'));
 check(list(b.people).length===ids.size,'人物清單不完整');
 b.people.forEach((p,i)=>{
  check(p.id===seed.people[i].id,'不可變更角色識別碼或索引');
  strings(p,'name bio place past future');check(p.name.trim(),'人物名稱不可空白');
  let prev=-1;
  list(p.segments,1).forEach(s=>{
   num(s.hearts);check(s.hearts>prev,p.name+' 的段落門檻須依序遞增');prev=s.hearts;
   strings(s,'title text');
   list(s.family).forEach(f=>{ref(f.actor,true);strings(f,'name note');check(f.actor!==p.id&&(f.actor||f.name.trim()),'家人須指定另一位人物或填寫姓名')});
  });
 });
 check(list(b.tracks).length===seed.tracks.length,'升等類別不完整');
 b.tracks.forEach((t,i)=>{
  check(t.name===seed.tracks[i].name&&t.type===seed.tracks[i].type,'等級表不符');
  list(t.levels,1).forEach((r,j)=>{
   fields[t.type].forEach(k=>num(r[k]));
   if(r.materials!==undefined)list(r.materials).forEach(m=>{
    text(m.name);check(m.name.trim(),'請填寫升級材料名稱');num(m.qty);
   });
   if(j&&t.type==='character')check(r.xp>0,'角色升級所需經驗須大於零');
  });
 });
 check(list(b.growth).length===seed.growth.length,'角色成長表不完整');
 b.growth.forEach((r,i)=>{
  check(r.actor===seed.growth[i].actor,'成長表索引不符');
  for(const k of ['hp','attack','defense','speed'])num(r[k]);
 });
 if(b.sister!==undefined)validateSister(b.sister)
 if(b.branches!==undefined)validateBranches(b.branches,b.people)
 if(b.deck!==undefined)validateDeck(b.deck,b)
 validateScenes(b)
 return b;
}
