export const ACTOR_SCENE_SCALES={house:1.9,outdoor:1.05};
export const ACTOR_STARTS={home:{x:48,y:80},farm:{x:49,y:88},house:{x:48,y:81},street:{x:53,y:87},explore:{x:42,y:84}};
export function movementFacing(previous,next,last='front'){const dx=next.x-previous.x,dy=next.y-previous.y;if(Math.hypot(dx,dy)<.01)return last;if(Math.abs(dy)>Math.abs(dx)*.65)return dy<0?'back':'front';return dx<0?'left':'right';}
export function actorView({portrait,position,pose='idle',line='',escape,carrying=false,companion=false,layout=null,facing='front'}){
 const inline=point=>{const p=layout?layout(point):{...point,w:35,h:51,depth:Math.round(point.y*10)+1};return `--actor-x:${p.x}%;--actor-y:${p.y}%;--actor-width:${p.w}%;--actor-height:${p.h}%;z-index:${p.depth}`;};
 return `<div class="scene-actor actor-player pose-${pose}" style="${inline(position)}" aria-label="旅人角色" data-pose="${pose}" data-facing="${facing}"><div class="actor-shadow"></div><div class="actor-figure">${portrait}</div><div class="actor-prop" aria-hidden="true"></div><div class="actor-name">旅人<span>YOU</span></div>${line?`<div class="actor-speech" role="status">${escape(line)}</div>`:''}</div>${companion?npcActorView({portrait:companion.portrait,position:companion,name:companion.name||'同行者',layout,escape,id:companion.id||'companion'}):''}`;
}
export function npcActorView({portrait,position,name,layout,escape,id,facing='front'}){const p=layout?layout(position):{...position,w:27,h:39,depth:Math.round(position.y*10)+1};return `<div class="scene-actor actor-companion" data-npc-id="${id}" data-facing="${facing}" data-world-x="${position.x}" data-world-y="${position.y}" style="--actor-x:${p.x}%;--actor-y:${p.y}%;--actor-width:${p.w}%;--actor-height:${p.h}%;z-index:${p.depth}" aria-label="${escape(name)}角色"><div class="actor-shadow"></div><div class="actor-figure">${portrait}</div><div class="actor-name">${escape(name)}</div></div>`;}
// Cancellation makes delayed interactions safe when the player changes scenes.
export class SceneSequence{
 constructor(){this.revision=0;this.busy=false;}
 cancel(){this.revision++;this.busy=false;}
 async run(steps){if(this.busy)return false;this.busy=true;const revision=++this.revision;try{for(const step of steps){if(this.revision!==revision)return false;await step();}return this.revision===revision;}finally{if(this.revision===revision)this.busy=false;}}
}
