import {parseStory} from './story-content.js';
import {BOND_DEFAULTS} from './relationships.js';
import {DEFAULT_ART,validateArt} from './art-config.js';
export function validateCharacters(input){
 if(!input||input.version!==1||!Array.isArray(input.characters)||input.characters.length>20)throw new Error('角色設定格式不正確，最多 20 位角色。');
 const ids=new Set(),characters=input.characters.map(raw=>{
  if(!raw||typeof raw.id!=='string'||!/^[a-z][a-z0-9_]{0,31}$/.test(raw.id)||ids.has(raw.id))throw new Error('角色 ID 須為不重複的英文小寫、數字或底線。');ids.add(raw.id);
  const text=(value,max,label,required=false)=>{if(typeof value!=='string'||value.length>max||(required&&!value.trim()))throw new Error(label+'格式或長度不正確。');return value.trim();};
  const name=text(raw.name,24,'角色名稱',true),role=text(raw.role??'',80,'角色身分'),bio=text(raw.bio??'',1500,'角色背景');if(typeof raw.active!=='boolean')throw new Error('請設定角色是否登場。');
  if(typeof raw.scene!=='string'||!/^[a-z][a-z0-9_]{0,31}$/.test(raw.scene))throw new Error('角色所在場景不正確。');if(!Number.isFinite(raw.x)||!Number.isFinite(raw.y)||raw.x<8||raw.x>92||raw.y<18||raw.y>94)throw new Error('角色位置 X 須介於 8～92，Y 須介於 18～94。');
  if(!['gardener','traveler','unknown'].includes(raw.preset))throw new Error('立繪範本不正確。');const portrait=raw.portrait??'';const art=structuredClone(DEFAULT_ART);art.portraits.linmu=portrait;validateArt(art);const backPortrait=raw.backPortrait??'';art.portraits.linmu=backPortrait;validateArt(art);
  const dialogue={};for(const key of ['greeting','friendly','close'])dialogue[key]=text(raw.dialogue?.[key]??'',500,'對話',true);
  const bond={...BOND_DEFAULTS,...raw.bond};if(!['adult','child'].includes(bond.ageGroup)||!['romance','family'].includes(bond.route)||!['npc','player'].includes(bond.confessionBy)||!['direct','quiet','teasing'].includes(bond.jealousyStyle))throw new Error('角色關係路線或反應類型不正確。');if(bond.ageGroup==='child'&&bond.route==='romance')throw new Error('兒童角色只能設定非戀愛／家人線。');if(!Number.isInteger(bond.moveInAt)||bond.moveInAt<0||bond.moveInAt>100||!Number.isInteger(bond.acceptsResidents)||bond.acceptsResidents<1||bond.acceptsResidents>20||typeof bond.requiresDating!=='boolean')throw new Error('入住好感須為 0～100，接受同住人數須為 1～20。');if(bond.route==='family')bond.requiresDating=false;if(bond.knows!==null&&(!Array.isArray(bond.knows)||bond.knows.length>20||bond.knows.some(id=>typeof id!=='string'||!/^[a-z][a-z0-9_]{0,31}$/.test(id))))throw new Error('認識的角色請填有效 ID 清單。');for(const key of ['confessionText','datingText','jealousText','returnText'])bond[key]=text(bond[key],800,'關係事件台詞',true);
  const extra={};if(raw.stories!==undefined)extra.stories=validateCharacterStories(raw.stories);if(raw.combat!==undefined){const c=raw.combat;if(!c||typeof c!=='object'||Array.isArray(c))throw new Error('戰鬥檔案格式不正確。');const cardId=text(c.cardId??'',32,'隊員 ID'),weaponId=text(c.weaponId??'',32,'武器 ID');if(!/^[a-z0-9_]*$/.test(cardId+weaponId)||c.level!==undefined&&(!Number.isInteger(c.level)||c.level<1||c.level>99))throw new Error('戰鬥等級或裝備 ID 不正確。');const attributes={};for(const key of ['attack','defense','speed'])if(c.attributes?.[key]!==undefined){const value=c.attributes[key];if(!Number.isFinite(value)||value<0||value>9999)throw new Error('角色屬性須為 0～9999。');attributes[key]=value;}extra.combat={cardId,weaponId,attributes,...(c.level===undefined?{}:{level:c.level})};}
  if(raw.chronicles!==undefined){if(!Array.isArray(raw.chronicles)||raw.chronicles.length>20)throw new Error('人物誌最多 20 篇。');extra.chronicles=raw.chronicles.map(entry=>{if(!entry||!Number.isInteger(entry.unlockAffection??0)||(entry.unlockAffection??0)<0||(entry.unlockAffection??0)>100||!Array.isArray(entry.people??[])||(entry.people??[]).some(id=>typeof id!=='string'))throw new Error('人物誌的解鎖條件或相關人物不正確。');return {title:text(entry.title,60,'人物誌標題',true),text:text(entry.text,1500,'人物誌內容',true),people:[...new Set(entry.people||[])],unlockAffection:entry.unlockAffection||0};});}
  return {id:raw.id,name,role,bio,active:raw.active,scene:raw.scene,x:raw.x,y:raw.y,preset:raw.preset,portrait,backPortrait,dialogue,bond,...extra};
 });
 for(const npc of characters)if(npc.bond.knows?.some(id=>!ids.has(id)||id===npc.id))throw new Error('認識名單引用了不存在的角色，或引用自己。');
 for(const npc of characters)if(npc.chronicles?.some(entry=>entry.people.some(id=>!ids.has(id)||id===npc.id)))throw new Error('人物誌引用了不存在的相關人物，或引用自己。');
 const result={version:1,characters};for(const npc of characters){if(npc.stories){assertCharacterReferences(npc.stories.biography,result);for(const event of npc.stories.sideStories)assertCharacterReferences(event.text,result);}}if(JSON.stringify(result).length>16000000)throw new Error('角色設定總量過大，請縮小圖片。');return result;
}
export function assertCharacterReferences(text,config){const ids=new Set(config.characters.map(c=>c.id));for(const match of text.matchAll(/\{\{([a-z][a-z0-9_]{0,31})\}\}/g))if(!ids.has(match[1]))throw new Error(`劇本引用了不存在的角色 ${match[1]}。請先修改劇本引用，或保留該角色並關閉登場。`);}
export function resolveCharacterText(text,config){return text.replace(/\{\{([a-z][a-z0-9_]{0,31})\}\}/g,(_,id)=>config.characters.find(c=>c.id===id)?.name||'未設定角色');}
export function resolveCharacterChapters(chapters,config){return chapters.map(chapter=>({...chapter,title:resolveCharacterText(chapter.title,config),lines:chapter.lines.map(line=>{const match=line.speaker.match(/^\{\{([a-z][a-z0-9_]{0,31})\}\}$/);return {...line,speaker:resolveCharacterText(line.speaker,config),text:resolveCharacterText(line.text,config),portrait:match&&config.characters.some(c=>c.id===match[1])?'npc:'+match[1]:line.portrait};}),choices:chapter.choices.map(choice=>({...choice,text:resolveCharacterText(choice.text,config)}))}));}

export function validateCharacterStories(input){
 if(!input||typeof input.biography!=='string'||input.biography.length>10000||!Array.isArray(input.sideStories)||input.sideStories.length>50)throw new Error('人物誌最多 10,000 字，每位角色最多 50 個支線事件。');
 const ids=new Set();const sideStories=input.sideStories.map(event=>{
  if(!event||typeof event.id!=='string'||!/^[a-z][a-z0-9_]{0,63}$/.test(event.id)||ids.has(event.id))throw new Error('支線事件 ID 格式錯誤或重複。');ids.add(event.id);
  if(typeof event.title!=='string'||!event.title.trim()||event.title.length>80||!Number.isFinite(event.hearts)||event.hearts<0||event.hearts>10||!Number.isInteger(event.hearts*2))throw new Error('支線需要 1～80 字的標題，心數為 0～10（每半心）。');
  if(typeof event.text!=='string'||event.text.length>100000)throw new Error('支線劇本最多 100,000 字。');
  if(event.text.trim()&&parseStory(event.text).length!==1)throw new Error('每個支線事件請使用一章劇本。');
  return {id:event.id,title:event.title,hearts:event.hearts,text:event.text};
 });
 return {biography:input.biography,sideStories};
}
