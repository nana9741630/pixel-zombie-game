import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createGameplayTestState,createGameplayTestStorage,GAMEPLAY_TEST_SAVE,GAMEPLAY_TEST_PROFILE} from '../src/test-session.js';
import {createInventoryService,initializeInventory} from '../src/inventory.js';
import {questList,completeQuest,togglePersonalRequirement,recordQuestCooking,initializeQuests} from '../src/quests.js';
import {createTravelerProfiles} from '../src/traveler-profiles.js';
const catalog=JSON.parse(readFileSync(new URL('../content/items.json',import.meta.url)));
const personal=s=>questList(s,catalog).filter(q=>q.category==='personal');

test('fresh test kit includes every current item and real consumables work within normal capacities',()=>{
 const s=createGameplayTestState(catalog),inv=createInventoryService(s,catalog);
 assert.equal(s.inventory.backpack.capacity,24);assert.equal(s.inventory.warehouse.capacity,96);
 assert(inv.slots('backpack')<=24);assert(inv.slots('warehouse')<=96);
 for(const item of catalog.items)assert(inv.count(item.id)>0,item.id);
 assert.equal(inv.count('carrot'),30);assert.equal(inv.count('drinking_water'),13);
 assert.equal(inv.count('wood'),50);assert.equal(inv.count('vegetable_soup'),6);
 assert(inv.use('bandage').ok);assert(s.hp>55);assert.equal(inv.count('bandage'),2);
 assert(inv.use('drinking_water').ok);assert(s.survival.hydration>50);
 assert(inv.use('fuel_canister').ok);assert(s.vehicleFuel>45);
});

test('sample pouches move existing materials once and leave an empty deletable pouch',()=>{
 const s=createGameplayTestState(catalog),inv=createInventoryService(s,catalog),bags=inv.bags('backpack');
 assert.equal(bags.length,2);const prep=bags.find(b=>b.purpose==='carrot_soup'),empty=bags.find(b=>b.purpose==='custom');
 assert.deepEqual(prep.items,{carrot:2,drinking_water:1});assert.deepEqual(empty.items,{});
 assert.equal(inv.container('backpack').items.carrot,18);
 const used=inv.consumeRecipe('carrot_soup');assert(used.ok);assert(used.used.every(row=>row.location==='bag:'+prep.id));
 assert.equal(inv.count('carrot'),28);assert.equal(inv.count('drinking_water'),12);
});

test('fresh task examples start with real counts, a ready collection goal, and uncompleted actions',()=>{
 const s=createGameplayTestState(catalog),tasks=personal(s);assert.equal(tasks.length,4);
 assert.equal(s.kills,0);assert.equal(s.cooked,0);assert.equal(s.totalTalks,0);
 assert.equal(Object.keys(s.quests.records).length,0);assert(!s.tutorialRewardClaimed);
 const manual=tasks.find(q=>q.requirements[0].kind==='manual'),collection=tasks.find(q=>q.requirements[0].kind==='item');
 assert(!manual.ready);assert(collection.ready);const before=JSON.stringify(s.inventory);
 assert(completeQuest(s,catalog,collection.id).ok);assert.equal(JSON.stringify(s.inventory),before);
 assert(togglePersonalRequirement(s,manual.id,0).ok);assert(completeQuest(s,catalog,manual.id).ok);
 for(const q of tasks.filter(q=>['recipe','metric'].includes(q.requirements[0].kind))){assert(!q.ready);assert.equal(q.requirements[0].current,0);assert(!completeQuest(s,catalog,q.id).ok);}
 recordQuestCooking(s,'carrot_soup',1);s.kills++;
 for(const q of personal(s).filter(q=>['recipe','metric'].includes(q.requirements[0].kind)))assert(q.ready);
});

test('test kit survives ordinary within-session serialization and initialization without refilling',()=>{
 const s=createGameplayTestState(catalog),inv=createInventoryService(s,catalog);inv.use('bandage');
 const ready=personal(s).find(q=>q.ready);completeQuest(s,catalog,ready.id);
 const re=JSON.parse(JSON.stringify(s));initializeInventory(re,catalog);initializeQuests(re);
 assert.equal(createInventoryService(re,catalog).count('bandage'),2);
 assert.equal(personal(re).length,3);assert.equal(re.quests.records[ready.id].status,'completed');
});

test('reopening disposable storage regenerates resources, records and profiles and never accesses normal save keys',()=>{
 const a=createGameplayTestStorage(catalog),s=JSON.parse(a.getItem(GAMEPLAY_TEST_SAVE));
 s.inventory.backpack.items.bandage=0;s.quests.records.old={status:'completed'};
 a.setItem(GAMEPLAY_TEST_SAVE,JSON.stringify(s));a.setItem(GAMEPLAY_TEST_PROFILE,JSON.stringify({name:'改名'}));
 const profiles=createTravelerProfiles(a,GAMEPLAY_TEST_SAVE,GAMEPLAY_TEST_PROFILE);profiles.create('另一個測試角色');
 const b=createGameplayTestStorage(catalog),fresh=JSON.parse(b.getItem(GAMEPLAY_TEST_SAVE));
 assert.equal(fresh.inventory.backpack.items.bandage,3);assert.deepEqual(fresh.quests.records,{});
 assert.equal(JSON.parse(b.getItem(GAMEPLAY_TEST_PROFILE)).name,'測試旅人');
 assert.equal(createTravelerProfiles(b,GAMEPLAY_TEST_SAVE,GAMEPLAY_TEST_PROFILE).list().length,1);
 assert.equal(b.getItem('afterlight-v1'),null);assert.equal(b.getItem('afterlight-profile-v1'),null);
 assert.equal(JSON.parse(a.getItem(GAMEPLAY_TEST_SAVE)).inventory.backpack.items.bandage,0);
});

test('future catalog growth keeps the sample kit bounded and preserves overflow for collection',()=>{
 const expanded=structuredClone(catalog);expanded.capacities.backpack=2;expanded.capacities.warehouse=1;
 const s=createGameplayTestState(expanded),inv=createInventoryService(s,expanded);
 assert(inv.slots('backpack')<=2);assert(inv.slots('warehouse')<=1);
 for(const item of expanded.items)assert(inv.count(item.id)>0,item.id);
 assert(Object.keys(s.inventory.pending.items).length>0);
});
