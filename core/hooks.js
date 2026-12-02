export const CORE_HOOKS=Object.freeze(['onDayStart','onDayEnd','onNight','onItem','onBond']);
export function validateModule(module){
 if(!module||!module.data||typeof module.data!=='object'||Array.isArray(module.data)||typeof module.state!=='function'||typeof module.screen!=='function'||!module.hooks||typeof module.hooks!=='object'||Array.isArray(module.hooks))throw new Error('模組必須提供 data、state、screen、hooks。');
 for(const [name,fn]of Object.entries(module.hooks))if(!CORE_HOOKS.includes(name)||typeof fn!=='function')throw new Error('不支援的模組掛鉤：'+name);
 return module;
}
export function createHooks(state){
 const modules=new Map(),queue=[];let emitting=false;
 return {
  register(id,module){if(!/^[a-zA-Z_][\w-]*$/.test(id)||['__proto__','constructor','prototype','core','day','energy','stamina','staminaAt','inventory','rebirth','npcProgress'].includes(id)||modules.has(id))throw new Error('模組名稱重複或不正確：'+id);validateModule(module);const defaults=module.state(state);if(!defaults||typeof defaults!=='object'||Array.isArray(defaults))throw new Error('模組預設存檔必須是物件。');if(state[id]!==undefined&&(!state[id]||typeof state[id]!=='object'||Array.isArray(state[id])))throw new Error('模組存檔無法讀取：'+id);state[id]={...structuredClone(defaults),...state[id]};modules.set(id,module);return module;},
  emit(name,...args){if(!CORE_HOOKS.includes(name))throw new Error('未知掛鉤：'+name);queue.push([name,args]);if(emitting)return;emitting=true;let count=0;try{while(queue.length){if(++count>1000)throw new Error('事件掛鉤循環過多。');const [event,values]=queue.shift();for(const module of modules.values())module.hooks[event]?.(state,...values);}}finally{emitting=false;queue.length=0;}},
  screen(id,...args){const module=modules.get(id);if(!module)throw new Error('找不到模組：'+id);return module.screen(state,...args);},
  data(id){return modules.get(id)?.data;}
 };
}
