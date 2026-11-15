import test from 'node:test';
import assert from 'node:assert/strict';
import {travelStops,travelPath,travelPoint} from '../src/travel-map.js';
test('travel excludes the camper interior and includes custom event maps',()=>{const stops=travelStops([{id:'house'},{id:'home'},{id:'event-winter'}]);assert.deepEqual(stops.map(m=>m.id),['home','event-winter']);assert(stops.every(m=>m.point.every(Number.isFinite)));});
test('road interpolation starts and ends exactly, including retargeting in transit',()=>{const start=[430,600],end=[1200,280],path=travelPath(start,end);assert.deepEqual(travelPoint(path,0),start);assert.deepEqual(travelPoint(path,1),end);const middle=travelPoint(path,.4);assert.deepEqual(travelPoint(travelPath(middle,start),0),middle);assert.deepEqual(travelPoint(travelPath(end,end),1),end);});
