import test from 'node:test';
import assert from 'node:assert/strict';
import {decorSceneBindings} from '../mods/decor-state.js';

const item=(id,type,extra={})=>({id,type,scene:'house',stored:false,...extra});
test('scene furniture selection prefers original owned furniture over another matching purchase',()=>{
 const G={decor:[item('new-bed','bed'),item('new-chair','chair'),item('camper-bed','bed'),item('camper-kitchen','kitchen'),item('camper-bench','bench')]};
 assert.deepEqual(decorSceneBindings(G),[
  {sceneId:'bed',label:'床鋪',itemId:'camper-bed'},
  {sceneId:'kitchen',label:'小廚房',itemId:'camper-kitchen'},
  {sceneId:'chair',label:'藤椅',itemId:'camper-bench'}
 ]);
});
test('scene selection finds legacy identifiers without creating furniture or changing progress',()=>{
 const G={decor:[item('old-double','large_bed'),item('old-stove','kitchen'),item('old-seat','chair')],wood:9,stamina:0,npcProgress:{a:{affection:100,residence:'living'}}},before=structuredClone(G);
 assert.deepEqual(decorSceneBindings(G).map(b=>b.itemId),['old-double','old-stove','old-seat']);
 assert.deepEqual(G,before);
});
test('stored and outdoor furniture cannot be selected as pictured furniture',()=>{
 const G={decor:[item('camper-bed','bed',{stored:true}),item('camper-kitchen','kitchen',{scene:'home'}),item('camper-bench','bench',{stored:true}),item('shelf','shelf')]};
 assert.deepEqual(decorSceneBindings(G),[]);
 assert.deepEqual(decorSceneBindings({}),[]);
});
test('a reused original identifier of a different kind cannot select the wrong furniture',()=>{
 const G={decor:[item('camper-bed','table'),item('actual-bed','bed')]};
 assert.deepEqual(decorSceneBindings(G),[{sceneId:'bed',label:'床鋪',itemId:'actual-bed'}]);
});
