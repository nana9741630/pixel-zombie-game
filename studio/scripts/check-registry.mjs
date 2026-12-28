import {readFileSync, readdirSync, statSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {parseStory} from '../src/story-content.js';
import {validateCharacters} from '../src/npc-content.js';
import {REBIRTH_CARDS} from '../../content/cards.js';
import {ITEM_CATALOG} from '../../content/items.js';
import * as events from '../../content/events.js';

const root=new URL('../../',import.meta.url);
const read=file=>readFileSync(new URL(file,root),'utf8');
const registry=k=>JSON.parse(read('studio/registry/'+k+'.json'));
const digest=bytes=>createHash('sha256').update(bytes).digest('hex');

// Reverse reachability permits a retry loop if some path still reaches an exit.
export function checkRoutes(routes, exits=['@free']){
 const errors=[], parents=new Map(), reachable=new Set(exits);
 for(const exit of exits)if(!Object.hasOwn(routes,exit))errors.push('缺少出口 '+exit);
 for(const [id,targets] of Object.entries(routes)){
  parents.set(id,[]);
  if(!Array.isArray(targets)||(!targets.length&&!reachable.has(id)))
   errors.push('無下一步 '+id);
 }
 for(const [id,targets] of Object.entries(routes)){
  if(!Array.isArray(targets))continue;
  for(const next of targets){
   if(!parents.has(next))errors.push('跳轉不存在 '+id+' → '+next);
   else parents.get(next).push(id);
  }
 }
 for(const id of reachable)for(const from of parents.get(id)??[])reachable.add(from);
 const trapped=[...parents.keys()].filter(id=>!reachable.has(id));
 if(trapped.length)errors.push('無法抵達出口（封閉循環或斷路） '+trapped.join(', '));
 return errors;
}

export function checkItems(rows,slots){
 const errors=[],used=new Set();
 for(const {legacyId,spawnId,save} of rows){
  if(save===null&&!spawnId)continue;
  if(!Number.isInteger(save)||slots[save]!==legacyId||spawnId!=='ITEMS['+save+']')
   errors.push('索引不符 '+legacyId+' @ '+save);
  if(used.has(save))errors.push('物品索引重複 '+save);
  used.add(save);
 }
 slots.forEach((id,i)=>{if(!used.has(i))errors.push('缺少物品槽 '+i+' '+id)});
 return errors;
}

export function checkRefs(value,ids,location){
 const errors=[];
 function visit(x,path){
  if(typeof x==='string'){
   for(const [,id] of x.matchAll(/\{\{([^{}]+)\}\}/g))
    if(!ids.has(id))errors.push(path+' 引用不存在角色 '+id);
  }else if(x&&typeof x==='object'){
   for(const [key,v] of Object.entries(x)){
    if(['people','knows','cast','actor','characterId'].includes(key)&&v!=null){
     for(const id of [v].flat())if(typeof id==='string'&&!id.startsWith('{{')&&!ids.has(id))
      errors.push(path+'.'+key+' 引用不存在角色 '+id);
    }
    visit(v,path+'.'+key);
   }
  }
 }
 visit(value,location);
 return errors;
}

export function checkImage(value,path){
 if(typeof value!=='string'||!value)return '缺少圖片 '+path;
 if(value.startsWith('data:')){
  const m=/^data:image\/[\w.+-]+;base64,([a-zA-Z0-9+/]+=*)$/.exec(value);
  if(!m||Buffer.from(m[1],'base64').length<12)return '圖片資料無效 '+path;
 }else if(value.startsWith('cdn/')){
  if(!/^cdn\/value\.[a-f0-9]{64}\.(png|webp|jpe?g|svg)$/i.test(value))return 'CDN 路徑無效 '+path;
 }else{
  const file=value.replace(/^\/?(\.\/)?/,'');
  if(!file.startsWith('assets/')||file.includes('..'))return '圖片路徑不支援 '+path;
  const stat=statSync(new URL(file,root),{throwIfNoEntry:false});
  if(!stat?.isFile()||!stat.size)return '缺少圖片 '+path+' '+file;
 }
}

export function audit(){
 const errors=[],warnings=[],lock=registry('save-lock');
 if(digest(JSON.stringify(lock))!==LOCK)errors.push('固定索引保護清單已變更');
 const tables=Object.fromEntries(['characters','items','stories','maps','events','quests','images'].map(k=>[k,registry(k)]));
 const content={};
 for(const f of readdirSync(new URL('content/',root)))if(f.endsWith('.json'))content[f]=JSON.parse(read('content/'+f));
 const npcs=content['characters.json'].characters,ids=new Set(npcs.map(x=>x.id));
 const actors=new Set([...ids,...REBIRTH_CARDS.map(x=>x.id),'dog','hero','book','girl']);
 const story=read('content/story.txt');
 errors.push(...checkRefs(story,ids,'story.txt'),...checkRefs(npcs,ids,'characters.json'),...checkRefs(events,actors,'events.js'));
 try{parseStory(story);validateCharacters(content['characters.json'])}catch(e){errors.push(e.message)}
 for(const row of tables.characters){
  if(row.status==='待創作者確認'){
   warnings.push(row.legacyId+' '+row.name+' 待創作者確認');
   if(!ids.has(row.legacyId)||row.spawnId!==null)errors.push('舊角色缺失或未確認已綁定 '+row.legacyId);
  }
 }
 for(const npc of npcs)if(!tables.characters.some(x=>(x.studioId??x.legacyId)===npc.id))warnings.push('尚未登錄 '+npc.id);
 for(const [i,id] of lock.arrays.cards.slots.entries()){
  if(!REBIRTH_CARDS.some(x=>x.id===id)||!tables.characters.some(x=>x.spawnId===id&&x.save?.startsWith('cards/shards['+i+']')))
   errors.push('缺少角色卡或索引不符 '+id);
 }
 errors.push(...checkItems(tables.items,lock.arrays.items.slots));
 for(const row of tables.items){
  for(const source of [ITEM_CATALOG,content['items.json']])
   if(source.items.filter(x=>x.id===row.legacyId).length!==1)errors.push('物品定義缺少或重複 '+row.legacyId);
  if(row.save===null)warnings.push(row.legacyId+' 無 Spawn 物品槽');
 }
 for(const row of tables.events)if(!row.spawnId)warnings.push(row.name+' 未找到等價 Spawn 事件規則');
 for(const [i,row] of events.REBIRTH_EVENTS.entries()){
  const entry=tables.events.find(x=>x.legacyId==='REBIRTH_EVENTS['+i+']');
  if(!entry||entry.name!==row.title||entry.save!=='day='+row.day)errors.push('大事件定位已改變 '+row.title);
  if(entry?.confidence&&entry.confidence!==row.confidence)
   warnings.push(row.title+' 情報可信度不同，舊版 '+row.confidence+'、Spawn DIARY 定義 '+entry.confidence);
  if(!tables.items.some(x=>x.legacyId===row.item))errors.push('事件物品不存在 '+row.item);
 }
 const routes=registry('routes');
 for(const [i,id] of lock.indices.step.entries()){
  if(!Object.hasOwn(routes,id)||!tables.stories.some(x=>x.spawnId===id&&x.save==='step='+i))errors.push('劇情節點或位置錯誤 '+id);
 }
 for(const id of Object.keys(routes))if(id!=='@free'&&!lock.indices.step.includes(id))errors.push('未登錄節點 '+id);
 errors.push(...checkRoutes(routes));
 const intro=events.REBIRTH_PROLOGUE_STEPS;
 for(const id of intro)if(!Object.hasOwn(routes,id))errors.push('舊序章未知節點 '+id);
 const edges=Object.fromEntries(intro.map((id,i)=>[id,[intro[i+1]??'@free']]));
 errors.push(...checkRoutes({...edges,'@free':[]}));
 warnings.push('事件只檢查舊序章順序與靜態路徑，無法證明所有旗標組合都能通關');

 for(const [i,id] of lock.indices.here.entries()){
  if(!tables.maps.some(x=>x.spawnId===id&&x.save?.startsWith('here='+i+'，')))errors.push('地圖索引不符 '+id);
 }
 for(const [prefix,field] of [['QDAY','qd'],['QGOAL','qo']]){
  lock.bits[field].forEach((name,i)=>{
   if(!tables.quests.some(x=>x.spawnId===(prefix==='QDAY'?'d':'g')+i&&x.source===prefix+'['+i+']'&&x.save===field+' 位 '+i))errors.push('任務索引不符 '+name);
  });
 }
 for(const row of tables.stories){
  if(row.legacyId?.includes('.chronicles[')&&!ids.has(row.legacyId.split('.')[0]))errors.push('人物誌角色不存在 '+row.legacyId);
 }
 const imported=tables.characters.filter(r=>r.studioId);
 const actorsById=new Map(imported.map(r=>[r.studioId,r]));
 if(imported.length!==15||actorsById.size!==15)errors.push('快照角色缺漏或重複');
 for(const row of imported){
  if(!ids.has(row.studioId)||!row.codes?.length)errors.push('缺少角色或演出代號 '+row.studioId);
 }
 for(const [i,id] of lock.arrays.cards.slots.entries()){
  const row=actorsById.get(id);
  const expected='cards/shards['+i+']'+(i<3?'，bond/social/dawnBond['+i+']，invited 位 '+i:'');
  if(row?.card?.id!==id||row.spawnId!==id||row.save!==expected||npcs.find(n=>n.id===id)?.combat?.cardId!==id)
   errors.push('卡牌綁定錯誤 '+id);
 }
 for(const row of tables.images.filter(r=>r.spawnId)){
  if(!row.screen||!row.source||!Array.isArray(row.characters)||row.characters.some(id=>!actorsById.has(id)))
   errors.push('圖片用途或角色錯誤 '+row.spawnId);
  const pack=/^pack\[(\d+)\]$/.exec(row.spawnId);
  if(pack&&row.characters?.[0]!==lock.arrays.cards.slots[Number(pack[1])])errors.push('戰鬥圖索引錯誤 '+row.spawnId);
 }
 const imageKeys=tables.images.filter(x=>x.spawnId).map(x=>x.spawnId+'='+x.url).sort();
 if(digest(imageKeys.join('\n'))!=='7d6582ac49be3cebb83425813b0f603fd324237fd55cfc19a1c7ba7d0debf8b5')errors.push('Spawn 圖片引用與固定快照不符');
 const embedded=new Set(),assets=new Set();
 function scan(value,key){
  if(typeof value==='string'){
   if(key==='art.json.colors.background')return;
   if(key.startsWith('visuals.json.roomScene.views.')&&key.endsWith('.background')){
    if(!content['visuals.json'][value]?.image)errors.push('缺少房車圖集 '+key+' '+value);
    return;
   }
   if(value.startsWith('data:image/'))embedded.add(key);
   if(/^(data:image|\/?assets\/|\.\/assets\/)/.test(value)||value&&/\.(image|url|portrait|backPortrait|background)$/.test(key)){
    const issue=checkImage(value,key);
    if(issue)errors.push(issue);
   }
  }else if(value&&typeof value==='object'){
   for(const [k,v] of Object.entries(value))scan(v,key+(Array.isArray(value)?'['+k+']':'.'+k));
  }
 }
 for(const [f,v] of Object.entries(content))scan(v,f);
 for(const {legacyId,spawnId,url} of tables.images){
  if(legacyId?.startsWith('assets/'))assets.add(legacyId);
  else if(legacyId&&!embedded.has(legacyId))errors.push('缺少內嵌圖 '+legacyId);
  if(spawnId){
   const issue=checkImage(url,spawnId);
   if(issue)errors.push(issue);
  }
 }
 for(const id of embedded)if(!tables.images.some(x=>x.legacyId===id))warnings.push('新增內嵌圖未登錄 '+id);
 for(const file of assets){
  const issue=checkImage(file,file);
  if(issue)errors.push(issue);
 }
 warnings.push('CDN 只核對登錄路徑，未連線驗證遠端圖片');
 return {errors:[...new Set(errors)],warnings,counts:Object.fromEntries(Object.entries(tables).map(([k,v])=>[k,v.length]))};
}

const LOCK='45e9079ce43d18ed87591d631900b458b21cc3ca3f3319262506ff78532895c3';
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 const {errors,warnings,counts}=audit();
 console.log(counts);
 for(const msg of errors)console.error('錯誤',msg);
 for(const msg of warnings)console.warn('警告',msg);
 console.log(errors.length+' 錯誤，'+warnings.length+' 警告');
 if(errors.length)process.exitCode=1;
}
