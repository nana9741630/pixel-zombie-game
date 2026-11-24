export const ACTOR_SCENE_SCALES={house:1.6,outdoor:1.05};
export const ACTOR_STARTS={home:{x:48,y:80},farm:{x:49,y:88},house:{x:48,y:81},street:{x:53,y:87},explore:{x:42,y:84}};
export function movementFacing(previous,next,last='front'){const dx=next.x-previous.x,dy=next.y-previous.y;if(Math.hypot(dx,dy)<.01)return last;if(Math.abs(dy)>Math.abs(dx)*.65)return dy<0?'back':'front';return dx<0?'left':'right';}
function actorLightKey(key){return 'actor-room-light-'+String(key).replace(/[^a-zA-Z0-9_-]/g,'');}
export function actorLayoutStyle(p,key='player'){return `--actor-x:${p.x}%;--actor-y:${p.y}%;--actor-width:${p.w}%;--actor-height:${p.h}%;z-index:${p.depth};--actor-environment-filter:url(#${actorLightKey(key)});--actor-floor-angle:${Math.atan(p.pixelSlope||0)*180/Math.PI}deg`;}
function actorLightMarkup(p,key){return `<svg class="actor-environment-defs" aria-hidden="true"><defs><filter id="${actorLightKey(key)}" x="-15%" y="-15%" width="130%" height="130%" color-interpolation-filters="sRGB"><feColorMatrix data-actor-light type="matrix" values="${p.lightMatrix||'1 0 0 0 0 0 1 0 0 0 0 0 1 0 0 0 0 0 1 0'}"/></filter></defs></svg>`;}
export function actorView({portrait,position,pose='idle',line='',escape,carrying=false,companion=false,layout=null,facing='front'}){
 const p=layout?layout(position):{...position,w:35,h:51,depth:Math.round(position.y*10)+1};
 return `<div class="scene-actor actor-player pose-${pose}" style="${actorLayoutStyle(p)}" aria-label="旅人角色" data-height-grid="${p.worldHeight??''}" data-sort-y="${position.y}" data-room-light="${!!p.roomLight}" data-pose="${pose}" data-facing="${facing}">${actorLightMarkup(p,'player')}<div class="actor-shadow"></div><div class="actor-figure">${portrait}</div><div class="actor-prop" aria-hidden="true"></div><div class="actor-name">旅人<span>YOU</span></div>${line?`<div class="actor-speech" role="status">${escape(line)}</div>`:''}</div>${companion?npcActorView({portrait:companion.portrait,position:companion,name:companion.name||'同行者',layout,escape,id:companion.id||'companion'}):''}`;
}
export function npcActorView({portrait,position,name,layout,escape,id,facing='front'}){const p=layout?layout(position):{...position,w:27,h:39,depth:Math.round(position.y*10)+1};return `<div class="scene-actor actor-companion" data-npc-id="${id}" data-facing="${facing}" data-height-grid="${p.worldHeight??''}" data-sort-y="${position.y}" data-room-light="${!!p.roomLight}" data-world-x="${position.x}" data-world-y="${position.y}" style="${actorLayoutStyle(p,'npc-'+id)}" aria-label="${escape(name)}角色">${actorLightMarkup(p,'npc-'+id)}<div class="actor-shadow"></div><div class="actor-figure">${portrait}</div><div class="actor-name">${escape(name)}</div></div>`;}
// Cancellation makes delayed interactions safe when the player changes scenes.
export class SceneSequence{
 constructor(){this.revision=0;this.busy=false;}
 cancel(){this.revision++;this.busy=false;}
 async run(steps){if(this.busy)return false;this.busy=true;const revision=++this.revision;try{for(const step of steps){if(this.revision!==revision)return false;await step();}return this.revision===revision;}finally{if(this.revision===revision)this.busy=false;}}
}
