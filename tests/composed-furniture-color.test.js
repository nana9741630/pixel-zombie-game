import test from 'node:test';
import assert from 'node:assert/strict';
import {COMPOSED_BASE_COLORS,tintComposedPixels,colorComposedFurniture} from '../src/composed-objects.js';

test('scene recoloring changes visible furniture RGB while preserving its exact alpha and source pixels',()=>{
 const pixels=new Uint8ClampedArray([100,80,60,255,50,40,30,117,11,22,33,0]),before=pixels.slice(),out=tintComposedPixels(pixels,'#804020','#808080');
 assert.deepEqual([...out],[100,40,15,255,50,20,8,117,11,22,33,0]);assert.deepEqual(pixels,before);
});
test('original furniture colors and invalid old color values keep the original pixels',()=>{
 const pixels=new Uint8ClampedArray([37,82,155,255,11,24,65,0]);
 for(const [color,base] of [['#a38270','#a38270'],['bad','#a38270'],['#a38270',null]])assert.deepEqual(tintComposedPixels(pixels,color,base),pixels);
 assert.equal(COMPOSED_BASE_COLORS.chair,'#a38270');
});
test('the room uses the selected owned furniture identity and cached recolored cutout for its foreground',()=>{
 const original={baseColor:'#a38270'},other={baseColor:'#aa8961'},tinted={canvas:{colored:true},url:'same-recolored-foreground'},layers={chair:original,kitchen:other},cache=new Map([['chair:#f2e9d8',tinted]]),bindings=[{sceneId:'chair',itemId:'camper-bench'}];
 const rendered=colorComposedFurniture(layers,[{id:'other-chair',color:'#123456'},{id:'camper-bench',color:'#f2e9d8'}],bindings,cache);
 assert.equal(rendered.chair,tinted);assert.equal(rendered.kitchen,other);assert.equal(layers.chair,original);
});
test('stored or missing furniture and original colors never accidentally recolor another object',()=>{
 const layers={chair:{baseColor:'#a38270'}},bindings=[{sceneId:'chair',itemId:'camper-bench'}];
 for(const decor of [[],[{id:'camper-bench',color:'#ffffff',stored:true}],[{id:'different',color:'#ffffff'}],[{id:'camper-bench',color:'#a38270'}],[{id:'camper-bench',color:'invalid'}]])assert.equal(colorComposedFurniture(layers,decor,bindings).chair,layers.chair);
});
