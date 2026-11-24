// Canonical item quantities live in inventory. Legacy resource counters are adapters only.
export const ITEM_CATEGORIES=Object.freeze({material:'材料',ingredient:'食材',food:'食物',medicine:'藥品',weapon:'武器',fuel:'燃油'});
export const LEGACY_ITEM_IDS=Object.freeze({wood:'wood',food:'vegetable_soup',carrots:'carrot'});
const inventoryBindings=new WeakMap(),INV_MAX=1000000000;
const invQuantity=n=>Number.isFinite(n)?Math.max(0,Math.min(INV_MAX,Math.floor(n))):0;
const invPositive=n=>Number.isSafeInteger(n)&&n>0&&n<=INV_MAX;
const invId=id=>typeof id==='string'&&/^[a-z][a-z0-9_]{0,47}$/.test(id);
export function validateItems(config){
 if(!config||config.version!==1||!config.capacities||!Number.isInteger(config.capacities.backpack)||config.capacities.backpack<1||config.capacities.backpack>128||!Number.isInteger(config.capacities.warehouse)||config.capacities.warehouse<1||config.capacities.warehouse>512||!Array.isArray(config.items)||!config.items.length||config.items.length>200)throw new Error('物品資料格式不正確。');
 if(config.art!==undefined&&(!config.art||config.art.columns!==4||config.art.rows!==4||typeof config.art.image!=='string'||config.art.image.length>2500000||!/^data:image\/(?:png|webp);base64,[A-Za-z0-9+/]+=*$/.test(config.art.image)))throw new Error('物品圖集必須是內嵌的四乘四 PNG 或 WebP 圖片。');
 for(const item of config.items)if(item?.iconFrame!==undefined&&(!config.art||!Number.isInteger(item.iconFrame)||item.iconFrame<0||item.iconFrame>=16))throw new Error('物品圖片格位不正確。');
 const seen=new Set();for(const item of config.items){if(!invId(item.id)||seen.has(item.id)||typeof item.name!=='string'||!item.name.trim()||item.name.length>40||!Object.hasOwn(ITEM_CATEGORIES,item.category)||typeof item.description!=='string'||item.description.length>400||typeof item.glyph!=='string'||!item.glyph||Array.from(item.glyph).length>2||!Number.isInteger(item.stackLimit)||item.stackLimit<1||item.stackLimit>9999)throw new Error('物品名稱、分類或堆疊設定不正確。');seen.add(item.id);if(item.effects!==undefined&&(!item.effects||typeof item.effects!=='object'||Array.isArray(item.effects)||Object.entries(item.effects).some(([key,n])=>!['hp','energy','fuel'].includes(key)||!Number.isInteger(n)||n<1||n>100)))throw new Error('物品效果不正確。');if(item.attack!==undefined&&(item.category!=='weapon'||!Number.isInteger(item.attack)||item.attack<1||item.attack>100))throw new Error('武器數值不正確。');if(item.category==='weapon'&&(item.stackLimit!==1||!item.attack))throw new Error('武器必須各佔一格並設定攻擊力。');}
 for(const id of Object.values(LEGACY_ITEM_IDS))if(!seen.has(id))throw new Error('物品資料缺少既有資源。');
 const kit=config.starterKit;if(!kit||typeof kit.id!=='string'||!/^[a-z0-9-]{1,60}$/.test(kit.id)||!Array.isArray(kit.items)||!kit.items.length||kit.items.length>20||kit.items.some(i=>!seen.has(i.id)||!invPositive(i.quantity)))throw new Error('應急包設定不正確。');return config;
}
export function inventoryItem(catalog,id){return catalog.items.find(item=>item.id===id)||null;}
export function inventorySlots(container,catalog){return Object.entries(container.items).reduce((n,[id,q])=>n+Math.ceil(q/(inventoryItem(catalog,id)?.stackLimit||1)),0);}
export function inventoryCount(state,id,locations=['backpack','warehouse','pending']){return locations.reduce((n,location)=>n+(state.inventory?.[location]?.items?.[id]||0),0);}
export function inventoryRoom(state,catalog,location,id){const box=state.inventory[location],item=inventoryItem(catalog,id);if(!item)return 0;if(location==='pending')return INV_MAX-(box.items[id]||0);const q=box.items[id]||0,used=inventorySlots(box,catalog),partial=q%item.stackLimit;return Math.max(0,(box.capacity-used)*item.stackLimit+(partial?item.stackLimit-partial:0));}
function invPut(state,id,q,location){const items=state.inventory[location].items;items[id]=(items[id]||0)+q;}
function invTake(state,id,q,location){const items=state.inventory[location].items;items[id]-=q;if(!items[id])delete items[id];}
export function initializeInventory(state,catalog){
 validateItems(catalog);const raw=state.inventory;
 if(raw&&raw.version!==1)throw new Error('物品存檔版本不支援，請使用相符的遊戲版本。');
 if(!raw)state.inventoryLegacyBackup??=Object.fromEntries(Object.keys(LEGACY_ITEM_IDS).map(key=>[key,state[key]]));
 const capacity=(n,fallback,max)=>Number.isInteger(n)&&n>0&&n<=max?n:fallback;
 const next={version:1,backpack:{capacity:capacity(raw?.backpack?.capacity,catalog.capacities.backpack,128),items:Object.create(null)},warehouse:{capacity:capacity(raw?.warehouse?.capacity,catalog.capacities.warehouse,512),items:Object.create(null)},pending:{items:Object.create(null)},unknown:Object.create(null),equipment:{weapon:null},receipts:[...new Set(Array.isArray(raw?.receipts)?raw.receipts.filter(id=>typeof id==='string'&&id.length<=60):[])].slice(-1000)};
 state.inventory=next;
 const merge=(target,id,q)=>{target[id]=Math.min(INV_MAX,(target[id]||0)+q);};
 const retain=(id,q,preferred)=>{if(!invId(id)||!invQuantity(q))return;q=invQuantity(q);if(!inventoryItem(catalog,id)){merge(next.unknown,id,q);return;}for(const location of preferred){const n=Math.min(q,inventoryRoom(state,catalog,location,id));if(n){invPut(state,id,n,location);q-=n;}if(!q)return;}};
 if(raw){for(const location of ['backpack','warehouse','pending']){const values=raw[location]?.items;if(!values||typeof values!=='object'||Array.isArray(values))continue;const entries=Object.entries(values);if(location==='backpack')entries.sort((a,b)=>Number(b[0]===raw.equipment?.weapon)-Number(a[0]===raw.equipment?.weapon));for(const [id,q]of entries)retain(id,q,location==='backpack'?['backpack','warehouse','pending']:location==='warehouse'?['warehouse','pending']:['pending']);}for(const [id,q]of Object.entries(raw.unknown||{}))retain(id,q,['pending']);if(inventoryItem(catalog,raw.equipment?.weapon)?.category==='weapon'&&next.backpack.items[raw.equipment.weapon]>0)next.equipment.weapon=raw.equipment.weapon;}
 else for(const[key,id]of Object.entries(LEGACY_ITEM_IDS))retain(id,state[key],['backpack','warehouse','pending']);
 state.hp=Number.isFinite(state.hp)?Math.max(0,Math.min(100,state.hp)):100;state.energy=Number.isFinite(state.energy)?Math.max(0,Math.min(100,state.energy)):100;
 state.vehicleFuel=Number.isFinite(state.vehicleFuel)?Math.max(0,Math.min(100,state.vehicleFuel)):30;
 return next;
}
function invContext(state){return inventoryBindings.get(state);}
function invAvailable(state,id){const ctx=invContext(state);return inventoryCount(state,id,ctx?.canUseWarehouse()?['backpack','warehouse']:['backpack']);}
function invSpend(state,id,q){if(!invPositive(q)||invAvailable(state,id)<q)return false;for(const location of ['backpack',...(invContext(state)?.canUseWarehouse()?['warehouse']:[])]){const n=Math.min(q,state.inventory[location].items[id]||0);if(n){invTake(state,id,n,location);q-=n;}if(!q)return true;}return false;}
export function inventorySnapshot(state){const copy={};for(const key of Object.keys(state))if(!Object.hasOwn(LEGACY_ITEM_IDS,key))copy[key]=state[key];for(const [key,id]of Object.entries(LEGACY_ITEM_IDS))copy[key]=inventoryCount(state,id);return copy;}
export function bindInventoryResources(state,catalog,canUseWarehouse=()=>true){
 inventoryBindings.set(state,{catalog,canUseWarehouse});
 for(const[key,id]of Object.entries(LEGACY_ITEM_IDS))Object.defineProperty(state,key,{enumerable:true,configurable:true,get(){return invAvailable(state,id);},set(value){const target=invQuantity(value),current=invAvailable(state,id);if(target>current){let q=target-current;const fit=Math.min(q,inventoryRoom(state,catalog,'backpack',id));if(fit){invPut(state,id,fit,'backpack');q-=fit;}if(q){invPut(state,id,q,'pending');state.inventoryOverflowNotice=true;}}else if(target<current)invSpend(state,id,current-target);}});
 Object.defineProperty(state,'toJSON',{configurable:true,value(){return inventorySnapshot(state);}});
}
export function createInventoryService(state,catalog,{canUseWarehouse=()=>true}={}){
 if(!state.inventory)initializeInventory(state,catalog);bindInventoryResources(state,catalog,canUseWarehouse);
 const failure=message=>({ok:false,message}),known=id=>inventoryItem(catalog,id),box=location=>['backpack','warehouse','pending'].includes(location),allowed=location=>location!=='warehouse'||canUseWarehouse(),reserved=(id,location)=>location==='backpack'&&state.inventory.equipment.weapon===id?1:0;
 const available=(id,location)=>(state.inventory[location]?.items[id]||0)-reserved(id,location);
 const service={
 state,catalog,canUseWarehouse,info:known,slots:location=>inventorySlots(state.inventory[location],catalog),count:(id,location)=>inventoryCount(state,id,location?[location]:['backpack','warehouse','pending']),available,accessibleCount:id=>invAvailable(state,id),room:(location,id)=>inventoryRoom(state,catalog,location,id),
 receive(id,q,{location='backpack'}={}){if(!known(id)||!invPositive(q)||!box(location)||location==='pending')return failure('物品或數量不正確。');if(!allowed(location))return failure('回到自己的房車或停靠營地後，才能使用倉庫。');if(service.count(id)>INV_MAX-q)return failure('物品數量超出上限。');const fit=Math.min(q,service.room(location,id));if(fit)invPut(state,id,fit,location);const pending=q-fit;if(pending){invPut(state,id,pending,'pending');state.inventoryOverflowNotice=true;}return {ok:true,received:fit,pending,message:pending?'空間不足，剩餘物資已保留在待領區。':'物資已收好。'};},
 transfer(id,q,from,to){if(!known(id)||!invPositive(q)||!box(from)||!box(to)||from===to||to==='pending')return failure('物品、數量或目的地不正確。');if(!allowed(from)||!allowed(to))return failure('回到自己的房車或停靠營地後，才能存取倉庫。');if(available(id,from)<q)return failure(reserved(id,from)?'這把武器正在裝備，請先卸下。':'物品數量不足。');if(service.room(to,id)<q)return failure('目的地容量不足，請減少數量或先騰出空間。');invTake(state,id,q,from);invPut(state,id,q,to);return {ok:true,message:from==='pending'?'已領取物資。':to==='warehouse'?'已存入房車倉庫。':'已放入隨身背包。'};},
 use(id,location='backpack'){const item=known(id);if(!item||!box(location)||location==='pending'||!allowed(location))return failure('目前無法使用這件物品。');if(!(state.inventory[location].items[id]>0))return failure('物品數量不足。');if(item.category==='weapon')return location==='backpack'?service.equip(id):failure('先把武器取到隨身背包，再裝備。');const effects=item.effects;if(!effects)return failure('這是製作或烹飪材料，無法直接使用。');if(effects.fuel&&!canUseWarehouse())return failure('回到自己的房車或停靠營地後，再補充燃油。');const hp=Math.min(100,(Number.isFinite(state.hp)?state.hp:100)+(effects.hp||0)),energy=Math.min(100,(Number.isFinite(state.energy)?state.energy:100)+(effects.energy||0)),fuel=Math.min(100,state.vehicleFuel+(effects.fuel||0));if(hp===state.hp&&energy===state.energy&&fuel===state.vehicleFuel)return failure(effects.fuel?'燃油已滿，不會消耗燃油罐。':'目前不需要恢復，不會消耗物品。');invTake(state,id,1,location);state.hp=hp;state.energy=energy;state.vehicleFuel=fuel;return {ok:true,message:`已使用${item.name}。`};},
 equip(id){if(known(id)?.category!=='weapon'||!(state.inventory.backpack.items[id]>0))return failure('先把武器放進隨身背包，才能裝備。');if(state.inventory.equipment.weapon===id)return failure('這把武器已經裝備。');state.inventory.equipment.weapon=id;return {ok:true,message:`已裝備${known(id).name}。`};},
 unequip(){if(!state.inventory.equipment.weapon)return failure('目前沒有裝備武器。');state.inventory.equipment.weapon=null;return {ok:true,message:'已卸下武器，仍保留在背包。'};},
 weapon(){const id=state.inventory.equipment.weapon;return state.inventory.backpack.items[id]>0&&known(id)?.category==='weapon'?known(id):null;},
 discard(id,q,location){if(!known(id)||!invPositive(q)||!box(location)||!allowed(location)||available(id,location)<q)return failure('無法丟棄這些物品；裝備中的武器請先卸下。');invTake(state,id,q,location);return {ok:true,message:'已丟棄選取的物品。'};},
 claimStarter(){const kit=catalog.starterKit;if(!canUseWarehouse())return failure('回到自己的房車或停靠營地後，再打開應急包。');if(state.inventory.receipts.includes(kit.id))return failure('這份應急物資已領取。');let destination=null;for(const location of ['backpack','warehouse']){const trial={capacity:state.inventory[location].capacity,items:{...state.inventory[location].items}};for(const i of kit.items)trial.items[i.id]=(trial.items[i.id]||0)+i.quantity;if(inventorySlots(trial,catalog)<=trial.capacity){destination=location;break;}}if(!destination)return failure('背包與倉庫都放不下整份應急物資，請先騰出空間。');for(const i of kit.items)invPut(state,i.id,i.quantity,destination);state.inventory.receipts.push(kit.id);return {ok:true,location:destination,message:destination==='backpack'?'應急物資已放進背包。':'應急物資已放進房車倉庫。'};}
 };
 return service;
}
