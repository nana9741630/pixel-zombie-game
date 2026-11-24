import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {validateItems,initializeInventory,createInventoryService,inventorySlots,inventoryCount,bindInventoryResources} from '../src/inventory.js';
const catalog=JSON.parse(readFileSync(new URL('../content/items.json',import.meta.url)));
function fixture(extra={}){const state={wood:24,food:2,carrots:0,hp:40,energy:35,...extra};let near=true;initializeInventory(state,catalog);const service=createInventoryService(state,catalog,{canUseWarehouse:()=>near});return {state,service,setNear:value=>near=value};}
const saved=state=>JSON.parse(JSON.stringify(state));
test('item definitions validate IDs, references, stacks, effects and weapons',()=>{
 assert.equal(validateItems(catalog),catalog);for(const change of [p=>p.items[0].stackLimit=0,p=>p.items[1].id=p.items[0].id,p=>p.items[0].id='../bad',p=>p.items[0].effects={hp:-2},p=>p.items.find(i=>i.category==='weapon').stackLimit=2,p=>p.starterKit.items[0].id='missing']){const bad=structuredClone(catalog);change(bad);assert.throws(()=>validateItems(bad));}
});
test('item artwork validates embedded atlas and frame bounds, and retains text-only compatibility',()=>{
 const old=structuredClone(catalog);delete old.art;for(const item of old.items)delete item.iconFrame;assert.equal(validateItems(old),old);
 assert.equal(new Set(catalog.items.map(item=>item.iconFrame)).size,catalog.items.length);
 for(const change of [c=>c.art.image='https://example.test/track.png',c=>c.art.columns=0,c=>c.items[0].iconFrame=16,c=>c.items[0].iconFrame=-1,c=>delete c.art]){const bad=structuredClone(catalog);change(bad);assert.throws(()=>validateItems(bad));}
});
test('old counters migrate without loss, retain a backup and survive repeated reloads',()=>{
 const f=fixture({wood:275,food:17,carrots:61,gold:500});assert.equal(f.service.count('wood'),275);assert.equal(f.service.count('vegetable_soup'),17);assert.equal(f.service.count('carrot'),61);assert.deepEqual(f.state.inventoryLegacyBackup,{wood:275,food:17,carrots:61});assert.equal(f.state.gold,500);const first=saved(f.state);initializeInventory(first,catalog);bindInventoryResources(first,catalog);assert.deepEqual(saved(first),saved(f.state));
});
test('oversized legacy saves fill bag then warehouse then pending without deleting resources',()=>{
 const f=fixture({wood:20000,food:300,carrots:500});assert.equal(f.service.slots('backpack'),24);assert(f.service.slots('warehouse')<=96);assert(f.service.count('wood','pending')>0);for(const[key,id]of [['wood','wood'],['food','vegetable_soup'],['carrots','carrot']])assert.equal(saved(f.state)[key],f.service.count(id));assert.equal(f.service.count('wood'),20000);assert.equal(f.service.count('vegetable_soup'),300);assert.equal(f.service.count('carrot'),500);
});
test('stack capacity merges partial stacks and transfers are all-or-nothing',()=>{
 const f=fixture({wood:0,food:0});f.state.inventory.backpack.capacity=2;f.state.inventory.warehouse.capacity=1;assert(f.service.receive('wood',99).ok);assert.equal(f.service.slots('backpack'),1);f.service.receive('wood',1);assert.equal(f.service.slots('backpack'),2);const before=saved(f.state);assert.equal(f.service.transfer('wood',100,'backpack','warehouse').ok,false);assert.deepEqual(saved(f.state),before);assert(f.service.transfer('wood',99,'backpack','warehouse').ok);assert.equal(f.service.count('wood','backpack'),1);assert.equal(f.service.count('wood','warehouse'),99);assert.equal(f.service.count('wood'),100);
});
test('invalid quantities and unauthorized remote storage never mutate item counts',()=>{
 const f=fixture();for(const n of [0,-1,1.5,NaN,Infinity,1000000001]){const before=saved(f.state);assert.equal(f.service.transfer('wood',n,'backpack','warehouse').ok,false);assert.equal(f.service.receive('wood',n).ok,false);assert.deepEqual(saved(f.state),before);}f.setNear(false);const before=saved(f.state);assert.equal(f.service.transfer('wood',1,'backpack','warehouse').ok,false);assert.equal(f.service.receive('wood',1,{location:'warehouse'}).ok,false);assert.deepEqual(saved(f.state),before);
});
test('capacity-limited rewards remain pending until explicitly claimed',()=>{
 const f=fixture({wood:99,food:0});f.state.inventory.backpack.capacity=1;const result=f.service.receive('carrot',5);assert.deepEqual([result.received,result.pending],[0,5]);assert.equal(f.service.count('carrot','warehouse'),0);assert.equal(f.service.count('carrot','pending'),5);const before=saved(f.state);assert.equal(f.service.transfer('carrot',5,'pending','backpack').ok,false);assert.deepEqual(saved(f.state),before);assert(f.service.transfer('carrot',5,'pending','warehouse').ok);assert.equal(f.service.count('carrot'),5);assert.equal(f.state.carrots,5);f.setNear(false);assert.equal(f.state.carrots,0);
});
test('legacy resource rewards and spending operate on canonical accessible inventory',()=>{
 const f=fixture({wood:99,food:2,carrots:4});assert(f.service.transfer('carrot',4,'backpack','warehouse').ok);f.setNear(false);assert.equal(f.state.carrots,0);f.state.food--;assert.equal(f.service.count('vegetable_soup'),1);f.setNear(true);f.state.carrots-=2;assert.equal(f.service.count('carrot','warehouse'),2);f.state.wood+=6;assert.equal(f.service.count('wood'),105);assert.equal(saved(f.state).carrots,2);const info=Object.getOwnPropertyDescriptor(f.state,'wood');assert.equal(typeof info.get,'function');
});
test('legacy rewards cannot disappear when the backpack is already full',()=>{
 const f=fixture({wood:99,food:0});f.state.inventory.backpack.capacity=1;f.state.wood+=6;assert.equal(f.state.wood,99);assert.equal(f.service.count('wood','pending'),6);assert.equal(saved(f.state).wood,105);f.state.carrots+=2;assert.equal(f.service.count('carrot','pending'),2);assert.equal(f.service.count('carrot','backpack'),0);
});
test('medicines and foods consume once, respect restoration caps and do not waste items at full status',()=>{
 const f=fixture();f.service.receive('bandage',2);assert(f.service.use('bandage').ok);assert.equal(f.state.hp,60);assert.equal(f.service.count('bandage'),1);assert(f.service.use('vegetable_soup').ok);assert.deepEqual([f.state.hp,f.state.energy],[95,60]);f.state.hp=100;f.state.energy=100;const before=saved(f.state);assert.equal(f.service.use('bandage').ok,false);assert.equal(f.service.use('vegetable_soup').ok,false);assert.deepEqual(saved(f.state),before);
});
test('weapons reserve one backpack item while equipped and never duplicate on equipment changes',()=>{
 const f=fixture();f.service.receive('rusty_knife',1);assert(f.service.equip('rusty_knife').ok);assert.equal(f.service.weapon().attack,3);const before=saved(f.state);assert.equal(f.service.transfer('rusty_knife',1,'backpack','warehouse').ok,false);assert.equal(f.service.discard('rusty_knife',1,'backpack').ok,false);assert.deepEqual(saved(f.state),before);f.service.receive('rusty_knife',1);assert(f.service.transfer('rusty_knife',1,'backpack','warehouse').ok);assert.equal(f.service.count('rusty_knife','backpack'),1);assert(f.service.unequip().ok);assert(f.service.transfer('rusty_knife',1,'backpack','warehouse').ok);assert.equal(f.service.count('rusty_knife'),2);assert.equal(f.service.use('rusty_knife','warehouse').ok,false);
});
test('fuel refills only near the van, is capped, and a full tank does not consume cans',()=>{
 const f=fixture();f.service.receive('fuel_canister',4);f.setNear(false);assert.equal(f.service.use('fuel_canister').ok,false);assert.equal(f.service.count('fuel_canister'),4);f.setNear(true);assert(f.service.use('fuel_canister').ok);assert.equal(f.state.vehicleFuel,55);assert(f.service.use('fuel_canister').ok);assert(f.service.use('fuel_canister').ok);assert.equal(f.state.vehicleFuel,100);assert.equal(f.service.count('fuel_canister'),1);assert.equal(f.service.use('fuel_canister').ok,false);assert.equal(f.service.count('fuel_canister'),1);
});
test('the emergency kit is transactional, once per traveler and remains claimed after reload',()=>{
 const f=fixture();assert(f.service.claimStarter().ok);assert.equal(f.service.count('rusty_knife'),1);assert.equal(f.service.count('bandage'),2);assert.equal(f.service.claimStarter().ok,false);const reload=saved(f.state);initializeInventory(reload,catalog);const service=createInventoryService(reload,catalog);assert.equal(service.claimStarter().ok,false);assert.equal(service.count('rusty_knife'),1);const full=fixture({wood:99,food:10});full.state.inventory.backpack.capacity=1;full.state.inventory.warehouse.capacity=1;initializeInventory(full.state,catalog);bindInventoryResources(full.state,catalog);const before=saved(full.state);assert.equal(full.service.claimStarter().ok,false);assert.deepEqual(saved(full.state),before);
});
test('unknown item IDs are quarantined and restored to pending once their definition returns',()=>{
 const f=fixture({wood:0,food:0}),raw=saved(f.state);raw.inventory.backpack.items.future_chip=4;raw.inventory.warehouse.items.future_chip=7;raw.inventory.pending.items.future_chip=2;raw.inventory.unknown.future_chip=3;initializeInventory(raw,catalog);assert.equal(raw.inventory.unknown.future_chip,16);const updated=structuredClone(catalog);updated.items.push({id:'future_chip',name:'晶片',category:'material',glyph:'芯',stackLimit:10,description:'保留物資'});initializeInventory(raw,updated);assert.equal(raw.inventory.pending.items.future_chip,16);assert.equal(raw.inventory.unknown.future_chip,undefined);initializeInventory(raw,updated);assert.equal(raw.inventory.pending.items.future_chip,16);
});
test('traveler state replacement rebinds adapters without sharing inventory or receipts',()=>{
 const first=fixture({wood:42}),backup=saved(first.state),second=fixture({wood:3,food:0});first.service.claimStarter();const next=saved(second.state);for(const key of Object.keys(first.state))delete first.state[key];Object.assign(first.state,next);bindInventoryResources(first.state,catalog);assert.equal(first.state.wood,3);first.state.wood+=2;assert.equal(first.service.count('wood'),5);assert.equal(second.service.count('wood'),3);assert.equal(first.state.inventory.receipts.length,0);assert.equal(backup.wood,42);
});
