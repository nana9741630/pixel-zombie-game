import test from 'node:test';
import assert from 'node:assert/strict';
import {mountMovement} from '../src/movement.js';
class TouchSurface extends EventTarget{
 constructor(){super();this.style={};this.classes=new Set();this.classList={add:name=>this.classes.add(name),remove:name=>this.classes.delete(name)};this.capture=new Set();}
 querySelector(){return {style:{}};}
 setPointerCapture(id){this.capture.add(id);}
 releasePointerCapture(id){this.capture.delete(id);}
 hasPointerCapture(id){return this.capture.has(id);}
}
test('touch capture transfer from a child keeps dragging; release and cancellation stop it',t=>{
 const previous=Object.fromEntries(['window','document','requestAnimationFrame','cancelAnimationFrame'].map(k=>[k,globalThis[k]]));
 const surface=new TouchSurface(),child=new TouchSurface(),joystick=new TouchSurface(),frames=new Map();let frameId=0,time=0,position={x:48,y:81};
 globalThis.window=new EventTarget();globalThis.document=new EventTarget();globalThis.document.hidden=false;
 globalThis.requestAnimationFrame=callback=>{frames.set(++frameId,callback);return frameId;};globalThis.cancelAnimationFrame=id=>frames.delete(id);
 t.after(()=>{for(const [key,value] of Object.entries(previous))if(value===undefined)delete globalThis[key];else globalThis[key]=value;});
 const controller=mountMovement({surface,joystick,getPosition:()=>position,onMove:p=>position=p,onNearby:()=>{},getScene:()=> 'house',isAllowed:()=>true,useObstacles:()=>false,onInteract:()=>{}});t.after(()=>controller.destroy());
 const event=(type,x=180,target=surface)=>{const e=new Event(type,{cancelable:true});for(const [key,value] of Object.entries({clientX:x,clientY:300,button:0,pointerId:9,target}))Object.defineProperty(e,key,{value});surface.dispatchEvent(e);};
 const advance=()=>{for(let i=0;i<30;i++){const callbacks=[...frames.values()];frames.clear();time+=1000/60;for(const callback of callbacks)callback(time);}};
 event('pointerdown',180,child);event('pointermove',230,child);event('lostpointercapture',230,child);advance();assert(position.x>58,'the child losing its implicit capture must not cancel the scene drag');
 event('pointerup',230);const released=position.x;advance();assert.equal(position.x,released);
 event('pointerdown');event('pointermove',130);advance();assert(position.x<released-10);
 controller.stop();const stopped=position.x;event('pointermove',130);advance();assert.equal(position.x,stopped,'external stop clears the captured gesture');assert.equal(surface.hasPointerCapture(9),false);
 event('pointerdown');event('pointermove',230);event('pointercancel',230);const cancelled=position.x;advance();assert.equal(position.x,cancelled);
});
