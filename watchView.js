import {ART} from './art.js'
import {pack} from './pack.js'
import {camp,mobs} from './watchArt.js'
import {elements,arts,front,toggle,partyCard,makeFight,nextWave,startTurn,living,ratio,plan,pickTarget,strike,need} from './watch.js'
import {sound} from 'lib/sound'
const gold='#ffdf97', milk='#fff5d9', cyan='#85f6eb', shade='text-shadow:0 2px 1px #131022,1px 0 #131022,-1px 0 #131022;', rim='border:2px solid #be8651;border-radius:10px;box-shadow:0 3px #160f17,inset 0 0 0 1px #633b2e;', panel='background:linear-gradient(#503441,#241c2b);'+rim
const curve=t=>Math.min(1,Math.max(0,t)),ease=t=>1-(1-curve(t))**3,pi=Math.PI
const image=(src,pos='center bottom',size='contain')=>`background:url(${src}) ${pos}/${size} no-repeat;image-rendering:pixelated;`
const tone=(src,gain=.6,rate=1)=>sound('cdn/sfx-'+src+'.mp3',undefined,{gain,rate})
const tap=()=>tone('wooden-block-place-click',.55)
const color=u=>elements[u.element][2]
const body=u=>u.enemy?mobs[u.kind]:u.hero?ART.hero4:pack[u.c]
const badge=u=>u.enemy?u.tag:elements[u.element][0]
const pct=v=>Math.round(100*v)+'%'
const label=u=>u.name.length>6?u.name.slice(0,6)+'…':u.name
// A pool per scene; drawing a frame never destroys or reorders the buttons being held.
function painter(env){
 const {el,fs,pos}=env,pool=new Map();let frame=0
 function box(id,x,y,w,h,z,css='',text='',fn=null){
  let q=pool.get(id)
  if(!q){const b=el(0,0,0,0,'display:none','',!!fn);q={b};pool.set(id,q);if(fn)env.listen(b,()=>q.fn?.())}
  q.fn=fn;q.frame=frame
  const st=pos(x,y,w,h)+`z-index:${z};${fn?'&:active{filter:brightness(1.26)}':'pointer-events:none;'}${css}`
  if(st!==q.st){q.st=st;q.b.style=st}
  if(q.text!==text){q.b.text=text;q.text=text}return q.b
 }
 function txt(id,x,y,w,h,z,size,text,col=milk,css='',fn){return box(id,x,y,w,h,z,`display:flex;align-items:center;justify-content:center;text-align:center;font:900 ${fs(size)} sans-serif;line-height:1.22;white-space:pre-wrap;color:${col};${shade}${css}`,text,fn)}
 function face(id,u,x,y,d,z,extra='',full=false){
  if(u.hero){const path=full?'hero4':'faces';let urls=[ART[path],...env.layers(path)].reverse().map(p=>'url('+p+')').join(',');return box(id,x,y,d,d*.5625,z,`background-image:${urls};background-position:${full?'0% 100%':'0% 0%'};background-size:${full?'400% 400%':'600% 300%'};background-repeat:no-repeat;image-rendering:pixelated;${extra}`)}
  return box(id,x,y,d,d*.5625,z,image(!full&&!u.enemy&&u.c<3?env.beats[3+u.c]:body(u),'center top')+extra)
 }
 return {box,txt,face,begin(){frame++},end(){for(const q of pool.values())if(q.frame!==frame&&q.st!=='display:none'){q.fn=null;q.b.style=q.st='display:none'}}}
}
function info(p,u,close){
 const {box,txt,face}=p, [type,ic,col,aff]=elements[u.element]
 box('veil',0,0,1,1,730,'background:#090817bb;','',close)
 box('sheet',.049,.145,.81,.71,731,panel+'border-color:#efbb79;','',()=>{})
 box('aura',.085,.174,.215,.125,732,`background:radial-gradient(${col}80,transparent 74%);`)
 face('profile',u,.092,.18,.2,733)
 txt('title',.30,.179,.49,.05,733,1.14,label(u),milk,'justify-content:flex-start;')
 txt('type',.30,.233,.49,.046,733,.86,`${ic} ${type}   ·   ${u.enemy?u.tag:(u.index<0?'候補':u.front?'前排':'後排')+'   Lv'+u.lv}`,col,'justify-content:flex-start;')
 const rows=[['生命',u.hp+'/'+u.max],['攻擊',u.atk],['防禦',u.def+'%'],['速度',u.slow?Math.round(u.spd*.6):u.spd],['暴擊率',u.crit+'%'],['好感加成',u.c<3?'+'+pct(u.bond):'—']]
 rows.forEach(([k,v],i)=>{let x=.083+(i%3)*.249,y=.31+.078*Math.floor(i/3);txt('k'+i,x,y,.232,.071,733,.78,k+'\n'+v,gold,'background:#16132599;border:1px solid #886045;border-radius:6px;')})
 const explain=u.enemy?u.affinity+(u.kind==='gas'?'，重生者抗毒。':''):aff+(u.hero?' 自身抗毒。':'')
 txt('desc',.088,.473,.733,.123,733,.78,u.move+'  ·  '+u.desc+'\n'+(u.enemy?'攻擊 '+u.atk+' 點':`普攻 +1 能量　大招消耗 ${need} 點`),milk,'text-align:left;justify-content:flex-start;')
 txt('elem',.088,.598,.728,.15,733,.76,explain+'\n剋制 ×1.5　抵抗 ×0.5',col,'border-top:1px solid #97735a;text-align:left;justify-content:flex-start;')
 txt('close',.208,.758,.49,.062,734,.9,'返回',milk,'background:#a3452d;'+rim,close)
}
export function formation(env,s,sel,setSel,refresh){
 const p=painter(env),{txt,face,box}=p
 let modal=null
 function inspect(u){modal=u;tap();render()}
 function render(){
 p.begin()
 txt('msg',.083,.523,.79,.047,329,.735,sel<0?'點名字看屬性或下場　·　前排受擊機會 3 倍':'選擇隊員位置　·　點前排或後排切換', '#6b3926','text-shadow:none;')
 for(let j=0;j<4;j++){
  const i=j===0?3:j-1,x=.082+j*.197,c=j===0?9:s.lanes[i]-1,u=c>=0?partyCard(s,c,i,env.role):null
  const place=()=>{if(j&&sel>=0){for(let k=0;k<3;k++)if(s.lanes[k]===sel+1)s.lanes[k]=0;s.lanes[i]=sel+1;tap();setSel(-1);refresh()}else if(u)inspect(u);else env.toast('先選上方隊員，再點空位。')}
  box('slot'+j,x,.57,.184,.105,329,`background:linear-gradient(#533947,#241b2b);border-radius:8px;border:2px solid ${sel>=0&&j?'#ff9e2d':'#a26a39'};`,'',place)
  if(u){face('pic'+j,u,x+.03,.574,.122,330);txt('name'+j,x,.64,.184,.032,331,.69,u.hero?'主角':u.name,color(u))}
  else txt('empty'+j,x,.58,.184,.081,330,1.4,'＋',gold)
  let f=front(s,i);txt('r'+j,x,.68,.184,.051,329,.78,f?'前排 ⇄':'後排 ⇄',milk,`background:${f?'#a2482a':'#38515a'};border-radius:6px;`,()=>{toggle(s,i);tap();refresh()})
 }
 if(modal){info(p,modal,()=>{modal=null;render()});if(!modal.hero&&modal.index>=0)txt('off',.54,.172,.28,.045,735,.69,'移出編隊',milk,'background:#863b30;border-radius:9px;',()=>{s.lanes[modal.index]=0;tap();refresh()})}
 p.end()
 }
 render();return c=>{const idx=[s.lanes[0],s.lanes[1],s.lanes[2]].indexOf(c+1);inspect(partyCard(s,c,idx,env.role))}
}
let saved=null
export function resetFight(){saved=null}
export function sideWatch(env,s){
 const p=painter(env),{box,txt,face}=p
 if(!saved||saved.day!==s.day){saved=makeFight(s,env.role);saved.fx=[];saved.phase='wave';saved.elapsed=0;tone('distant-zombie-horde-moans',.5)}
 const w=saved
 const all=()=>[...w.allies,...w.foes]
 const id=u=>(u.enemy?'z':'a')+u.index
 function arrange(){
  let counts=[0,0];for(const u of w.allies){const i=+u.front,n=w.allies.filter(a=>a.front===u.front).length,j=counts[i]++
   u.x=(i?.321:.122)+(n>2?(j%2?-.025:.022):0);u.y=n===4?.367+.106*j:n===3?.389+.143*j:.54+(j-(n-1)/2)*.205+(i?.033:-.036)
   u.h=n===4?.082:n===3?.105:.119
  }
  for(let i=0;i<w.foes.length;i++){
   const u=w.foes[i],two=w.foes.length>=4,back=two&&i%2===1,j=two?Math.floor(i/2):i,n=two?Math.floor((w.foes.length+(back?0:1))/2):w.foes.length
   u.x=two?(back?.791:.585):.699+(j%2?-.055:.03);u.y=.523+(j-(n-1)/2)*.151+(back?-.022:.014);u.h=u.kind==='gas'?.112:u.kind==='run'?.093:.099
  }
 }
 arrange()
 function enter(k){w.phase=k;w.elapsed=0}
 function inspect(u){tap();w.info=u}
 function choose(k){
  if(w.paused)return env.toast('先繼續守夜。')
  if(w.phase!=='wait'||w.auto)return env.toast(w.auto?'先切回手動。':'等輪到我方再選技能。')
  if(k===2&&w.turn.charge<need)return env.toast(`還差 ${need-w.turn.charge} 點能量，每次普攻 +1。`)
  tap();w.skill=w.skill===k?0:k
 }
 function aim(u){if(w.phase==='wait'&&w.skill&&u.enemy&&u.hp&&!w.auto&&!w.paused)launch(u,w.skill===2);else inspect(u)}
 function launch(t,ult){
  const a=w.turn;w.play=plan(w,t,ult);w.skill=0;enter('act')
  if(w.play.ult){tone('steel-shield-slam-icy-magic-wave-whoosh',.77,.9);env.moment('ult'+a.c,a.name+'・'+a.move)}else tone(a.melee?'axe-chopping-wood-log':'crossbow-bolt-twang',.29,1.26)
 }
 function begin(){
  if(!living(w.allies).length){s.lost++;enter('lost');tone('sad-low-horn-defeat');return}
  if(!living(w.foes).length){
   if(w.wave===3){enter('win');tone('victory-fanfare-short-brass',.83);env.moment('night'+w.day,'第 '+w.day+' 夜，全營守住了！');return}
   nextWave(w);arrange();enter('wave');tone('distant-zombie-horde-moans',.43);return
  }
  const {dots,skip}=startTurn(w);w.skip=skip
  if(dots.length){for(const h of dots){h.note=h.e==='fire'?'燃燒':'中毒';flare(h,false,true)}tone('heavy-melee-whack-hit',.37,1.55)}
  if(skip&&w.turn.hp)textFx(w.turn,'麻痺',gold)
  enter(dots.length||skip?'dot':'wait')
 }
 function textFx(u,str,col){w.fx.push({x:u.x,y:u.y-u.h*.38,t:0,life:.69,str,col})}
 function flare(h,big,dot=false){
  const {u,e,n,note,mul}=h,x=u.x,y=u.y-u.h*.6,col=elements[e][2]
  u.white=Math.min(1,(u.hp+n)/u.max);u.hit=w.clock;u.big=big;u.dot=dot;u.paint=col
  w.fx.push({x,y,t:0,life:big?.83:.62,col,n,big,dot,str:(mul>1?'剋制 ':mul<1?'抵抗 ':'')+(note||''),u})
  if(!u.hp&&u.enemy){for(let i=0;i<(detail>.45?3:1);i++)w.fx.push({loot:true,x,y,i,t:0,life:.76+i*.05})}
 }
 function impact(){
  const r=w.play,big=r.crit||r.ult; r.done=true
  const {hits,ignite,repair,blocked}=strike(w,r);r.hits=hits
  w.camera={t:w.clock,big,x:r.t.x,y:r.t.y-r.t.h*.55,ult:r.ult,crit:r.crit}
  const rate=r.a.enemy?.87:.88*2**(Math.min(12,w.chain-1)/12)
  tone('heavy-melee-whack-hit',big?.92:.58,rate)
  if(big){tone('wooden-barricade-hit-thud',.87,.65);haptic('heavy')}
  if(ignite||r.ult&&r.a.c===2)tone('punchy-cartoon-cannon-explosion-debris',.68)
  if(!r.a.enemy)w.last=w.clock
  if(repair||blocked){w.blockAt=w.clock;w.blockNote=repair?'修復 +'+repair:'擋下 1'}
  for(const h of hits)flare(h,big)
 }
 function tick(dt){
  w.clock+=dt;w.elapsed+=dt
  w.fx=w.fx.filter(f=>(f.t+=dt)<f.life)
  const t=w.elapsed
  if(w.phase==='win'){if(t>1.5){saved=null;s.minute=Math.max(s.minute,1140);s.guardGift=0;env.report()}return}
  if(w.phase==='lost')return
  if(w.phase==='wave'){if(t>.79)begin();return}
  if(w.phase==='dot'){if(t>.65){if(w.skip)begin();else enter('wait')}return}
  if(w.phase==='wait'){
   if((w.turn.enemy||w.auto)&&t>.14)launch(pickTarget(w),true)
   return
  }
  const r=w.play,tm=t-(r.ult?.75:0)
  if(tm>=.285&&!r.done)impact()
  if(tm>=(r.ult?1.08:r.crit?.98:.75))begin()
 }
 function render(){
  p.begin()
  const tm=w.clock,r=w.phase==='act'?w.play:null,a=w.turn,pick=w.phase==='wait'&&!w.auto&&!a?.enemy&&!w.paused
  const shot=r?w.elapsed-(r.ult?.75:0):0,cam=w.camera,T=cam?tm-cam.t:20,large=cam?.big
  const shake=curve(1-T/(large?.32:.14))**2*(large?.024:.008),sx=shake*Math.cos(T*136),sy=shake*.56*Math.sin(T*162)
  const zoom=large?1+.20*ease(T/.085)*(1-ease((T-.24)/.5)):1
  const cx=cam?.x??.5,cy=cam?.y??.5,X=x=>cx+(x-cx)*zoom+sx,Y=y=>cy+(y-cy)*zoom+sy
  box('bg',0,0,1,1,0,image(camp,'center','cover')+`transform-origin:${cx*100}% ${cy*100}%;transform:scale(${zoom+.01});translate:${sx*100}% ${sy*100}%;`)
  box('fade',0,0,1,1,1,'background:linear-gradient(#101025a8,transparent 19%,transparent 52%,#0b0b1c66 70%,#100e1d 92%);')
  box('fire',X(.635)-.19,Y(.293)-.094,.38,.19,2,`background:radial-gradient(closest-side,#ff98336b,transparent);opacity:${.82+.13*Math.cos(tm*12)}`)
  const embers=detail<=.25?0:Math.ceil(13*detail**2)
  for(let i=0;i<embers;i++){const q=(tm*.33+i*.381)%1;box('ember'+i,X(.636+Math.sin(i+q*6)*q*.1),Y(.282-q*.137),.006,.004,3,`background:#ffce69;box-shadow:0 0 6px #ff7e2f;opacity:${1-q}`)}
  if(large&&T<.55){box('lines',0,0,1,1,6,`background:repeating-conic-gradient(from 0deg at ${cx*100}% ${cy*100}%,#fff7dc85 0deg,transparent 1deg, transparent 7deg);mask-image:radial-gradient(ellipse at ${cx*100}% ${cy*100}%,transparent 18%,black 64%);opacity:${1-T/.55};`)}
  for(const u of all()){
   const k=id(u),act=a===u,foe=u.enemy,dir=foe?-1:1,aiming=pick&&w.skill&&foe&&u.hp>0,col=color(u),hit=u.hit==null?20:tm-u.hit,stop=u.dot?0:u.big?.15:.038,q=curve((hit-stop)/(u.big?.52:.287))
   if(!u.hp&&hit>.67)continue
   let x=u.x,y=u.y,turn=0,scale=1,stretch=1,opacity=u.hp?1:1-curve((hit-.31)/.34),z=15+Math.round(u.y*40)
   if(act&&r&&shot>=0){
    z=83;const back=curve(shot/.12)*(1-curve((shot-.12)/.11)),rush=ease((shot-.116)/.17),ret=curve((shot-(r.crit||r.ult?.475:.35))/(r.crit||r.ult?.43:.34)),dash=rush*(1-ret*ret*(3-2*ret))
    x-=dir*.046*back;stretch-=.17*back;turn=-dir*13*back+dir*12*dash
    if(u.melee){x+=(r.t.x-u.x-dir*.124)*dash;y+=(r.t.y-u.y)*dash-.083*Math.sin(pi*ret);turn+=dir*18*dash}
    else x+=dir*.031*dash
   }
   if(q<1&&!u.dot){const fly=u.big; x-=dir*(fly?.078:.045)*Math.sin(q*pi)*(1.5-q);y-=fly?.086*Math.sin(q*pi):.008*Math.sin(q*pi);turn-=dir*(fly?360*q:14*Math.sin(2*pi*q));z=75}
   if(hit<.3&&!u.hp)scale=1;else if(!u.hp)scale=opacity
   const h=u.h*zoom*scale,d=h/.5625*(u.hero?1.11:1),xx=X(x),yy=Y(y),y0=Y(u.y),x0=X(u.x)
   const glow=aiming?'#ff893f':act?gold:''
   box('shadow'+k,xx-d*.47,yy-.013,d*.94,.027,10,`background:${glow?glow+'55':'#09081495'};border-radius:50%;${glow?'border:2px solid '+glow+';box-shadow:0 0 9px '+glow+';':''}`)
   const fl=hit<.068?'brightness(0) invert(1)':`drop-shadow(0 2px 1px #0f081d) ${glow?'drop-shadow(0 0 4px '+glow+')':''}`
   face('unit'+k,u,xx-d/2,yy-d*.5625,d,z,`filter:${fl};opacity:${opacity};transform:rotate(${turn}deg) scaleY(${stretch*(1+.013*Math.sin(4*tm+u.index))});transform-origin:50% 88%;`,true)
   if(!u.hp&&hit>.31)continue
   const loc=y0+.006,bw=.159,hp=u.hp/u.max,white=hit<.23?u.white??hp:Math.max(hp,(u.white??hp)-curve((hit-.23)*2.9));if(hit>.6)u.white=hp
   box('rail'+k,x0-bw/2-.004,loc-.002,bw+.008,.014,51,'background:#100f21;border:1px solid #130e1d;border-radius:4px;')
   box('white'+k,x0-bw/2,loc,bw*white,.009,52,'background:#fff6df;')
   box('hp'+k,x0-bw/2,loc,bw*hp,.009,53,`background:${foe?'#ff6756':'#56edb8'};border-top:1px solid #fffb;`)
   if(!u.hp)continue
   const st=[u.stun?'麻痺':'',u.poison?'毒':'',u.fire?'燒':''].join('')
   const rel=aiming?ratio(a.element,u):1
   const name=rel!==1?(rel>1?'剋制':'抵抗'):st|| (foe?badge(u):elements[u.element][0])
   txt('tag'+k,x0-.094,loc+.01,.188,.025,55,foe?.607:.66,`${foe&&!st&&rel===1?elements[u.element][1]:''}${name} ${u.hp}`,rel>1?'#ffcd56':rel<1?'#c3b3ff':st?'#ffca5e':foe?'#ffd9ce':col,'background:#110f22bf;border-radius:6px;')
   if(!foe&&u.charge)for(let j=0;j<u.charge;j++)box('gem'+k+j,x0-.056+j*.038,loc-.006,.032,.005,57,`background:${gold};box-shadow:0 0 5px #ffad43`)
   if(act&&w.phase!=='win'&&w.phase!=='lost')txt('arrow',xx-.048,yy-h-.045+.007*Math.sin(tm*7),.096,.042,91,1.35,'▼',gold,'text-shadow:0 2px #b6420b,0 0 8px #ff8a13;')
   box('btn'+k,x0-.094,y0-u.h,.188,u.h+.039,98,'border-radius:12px;','',()=>aim(u))
  }
  if(r&&!a.melee&&shot>=.10&&shot<.315){
   const t=curve((shot-.10)/.19),c=color(a)
   for(let i=0;i<=Math.round(8*detail);i++){const q=curve(t-i*.028),x=a.x+(r.t.x-a.x)*q,y=a.y+(r.t.y-a.y)*q-.054-.132*Math.sin(pi*q),d=.055-i*.005
    box('orb'+i,X(x)-d/2,Y(y)-d*.28,d,d*.5625,94-i,`border-radius:50%;background:${i?c:'white'};border:2px solid ${c};box-shadow:0 0 10px ${c},0 0 20px ${c};opacity:${1-i/10}`)
   }
  }
  effects(p,w,X,Y,env)
  if(large&&T<.61){const big=cam.ult?'大招':'暴擊';txt('crit',.218,.205,.5,.09,146,2.02,big,'#ffeb9b',`transform:rotate(-9deg) scale(${1+1.8*(1-ease(T/.14))});opacity:${curve((.61-T)/.2)};text-shadow:0 4px #b2341d,2px 0 #761a0e,0 0 10px #ff7a21;`)}
  hud(p,w,env,inspect,choose)
  if(r?.ult&&shot<0)cutin(p,a,w.elapsed/.75)
  if(w.phase==='wave'||w.phase==='win'||w.phase==='lost'){
   const lost=w.phase==='lost',msg=lost?'防線被突破':w.phase==='win'?'守住了！':`第 ${w.wave} 波　·　${w.foes.length} 隻`
   txt('banner',0,.414,1,.1,270,1.38,msg,gold,'background:linear-gradient(90deg,transparent,#100e23ed 20% 80%,transparent);')
   if(lost){txt('retry',.22,.539,.52,.064,271,1,'重新挑戰',milk,panel,()=>{resetFight();env.refresh()});txt('prep',.22,.624,.52,.064,271,1,'調整編隊',gold,panel,()=>{resetFight();env.prep()})}
  }
  if(w.info)info(p,w.info,()=>{tap();w.info=null})
  p.end()
 }
 render();return dt=>{if(!w.info&&!w.paused)tick(dt*w.speed);render()}
}
function hud(p,w,env,inspect,choose){
 const {box,txt,face}=p,u=w.turn,wait=w.phase==='wait'&&!w.auto&&!u?.enemy&&!w.paused
 const a=u&&!u.enemy?u:w.order.find(t=>!t.enemy&&t.hp)||living(w.allies)[0]||w.allies[0],col=color(a)
 const chip='background:#171428e8;border:1px solid #b2875c;border-radius:8px;'
 txt('wave',.025,.021,.379,.052,160,.87,`第 ${w.day} 夜　${w.wave} / 3 波`,gold,chip)
 txt('pause',.422,.021,.113,.052,161,.94,w.paused?'▶':'Ⅱ',milk,chip,()=>{tap();w.paused=!w.paused})
 txt('spd',.55,.021,.121,.052,161,.92,w.speed+'×',gold,chip,()=>{w.speed=w.speed===1?2:1;tap()})
 txt('mode',.688,.021,.27,.052,161,.91,w.auto?'自動 ⇄':'手動 ⇄',milk,w.auto?'background:#23746b;'+rim:panel,()=>{tap();w.auto=!w.auto;w.skill=0;w.modeAt=w.clock})
 txt('wall',.029,.086,.316,.039,161,.72,`防線 ${w.wall}/${w.max}`,cyan,chip)
 box('wallbar',.055,.119,.264*w.wall/w.max,.004,162,'background:#76f6ea;')
 txt('loot',.65,.086,.301,.039,161,.72,`戰利品 ${w.loot}/${w.total}`,gold,chip)
 if(w.clock-w.blockAt<.67)txt('reduce',.02,.127,.31,.038,162,.78,w.blockNote,cyan)
 if(w.chain>1&&w.clock-w.last<1.51){const t=w.clock-w.last;txt('chain',.325,.132,.419,.068,162,1+Math.min(18,w.chain)*.04,`連擊 ×${w.chain}`,w.chain>7?'#ff6549':w.chain>3?'#ffa34c':gold,`transform:rotate(-7deg) scale(${1+.42*Math.sin(curve(t/.23)*pi)});text-shadow:0 3px #34132d,0 0 8px #a11416`)}
 const pending=w.order.filter(t=>t.hp).slice(0,3).map(t=>t.enemy?t.tag:label(t))
 const mark=u?(u.enemy?u.tag:label(u)):'守夜'
 txt('queue',.042,.724,.916,.043,167,.73,`第 ${w.round} 回合   ·   `+[mark,...pending].map(t=>t.length>4?t.slice(0,3)+'…':t).join('   ›   '),gold,'background:linear-gradient(90deg,transparent,#16122be6 12% 88%,transparent);')
 const msg=w.paused?'暫停中　·　點上方 ▶ 繼續':w.auto?'自動戰鬥中　·　能量滿自動施放':wait?w.skill?'點右側敵人出手　·　再點技能取消':'先選技能，再點敵人　·　點人物看屬性':w.phase==='dot'?'回合開始　·　狀態結算':u?.enemy?'敵方行動　·　'+u.move:u?label(u)+' 出手':'準備迎戰'
 txt('hint',.005,.77,.99,.043,169,.81,msg,wait?gold:milk)
 box('floor',.012,.815,.976,.168,170,'background:linear-gradient(#37242c,#141021);border:2px solid #aa7950;border-radius:14px;')
 box('portrait',.028,.825,.248,.145,171,`background:radial-gradient(${col}66,#190f22);border-radius:10px;`,'',()=>inspect(a))
 face('head',a,.052,.826,.198,172)
 txt('actor',.029,.933,.244,.033,174,.76,label(a),col,'background:#100e1bdc;border-radius:6px;')
 for(let i=0;i<2;i++){
  const ready=!i||a.charge===3,active=w.skill===i+1,x=.294+.344*i
  const name=i?a.move:(a.hero?'毒針':a.c===0?'電擊':a.c===1?'火種':a.melee?'衝擊':'投擲')
  box('skill'+i,x,.828,.322,.138,175,`background:linear-gradient(145deg,${ready?col+'57':'#423443'},#170f20 90%);border:2px solid ${active?'#fff':ready?col:'#816559'};border-radius:11px;${active||i&&ready?'box-shadow:0 0 12px '+col+';':''}`,'',()=>choose(i+1))
  txt('sig'+i,x,.837,.322,.034,177,.79,i?'✦ 大招':elements[a.element][0]+' · 普攻',ready?col:'#dac2a5')
  txt('move'+i,x,.869,.322,.05,177,1,name,ready?milk:'#d7c1b3')
  txt('cost'+i,x,.919,.322,.036,177,.72,active?'選擇敵人':i?'◆'.repeat(a.charge)+'◇'.repeat(3-a.charge):'能量 +1',ready?gold:'#e6c1a1')
 }
}
function cutin(p,a,t){
 const {box,txt,face}=p,c=color(a),slide=(1-ease(t/.26))-.96*curve((t-.79)/.21)**2,bar=.13*ease(t/.14)*curve((1-t)/.2)
 box('black',0,0,1,1,310,'background:#08081098;')
 box('top',0,0,1,bar,311,'background:black;');box('bot',0,1-bar,1,bar,311,'background:black;')
 box('slice',-slide-.08,.334,1.16,.291,312,`background:linear-gradient(105deg,#0d1128 10%,${c}be 58%,#28172c 96%);border-top:4px solid ${c};border-bottom:3px solid ${c};box-shadow:0 0 30px ${c}80;transform:rotate(-7deg);`)
 face('cutface',a,-.054-slide,.236,.668,313,`filter:drop-shadow(3px 0 1px #150f26);transform:scale(${1+t*.15});`)
 txt('signature',.42+slide,.371,.49,.055,314,.99,label(a),milk,'transform:rotate(-8deg);background:#17121fdc;border-radius:4px;')
 txt('super',.348+slide,.419,.634,.103,315,1.86,a.move,milk,`transform:rotate(-8deg) scale(${1+.4*(1-ease(t/.4))});text-shadow:0 4px #2d1022,2px 0 #2d1022,-2px 0 #2d1022,0 0 13px ${c};`)
}
function effects(p,w,X,Y,env){
 const {box,txt}=p
 w.fx.forEach((f,i)=>{
  const t=f.t/f.life,k='f'+i,x=X(f.x),y=Y(f.y)
  if(f.loot){let q=curve((t-.12)/.88)**2,dx=x+(.68-x)*q+.096*Math.sin(pi*t)*(f.i-1),dy=y+(.108-y)*q-.14*Math.sin(pi*t)
   box('loot'+k,dx-.032,dy-.017,.064,.036,182,image(env.stamp.star)+`transform:rotate(${t*442}deg);filter:drop-shadow(0 0 5px #ffd840);opacity:${curve((1-t)*6)}`);return}
  const col=f.col,big=f.big,fade=curve((1-t)*4),jump=1-(1-t)**3
  if(f.u&&!f.dot&&t<.71){
   const dist=ease(t/.74),d=(big?.48:.24)*dist
   if(big)box('wave'+k,x-d/2,y-d*.28125,d,d*.5625,104,`border:${Math.ceil(5*(1-dist))}px solid ${col};box-shadow:0 0 12px ${col};border-radius:50%;opacity:${1-t*1.38};`)
   if(t<.47)box('slash'+k,x-.13,y-.023,.26,.046,105,`background:linear-gradient(transparent,${col},white,${col},transparent);border-radius:100%;transform:rotate(${f.u.enemy?-38:38}deg) scale(${dist*1.45},${.56*(1-t*2)});opacity:${1-t*2};`)
   const count=detail<=.25?0:Math.ceil((big?11:6)*detail**2)
   for(let j=0;j<count;j++){
    const a=(big?j*2.4:(j%2?1:-1)*(.25+.21*j))+(f.u.enemy?0:pi),r=(big?.21:.136)*dist*(.57+.22*(j%3))
    box('sp'+k+'-'+j,x+Math.cos(a)*r,y+Math.sin(a)*r*.56+.03*t*t,.028+.016*(j%3),.003+.002*(j%2),108,`background:linear-gradient(90deg,transparent,${col},white);transform:rotate(${a}rad);opacity:${1-t*1.4};`)
   }
  }
  const scale=t<.14?.6+.83*t/.14:1+.43*Math.cos((t-.14)*17)*Math.exp(-(t-.14)*6),dx=Math.min(.796,Math.max(.13,x+(x>.5?-.038:.038)*jump)),dy=y-.001-.024*jump+.009*t*t
  const ef=`opacity:${fade};text-shadow:0 2px 1px #1a0a22,-2px 0 #1a0a22,2px 0 #1a0a22,0 -2px #1a0a22;`
  if(f.n!==undefined)txt('n'+k,dx-.139,dy,.278,.054,132,big?1.94:1.58,f.n?'−'+f.n:'格擋',f.dot?col:big?gold:milk,ef+`transform:scale(${scale}) rotate(-6deg);`)
  if(f.str)txt('s'+k,dx-.125,dy-.029,.25,.033,134,.7,f.str,col,ef+'background:#150e25de;border-radius:7px;')
 })
}
