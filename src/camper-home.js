// Keep owned items and migrate the former yard into the shared furniture box.
export function settleCamperHome(state,canPlace=()=>true){
 const leftover=state.decor.filter(item=>item.id==='camper-table'&&(item.kind==='table'||item.type==='table'));if(leftover.length){state.removedStarterTable??=structuredClone(leftover[0]);state.decor=state.decor.filter(item=>!leftover.includes(item));if(state.lastFurnitureUsed==='camper-table')delete state.lastFurnitureUsed;}
 if(state.camperHomeVersion===1)return;
 state.decor=state.decor.map(item=>item.scene==='home'?{...item,stored:true}:item);
 const starters=[{kind:'bed',x:23,y:57,color:'#a1b5a5'},{kind:'bench',x:26,y:83,color:'#a38270'}];
 for(const spec of starters){if(state.decor.length>=32||state.decor.some(item=>item.scene==='house'&&item.kind===spec.kind))continue;const item={version:2,id:'camper-'+spec.kind,scene:'house',stored:false,scale:1,stretchX:1,stretchY:1,rotation:0,...spec};if(state.decor.some(other=>other.id===item.id))continue;const candidates=[{x:item.x,y:item.y}];for(let y=48;y<=88;y+=4)for(let x=16;x<=84;x+=4)candidates.push({x,y});const free=candidates.find(point=>canPlace({...item,...point}));if(free)Object.assign(item,free);else item.stored=true;state.decor.push(item);}
 state.camperHomeVersion=1;
}

export function drawCamperInterior(c,project){
 c.clearRect(0,0,720,640);const fill=(points,color,stroke='')=>{c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fillStyle=color;c.fill();if(stroke){c.strokeStyle=stroke;c.lineWidth=2;c.stroke();}};
 const ground=(points,color)=>fill(points.map(([x,y])=>{const p=project({x,y});return [p.x,p.y];}),color);
 const wall=c.createLinearGradient(0,0,0,640);wall.addColorStop(0,'#c9ab7d');wall.addColorStop(1,'#765a3f');c.fillStyle=wall;c.fillRect(0,0,720,640);
 fill([[140,24],[580,24],[537,174],[183,174]],'#e0c49a');
 fill([[146,26],[185,174],[30,574],[0,165]],'#9e714b');fill([[574,26],[535,174],[690,574],[720,165]],'#bc9260');
 // Windshield and a quiet glimpse of the village beyond it.
 fill([[216,58],[504,58],[519,144],[201,144]],'#789083','#5c6f62');fill([[207,123],[280,90],[328,121],[395,82],[456,116],[510,103],[518,144],[201,144]],'#4c6b51');
 c.fillStyle='#d7c69e';c.fillRect(349,57,6,88);c.fillStyle='#d9ca9f';c.fillRect(227,146,266,8);
 fill([[145,99],[92,234],[94,342],[158,191]],'#425d54','#d8c8a3');fill([[575,99],[628,234],[626,342],[562,191]],'#607c65','#e4d5b1');
 fill([[142,112],[109,215],[113,275],[151,180]],'#92a18a');fill([[578,112],[611,215],[607,275],[569,180]],'#9baa8e');
 c.strokeStyle='#c5b793';c.lineWidth=6;c.beginPath();c.moveTo(121,166);c.lineTo(124,252);c.moveTo(599,166);c.lineTo(596,252);c.stroke();
 // Converging floorboards use exactly the same plane as actors and furniture.
 ground([[8,18],[92,18],[92,100],[8,100]],'#a27950');
 for(let y=18;y<=100;y+=7)ground([[8,y],[92,y],[92,y+.35],[8,y+.35]],'#62442e88');
 for(let x=8;x<=92;x+=10)ground([[x,18],[x+.25,18],[x+.25,100],[x,100]],'#e8c18a55');
 ground([[38,34],[64,34],[64,92],[38,92]],'#6b7650');for(let y=36;y<90;y+=4)ground([[39,y],[63,y],[63,y+.22],[39,y+.22]],'#dac28b66');
 ground([[38.5,35],[63.5,35],[63.5,36],[38.5,36]],'#cbbb88');ground([[38.5,89],[63.5,89],[63.5,90],[38.5,90]],'#cbbb88');
 ground([[39,36],[40,36],[40,89],[39,89]],'#cbbb8877');ground([[62,36],[63,36],[63,89],[62,89]],'#cbbb8877');
 for(let y=43;y<87;y+=12)for(const x of [44,57])ground([[x,y-1],[x+1.2,y],[x,y+1],[x-1.2,y]],'#d7c49899');
 // Roof ribs, warm light and the open side door frame the interior.
 c.strokeStyle='#e8c68e';c.lineWidth=7;for(const [a,b,d,e] of [[145,26,575,26],[127,72,593,72]]){c.beginPath();c.moveTo(a,b);c.lineTo(d,e);c.stroke();}
 c.fillStyle='#f1dfab';c.fillRect(328,35,64,8);const light=c.createRadialGradient(360,45,5,360,260,310);light.addColorStop(0,'#f4dfa52b');light.addColorStop(1,'#f4dfa500');c.fillStyle=light;c.fillRect(0,0,720,640);
 fill([[654,353],[682,422],[707,558],[674,571],[647,429]],'#344d42','#c9bb94');
 c.strokeStyle='#d1bf97';c.lineWidth=5;c.beginPath();c.moveTo(34,574);c.lineTo(686,574);c.stroke();
 c.fillStyle='#9b774f';c.fillRect(0,575,720,65);c.strokeStyle='#b9a78066';c.lineWidth=1;for(let y=590;y<640;y+=19){c.beginPath();c.moveTo(0,y);c.lineTo(720,y);c.stroke();}for(let x=5;x<720;x+=85){c.beginPath();c.moveTo(x,575);c.lineTo(x-15+(x/720)*30,640);c.stroke();}
 c.fillStyle='#e4d0a0';c.fillRect(350,584,21,3);c.fillRect(355,580,11,11);
}
