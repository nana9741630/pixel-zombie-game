// Only the cloth changes shape. Room, mattress and character artwork stay intact.
export const QUILT_REGION=Object.freeze({x:.375,y:.45,w:.55,h:.13});
export const QUILT_DURATIONS=Object.freeze({'lifting-quilt':600,'climbing-in':850,kneeling:550,'turning-in':600,settling:750,'tucking-in':700,uncovering:700});
const QUILT_SHAPES={
 folded:{left:[.425,.520],center:[.635,.518],right:[.865,.522],bottomLeft:[.407,.557],bottomRight:[.889,.558],grip:[.620,.560],lift:0,cover:0},
 lifted:{left:[.580,.500],center:[.705,.517],right:[.865,.522],bottomLeft:[.407,.557],bottomRight:[.889,.558],grip:[.623,.557],lift:1,cover:.1},
 open:{left:[.595,.503],center:[.710,.515],right:[.865,.522],bottomLeft:[.407,.557],bottomRight:[.889,.558],grip:[.635,.532],lift:.85,cover:.2},
 half:{left:[.455,.503],center:[.630,.496],right:[.845,.511],bottomLeft:[.407,.557],bottomRight:[.889,.558],grip:[.630,.527],lift:.2,cover:.55},
 shoulder:{left:[.430,.489],center:[.610,.481],right:[.830,.496],bottomLeft:[.407,.557],bottomRight:[.889,.558],grip:[.620,.510],lift:0,cover:.8},
 covered:{left:[.423,.477],center:[.610,.470],right:[.830,.488],bottomLeft:[.407,.557],bottomRight:[.889,.558],grip:[.620,.480],lift:0,cover:1}
};
const SINGLE_QUILT_SHAPES={
 folded:{left:[.48,.527],center:[.62,.526],right:[.764,.527],grip:[.61,.548],lift:0,cover:0},
 lifted:{left:[.58,.49],center:[.68,.515],right:[.764,.527],grip:[.62,.54],lift:1,cover:.1},
 open:{left:[.59,.49],center:[.68,.51],right:[.764,.527],grip:[.63,.525],lift:.85,cover:.2},
 half:{left:[.493,.493],center:[.62,.490],right:[.747,.493],grip:[.62,.515],lift:.2,cover:.55},
 shoulder:{left:[.488,.478],center:[.62,.476],right:[.752,.478],grip:[.62,.49],lift:0,cover:.8},
 covered:{left:[.485,.472],center:[.62,.470],right:[.755,.472],grip:[.62,.475],lift:0,cover:1}
};
for(const pose of Object.values(SINGLE_QUILT_SHAPES)){pose.bottomLeft=[.463,.552];pose.bottomRight=[.787,.552];}
export const quiltRegion=atlas=>atlas?.bedLayout?.quiltRegion||QUILT_REGION;
export function quiltPose(phase,progress=1,time=0,layout=null){const shapes=layout?.kind==='chibi-single-v3'?SINGLE_QUILT_SHAPES:QUILT_SHAPES,stages={'lifting-quilt':['folded','lifted'],'climbing-in':['lifted','open'],kneeling:['open','half'],'turning-in':['half','half'],settling:['half','shoulder'],'tucking-in':['shoulder','covered'],uncovering:['covered','folded']},fixed=['sleeping','waking','yawning'].includes(phase)?'covered':'folded',[from,to]=stages[phase]||[fixed,fixed],a=shapes[from],b=shapes[to],q=Math.max(0,Math.min(1,Number.isFinite(progress)?progress:1)),t=q*q*(3-2*q),mix=(x,y)=>x+(y-x)*t,p={};
 for(const key of ['left','center','right','bottomLeft','bottomRight','grip'])p[key]=a[key].map((v,i)=>mix(v,b[key][i]));p.lift=mix(a.lift,b.lift);p.cover=mix(a.cover,b.cover);p.breath=phase==='sleeping'?Math.sin(time/3400*Math.PI*2)*.0012:0;p.center[1]-=p.breath;p.z=phase==='kneeling'?6250:phase==='turning-in'?5950:phase==='climbing-in'?6350:5800;return p;
}
export function quiltMarkup(metrics,atlas){if(!['folded-quilt-v1','animated-quilt-v2'].includes(atlas?.beddingBase))return '';const b=metrics.imageBox,r=quiltRegion(atlas);return `<canvas class="camper-quilt camper-live-quilt" width="${Math.ceil(atlas.width*r.w)}" height="${Math.ceil(atlas.height*r.h)}" data-quilt-depth="${metrics.bedDepth?metrics.bedDepth-5770:0}" data-quilt-offset="${metrics.bedLayout?.quiltOffset||0}" data-quilt-region="${[r.x,r.y,r.w,r.h].join(',')}" data-quilt-phase="awake" data-quilt-start="0" role="img" aria-label="會隨人物掀開、蓋上和呼吸起伏的被子" style="position:absolute;left:${(b.x+b.width*r.x)/7.2}%;top:${(b.y+b.height*r.y)/6.4}%;width:${b.width*r.w/7.2}%;height:${b.height*r.h/6.4}%;z-index:${metrics.bedDepth?metrics.bedDepth+30:5800};pointer-events:none"></canvas>`;}

// Only the independent cloth layer moves. The illustrated room and person never warp.
export function paintRefinedQuilt(ctx,texture,curve,points,pose){
 const {L,M,R,B,A}=points,w=ctx.canvas.width,h=ctx.canvas.height;
 ctx.clearRect(0,0,w,h);ctx.imageSmoothingEnabled=false;
 ctx.save();ctx.translate(0,2);curve();ctx.fillStyle='#986d4430';ctx.fill();ctx.restore();
 const fabric=ctx.createPattern(texture,'repeat');fabric.setTransform(new DOMMatrix().translate(L[0],L[1]).scale(.85));
 ctx.save();curve();ctx.clip();ctx.fillStyle=fabric;ctx.fillRect(0,0,w,h);
 const shade=ctx.createLinearGradient(0,Math.min(L[1],R[1]),0,B[1]);shade.addColorStop(0,'#fff4dc12');shade.addColorStop(.75,'#a9754200');shade.addColorStop(1,'#88613a24');ctx.fillStyle=shade;ctx.fillRect(0,0,w,h);ctx.restore();
 curve();ctx.lineJoin='round';ctx.lineWidth=2;ctx.strokeStyle='#9d754d';ctx.stroke();
 ctx.beginPath();ctx.moveTo(...L);ctx.quadraticCurveTo(M[0],M[1]-pose.lift*12,...R);ctx.lineWidth=3;ctx.strokeStyle='#e0bd89';ctx.stroke();
 ctx.beginPath();ctx.moveTo(...A);ctx.quadraticCurveTo((A[0]+B[0])/2,B[1]+3,...B);ctx.strokeStyle='#ae8050';ctx.lineWidth=3;ctx.stroke();
}
