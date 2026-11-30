// 核心狀態與系統：每日循環 日記→買賣→出征→招募→建設→夜晚守家
const G={day:1,coin:150,serum:0,dog:null,helped:null,owned:{},form:[null,null,null],inv:{can:0,med:0,wood:0,bat:0},acts:0,pity:0,bld:{farm:0,wall:0,work:0},wish:0,seed:7},G0=JSON.stringify(G);
const save=()=>{try{localStorage.rb=JSON.stringify(G)}catch(e){}};
const rnd=()=>(G.seed=(G.seed*1664525+1013904223)>>>0)/4294967296,ri=(a,b)=>a+Math.floor(rnd()*(b-a+1));
const price=(it,d=G.day)=>Math.round(BASE[it]*EVENTS.filter(e=>e.it==it&&d>=e.d&&d<=e.d+1).reduce((m,e)=>m*e.m,1));
const cpow=id=>CARDS[id].p*(1+.3*(G.owned[id].lv-1))+(id=='eng'?G.bld.work:0);
const autoForm=()=>{G.form=Object.keys(G.owned).sort((a,b)=>CARDS[b].p-CARDS[a].p).slice(0,3);while(G.form.length<3)G.form.push(null)};
const sync=()=>{G.dog=S.dog;G.helped=S.helped;G.coin=S.coin;G.owned[S.pick]={lv:1};autoForm()};
const hdr=()=>`第 ${G.day} 天　💰${G.coin}　🎒${Object.entries(G.inv).map(([k,v])=>ITEMS[k]+v).join(' ')}`;
const two=()=>$('#btn').classList.add('two'),back=['↩ 回據點',()=>hub()];
function title(){show('🧟','重生第一天','可愛風喪屍重生・完整架構版',[['新遊戲',()=>{Object.assign(G,JSON.parse(G0));start()}],...(localStorage.rb?[['繼續',()=>{Object.assign(G,JSON.parse(localStorage.rb));hub()}]]:[])],'#ffe8d6')}
function hub(){save();$('#btn').classList.remove('two');const gh=G.dog=='ghost';show(dog(gh),'據點',`${hdr()}<div class=mut>${gh?'👻 鬼狗':'🐕 小狗'}的願望 ${G.wish}/7　・　今日出征 ${G.acts}/2</div>`,[['📖 今日日記',diary],['🏪 商城買賣',market],['🎒 出征搜刮',dispatch],['🎴 隊伍・招募',cards],['🏠 據點建設',base],['🌙 夜晚守家',night]],'#ffe8d6');two()}
function diary(){const L=EVENTS.filter(e=>e.d>=G.day&&e.d<=G.day+3).map(e=>`第${e.d}天・${e.t}<br><span class=mut>可信度${e.c}｜${ITEMS[e.it]}約 ×${e.m}</span>`).join('<hr>')||'目前沒有新情報。';show('📖','死者檔案',L+'<div class=mut>角落有一行潦草字：「別去那間藥局」</div>',[back])}
function market(){const r=Object.keys(ITEMS).flatMap(k=>[[`買 ${ITEMS[k]} ${price(k)}`,()=>{if(G.coin>=price(k)){G.coin-=price(k);G.inv[k]++}market()}],[`賣 ${ITEMS[k]}（有${G.inv[k]}）`,()=>{if(G.inv[k]>0){G.inv[k]--;G.coin+=price(k)}market()},!G.inv[k]]]);show(dog(G.dog=='ghost'),'狗店長',hdr()+'<div class=mut>低買高賣：看日記預測哪天漲。</div>',[...r,back]);two()}
function dispatch(){if(G.acts>=2)return show('🎒','','今天已出征兩次。',[back]);show('🎒','出征：選隊員',hdr(),[...G.form.filter(Boolean).map(id=>[`${CARDS[id].n}（戰力 ${cpow(id).toFixed(1)}）`,()=>site(id)]),back])}
function site(id){show('🗺️','選地點','',[...Object.values(SITES).map(s=>[s.n,()=>{const o=[];for(const[it,[a,b]]of Object.entries(s.loot)){const q=ri(a,b)+(id=='eng'&&it=='wood'?1:0);if(q){G.inv[it]+=q;o.push(ITEMS[it]+'×'+q)}}G.acts++;if(id=='chef')G.coin+=3;show('🎒',s.n,'帶回：'+(o.join('、')||'空手而回'),[['▶',hub]])}]),back])}
function cards(){const o=Object.keys(G.owned);show('🎴','隊伍',o.map(id=>`${CARDS[id].n} Lv${G.owned[id].lv}・${CARDS[id].role}`).join('<br>')+`<div class=mut>${hdr()}　保底 ${G.pity}/9</div>`,[['🎲 招募（50金）',gacha],...o.map(id=>[`升級 ${CARDS[id].n}（${G.owned[id].lv*25}金）`,()=>{const c=G.owned[id].lv*25;if(G.coin>=c&&G.owned[id].lv<5){G.coin-=c;G.owned[id].lv++}cards()}]),back]);two()}
function gacha(){if(G.coin<50)return cards();G.coin-=50;const P=Object.entries(CARDS).filter(([,c])=>c.w);let r=rnd()*100,t=0;if(G.pity>=9)r=85+rnd()*15;const[id,c]=P.find(([,c])=>(t+=c.w)>r)||P.at(-1);G.pity=c.w<=15?0:G.pity+1;const dup=!!G.owned[id];if(dup)G.owned[id].lv=Math.min(5,G.owned[id].lv+1);else G.owned[id]={lv:1};autoForm();show(ch('#7a5a8a','#c8e6c9'),c.n,dup?'重複！升 1 級。':'新隊友加入！',[['🎲 再抽（50金）',gacha],['↩ 隊伍',cards]])}
function base(){show('🏠','據點',hdr()+'<div class=mut>未開放：種田、菜譜、共享衣服與家具</div>',[...Object.entries(BLD).map(([k,b])=>[`${b.n} Lv${G.bld[k]}/3　${b.d}（${(G.bld[k]+1)*b.c}金）`,()=>{const c=(G.bld[k]+1)*b.c;if(G.bld[k]<3&&G.coin>=c){G.coin-=c;G.bld[k]++}base()}]),['🕹 小遊戲（架構預留）',minis],back])}
const minis=()=>show('🕹','小遊戲',Object.values(MINI).map(v=>`${v[0]}：${v[1]}`).join('<br>'),[back]);
const nextDay=()=>{G.day++;G.acts=0;G.wish++;G.coin+=G.bld.farm*8;G.day>7?endv():hub()};
const skillOf=id=>id=='police'||id=='kid'?'slow':CARDS[id].heal?'heal':'burst',ZC={walk:['#b7d3a0',22],run:['#d6e27a',42],jump:['#c3a6e0',26],gas:['#8fd6d0',20],fire:['#f2a66a',20]},CC={police:'#3d5a9e',chef:'#fff',eng:'#e0a030'};
const face=(c,x,y,r,col,bad)=>{c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,7);c.fill();c.fillStyle='#333';c.font=`bold ${r*.7}px sans-serif`;c.textAlign='center';if(bad){c.fillText('×  ×',x,y+3)}else{c.fillRect(x-r*.5,y-3,3,3);c.fillRect(x+r*.3,y-3,3,3)}};
// 夜晚塔防：3 路，各由一張卡自動攻擊；點路線放技能（警察/少年減速、廚師/護士治療、其他範圍爆破）
function night(){
const d=G.day,n=4+2*d+(d==7?6:0),Q=[];for(let i=0;i<n;i++)Q.push({t:i*1.1+1,l:i%3,k:d>=7&&i%7==3?'fire':d>=5&&i%5==0?'gas':d>=4&&i%4==1?'jump':d>=3&&i%3==2?'run':'walk'});
const mx=60+15*G.bld.wall;let hp=mx,t=0,Z=[],F=[],cd=[0,0,0],sl=[0,0,0],sp=1,done=0;
show(`<canvas id=cv width=390 height=330 style="width:100%;max-height:100%;border-radius:16px"></canvas>`,`第 ${d} 夜`,`<span id=st></span><div class=mut>點路線放技能（亮圈＝可用）</div>`,[['⏩ 加速 ×2',e=>{sp=sp==1?2:1;e.target.textContent=sp==1?'⏩ 加速 ×2':'⏩ 加速中'}]],'#2b2350');
const cv=$('#cv'),x=cv.getContext('2d');
cv.onpointerdown=e=>{const r=cv.getBoundingClientRect(),l=Math.min(2,Math.max(0,Math.floor((e.clientY-r.top)/r.height*3))),id=G.form[l];if(!id||cd[l]>0)return;cd[l]=8;const s=skillOf(id);if(s=='slow')sl[l]=4;else if(s=='heal')hp=Math.min(mx,hp+12);else Z.forEach(z=>{if(Math.abs(z.l-l)<=1)z.h-=14});F.push({x:90,y:l*110+55,t:.6,e:s=='heal'?'💚':s=='slow'?'❄️':'💥'})};
let last=performance.now();
function fin(win){if(win)G.coin+=20+5*d;else G.coin=Math.floor(G.coin/2);show(win?'🛡️':'💥',win?'守住了！':'基地受損',`擊倒 ${done} 隻${win?`，基地剩 ${Math.ceil(hp)} HP，獎勵 💰${20+5*d}`:'，金幣減半，明天再來'}`,[['☀ 迎接隔天',nextDay]],win?'#e4f7e8':'#ffd6d6')}
function fr(now){const dt=Math.min(.05,(now-last)/1000)*sp*(window.FAST||1);last=now;t+=dt;
while(Q.length&&Q[0].t<=t){const q=Q.shift();Z.push({l:q.l,k:q.k,x:400,h:ZOM[q.k].hp*(1+.15*(d-1)),j:0})}
for(let l=0;l<3;l++){cd[l]=Math.max(0,cd[l]-dt);sl[l]=Math.max(0,sl[l]-dt);const id=G.form[l];if(!id)continue;const z=Z.filter(z=>z.l==l).sort((a,b)=>a.x-b.x)[0];if(z)z.h-=cpow(id)*.7*dt}
const nz=Z.slice().sort((a,b)=>a.x-b.x)[0];if(nz)nz.h-=2*(1+.5*G.bld.wall)*dt;
hp=Math.min(mx,hp+G.form.reduce((s,id)=>s+(id&&CARDS[id].heal||0),0)/6*dt);
Z.forEach(z=>{if(z.x>46){z.x-=ZC[z.k][1]*(sl[z.l]>0?.4:1)*dt;if(z.k=='jump'&&!z.j&&z.x<150){z.j=1;z.x=60}}else hp-=(ZOM[z.k].dot?3.5:2)*dt});
Z=Z.filter(z=>{if(z.h<=0){F.push({x:z.x,y:z.l*110+55,t:.5,e:'✨'});done++;return false}return true});
for(let l=0;l<3;l++){x.fillStyle=l%2?'#41377a':'#382f6b';x.fillRect(0,l*110,390,110)}
x.fillStyle='#ffd6a5';x.fillRect(0,0,34,330);x.fillStyle='#ff8fa3';x.fillRect(0,0,34,330*(1-hp/mx)>0?330*(1-hp/mx):0);
G.form.forEach((id,l)=>{if(!id)return;const y=l*110+58;x.strokeStyle=cd[l]>0?'#8a7c92':'#7ec8b8';x.lineWidth=4;x.beginPath();x.arc(80,y,28,-1.57,-1.57+6.28*(1-cd[l]/8));x.stroke();face(x,80,y,22,CC[id]||'#c8e6c9');x.fillStyle='#fff';x.font='12px sans-serif';x.fillText(CARDS[id].n,80,y+42)});
Z.forEach(z=>{const y=z.l*110+58;face(x,z.x,y,16,ZC[z.k][0],1);x.fillStyle='#e0607a';x.fillRect(z.x-14,y-26,28*Math.min(1,Math.max(0,z.h)/(ZOM[z.k].hp*(1+.15*(d-1)))),4)});
F=F.filter(f=>{f.t-=dt;x.font='24px sans-serif';x.fillText(f.e,f.x,f.y);return f.t>0});
$('#st').textContent=`基地 ${Math.ceil(hp)}/${mx}　敵 ${Q.length+Z.length}`;
if(hp<=0)return fin(0);if(!Q.length&&!Z.length)return fin(1);requestAnimationFrame(fr)}
requestAnimationFrame(fr)}
const endv=()=>show('📖','架構版到此結束','第 7 天大屍潮已過。<div class=mut>第二章（其餘隊友登場、特殊喪屍、小遊戲）待開發。</div>',[['↻ 回標題',title]],'#ffe8d6');
title();
