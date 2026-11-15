import {escapeHTML} from './story-content.js';

// A single reader is shared by the game and the developer's no-save preview.
export function mountStoryReader({chapter,portrait,background='',onExit,onChoice}){
 const root=document.createElement('section');root.className='story-reader';root.setAttribute('aria-label',chapter.title);
 root.innerHTML=`<div class="story-backdrop"></div><div class="story-shade"></div><header class="story-top"><button type="button" data-reader="exit" aria-label="退出劇情">‹ 返回</button><span>${escapeHTML(chapter.title)}</span><button type="button" data-reader="history">回顧</button></header><div class="story-person"></div><div class="story-history" hidden></div><div class="story-reading"><div class="story-speaker"></div><button type="button" class="story-text" aria-label="繼續對話"></button><div class="story-choices"></div><footer><button type="button" data-reader="previous">上一句</button><span class="story-progress"></span><button type="button" data-reader="next">下一句 ›</button></footer></div>`;
 if(background)root.querySelector('.story-backdrop').style.backgroundImage=`url("${background}")`;
 const siblings=[...document.body.children].filter(el=>el.tagName!=='SCRIPT').map(el=>({el,inert:el.inert}));siblings.forEach(({el})=>el.inert=true);
 const focus=document.activeElement;document.body.append(root);const overflow=document.body.style.overflow;document.body.style.overflow='hidden';
 let index=0,finished=false;const get=q=>root.querySelector(q);
 function show(){const line=chapter.lines[index];get('.story-backdrop').style.backgroundImage=`url("${line.background||background}")`;const last=index===chapter.lines.length-1;
  const actor=chapter.lines.slice(0,index+1).findLast(item=>item.portrait!=='none')||chapter.lines.find(item=>item.portrait!=='none');get('.story-person').innerHTML=actor?portrait(actor.portrait):'';
  get('.story-speaker').textContent=line.speaker;get('.story-text').textContent=line.text;get('.story-progress').textContent=`${index+1} / ${chapter.lines.length}`;
  get('[data-reader=previous]').disabled=index===0;get('[data-reader=next]').hidden=last;
  get('.story-choices').innerHTML=last?chapter.choices.map((choice,i)=>`<button type="button" data-choice="${i}">${escapeHTML(choice.text)}</button>`).join(''):'';
  root.querySelectorAll('[data-choice]').forEach(button=>button.onclick=()=>{if(finished)return;finished=true;const choice=chapter.choices[Number(button.dataset.choice)];destroy();onChoice?.(choice);});
  get('.story-history').innerHTML=chapter.lines.slice(0,index+1).map(item=>`<p><strong>${escapeHTML(item.speaker)}</strong><br>${escapeHTML(item.text)}</p>`).join('');
 }
 function next(){if(index<chapter.lines.length-1){index++;show();}}
 function exit(){if(finished)return;finished=true;destroy();onExit?.();}
 function keys(event){if(event.key==='Escape'){event.preventDefault();event.stopImmediatePropagation();exit();}else if(event.key==='ArrowRight'||event.key===' '){if(event.target.tagName==='BUTTON')return;event.preventDefault();next();}}
 function destroy(){root.remove();document.removeEventListener('keydown',keys,true);siblings.forEach(({el,inert})=>el.inert=inert);document.body.style.overflow=overflow;if(focus?.isConnected)focus.focus();}
 get('[data-reader=exit]').onclick=exit;get('[data-reader=next]').onclick=next;get('.story-text').onclick=next;
 get('[data-reader=previous]').onclick=()=>{if(index>0){index--;show();}};
 get('[data-reader=history]').onclick=()=>{get('.story-history').hidden=!get('.story-history').hidden;};
 document.addEventListener('keydown',keys,true);show();get('[data-reader=exit]').focus();return destroy;
}
