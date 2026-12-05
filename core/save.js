// One full JSON game state at the active key; the slot manager selects the key.
export {createSaveSlots,legacyProgressOnly} from './slots.js';
export function createSaveStore({storage,key,onError=()=>{}}){
 const resolveKey=()=>typeof key==='function'?key():key;
 return {
  read(name=resolveKey()){const raw=storage?.getItem(name);if(!raw)return null;let value;try{value=JSON.parse(raw);}catch{throw new Error('存檔格式無法讀取，原始資料仍保留。');}if(!value||typeof value!=='object'||Array.isArray(value)||!Number.isSafeInteger(value.day)||value.day<1)throw new Error('存檔內容不完整，原始資料仍保留。');return value;},
  write(state){try{const name=resolveKey();if(!storage||!name)throw new Error('無可用的存檔空間。');const text=JSON.stringify(state),raw=storage.getItem(name);if(raw&&!storage.getItem(name+':before-unified-v1')){const previous=JSON.parse(raw);if(!previous.core)storage.setItem(name+':before-unified-v1',raw);}storage.setItem(name,text);return {ok:true};}catch(error){onError(error);return {ok:false,error};}},
  exists(name=resolveKey()){return !!storage?.getItem(name);}
 };
}
