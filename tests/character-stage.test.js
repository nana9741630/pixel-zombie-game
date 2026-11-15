import {test} from 'node:test';
import assert from 'node:assert/strict';
import {SceneSequence} from '../src/character-stage.js';
test('leaving a scene cancels pending actions without committing rewards',async()=>{const sequence=new SceneSequence();let finish,committed=0;const running=sequence.run([()=>new Promise(resolve=>{finish=resolve;}),()=>{committed++;}]);assert.equal(sequence.busy,true);sequence.cancel();finish();assert.equal(await running,false);assert.equal(committed,0);assert.equal(sequence.busy,false);});
test('repeated taps cannot duplicate a pending interaction',async()=>{const sequence=new SceneSequence();let finish,committed=0;const running=sequence.run([()=>new Promise(resolve=>{finish=resolve;}),()=>{committed++;}]);assert.equal(await sequence.run([()=>{committed++;}]),false);finish();assert.equal(await running,true);assert.equal(committed,1);assert.equal(sequence.busy,false);});
