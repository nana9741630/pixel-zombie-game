import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {validateVisualPack,visualFrame,visualExpression,visualFingerprint} from '../src/visual-system.js';
const pack=JSON.parse(readFileSync(new URL('../content/visuals.json',import.meta.url),'utf8'));
test('all generated atlas frames fit inside the source image',()=>{assert.equal(validateVisualPack(pack),pack);assert.equal(pack.walk.frames.length,16);assert.equal(pack.heads.frames.length,18);const bad={...pack,heads:{...pack.heads,frames:pack.heads.frames.map((r,i)=>i?r:[-1,0,50,50])}};assert.throws(()=>validateVisualPack(bad),/切格/);assert.throws(()=>validateVisualPack({...pack,walk:{...pack.walk,image:'javascript:alert(1)'}}),/格式/);});
test('walking advances through four discrete frames and idle / reduced motion stop on a neutral frame',()=>{assert.deepEqual([0,140,280,420,560].map(t=>visualFrame(t,true)),[0,1,2,3,0]);assert.equal(visualFrame(420,false),1);assert.equal(visualFrame(420,true,true),1);});
test('authored expressions override inferred moods, unknown hints fall back safely',()=>{assert.equal(visualExpression('我很生氣','happy'),'happy');assert.equal(visualExpression('希望和你交往'),'shy');assert.equal(visualExpression('我不介意，但我很在意'),'angry');assert.equal(visualExpression('早安，一起回家'),'happy');assert.equal(visualExpression('普通對話','invalid'),'neutral');});
test('sprite bindings detect a replacement portrait so studio uploads can override the demo art',()=>{const art=JSON.parse(readFileSync(new URL('../content/art.json',import.meta.url),'utf8'));assert.equal(visualFingerprint(art.portraits.traveler),pack.bindings.traveler);assert.notEqual(visualFingerprint(art.portraits.traveler+'changed'),pack.bindings.traveler);});
test('the illustrated object atlas supplies every furniture and scene prop inside its image bounds',()=>{assert.equal(pack.objects.frames.length,20);for(const rect of pack.objects.frames){assert(rect[2]>0&&rect[3]>0);assert(rect[0]+rect[2]<=pack.objects.width);assert(rect[1]+rect[3]<=pack.objects.height);}});
test('cardinal furniture views and the illustrated travel map are complete',()=>{assert.equal(pack.viewsA.frames.length,16);assert.equal(pack.viewsB.frames.length,16);assert.equal(pack.travel.frames.length,1);for(const key of ['viewsA','viewsB','travel'])assert.match(pack[key].image,/^data:image\/(png|webp);base64,/);});

test('side walking has separate left and right three-frame sequences for every archetype',()=>{
 for(const key of ['sidesFemale','sidesMale']){const a=pack[key];assert.equal(a.frames.length,30);for(let row=0;row<5;row++){const frames=a.frames.slice(row*6,row*6+6);assert(frames.slice(0,3).every(r=>r[0]<a.width/2));assert(frames.slice(3).every(r=>r[0]>=a.width/2));assert.equal(new Set(frames.map(r=>r.join(','))).size,6);}const bad=structuredClone(pack);bad[key].frames.pop();assert.throws(()=>validateVisualPack(bad));}
});

test('camper fixtures and floor metadata validate without accepting broken calibration',()=>{assert.equal(pack.camperFixtures.frames.length,2);assert(pack.room.ground.horizon>0);for(const ground of [null,false,{horizon:.9,farWidth:.5,nearWidth:1,floorEnd:.8},{horizon:.3,farWidth:.9,nearWidth:.6,floorEnd:1},{horizon:.3,farWidth:.5,nearWidth:1,floorEnd:Infinity}]){const bad=structuredClone(pack);bad.room.ground=ground;assert.throws(()=>validateVisualPack(bad));}});
