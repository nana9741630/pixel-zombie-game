// 守夜・卡牌回合規則。沿用隊員卡、舊三格、地圖日數、敵種與戰報。
import {CARDS,NIGHT,KINDS,BOND,nightHp,nightCount,kindOf} from './story.js'
export const elements={
 poison:['毒','☠','#abff65','中毒兩回合，每次扣最大生命 12%，攻擊降低 25%。沼氣抵抗。'],
 volt:['電','ϟ','#ffe456','剋制疾跑。普攻有 25% 麻痺一回合，對疾跑必中。'],
 fire:['火','♨','#ff994e','燃燒兩回合，每次扣 2。剋制沼氣，引爆時波及其他敵人。'],
 blunt:['物理','✦','#ffeed2','鈍擊不受任何屬性抵抗，對所有敵人穩定輸出。'],
 ice:['冰','❄','#93eaff','剋制胖子。減速兩回合，大招凍結一回合。']
}
export const arts=['全線封鎖','熱湯潑灑','重錘衝撞','穿林疾箭','盾牆猛擊','急救掩護','齒輪風暴','破風狙擊','機巧連發','屍毒反噬']
const tricks=['電擊全場，麻痺一回合。','熱湯燙傷全場，修復 2 點防線。','衝撞目標與鄰敵，最多命中三隻。','穿透射擊，集中重創一隻。','盾擊一隻，令其暈眩一回合。','攻擊一隻，全隊存活者回復 2 點。','齒輪掃過目標與鄰敵。','狙擊一隻，集中重創。','連射目標和左右鄰敵。','反擊全場，施加屍毒與降攻。']
export const need=3 // 我的回合換算：個人三次普攻，跨波保留
export const front=(s,i)=>i===3?!!s.leadFront:!(s.rearSlots & (1<<i))
export function toggle(s,i){if(i===3)s.leadFront=!s.leadFront;else s.rearSlots^=1<<i}
const cap=(v,h)=>Math.min(v,h)
export function partyCard(s,c,index,role){
 const hero=c===9, data=CARDS[c], power=hero?NIGHT.baseDps:data.power, lv=hero?1:Math.max(1,s.cards[c]),bond=c<3?Math.floor(s.bond[c]/10)*BOND.perHeart:0
 const element=hero?'poison':c===0?'volt':c===1?'fire':'blunt',melee=[2,4,6].includes(c)
 // 舊式每秒輸出按一回合約四秒折算，原成長、好感、強度與加固上限不變。
 const shot=(NIGHT.baseDps+power*.6*(1+(lv-1)*.18))*(1+bond)
 const max=NIGHT.base+3*s.wall+(hero?NIGHT.support:0)
 return {c,index,name:hero?role:data.name,hero,lv,bond,element,melee,front:front(s,index),shot,atk:Math.round(4*shot),max,hp:max,spd:[14,10,9,16,8,11,9,14,12,13][c],def:[24,8,18,8,24,10,15,9,12,12][c],crit:[10,8,12,15,8,8,12,16,13,12][c],move:arts[c],desc:tricks[c],charge:0}
}
const tags={walk:['步行','blunt'],run:['疾跑','blunt'],jump:['跳躍','blunt'],gas:['沼氣','poison'],fat:['胖子','blunt']}
const counters={gas:'弱火・抗毒',run:'弱電',fat:'弱冰'}
function foe(day,n,index){
 const kind=kindOf(day,n), k=KINDS[kind], max=Math.round(nightHp(day)*k.hp)
 return {enemy:true,kind,index,name:k.name+'殭屍',tag:tags[kind][0],element:tags[kind][1],melee:kind!=='gas',max,hp:max,atk:k.damage,def:0,spd:Math.round(k.speed*10),crit:5,move:kind==='gas'?'腐蝕毒霧':kind==='run'?'飛撲':kind==='jump'?'跳襲':'抓擊',desc:kind==='gas'?'噴吐屍毒。碰火會引爆。':kind==='run'?'高速突襲前排，怕電擊。':'優先攻擊前排隊員。',affinity:counters[kind]||'沒有弱點或抵抗'}
}
export function ratio(el,t){if(el==='blunt')return 1
 if(el==='poison'&&(t.kind==='gas'||t.hero))return .5
 if((el==='fire'&&t.kind==='gas')||(el==='volt'&&t.kind==='run')||(el==='ice'&&t.kind==='fat'))return 1.5
 return 1
}
export const living=row=>row.filter(u=>u.hp>0)
export function makeFight(s,role){
 const allies=[partyCard(s,9,3,role)]
 for(let i=0;i<3;i++){let c=s.lanes[i]-1;if(c>=0&&s.cards[c]&&!allies.some(a=>a.c===c))allies.push(partyCard(s,c,i,role))}
 const max=NIGHT.base+3*s.wall
 const w={allies,max,wall:max,bright:s.guardGift===1?6:0,patch:s.guardGift===2,total:nightCount(s.day),day:s.day,wave:0,round:0,loot:0,speed:1,auto:false,chain:0,clock:0}
 nextWave(w);return w
}
export function nextWave(w){
 const n=w.total/NIGHT.waves
 w.foes=Array.from({length:n},(_,i)=>foe(w.day,n*w.wave+i,i));w.wave++;w.round=0;w.turn=null
 nextRound(w)
}
const speed=u=>u.spd*(u.slow?.6:1)
export function nextRound(w){
 w.round++
 const order=row=>living(row).sort((a,b)=>speed(b)-speed(a)), a=order(w.allies),b=order(w.foes)
 let enemy=speed(b[0])>speed(a[0]);w.order=[]
 while(a.length||b.length){let row=enemy?b:a;w.order.push((row.length?row:enemy?a:b).shift());enemy=!enemy}
}
function hurt(w,u,n){const before=u.hp;u.hp=Math.max(0,u.hp-n);if(before&&!u.hp&&u.enemy)w.loot++}
export function startTurn(w){
 if(!w.order.some(u=>u.hp))nextRound(w)
 let u;do{u=w.order.shift()}while(!u.hp)
 w.turn=u;w.skill=0
 const dots=[]; u.weak=u.poison>0
 for(const e of ['poison','fire'])if(u[e]&&u.hp){u[e]--;const n=e==='fire'?2:Math.max(1,Math.round(u.max*.12*ratio(e,u)));hurt(w,u,n);dots.push({u,n,e})}
 if(u.slow)u.slow--;const skip=u.stun>0;if(skip)u.stun--
 return {dots,skip:skip||!u.hp}
}
export function pickTarget(w,rnd=Math.random){
 const a=w.turn
 if(a.enemy){const r=living(w.allies).flatMap(t=>t.front?[t,t,t]:[t]);return r[Math.floor(rnd()*r.length)]}
 const score=t=>ratio(a.element,t)*40-t.hp+(t.hp<=a.atk*ratio(a.element,t)?18:0)+(t.kind==='gas'?3:0)
 return living(w.foes).sort((x,y)=>score(y)-score(x))[0]
}
export function plan(w,t,ult,rnd=Math.random){
 const a=w.turn;ult=!!(ult&&!a.enemy&&a.charge===need)
 return {a,t,ult,crit:!ult&&rnd()*100<a.crit}
}
export function strike(w,p,rnd=Math.random){
 const {a,t,ult,crit}=p,e=a.element, hits=[],all=living(w.foes)
 const targets=ult&&[0,1,9].includes(a.c)?[t,...all.filter(u=>u!==t)]:ult&&[2,6,8].includes(a.c)?[t,...all.filter(u=>u!==t).sort((x,y)=>Math.abs(x.index-t.index)-Math.abs(y.index-t.index)).slice(0,2)]:[t]
 let ignite=false,repair=0,blocked=0
 if(!a.enemy){a.charge=ult?0:cap(need,a.charge+1);if(a.c===1&&ult)repair=cap(2,w.max-w.wall);if(a.c===5&&ult)for(const u of living(w.allies))u.hp=cap(u.max,u.hp+2);w.wall+=repair}
 for(const u of targets){
  const mul=ratio(e,u),gift=!a.enemy&&u===t&&w.bright>0
  if(gift)w.bright--
  let raw=a.atk*(a.weak?.75:1)*(1-u.def/100)*(crit?1.5:1)*mul
  if(ult)raw*=targets.length===1?1.8:a.c===2?1.24:1
  if(gift&&a.shot<(NIGHT.baseDps+CARDS[0].power*.6*1.72)*(1+10*BOND.perHeart))raw++
  let n=Math.max(1,Math.round(raw)),note=''
  if(a.enemy){
   if(w.wall>0){blocked=1;w.wall--;n--}
   if(w.patch&&w.max-w.wall>=3){w.patch=false;w.wall+=3;repair=3}
   if(e==='poison'&&!u.hero&&!u.poison){u.poison=1;note='中毒'}
  }else{
   if(e==='poison'){u.poison=2;note='中毒↓攻'}
   if(e==='fire'){u.fire=2;note='燃燒';if(u.kind==='gas'){ignite=true;note='引爆'}}
   if(e==='volt'&&(ult||mul>1||rnd()<.25)){u.stun=1;note='麻痺'}
   if(e==='ice'){u.slow=2;if(ult)u.stun=1;note=ult?'凍結':'緩速'}
   if(ult&&a.c===4){u.stun=1;note='暈眩'}
  }
  hurt(w,u,n);hits.push({u,n,e,note,mul})
 }
 if(ignite)for(const u of all)if(u.hp&&u.kind!=='gas'){
  hurt(w,u,2);let h=hits.find(r=>r.u===u);if(h)h.n+=2;else hits.push({u,n:2,e,note:'爆燃',mul:1})
 }
 if(!a.enemy)w.chain+=hits.length
 return {hits,ignite,blocked,repair}
}
