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
  return {id:raw.id,name,role,bio,active:raw.active,scene:raw.scene,x:raw.x,y:raw.y,preset:raw.preset,portrait,backPortrait,dialogue,bond};
 });
 for(const npc of characters)if(npc.bond.knows?.some(id=>!ids.has(id)||id===npc.id))throw new Error('認識名單引用了不存在的角色，或引用自己。');
 const result={version:1,characters};if(JSON.stringify(result).length>16000000)throw new Error('角色設定總量過大，請縮小圖片。');return result;
}
export function assertCharacterReferences(text,config){const ids=new Set(config.characters.map(c=>c.id));for(const match of text.matchAll(/\{\{([a-z][a-z0-9_]{0,31})\}\}/g))if(!ids.has(match[1]))throw new Error(`劇本引用了不存在的角色 ${match[1]}。請先修改劇本引用，或保留該角色並關閉登場。`);}
export function resolveCharacterText(text,config){return text.replace(/\{\{([a-z][a-z0-9_]{0,31})\}\}/g,(_,id)=>config.characters.find(c=>c.id===id)?.name||'未設定角色');}
export function resolveCharacterChapters(chapters,config){return chapters.map(chapter=>({...chapter,title:resolveCharacterText(chapter.title,config),lines:chapter.lines.map(line=>{const match=line.speaker.match(/^\{\{([a-z][a-z0-9_]{0,31})\}\}$/);return {...line,speaker:resolveCharacterText(line.speaker,config),text:resolveCharacterText(line.text,config),portrait:match&&config.characters.some(c=>c.id===match[1])?'npc:'+match[1]:line.portrait};}),choices:chapter.choices.map(choice=>({...choice,text:resolveCharacterText(choice.text,config)}))}));}
