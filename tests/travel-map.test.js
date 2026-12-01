import test from 'node:test';
import assert from 'node:assert/strict';
import {travelStops,travelPath,travelPoint,travelRoute,travelPathLength,travelRoads,travelSwipeTarget} from '../src/travel-map.js';
test('travel excludes the camper interior and includes custom event maps',()=>{const stops=travelStops([{id:'house'},{id:'home'},{id:'event-winter'}]);assert.deepEqual(stops.map(m=>m.id),['home','event-winter']);assert(stops.every(m=>m.point.every(Number.isFinite)));});
test('road interpolation starts and ends exactly, including retargeting in transit',()=>{const start=[430,600],end=[1200,280],path=travelPath(start,end);assert.deepEqual(travelPoint(path,0),start);assert.deepEqual(travelPoint(path,1),end);const middle=travelPoint(path,.4);assert.deepEqual(travelPoint(travelPath(middle,start),0),middle);assert.deepEqual(travelPoint(travelPath(end,end),1),end);});

test('regional search destinations are backed by real wilderness scenes and inherit availability',()=>{const maps=[{id:'house'},{id:'home'},{id:'street'},{id:'explore',active:false,endsAt:'2027-01-01'}],stops=travelStops(maps);for(const id of ['roadside','store','woods']){const stop=stops.find(s=>s.siteId===id);assert.equal(stop.mapId,'explore');assert.equal(stop.siteId,id);assert.equal(stop.active,false);assert.equal(stop.endsAt,'2027-01-01');}assert.equal(new Set(stops.map(s=>s.id)).size,stops.length);});

test('every regional destination has a reversible connected road route with no phantom straight-line shortcuts',()=>{const stops=travelStops(['house','home','street','farm','outpost','explore','event-winter'].map(id=>({id}))),roads=travelRoads(stops);for(const from of stops)for(const to of stops){const route=travelRoute(stops,from.id,to.id);assert.deepEqual(route[0],from.point);assert.deepEqual(route.at(-1),to.point);assert(Math.abs(travelPathLength(route)-travelPathLength(travelRoute(stops,to.id,from.id)))<1e-6);for(let i=1;i<route.length;i++){if(route[i].every((n,j)=>n===route[i-1][j]))continue;assert(roads.some(r=>r.path.slice(1).some((p,k)=>JSON.stringify([r.path[k],p])===JSON.stringify([route[i-1],route[i]])||JSON.stringify([r.path[k],p])===JSON.stringify([route[i],route[i-1]]))));}}assert.deepEqual(travelRoute(stops,'missing','home'),[]);});

test('search landmarks cannot collide with a custom author map ID',()=>{const stops=travelStops([{id:'home'},{id:'explore'},{id:'store',title:'自訂商店'}]);assert.equal(stops.find(s=>s.id==='store').mapId,'store');assert.equal(stops.find(s=>s.id==='search:store').siteId,'store');assert.equal(new Set(stops.map(s=>s.id)).size,stops.length);});

test('road swipes choose only a connected outgoing edge in the requested direction',()=>{const stops=travelStops(['home','street','farm','outpost','explore'].map(id=>({id})));assert.equal(travelSwipeTarget(stops,'street',0,-60).id,'farm');assert.equal(travelSwipeTarget(stops,'street',60,0),null);assert.equal(travelSwipeTarget(stops,'street',-60,0).id,'home');assert.equal(travelSwipeTarget(stops,'street',0,60).id,'outpost');assert.equal(travelSwipeTarget(stops,'street',0,-10),null);assert.equal(travelSwipeTarget(stops,'street',Infinity,0),null);assert.equal(travelSwipeTarget(stops,'missing',60,0),null);assert.equal(travelSwipeTarget(stops,'home',60,0).id,'street');});

test('a journey commits fuel, time and the destination only on arrival, exactly once',async()=>{
 const {createTravelJourney}=await import('../src/travel-map.js'),{initializeSurvival,consumeTravelSupplies}=await import('../src/survival.js');
 const state={day:1,hp:100,energy:100,vehicleFuel:30};initializeSurvival(state);const before=structuredClone(state);let calls=0,parked='home';
 const journey=createTravelJourney({startId:'home',onArrive:id=>{calls++;const result=consumeTravelSupplies(state,600);if(result.ok)parked=id;return result;}}),token=journey.begin('street');
 assert(token);assert.equal(journey.currentId,'home');assert.equal(parked,'home');assert.deepEqual(state,before);assert.equal(calls,0);
 assert(journey.arrive(token).ok);assert.equal(journey.currentId,'street');assert.equal(parked,'street');assert.equal(state.vehicleFuel,27);assert.equal(state.survival.minute,525);assert.equal(calls,1);
 const arrived=structuredClone(state);assert(!journey.arrive(token).ok);assert.equal(calls,1);assert.deepEqual(state,arrived);assert.equal(journey.begin('street'),null);
});

test('cancelling an in-flight journey invalidates its arrival token, including after another departure',async()=>{
 const {createTravelJourney}=await import('../src/travel-map.js');const committed=[];const journey=createTravelJourney({startId:'home',onArrive:id=>{committed.push(id);return {ok:true};}});
 const abandoned=journey.begin('street');assert.equal(journey.begin('farm'),null);journey.cancel();assert(!journey.arrive(abandoned).ok);assert.equal(journey.currentId,'home');
 const next=journey.begin('farm');assert(next);assert(!journey.arrive(abandoned).ok);assert.deepEqual(committed,[]);assert(journey.arrive(next).ok);assert.deepEqual(committed,['farm']);assert.equal(journey.currentId,'farm');
});

test('an arrival that loses fuel eligibility keeps the original stop and all remaining resources intact',async()=>{
 const {createTravelJourney}=await import('../src/travel-map.js'),{initializeSurvival,consumeTravelSupplies}=await import('../src/survival.js');
 const state={day:1,hp:100,energy:100,vehicleFuel:5};initializeSurvival(state);let calls=0;
 const journey=createTravelJourney({startId:'home',onArrive:()=>{calls++;return consumeTravelSupplies(state,600);}}),token=journey.begin('street');state.vehicleFuel=1;const before=structuredClone(state);
 assert(!journey.arrive(token).ok);assert.equal(journey.currentId,'home');assert.deepEqual(state,before);assert(!journey.arrive(token).ok);assert.equal(calls,1);
 state.vehicleFuel=6;assert(journey.arrive(journey.begin('street')).ok);assert.equal(state.vehicleFuel,3);assert.equal(journey.currentId,'street');
});

test('invalid or duplicate arrival requests never invoke the commit callback',async()=>{
 const {createTravelJourney}=await import('../src/travel-map.js');let calls=0;const journey=createTravelJourney({startId:'home',onArrive:()=>{calls++;return {ok:true};}});
 assert.equal(journey.begin('home'),null);assert.equal(journey.begin(null),null);assert(!journey.arrive(null).ok);const token=journey.begin('street');assert(!journey.arrive({...token}).ok);assert.equal(calls,0);assert(journey.arrive(token).ok);assert.equal(calls,1);
});

test('physical map regions cover distinct real places and their parking points meet the entrances',async()=>{
 const {travelSceneArea}=await import('../src/travel-map.js'),stops=travelStops(['house','home','street','farm','outpost','explore'].map(id=>({id}))),rects=stops.map(travelSceneArea);
 assert.equal(stops.length,8);
 for(let i=0;i<stops.length;i++){const [x,y,w,h]=rects[i],point=stops[i].point;assert([x,y,w,h].every(Number.isFinite));assert(x>=0&&y>=0&&x+w<=1600&&y+h<=1600);assert(stops[i].description?.length>5);const distance=Math.hypot(Math.max(x-point[0],0,point[0]-x-w),Math.max(y-point[1],0,point[1]-y-h));assert(distance<=60,stops[i].id);for(let j=i+1;j<rects.length;j++){const [a,b,c,d]=rects[j];assert(!(x<a+c&&x+w>a&&y<b+d&&y+h>b),stops[i].id+' / '+stops[j].id);}}
 const extra=travelStops([{id:'home'},{id:'festival'}]).find(s=>s.id==='festival');assert(travelSceneArea(extra).every(Number.isFinite));for(const area of [[0,0,0,10],[0,0,Infinity,10],'invalid'])assert.deepEqual(travelSceneArea({...extra,area}),travelSceneArea(extra));
});

test('held dragging follows the road before release and only reaches the actual connected endpoint',async()=>{
 const {travelDragTarget}=await import('../src/travel-map.js'),stops=travelStops(['home','street','farm','outpost','explore'].map(id=>({id}))),scale=.25;
 const road=travelRoads(stops).find(r=>r.a==='home'&&r.b==='street'),a=road.path[0],b=road.path[1],middle=a.map((v,i)=>(v+b[i])/2),half=travelDragTarget(stops,'home',(middle[0]-a[0])*scale,(middle[1]-a[1])*scale,scale);assert.equal(half.stop.id,'street');assert(Math.abs(half.progress-Math.hypot(b[0]-a[0],b[1]-a[1])/2/travelPathLength(road.path))<1e-9);assert.deepEqual(half.point,middle);
 const reached=travelDragTarget(stops,'home',45,0,scale);assert.equal(reached.stop.id,'street');assert.equal(reached.progress,1);assert.deepEqual(reached.point,stops.find(s=>s.id==='street').point);
 const next=travelDragTarget(stops,'street',0,-25,scale);assert.equal(next.stop.id,'farm');assert(next.progress>0&&next.progress<1);assert(Math.abs(next.point[0]-500)<5&&Math.abs(next.point[1]-730)<1);
});

test('held dragging can choose a fork and reverse within a leg, while off-road jitter has no target',async()=>{
 const {travelDragTarget}=await import('../src/travel-map.js'),stops=travelStops(['home','street','farm','outpost','explore'].map(id=>({id}))),scale=.25;
 assert.equal(travelDragTarget(stops,'street',-50,-107.5,scale).stop.id,'search:woods');
 assert.equal(travelDragTarget(stops,'street',65,-80,scale).stop.id,'farm');
 const a=travelDragTarget(stops,'home',30,0,scale),b=travelDragTarget(stops,'home',10,0,scale);assert(b.progress<a.progress);
 for(const [dx,dy,s]of [[2,1,scale],[Infinity,0,scale],[20,0,0],[0,-300,scale]])assert.equal(travelDragTarget(stops,'home',dx,dy,s),null);
});

test('road projection handles bends and duplicate points without inventing motion',async()=>{
 const {travelProjectPath}=await import('../src/travel-map.js');const path=[[0,0],[100,0],[100,100]];
 assert.deepEqual(travelProjectPath(path,[100,50]),{point:[100,50],distance:0,progress:.75});
 assert.deepEqual(travelProjectPath([[0,0],[0,0]],[5,0]),{point:[0,0],distance:5,progress:0});assert.equal(travelProjectPath([], [0,0]),null);
});

test('magnetic dragging selects only nearby scenery at the final point and never projects to a road',async()=>{
 const {travelMagnetTarget}=await import('../src/travel-map.js'),stops=travelStops(['home','street','farm','outpost','explore'].map(id=>({id})));
 assert.equal(travelMagnetTarget(stops,[700,200],.25).id,'farm');assert.equal(travelMagnetTarget(stops,[1400,300],.25).id,'search:store');assert.equal(travelMagnetTarget(stops,[50,1450],.25),null);
 assert.equal(travelMagnetTarget(stops,[1400,300],.25,{previousId:'farm'}).id,'search:store');
 for(const point of [null,[NaN,10],[0,Infinity],[]])assert.equal(travelMagnetTarget(stops,point,.25),null);
});
test('magnet hysteresis is bounded and keeps the same screen-sized attraction when zooming',async()=>{
 const {travelMagnetTarget}=await import('../src/travel-map.js'),stops=[{id:'a',point:[100,100],area:[0,0,100,100]}];
 assert.equal(travelMagnetTarget(stops,[180,50],.25),null);assert.equal(travelMagnetTarget(stops,[180,50],.25,{previousId:'a'}).id,'a');assert.equal(travelMagnetTarget(stops,[220,50],.25,{previousId:'a'}),null);
 assert.equal(travelMagnetTarget(stops,[132,50],.5).id,'a');assert.equal(travelMagnetTarget(stops,[164,50],.25).id,'a');
});
