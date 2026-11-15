import {test} from 'node:test';
import assert from 'node:assert/strict';
import {projectWorld,unprojectWorld,actorDepthLayout,WORLD_TARGETS,targetScreenRect,worldObjectsMarkup} from '../src/depth-world.js';
test('ground projection is invertible throughout the walkable plane',()=>{for(const x of [8,25,50,75,92])for(const y of [18,35,60,80,95]){const original={x,y},restored=unprojectWorld(projectWorld(original));assert(Math.abs(restored.x-x)<1e-8);assert(Math.abs(restored.y-y)<1e-8);}});
test('distance changes character size and horizontal vanishing point correctly',()=>{const far=actorDepthLayout({x:80,y:20}),near=actorDepthLayout({x:80,y:90});assert(far.h<near.h);assert(far.w<near.w);assert(far.x<near.x);assert(far.depth<near.depth);assert(near.h<22);});
test('door markers use the same ground point as distance checks',()=>{for(const [scene,targets] of Object.entries(WORLD_TARGETS))for(const [key,point] of Object.entries(targets)){const rect=targetScreenRect(scene,key),back=unprojectWorld({x:(rect.x+rect.w/2)*7.2,y:(rect.y+rect.h)*6.4});assert(Math.abs(back.x-point.x)<1e-8);assert(Math.abs(back.y-point.y)<1e-8);}});
test('raised world props expose depth values in the same range as characters',()=>{const html=worldObjectsMarkup('home',{decor:[]});assert.match(html,/prop-camper/);assert.match(html,/data-world-depth="69"/);assert.match(html,/z-index:690/);});
