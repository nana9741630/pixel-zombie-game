// 第一章劇情（序章→重生→選人→打針）。結束時呼叫 sync() 把 S 寫入 G，再進 hub()

const $=s=>document.querySelector(s),S={coin:150,serum:0,dog:null,pick:null,helped:null};
const ch=(h,b,x='',k=1)=>`<svg viewBox="0 0 100 100" style="transform:scale(${k});transform-origin:bottom"><rect x="28" y="58" width="44" height="36" rx="14" fill="${b}"/><circle cx="50" cy="38" r="26" fill="#ffd9b8"/><path d="M24 38q0-26 26-26t26 26q-14-12-52 0z" fill="${h}"/><circle cx="41" cy="44" r="3" fill="#333"/><circle cx="59" cy="44" r="3" fill="#333"/><path d="M45 53q5 4 10 0" stroke="#333" fill="none"/>${x}</svg>`;
const dog=g=>`<svg viewBox="0 0 100 100" class="${g?'ghost':''}"><ellipse cx="50" cy="70" rx="26" ry="20" fill="#f2c791"/><circle cx="50" cy="42" r="22" fill="#f2c791"/><ellipse cx="29" cy="36" rx="8" ry="14" fill="#c99560"/><ellipse cx="71" cy="36" rx="8" ry="14" fill="#c99560"/><circle cx="42" cy="44" r="3" fill="#333"/><circle cx="58" cy="44" r="3" fill="#333"/><ellipse cx="50" cy="52" rx="5" ry="3.5" fill="#333"/>${g?'<path d="M36 22h28l-5-12H41z" fill="#ff8fa3"/>':''}</svg>`;
const zom=`<svg viewBox="0 0 100 100"><rect x="28" y="58" width="44" height="36" rx="14" fill="#8aa07a"/><circle cx="50" cy="38" r="26" fill="#b7d3a0"/><path d="M38 36l8 8m0-8l-8 8M54 36l8 8m0-8l-8 8" stroke="#333" stroke-width="3"/><path d="M42 54h16" stroke="#333" stroke-width="3"/></svg>`;
const me=ch('#6b4a3a','#fff'),girl=ch('#c0603c','#ff8fa3','',.78);
const V={police:{n:'警察（鄰居）',role:'戰士・前排',sk:'掩護：減速本路敵人',art:ch('#2b3a67','#3d5a9e'),line:'「欸，是你啊鄰居。這下欠你一頓飯了。」'},
chef:{n:'廚師',role:'補師・支援',sk:'暖餐：定時修復基地',art:ch('#8a5a44','#fff','<rect x="34" y="6" width="32" height="14" rx="7" fill="#fff"/>'),line:'「……我妹妹呢？」'},
eng:{n:'工程師',role:'法師・範圍',sk:'機關：範圍傷害',art:ch('#444','#e0a030','<rect x="30" y="30" width="40" height="8" rx="4" fill="#9ad" opacity=".8"/>')+ch('#555','#9ad','<path d="M18 60l-8 34" stroke="#a66" stroke-width="5"/>',.7),line:'「我弟呢？」'}};
function show(art,who,txt,btns,bg){if(bg)$('#g').style.setProperty('--sky',bg);$('#art').innerHTML=art;$('#who').textContent=who||'';$('#txt').innerHTML=txt;const B=$('#btn');B.innerHTML='';(btns||[]).forEach(([l,f,off])=>{const b=document.createElement('button');b.textContent=l;b.disabled=!!off;b.onclick=f;B.append(b)})}
function say(art,L,next,bg){let i=0;(function s(){show(art,L[i][0],L[i][1],[['▶',()=>{++i<L.length?s():next()}]],i?0:bg)})()}
function start(){S.coin=150;S.serum=0;S.dog=S.pick=S.helped=null;show('📖','重生第一天','可愛風喪屍重生・第一章原型<div class=mut>血清研究員的第一天，從一個選擇開始。</div>',[['開始',alley]],'#ffe8d6')}
function alley(){show(dog(0)+zom,'序章','下班路上，巷口。一隻狗被喪屍追得縮進紙箱，朝你發抖。<div class=mut>你只來得及做一個選擇。</div>',[['🐕 伸手救牠',()=>{S.dog='living';bite()}],['🏃 躲開，繼續跑',()=>{S.dog='ghost';bite()}]],'#cfe3ff')}
function bite(){say(zom+me,[['','你還是被咬了。'],['','倒數 3…2…1…　視線變灰，一切轉黑。'],['','……']],rebirth,'#2b2350')}
function rebirth(){const g=S.dog=='ghost';say(dog(g)+me,g?[['鬼狗店長','……你醒了。這裡是商城，是我的地盤，別亂摸。'],['鬼狗店長','（小聲）你以前也沒救我——算了，當我沒說。'],['你','……這架上的血清。這個，真的有用。']]:[['小狗店長','汪！你醒啦！我是店長！……咦，你看我的表情怎麼像「我們見過」？（叼來你的工作證）'],['你','……奇怪，我好像做過這個？　架上那支血清，這個真的有用。']],shop,'#ffe8d6')}
function shop(){const g=S.dog=='ghost';show(dog(g),g?'鬼狗店長':'小狗店長',(g?'血清只剩一支。付錢就對了。':'血清限量一支喔，汪！')+`<div class=mut>💰 ${S.coin}（其他商品：之後開放）</div>`,[['💉 買血清（60）',()=>{S.coin-=60;S.serum=1;diary()}]])}
function diary(){show('📖','死者檔案','第 1 天傍晚被咬：三人。<br>血清只有一支，只能救一位。',[['🚓 警察・隔壁鄰居（可信度：高）',()=>pick('police')],['🍳 廚師・市場附近（可信度：中）',()=>pick('chef')],['🔧 工程師・工作場所（可信度：中）',()=>pick('eng')]],'#fff3c4')}
function pick(k){S.pick=k;k=='chef'?gs(jab):jab()}
function gs(next){const c=S.pick=='chef';show(girl,'小女孩',c?'路邊，一個小女孩哭著喊：「我在找我姐姐……」':'一個小女孩躲在貨車後，抱著自製小背包：「我……在找我姐姐。」',[[c?'🍪 先帶她一起走':'🍪 分她一半口糧',()=>res(true,next)],['🚶 現在沒空，抱歉',()=>res(false,next)]])}
function res(h,next){S.helped=h;const c=S.pick=='chef';show(girl,'',c?(h?'她眼睛一亮：「我知道姐姐可能在哪！」帶你抄近路，時間很充裕。':'你自己去找人，繞了遠路。路邊撿到一袋物資（💰+30）。'):(h?'她把餅乾分你一半，小聲說：「謝謝。」':'她點點頭，一個人走進巷子。你沒有回頭。'),[['▶',next]]);if(c&&!h)S.coin+=30}
function jab(){const v=V[S.pick],hard=S.pick=='chef'&&S.helped===false,T=hard?7:10;let left=T,pos=0,d=1;
show(v.art,v.n,`<div class=cd id=cd>⏳ ${left}</div><div class=bar><i></i><b id=mk></b></div><p id=msg>${hard?'被咬太久了，只剩 7 秒！':''}看準綠色區間，按「注射」。</p>`,[['💉 注射',()=>{if(pos>=.38&&pos<=.62){end();rescued()}else $('#msg').textContent='歪了！再試一次（教學關不會失敗）'}]],'#ffd6d6');
const a=setInterval(()=>{pos+=d*.03;if(pos>1||pos<0){d=-d;pos=Math.max(0,Math.min(1,pos))}$('#mk').style.left=pos*100+'%'},30),b=setInterval(()=>{left--;$('#cd').textContent='⏳ '+left;if(left<=0){left=T;$('#msg').textContent='時間重置（教學關）'}},1000);function end(){clearInterval(a);clearInterval(b)}}
function rescued(){const v=V[S.pick],c=S.pick=='chef';show(v.art,v.n,`<div class=card>🎴 獲得第一張戰鬥卡<br><b>${v.n}</b>　${v.role}<br>${v.sk}<br><span class=mut>狀態：微感染</span></div>${v.line}<br>（低聲）「……這次你來得比較快。」`,[['▶',()=>c?reunion():gs(finish)]],'#e4f7e8')}
function reunion(){show(V.chef.art+girl,'廚師',S.helped?'「姐姐！！」<br>兩人抱在一起。（全章最溫暖的一幕）':'廚師被咬很久才救回，眼神還在四處找人。<div class=mut>妹妹之後會自己活下來，再遇到你。</div>',[['▶',finish]])}
function finish(){const h=S.helped;show('📖','第一章原型結束',`狗：${S.dog=='ghost'?'鬼狗':'活狗'}　卡牌：${V[S.pick].n}　接濟：${h?'有':'沒有'}<div class=mut>日記角落有一行潦草字：「別去那間藥局」，像是你自己的筆跡。<br>未來：${h?'小女孩會很黏你、有活力。':'小女孩會獨自撐下來，過度努力、不敢休息，信任很難養。'}</div>`,[['▶ 進入據點',()=>{sync();hub()}]],'#ffe8d6')}
