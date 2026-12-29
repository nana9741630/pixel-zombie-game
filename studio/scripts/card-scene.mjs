import {readFile} from 'node:fs/promises';
const catalog=JSON.parse(await readFile(new URL('../registry/card-art.json',import.meta.url)));
export const cardBase=catalog.base;
export const rows=catalog.slots;
export const sources=[...new Set(rows.flatMap(r=>[r.normal,r.special,r.battle,r.portrait]))];
const path=/^cdn\/value\.[a-f0-9]{64}\.(png|webp)$/;
export function cardSlot(actor,variant,kind){
 const row=rows.find(r=>r.id===actor&&['female','male'][r.g]===variant);
 if(!row||!['normal','special'].includes(kind))throw Error('卡面角色或版本無效。');
 return {row,actor,variant,kind,id:['card',actor,variant,kind].join('-'),
  spawnId:'gallery['+row.i+']['+row.g+']['+Number(kind==='special')+']',
  original:row[kind],base:cardBase,scene:'gallery'};
}
export function resolveCards(slots,failed=new Set()){
 const cards=[],team=[],warnings=[];
 for(const r of rows){
  const n=r.i*2+r.g;
  const pick=(...urls)=>urls.find(u=>path.test(u)&&!failed.has(u));
  const get=kind=>{
   const item=slots[cardSlot(r.id,['female','male'][r.g],kind).id];
   return item?.base===cardBase&&item.sha?item.url:null;
  };
  const custom=get('normal');
  const normal=pick(custom,r.normal,r.portrait,r.battle);
  const special=pick(get('special'),r.special,normal);
  // The hero's default is a layered sprite sheet, rendered by gallery.hero.
  cards[2*n]=r.i===9&&normal===r.normal?null:normal;
  cards[2*n+1]=special;
  team[n]=r.i===9?null:pick(custom,r.i===1&&r.g===1?r.portrait:null,r.battle,r.normal,r.portrait);
  if(!normal||!special||r.i!==9&&!team[n])throw Error(r.name+' 無可用的同性別圖片，保留上次測試。');
  if([r.normal,r.special,r.battle,r.portrait,custom,get('special')].some(u=>failed.has(u)))
   warnings.push(r.name+(r.g?'男':'女')+'版有缺圖，已切換備用圖');
 }
 return {cards,team,warnings};
}
function once(source,from,to){
 if(source.split(from).length!==2)throw Error('卡面快照定位不符，停止測試。');
 return source.replace(from,()=>to);
}
export function cardScene(ui,gallery,s,slots,failed,view){
 const {cards,team,warnings}=resolveCards(slots,failed);
 const {i,g}=s.row,k=Number(s.kind==='special');
 const lookup='const studioCards='+JSON.stringify(cards)+'\n';
 gallery=lookup+once(gallery,'let pic=kind?special(i,r):null','let pic=studioCards[4*i+2*r+(kind?1:0)]');
 gallery=once(gallery,'pic=a.j?special(a.i,a.r):character(a.i,a.r,true)','pic=studioCards[4*a.i+2*a.r+a.j]');
 const sample={cards:Array(9).fill(1),cardSex:Array(9).fill(g),gender:g,coatFaces:Array(18).fill(3),
  starPair:Array(10).fill(3),wornCard:Array.from({length:10},(_,j)=>i===j?k:0),lanes:[1,2,3]};
 const album={draw:false,tab:0,rank:0,have:0,sort:1,asc:true,page:Math.floor((i===9?0:i+1)*2/9),
  who:0,lv:0,c:view==='detail'?i:-1,k,read:-1,ask:false,flash:false,source:''};
 if((i===9?0:i+1)*2%9===8&&k)album.page++;
 const boot='const studioTeam='+JSON.stringify(team)+';\nconst studioCards='+JSON.stringify(cards)+';\n'+
  'let studioStory=null;\nfunction studioPreview(saved){if(!studioStory){studioStory={...saved,...'+JSON.stringify(sample)+'};album='+JSON.stringify(album)+';pageCards='+Math.floor(Math.min(i,8)/4)+';}'+
  (view==='team'?"sub='team';supplies();":"albumScreen(studioStory);")+'}\n';
 ui=once(ui,"if(cover==='title')coverPage(s);","if(cover==='title')studioPreview(s);");
 ui=once(ui,"const s = own.story,teamOnly=sub==='team';","const s = studioStory||own.story,teamOnly=sub==='team';");
 ui=once(ui,'function cardFace(i, x, y, w, h, sel, fn, combat=false) {',boot+'function cardFace(i, x, y, w, h, sel, fn, combat=false) {\n  const cardState=studioStory||own.story;');
 ui=once(ui,'g=draw?draw.g:own.story.cardSex[i],pic=draw&&storyCover(i,draw.k,g)','g=draw?draw.g:cardState.cardSex[i],pic=draw&&studioCards[4*i+2*g+draw.k]');
 ui=once(ui,'combat?worn(own.story,i)||battleArt(i,g):character(i,g,true)','combat?(cardState.wornCard[i]?studioCards[4*i+2*g+1]:studioTeam[2*i+g])||character(i,g,true):studioCards[4*i+2*g]||character(i,g,true)');
 return {ui,gallery,warnings};
}
