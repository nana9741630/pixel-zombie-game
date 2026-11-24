import {WORLD_COLLIDERS} from './depth-world.js';
const WALK_BOUNDS={minX:8,maxX:92,minY:18,maxY:95};
function pointNearObstacle(point,rect,padding=1){if(!rect.polygon)return point.x>rect.x-padding&&point.x<rect.x+rect.w+padding&&point.y>rect.y-padding&&point.y<rect.y+rect.h+padding;const points=rect.polygon;let inside=false;for(let i=0,j=points.length-1;i<points.length;j=i++){const a=points[i],b=points[j];if((a.y>point.y)!==(b.y>point.y)&&point.x<(b.x-a.x)*(point.y-a.y)/(b.y-a.y)+a.x)inside=!inside;const dx=b.x-a.x,dy=b.y-a.y,t=Math.max(0,Math.min(1,((point.x-a.x)*dx+(point.y-a.y)*dy)/(dx*dx+dy*dy)));if(Math.hypot(point.x-a.x-t*dx,point.y-a.y-t*dy)<padding)return true;}return inside;}
export function advancePosition(position,input,dt,scene,useObstacles=true,geometry=null){const length=Math.hypot(input.x,input.y),scale=length>1?1/length:1,seconds=Math.min(.05,Math.max(0,dt));const grid=geometry?.coordinateSystem==='room-grid',speed=grid?(geometry.walkSpeed||2.4):32,padding=geometry?.padding??1,dx=input.x*scale*speed*(grid?1:640/720)*seconds,dy=input.y*scale*speed*seconds;const bounds=geometry?.bounds||WALK_BOUNDS;const obstacles=useObstacles?(geometry?.obstacles||WORLD_COLLIDERS[scene]||[]):[];const blocked=p=>obstacles.some(r=>pointNearObstacle(p,r,padding));let next={...position};const x=Math.max(bounds.minX,Math.min(bounds.maxX,position.x+dx));if(!blocked({...next,x}))next.x=x;const y=Math.max(bounds.minY,Math.min(bounds.maxY,position.y+dy));if(!blocked({...next,y}))next.y=y;return next;}
export function interactionAnchor(rect){return {x:Math.max(8,Math.min(92,rect.x+rect.w/2)),y:Math.max(18,Math.min(94,rect.y+rect.h+3))};}
export function nearestInteraction(position,targets,radius=9){let nearest=null,distance=Infinity;for(const target of targets){const anchor=target.anchor||interactionAnchor(target.rect),d=Math.hypot((anchor.x-position.x)*(target.grid?1:720/640),anchor.y-position.y),limit=target.grid?(target.radius??.8):radius;if(d<=limit&&d<distance){distance=d;nearest=target;}}return nearest;}
export function planMovementPath(start,target,geometry,{radius,step}={}){
 const grid=geometry?.coordinateSystem==='room-grid',padding=geometry?.padding??1;radius??=grid?.12:1;step??=grid?.5:2;const exact=radius<=(grid?.2:1);
 const bounds=geometry?.bounds||WALK_BOUNDS,obstacles=geometry?.obstacles||[],distance=(a,b)=>Math.hypot((a.x-b.x)*(grid?1:720/640),a.y-b.y),open=p=>p.x>=bounds.minX&&p.x<=bounds.maxX&&p.y>=bounds.minY&&p.y<=bounds.maxY&&!obstacles.some(r=>pointNearObstacle(p,r,padding));
 const clear=(a,b)=>{const count=Math.ceil(distance(a,b)/(grid?.1:.45));for(let i=0;i<=count;i++)if(!open({x:a.x+(b.x-a.x)*i/(count||1),y:a.y+(b.y-a.y)*i/(count||1)}))return false;return true;};
 if(!open(start)||!Number.isFinite(target.x)||!Number.isFinite(target.y))return null;
 if(distance(start,target)<=radius)return [];
 if(exact&&!open(target))return null;
 const endRatio=Math.max(0,1-(!exact?radius*.9:0)/distance(start,target)),end={x:start.x+(target.x-start.x)*endRatio,y:start.y+(target.y-start.y)*endRatio};
 if(clear(start,end))return [end];
 const nodes=[],cols=Math.floor((bounds.maxX-bounds.minX)/step)+1,rows=Math.floor((bounds.maxY-bounds.minY)/step)+1;for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){const point={x:bounds.minX+i*step,y:bounds.minY+j*step};nodes.push({...point,i,j,walkable:open(point),g:Infinity,f:Infinity,parent:null,closed:false});}
 const starts=nodes.filter(n=>n.walkable&&distance(start,n)<step*2.5&&clear(start,n)).sort((a,b)=>distance(start,a)-distance(start,b));if(!starts.length)return null;
 const queue=[];for(const node of starts.slice(0,4)){node.g=distance(start,node);node.f=node.g+Math.max(0,distance(node,target)-radius);queue.push(node);}
 while(queue.length){let best=0;for(let i=1;i<queue.length;i++)if(queue[i].f<queue[best].f)best=i;const node=queue.splice(best,1)[0];if(node.closed)continue;node.closed=true;
  if(distance(node,target)<=Math.max(radius,step*.75)&&(!exact||clear(node,target))){const path=[];let current=node;while(current){path.unshift({x:current.x,y:current.y});current=current.parent;}if(exact)path.push({...target});return path;}
  for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){if(!dx&&!dy)continue;const i=node.i+dx,j=node.j+dy;if(i<0||j<0||i>=cols||j>=rows)continue;const next=nodes[j*cols+i];if(!next.walkable||next.closed||!clear(node,next))continue;const g=node.g+distance(node,next);if(g>=next.g)continue;next.g=g;next.f=g+Math.max(0,distance(next,target)-radius);next.parent=node;queue.push(next);}
 }return null;
}
export function mountMovement({joystick,surface=null,getPosition,onMove,onNearby,getScene,isAllowed,useObstacles=()=>true,getGeometry=()=>null,onInteract,onDestination=()=>{},screenVectorToWorld=v=>v}){
 const abort=new AbortController(),signal=abort.signal,knob=joystick.querySelector('.joystick-knob');let auto=null,gesture=null,suppressClick=false;let pointer=null,vector={x:0,y:0},frame=0,last=0;const keys=new Set();
 function stop({keepGesture=false}={}){if(!keepGesture&&gesture){const id=gesture.id;gesture=null;surface?.classList.remove('drag-moving');if(surface?.hasPointerCapture(id))surface.releasePointerCapture(id);}auto=null;onDestination(null);if(frame)cancelAnimationFrame(frame);frame=0;last=0;vector={x:0,y:0};keys.clear();const captured=pointer;pointer=null;if(captured!==null&&joystick.hasPointerCapture(captured))joystick.releasePointerCapture(captured);knob.style.transform='translate(0px,0px)';joystick.classList.remove('engaged');onMove(getPosition(),false);onNearby();}
 function tick(time){frame=0;if(!isAllowed()){stop();return;}const dt=Math.min(.05,last?(time-last)/1000:1/60);last=time;
  if(auto){const waypoint=auto.path[0],position=getPosition(),dx=waypoint.x-position.x,dy=waypoint.y-position.y,grid=getGeometry()?.coordinateSystem==='room-grid',speed=grid?(getGeometry().walkSpeed||2.4):32,distance=Math.hypot(dx*(grid?1:720/640),dy);let next;if(distance<=speed*dt){next={...waypoint};auto.path.shift();}else next=advancePosition(position,{x:dx*(grid?1:720/640)/distance,y:dy/distance},dt,getScene(),true,getGeometry());onMove(next,true);onNearby();if(Math.hypot(next.x-position.x,next.y-position.y)<.0001)auto.stuck++;else auto.stuck=0;if(auto.stuck>3){const blocked=auto.onBlocked;stop();blocked?.();return;}if(!auto.path.length){const arrived=auto.onArrive;stop();arrived?.();return;}}
  else{const point=advancePosition(getPosition(),vector,dt,getScene(),useObstacles(),getGeometry());onMove(point,true);onNearby();}
  if(auto||Math.hypot(vector.x,vector.y)>.01)frame=requestAnimationFrame(tick);else{last=0;onMove(getPosition(),false);onNearby();}
 }
 function start(){if(!frame&&(auto||Math.hypot(vector.x,vector.y)>.01)){last=0;frame=requestAnimationFrame(tick);}}
 function walkTo(target,{radius,onArrive,onBlocked}={}){if(!isAllowed())return false;stop();const path=planMovementPath(getPosition(),target,getGeometry(),{radius});if(!path){onBlocked?.();return false;}if(!path.length){onArrive?.();return true;}auto={path,onArrive,onBlocked,stuck:0};onDestination(path.at(-1));start();return true;}
 function updatePointer(e){const r=joystick.getBoundingClientRect(),dx=e.clientX-(r.x+r.width/2),dy=e.clientY-(r.y+r.height/2),radius=r.width*.32,length=Math.hypot(dx,dy),limit=length>radius?radius/length:1;knob.style.transform=`translate(${dx*limit}px,${dy*limit}px)`;vector=screenVectorToWorld(length<7?{x:0,y:0}:{x:dx/radius*limit,y:dy/radius*limit});start();}
 joystick.addEventListener('pointerdown',e=>{if(pointer!==null||!isAllowed()||e.button!==0)return;e.preventDefault();stop();pointer=e.pointerId;joystick.setPointerCapture(pointer);joystick.classList.add('engaged');updatePointer(e);},{signal});
 joystick.addEventListener('pointermove',e=>{if(e.pointerId!==pointer)return;e.preventDefault();updatePointer(e);},{signal});
 for(const event of ['pointerup','pointercancel','lostpointercapture'])joystick.addEventListener(event,e=>{if(e.pointerId===pointer&&(event!=='lostpointercapture'||e.target===joystick))stop();},{signal});
 // A drag can begin anywhere on the scene; taps still reach object handlers.
 if(surface){
  surface.addEventListener('pointerdown',e=>{if(gesture||pointer!==null||e.button!==0||!isAllowed())return;gesture={id:e.pointerId,x:e.clientX,y:e.clientY,dragging:false};},{signal});
  surface.addEventListener('pointermove',e=>{if(!gesture||gesture.id!==e.pointerId)return;const dx=e.clientX-gesture.x,dy=e.clientY-gesture.y,length=Math.hypot(dx,dy);if(!gesture.dragging&&length<9)return;if(!gesture.dragging){stop({keepGesture:true});gesture.dragging=true;surface.setPointerCapture(e.pointerId);}e.preventDefault();const radius=48,ratio=Math.min(1,length/radius);vector=screenVectorToWorld({x:dx/(length||1)*ratio,y:dy/(length||1)*ratio});surface.classList.add('drag-moving');start();},{signal});
  const endGesture=e=>{if(e.type==='lostpointercapture'&&e.target!==surface)return;if(!gesture||gesture.id!==e.pointerId)return;const dragged=gesture.dragging;gesture=null;surface.classList.remove('drag-moving');if(dragged){suppressClick=true;stop();if(surface.hasPointerCapture(e.pointerId))surface.releasePointerCapture(e.pointerId);}};
  for(const event of ['pointerup','pointercancel','lostpointercapture'])surface.addEventListener(event,endGesture,{signal});
  surface.addEventListener('click',e=>{if(suppressClick){suppressClick=false;e.preventDefault();e.stopImmediatePropagation();}},{capture:true,signal});
  surface.addEventListener('pointerdown',()=>{suppressClick=false;},{capture:true,signal});
  
 }
 const directions={ArrowLeft:'left',a:'left',ArrowRight:'right',d:'right',ArrowUp:'up',w:'up',ArrowDown:'down',s:'down'};
 function keyVector(){vector={x:Number(keys.has('right'))-Number(keys.has('left')),y:Number(keys.has('down'))-Number(keys.has('up'))};knob.style.transform=`translate(${vector.x*18}px,${vector.y*18}px)`;vector=screenVectorToWorld(vector);start();if(!vector.x&&!vector.y)stop();}
 document.addEventListener('keydown',e=>{if(e.repeat&&e.key.toLowerCase()==='e')return;if(e.target.closest('input,textarea,select,[contenteditable=true]')||!isAllowed())return;const direction=directions[e.key]||directions[e.key.toLowerCase()];if(direction){e.preventDefault();if(auto)stop();keys.add(direction);keyVector();}else if(e.key.toLowerCase()==='e'){e.preventDefault();onInteract();}},{signal});
 document.addEventListener('keyup',e=>{const direction=directions[e.key]||directions[e.key.toLowerCase()];if(direction){keys.delete(direction);keyVector();}},{signal});
 window.addEventListener('blur',stop,{signal});window.addEventListener('pagehide',stop,{signal});window.addEventListener('resize',stop,{signal});document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();},{signal});
 return {stop,walkTo,destroy(){stop();abort.abort();}};
}
