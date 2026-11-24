function travelerUUID(){if(typeof globalThis.crypto?.randomUUID==='function')return crypto.randomUUID();const bytes=new Uint8Array(16);if(globalThis.crypto?.getRandomValues)crypto.getRandomValues(bytes);else for(let i=0;i<16;i++)bytes[i]=Math.floor(Math.random()*256);bytes[6]=(bytes[6]&15)|64;bytes[8]=(bytes[8]&63)|128;const hex=Array.from(bytes,n=>n.toString(16).padStart(2,'0')).join('');return [hex.slice(0,8),hex.slice(8,12),hex.slice(12,16),hex.slice(16,20),hex.slice(20)].join('-');}
export function createTravelerProfiles(storage,baseKey='afterlight-v1',legacyNameKey='afterlight-profile-v1'){
 const memory=new Map(),fallback={getItem:key=>memory.get(key)??null,setItem:(key,value)=>memory.set(key,value)},store=storage||fallback,key=baseKey+':travelers';
 const read=name=>{const raw=store.getItem(name);return raw?JSON.parse(raw):null;};
 let registry=read(key);
 if(!registry){let legacy,name;try{legacy=read(baseKey);}catch{}try{name=read(legacyNameKey)?.name;}catch{}registry={version:1,activeId:legacy||name?'legacy':null,profiles:legacy||name?[{id:'legacy',name:String(name||'旅人').slice(0,16)}]:[]};}
 if(registry.version!==1||!Array.isArray(registry.profiles)||registry.profiles.length>8||registry.profiles.some(p=>!p||typeof p.id!=='string'||!/^legacy$|^p_[a-f0-9-]{36}$/.test(p.id)||typeof p.name!=='string'||!p.name.trim()||p.name.length>16)||new Set(registry.profiles.map(p=>p.id)).size!==registry.profiles.length)throw new Error('旅人清單無法讀取，請保留瀏覽器資料，勿覆蓋舊存檔。');
 const saveKey=id=>id==='legacy'?baseKey:baseKey+':'+id,profileKey=id=>id==='legacy'?legacyNameKey:legacyNameKey+':'+id;
 const persist=next=>{store.setItem(key,JSON.stringify(next));registry=next;};
 const info=p=>{let saved;try{saved=read(saveKey(p.id));}catch{}return {...p,saveKey:saveKey(p.id),profileKey:profileKey(p.id),day:saved?.day||1,hasSave:!!saved,avatar:saved?.avatar||null,outfit:saved?.outfit||'wanderer'};};
 return {list:()=>registry.profiles.map(info),active:()=>{const p=registry.profiles.find(p=>p.id===registry.activeId)||registry.profiles[0];return p?info(p):{id:'legacy',name:'旅人',saveKey:baseKey,profileKey:legacyNameKey,day:1,hasSave:false};},
  create(name){name=String(name||'').trim().normalize('NFC');if(!name||name.length>16||/[\u0000-\u001f]/.test(name))throw new Error('請輸入 1～16 字的旅人稱呼。');if(registry.profiles.length>=8)throw new Error('目前最多建立八位旅人。');const p={id:registry.profiles.length?'p_'+travelerUUID():'legacy',name};persist({...registry,profiles:[...registry.profiles,p],activeId:p.id});return info(p);},
  select(id){const p=registry.profiles.find(p=>p.id===id);if(!p)throw new Error('找不到這位旅人，請重新選擇。');persist({...registry,activeId:id});return info(p);}
 };
}
