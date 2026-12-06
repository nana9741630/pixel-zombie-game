import test from 'node:test';
import assert from 'node:assert/strict';
import {initializeFuelBasement,reachFuelTutorialStep,fuelBasementUnlocked,enterFuelBasement,leaveFuelBasement} from '../src/fuel-trial.js';
import {legacyProgressOnly} from '../core/slots.js';
test('a missing basement is locked regardless of day, and chapter two introduction alone never unlocks it',()=>{
 const G={day:40,travelMapLocation:'home'};initializeFuelBasement(G);assert(!fuelBasementUnlocked(G));assert(!enterFuelBasement(G,{atCamper:true}).ok);reachFuelTutorialStep(G,{chapter:2,step:'introduction'});assert(!fuelBasementUnlocked(G));assert(!enterFuelBasement(G,{atCamper:true}).ok);assert(reachFuelTutorialStep(G,{chapter:2,step:'fuel-production'}).ok);assert(enterFuelBasement(G,{atCamper:true}).ok);assert(leaveFuelBasement(G).ok);
});
test('initializing a stored basement keeps its unlock, machine, captive and settlement receipts byte-for-byte',()=>{
 for(const machine of ['empty','producing','ready']){const f={version:3,tutorial:{chapter:2,step:'fuel-production'},floor:'living',machine,captive:true,waitReceipt:{before:{day:2,minute:480},after:{day:2,minute:540}},waited:true,fuelClaimed:false,returnedFuel:2,customReceipt:'keep'},G={day:2,vehicleFuel:27,travelMapLocation:'home',fuelTrial:f},before=JSON.stringify(G);assert.equal(initializeFuelBasement(G),f);assert.equal(JSON.stringify(G),before);assert(enterFuelBasement(G,{atCamper:true}).ok);assert(leaveFuelBasement(G).ok);assert.equal(JSON.stringify(G),before);}
});
test('legacy progress import preserves existing basement and combat receipts without importing romance',()=>{
 const raw={day:3,fuelTrial:{tutorial:{chapter:2,step:'fuel-production'},machine:'ready',fuelClaimed:false,waitReceipt:{day:2}},chapterCardBattle:{status:'won',claimed:true,returned:true},npcProgress:{npc_01:{affection:99}}},next=legacyProgressOnly(raw);assert.deepEqual(next.fuelTrial,raw.fuelTrial);assert.deepEqual(next.chapterCardBattle,raw.chapterCardBattle);assert.equal(next.npcProgress,undefined);
});
