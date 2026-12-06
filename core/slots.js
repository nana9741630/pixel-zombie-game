// Three complete, independent game states. Legacy sources are never overwritten.
export const SAVE_SLOT_COUNT=3;
const slotClone=value=>JSON.parse(JSON.stringify(value));
function slotObject(value){if(!value||typeof value!=='object'||Array.isArray(value))throw new Error('存檔必須是物件。');return value;}
export function parseSaveJSON(text){
 if(typeof text!=='string'||text.length>4000000)throw new Error('存檔過大或無法讀取。');
 const value=JSON.parse(text,(key,value)=>{if(['__proto__','prototype','constructor'].includes(key))throw new Error('存檔包含不支援的欄位。');return value;});
 slotObject(value);return value;
}
export function createSaveSlots({storage,namespace='afterlight-saves-v1',legacyBase='afterlight-v1'}={}){
 const metaKey=namespace+':slots',importsKey=namespace+':imports';
 const read=key=>{const raw=storage?.getItem(key);return raw?parseSaveJSON(raw):null;};
 const keyFor=id=>{if(!Number.isInteger(id)||id<1||id>SAVE_SLOT_COUNT)throw new Error('請選擇存檔 1～3。');return id===1?namespace:namespace+':slot:'+id;};
 function transact(entries){if(!storage)throw new Error('瀏覽器無法儲存，尚未修改存檔。');const before=entries.map(([key])=>[key,storage.getItem(key)]);try{for(const [key,value]of entries)storage.setItem(key,value);}catch(error){for(const[key,value]of before.reverse())try{value===null?storage.removeItem(key):storage.setItem(key,value);}catch{}throw new Error('儲存失敗，請保留原始資料再重試。',{cause:error});}}
 function active(){try{const id=read(metaKey)?.active;return [1,2,3].includes(id)?id:1;}catch{return 1;}}
 function list(){return [1,2,3].map(id=>{let value,error,occupied=false;try{occupied=!!storage?.getItem(keyFor(id));value=read(keyFor(id));if(value&&(!Number.isSafeInteger(value.day)||value.day<1))throw new Error('存檔內容不完整。');}catch(e){error=e.message;}return {id,key:keyFor(id),occupied,valid:!!value&&!error,day:value?.day,name:value?.playerName||'旅人',preset:value?.protagonistPreset||'original',error};});}
 function select(id){const row=list().find(row=>row.id===id);if(!row.valid)throw new Error(row.error||'此欄位尚無存檔。');transact([[metaKey,JSON.stringify({version:1,active:id})]]);return row;}
 function write(id,state,{overwrite=false}={}){keyFor(id);slotObject(state);if(!Number.isSafeInteger(state.day)||state.day<1)throw new Error('缺少遊戲日期。');const prior=storage?.getItem(keyFor(id));if(prior&&!overwrite)throw new Error('這格已有存檔，請先確認覆蓋。');const entries=[];if(prior)entries.push([keyFor(id)+':before-replace',prior]);entries.push([keyFor(id),JSON.stringify(state)],[metaKey,JSON.stringify({version:1,active:id})]);transact(entries);return list().find(row=>row.id===id);}
 function legacySources(){const keys=new Set([legacyBase,'rb']);for(let i=0;i<(storage?.length||0);i++){const key=storage.key(i);if(key&&/^afterlight[-:]/.test(key)&&!key.startsWith(namespace)&&!/(playtest|relationship-test|backup|before-|:imports|:slots)/.test(key))keys.add(key);}
  // Registry lookup also works with storage adapters that cannot enumerate keys.
  for(const key of [...keys]){try{const registry=read(key.endsWith(':travelers')?key:key+':travelers');for(const p of registry?.profiles||[])if(typeof p.id==='string')keys.add((key.endsWith(':travelers')?key.slice(0,-10):key)+':'+p.id);}catch{}}
  let receipts={};try{receipts=read(importsKey)||{};}catch{}
  return [...keys].flatMap(key=>{try{const raw=storage?.getItem(key);if(!raw)return [];const state=parseSaveJSON(raw);if(!Number.isSafeInteger(state.day)||state.day<1)return [];if(key==='rb'&&!state.inv)return [];let name='舊旅程';try{name=read(key.replace(legacyBase,'afterlight-profile-v1'))?.name||name;}catch{}return [{key,name,day:state.day,imported:!!receipts[key],architecture:key==='rb'}];}catch{return [];}});
 }
 function importLegacy(id,sourceKey,convert,{overwrite=false}={}){const source=legacySources().find(row=>row.key===sourceKey);if(!source||source.imported)throw new Error('此來源已匯入或無法讀取。');const raw=storage.getItem(sourceKey),state=convert(parseSaveJSON(raw),source);slotObject(state);if(!Number.isSafeInteger(state.day)||state.day<1)throw new Error('轉換後缺少遊戲日期。');const backupKey=namespace+':legacy-backup:'+encodeURIComponent(sourceKey);if(!storage.getItem(backupKey))storage.setItem(backupKey,raw);const previous=storage.getItem(keyFor(id));if(previous&&!overwrite)throw new Error('這格已有存檔，請先確認覆蓋。');const receipts=read(importsKey)||{};const entries=[];if(previous)entries.push([keyFor(id)+':before-replace',previous]);entries.push([keyFor(id),JSON.stringify(state)],[metaKey,JSON.stringify({version:1,active:id})],[importsKey,JSON.stringify({...receipts,[sourceKey]:{slot:id,backupKey}})]);transact(entries);return list().find(row=>row.id===id);}
 return {list,active,keyFor,select,write,legacySources,importLegacy};
}
// Import progress/resources only. Appearance and romance/cohabitation start fresh.
export function legacyProgressOnly(raw){
 const fields='day gold hp energy stamina staminaAt core wood food carrots vehicleFuel inventory survival quests rebirth legacyLife night map fuelTrial chapterCardBattle plots story storyDay kills harvests cooked cookingBest visitedScenes tutorialRewardClaimed worldSkins equippedWorldSkins returning arrivalComplete travelMapLocation travelHistory scavengeHistory totalExplorations'.split(' ');
 return Object.fromEntries(fields.filter(key=>Object.hasOwn(raw,key)).map(key=>[key,slotClone(raw[key])]));
}
