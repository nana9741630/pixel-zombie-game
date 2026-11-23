export const exampleText = `# 第四章 · 雨後的約定
旁白：昨夜的雨停了，籬笆上掛著晶亮的水珠。
{{npc_01}}：早安！昨天種下的蘿蔔，已經冒出新葉子了。
旅人：等收成後，一起煮一鍋湯吧。
{{npc_01}}：好啊。能有人一起等著收成，真好。
選項：那就說好了。｜好感+8
選項：我先去收集煮湯的柴火。｜木材+8

# 第五章 · 遠方的訪客
旁白：午後，有人在避難所門前輕輕敲了三下。
訪客[旅人]：請問……這裡還有空房嗎？
{{npc_01}}：進來吧，我們正好煮了一鍋熱湯。
選項：歡迎回家。｜好感+5
選項：我來幫忙修整房間。｜木材+6`;
export const escapeHTML = value => String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function parseStory(text){
 if(typeof text!=='string'||text.length>100000)throw new Error('文字最多 100,000 字。');
 const chapters=[];let chapter;
 const fail=(line,message)=>{throw new Error(`第 ${line+1} 行：${message}`);};
 text.replace(/^\uFEFF/,'').split(/\r?\n/).forEach((raw,i)=>{
  const line=raw.trim();if(!line)return;
  if(line.startsWith('# ')){if(chapters.length>=50)fail(i,'一次最多 50 章。');const title=line.slice(2).trim();if(!title||title.length>80)fail(i,'章名須為 1～80 字。');chapter={title,lines:[],choices:[]};chapters.push(chapter);return;}
  if(!chapter)fail(i,'請先用「# 章節名稱」開始。');
  if(line.startsWith('@出場：')){if(chapter.lines.length||chapter.choices.length||chapter.cast)fail(i,'出場設定須在章名後且不可重複。');const cast=line.slice(4).split('、').filter(Boolean);if(cast.some(id=>!['旅人','旁白'].includes(id)&&!/^\{\{[a-z][a-z0-9_]{0,31}\}\}$/.test(id))||new Set(cast).size!==cast.length)fail(i,'出場角色格式錯誤或重複。');chapter.cast=cast;return;}
  if(line.startsWith('@出場鎖定：')){const locked=line.slice(6);if(chapter.lines.length||chapter.choices.length||'castLocked' in chapter||!['是','否'].includes(locked))fail(i,'出場鎖定須在章名後，使用是或否且不可重複。');chapter.castLocked=locked==='是';return;}
  if(line.startsWith('@文字特效：')){const effect=line.slice(6);if(chapter.lines.length||chapter.choices.length||chapter.textEffect||!['none','fade','rise'].includes(effect))fail(i,'文字特效須在章名後，使用 none、fade 或 rise 且不可重複。');chapter.textEffect=effect;return;}
  if(/^選項[：:]/.test(line)){const match=line.match(/^選項[：:]\s*(.+?)[｜|](好感|木材)\+(\d+)$/);if(!match)fail(i,'選項格式為「選項：文字｜好感+8」或「選項：文字｜木材+8」。');const amount=Number(match[3]);if(amount>20)fail(i,'單次獎勵最多 20。');if(chapter.choices.length>=4)fail(i,'每章最多 4 個選項。');chapter.choices.push({text:match[1].trim(),reward:match[2]==='好感'?'affection':'wood',amount});return;}
  if(chapter.choices.length)fail(i,'請將所有對話放在選項之前。');
  const match=line.match(/^([^：:]{1,30})[：:]\s*(.+)$/);if(!match)fail(i,'請使用「角色：對話」格式；敘述請用「旁白：文字」。');
  const expressions={平靜:'neutral',開心:'happy',害羞:'shy',生氣:'angry',難過:'sad',驚訝:'surprised'};const expressionTag=match[1].match(/\{(平靜|開心|害羞|生氣|難過|驚訝)\}/);let speaker=match[1].replace(/\{(平靜|開心|害羞|生氣|難過|驚訝)\}/,'').trim(),portrait=speaker==='旁白'?'none':speaker==='旅人'?'traveler':speaker==='林沐'?'linmu':'unknown';
  const custom=speaker.match(/^(.+)\[(林沐|旅人|無)\]$/);if(custom){speaker=custom[1].trim();portrait={林沐:'linmu',旅人:'traveler',無:'none'}[custom[2]];}
  if(chapter.lines.length>=100)fail(i,'每章最多 100 段對話。');if(match[2].length>1500)fail(i,'每段對話最多 1,500 字。');chapter.lines.push({speaker,portrait,text:match[2],...(expressionTag?{expression:expressions[expressionTag[1]]}:{})});
 });
 if(!chapters.length)throw new Error('請至少輸入一個章節。');
 chapters.forEach(c=>{if(!c.lines.length)throw new Error(`「${c.title}」沒有對話。`);if(!c.choices.length)throw new Error(`「${c.title}」需要至少一個結尾選項。`);});return chapters;
}
export function serializeStory(chapters){return chapters.map(c=>`# ${c.title}\n${c.cast?"@出場："+c.cast.join("、")+"\n":""}${c.textEffect?"@文字特效："+c.textEffect+"\n":""}${'castLocked' in c?"@出場鎖定："+(c.castLocked?"是":"否")+"\n":""}${c.lines.map(l=>`${l.speaker}${l.expression?'{'+({neutral:'平靜',happy:'開心',shy:'害羞',angry:'生氣',sad:'難過',surprised:'驚訝'}[l.expression]||'平靜')+'}':''}${!['林沐','旅人','旁白'].includes(l.speaker)&&l.portrait!=='unknown'?`[${{linmu:'林沐',traveler:'旅人',none:'無'}[l.portrait]}]`:''}：${l.text}`).join('\n')}\n${c.choices.map(o=>`選項：${o.text}｜${o.reward==='affection'?'好感':'木材'}+${o.amount}`).join('\n')}`).join('\n\n');}
// Hand-drawn vector pixel portraits; no external image requests.
export function portraitSVG(kind='linmu',outfit='#a6b77b'){
 const traveler=kind==='traveler',unknown=kind==='unknown';const hair=traveler?'#514438':'#49392f',coat=traveler?outfit:'#8c9b68';
 const rect=(x,y,w,h,col)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${col}"/>`;
 let art='';
 art+=rect(23,107,50,5,'#18261d');
 if(unknown){art+=rect(39,15,22,25,'#60705c')+rect(34,21,32,13,'#60705c')+rect(29,47,42,43,'#60705c')+rect(22,53,10,35,'#60705c')+rect(69,53,10,35,'#60705c')+rect(34,87,13,21,'#485b49')+rect(54,87,13,21,'#485b49');}
 else{
 art+=rect(35,18,30,31,hair)+rect(29,23,40,24,hair)+rect(33,33,8,27,hair);
 art+=rect(39,30,25,23,'#d9ad83')+rect(43,50,16,12,'#c2926e')+rect(39,31,5,18,'#bd8d69')+rect(38,27,27,8,hair)+rect(39,32,10,6,hair)+rect(58,31,8,7,hair);
 art+=rect(46,39,3,4,'#3b3b2a')+rect(58,39,3,4,'#3b3b2a')+rect(46,39,1,1,'#eff1bd')+rect(58,39,1,1,'#eff1bd')+rect(52,47,5,2,'#9d6757')+rect(41,44,4,2,'#ce9278')+rect(60,44,4,2,'#ce9278');
 art+=rect(29,59,44,30,coat)+rect(23,65,10,23,coat)+rect(70,65,10,23,coat)+rect(24,87,8,9,'#d9ad83')+rect(71,87,8,9,'#d9ad83')+rect(33,87,36,7,'#5c6041')+rect(36,94,12,15,'#4e5542')+rect(55,94,12,15,'#4e5542')+rect(33,106,16,5,'#443e32')+rect(54,106,16,5,'#443e32');
 if(traveler){art+=rect(33,56,31,8,'#b6a77b')+rect(35,61,9,21,'#b6a77b')+rect(62,63,5,25,'#766c4b')+rect(58,77,14,13,'#8c7856')+rect(61,79,8,3,'#b29968');}
 else{art+=rect(29,23,43,6,'#c9b37d')+rect(36,12,27,14,'#b79c69')+rect(38,12,23,4,'#cfb985')+rect(36,22,27,4,'#7c8051')+rect(38,59,5,13,'#c4c59a')+rect(59,59,5,13,'#c4c59a')+rect(37,72,28,18,'#c1be93')+rect(44,77,14,9,'#a3a47e')+rect(73,80,3,14,'#9b8055')+rect(69,76,10,5,'#d0b576');}
 }
 return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 120" shape-rendering="crispEdges" role="img" aria-label="${unknown?'新角色':traveler?'旅人':'園丁'}像素全身立繪">${art}</svg>`;
}

export function animateStoryText(element,effect){
 if(!element?.animate||globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches)return;
 element.getAnimations().forEach(animation=>animation.cancel());
 if(effect==='fade'||effect==='rise')element.animate([{opacity:0,transform:effect==='rise'?'translateY(10px)':'none'},{opacity:1,transform:'none'}],{duration:effect==='rise'?350:500,easing:'ease-out'});
}

// Index by stable ID; declared cast and actual references are shown separately.
export function characterChapterUsage(text,characterIds){
 const chapters=parseStory(text);
 return characterIds.map(id=>({id,chapters:chapters.flatMap((chapter,index)=>{
  const token=`{{${id}}}`,kinds=[];
  if(chapter.cast?.includes(token))kinds.push('出場名單');
  if(chapter.lines.some(line=>line.speaker===token))kinds.push('角色對話');
  if(chapter.title.includes(token)||chapter.lines.some(line=>line.text.includes(token))||chapter.choices.some(choice=>choice.text.includes(token)))kinds.push('文字提及');
  return kinds.length?[{index,title:chapter.title,kinds}]:[];
 })}));
}
