import {getObjectArt} from './visual-system.js';
import {furnitureSize,FURNITURE_CATALOG} from './furniture.js';

const rsub=(a,b)=>a.map((v,i)=>v-b[i]),rdot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),rcross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],runit=a=>{const n=Math.hypot(...a)||1;return a.map(v=>v/n);};
function rmul(a,b){const c=new Float32Array(16);for(let col=0;col<4;col++)for(let row=0;row<4;row++)for(let k=0;k<4;k++)c[col*4+row]+=a[k*4+row]*b[col*4+k];return c;}
export function roomInverse(m){const rows=Array.from({length:4},(_,r)=>Array.from({length:8},(_,c)=>c<4?m[c*4+r]:Number(c-4===r)));for(let i=0;i<4;i++){let p=i;for(let r=i+1;r<4;r++)if(Math.abs(rows[r][i])>Math.abs(rows[p][i]))p=r;if(Math.abs(rows[p][i])<1e-10)throw new Error('Invalid room camera');[rows[i],rows[p]]=[rows[p],rows[i]];const d=rows[i][i];rows[i]=rows[i].map(v=>v/d);for(let r=0;r<4;r++)if(r!==i){const n=rows[r][i];rows[r]=rows[r].map((v,c)=>v-n*rows[i][c]);}}return Array.from({length:16},(_,i)=>rows[i%4][4+Math.floor(i/4)]);}
const rtransform=(m,p)=>{const v=[...p,1],o=Array.from({length:4},(_,r)=>v.reduce((s,x,c)=>s+m[c*4+r]*x,0));return o.slice(0,3).map(x=>x/o[3]);};
export const ROOM_CAMERA_DEFAULT={pitch:.7811290569666267,distance:15.669195962593394,target:2.776194487632532};
export function roomCamera(width,height,{yaw=0,pitch=ROOM_CAMERA_DEFAULT.pitch,distance=ROOM_CAMERA_DEFAULT.distance}={}){
 const eye=[Math.sin(yaw)*distance*Math.cos(pitch),ROOM_CAMERA_DEFAULT.target+Math.sin(pitch)*distance,Math.cos(yaw)*distance*Math.cos(pitch)],target=[0,ROOM_CAMERA_DEFAULT.target,0],z=runit(rsub(eye,target)),x=runit(rcross([0,1,0],z)),y=rcross(z,x),view=[x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-rdot(x,eye),-rdot(y,eye),-rdot(z,eye),1],f=1.8337724945381937*Math.max(1,(width/height)/(2/3)),near=.1,far=100,projection=[f/(width/height),0,0,0,0,f,0,0,0,0,(far+near)/(near-far),-1,0,0,2*far*near/(near-far),0],matrix=rmul(projection,view);
 return {eye,matrix,inverse:roomInverse(matrix),width,height};
}
export function roomProject(camera,point){const p=rtransform(camera.matrix,point);return {x:(p[0]+1)*camera.width/2,y:(1-p[1])*camera.height/2,depth:p[2]};}
export function roomRay(camera,x,y){const p=[x/camera.width*2-1,1-y/camera.height*2],origin=rtransform(camera.inverse,[...p,-1]),far=rtransform(camera.inverse,[...p,1]);return {origin,direction:runit(rsub(far,origin))};}
export function roomGround(camera,x,y){const ray=roomRay(camera,x,y);if(Math.abs(ray.direction[1])<1e-7)return null;const t=-ray.origin[1]/ray.direction[1];return t>=0?ray.origin.map((v,i)=>v+ray.direction[i]*t):null;}
export function roomCoordinates(point,bounds){return [(point.x-(bounds.minX+bounds.maxX)/2)*.1,0,(point.y-(bounds.minY+bounds.maxY)/2)*14/(bounds.maxY-bounds.minY)];}
export function roomWorldCoordinates(point,bounds){return {x:point[0]*10+(bounds.minX+bounds.maxX)/2,y:point[2]*(bounds.maxY-bounds.minY)/14+(bounds.minY+bounds.maxY)/2};}
function rayTriangle(ray,a,b,c){const e1=rsub(b,a),e2=rsub(c,a),h=rcross(ray.direction,e2),det=rdot(e1,h);if(Math.abs(det)<1e-8)return Infinity;const f=1/det,s=rsub(ray.origin,a),u=f*rdot(s,h);if(u<0||u>1)return Infinity;const q=rcross(s,e1),v=f*rdot(ray.direction,q);if(v<0||u+v>1)return Infinity;const t=f*rdot(e2,q);return t>.001?t:Infinity;}
const rcolor=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255);

// Retained proxy geometry for collision/debug consumers; the visible renderer below uses illustrations.
export function roomFurnitureMesh(item,bounds){
 const faces=[],anchor=roomCoordinates(item,bounds),size=furnitureSize(item),w=size.w*.1,d=size.d*.1,h=Math.max(.025,size.h*.1),a=item.rotation*Math.PI/180,c=Math.cos(a),s=Math.sin(a),base=FURNITURE_CATALOG[item.kind].color,tint=rcolor(item.color).map((v,i)=>Math.min(1.8,v/(rcolor(base)[i]||1)));
 const transform=p=>[anchor[0]+p[0]*c-p[2]*s,p[1],anchor[2]+(p[0]*s+p[2]*c)*140/(bounds.maxY-bounds.minY)];
 const quad=(p,tile=2,color=tint)=>faces.push({points:p.map(transform),tile,color,id:item.id});
 const box=(x,y,z,bw,bh,bd,tile=2,color=tint)=>{const A=[x,y,z],B=[x+bw,y,z],C=[x+bw,y,z+bd],D=[x,y,z+bd],E=[x,y+bh,z],F=[x+bw,y+bh,z],G=[x+bw,y+bh,z+bd],H=[x,y+bh,z+bd];quad([A,B,F,E],tile,color);quad([B,C,G,F],tile,color);quad([C,D,H,G],tile,color);quad([D,A,E,H],tile,color);quad([E,F,G,H],tile,color);};
 const neutral=[1,1,1],legs=height=>{for(const x of [-w*.44,w*.33])for(const z of [-d*.4,d*.29])box(x,0,z,w*.1,height,d*.11,2);};
 if(item.kind==='rug'){quad([[-w/2,.018,-d/2],[-w/2,.018,d/2],[w/2,.018,d/2],[w/2,.018,-d/2]],8);}
 else if(item.kind==='bed'||item.kind==='large_bed'){
  legs(h*.65);box(-w/2,h*.25,-d/2,w,h*.3,d,2);box(-w*.48,h*.55,-d*.48,w*.96,h*.42,d*.96,3,neutral);box(-w*.48,h*.97,-d*.03,w*.96,.045,d*.5,5);box(-w*.4,h*.99,-d*.4,w*.8,h*.15,d*.23,6,neutral);box(-w/2,0,-d/2,w,h*1.8,d*.09,0);for(const x of [-w*.5,w*.42])box(x,0,d*.42,w*.08,h*1.1,d*.08,0);
 }else if(['table','bench','chair'].includes(item.kind)){
  const seat=item.kind==='table'?h*.88:h*.5;legs(seat);box(-w/2,seat,-d/2,w,h*.13,d,0);
  if(item.kind==='table'){box(-w*.12,seat+h*.14,-d/2,w*.24,.015,d,15,neutral);box(w*.17,seat+h*.14,-d*.1,w*.17,.15,d*.22,11,neutral);box(w*.12,seat+h*.3,-d*.16,w*.27,.18,d*.3,10,neutral);}
  else{box(-w*.5,seat,-d*.48,w,h*.65,d*.08,0);box(-w*.44,seat+h*.14,-d*.35,w*.88,.04,d*.75,4,neutral);}
 }else if(item.kind==='shelf'){
  box(-w/2,0,-d/2,w,.07,d,0);box(-w/2,0,-d/2,w,h,d*.1,2);for(const x of [-w/2,w*.44])box(x,0,-d/2,w*.06,h,d,0);for(const y of [.32,.65,1])box(-w/2,h*y,-d/2,w,.07,d,0);for(let n=0;n<4;n++)box(-w*.35+n*w*.19,.1,-d*.15,w*.13,h*.2,d*.46,n%2?14:3,neutral);
 }else if(item.kind==='planter'){
  box(-w*.35,0,-d*.35,w*.7,h*.7,d*.7,11);box(-w*.4,h*.65,-d*.4,w*.8,h*.12,d*.8,11);for(const x of [-.18,0,.2]){box(x*w-.03,h*.7,-.02,.06,h*.8,.05,2,neutral);box(x*w-w*.18,h*(1.1+Math.abs(x)),-d*.18,w*.4,h*.25,d*.38,10,neutral);}
 }
 return faces;
}

export function roomIllustrationLayout(item,bounds,yaw,aspect,baseAspect=aspect){
 const center=roomCoordinates(item,bounds),size=item._width?{w:item._width,d:0,h:item._height}:furnitureSize(item),a=item.rotation*Math.PI/180,c=Math.cos(a),s=Math.sin(a),right=[Math.cos(yaw),0,-Math.sin(yaw)],toward=[Math.sin(yaw),0,Math.cos(yaw)],zs=14/(bounds.maxY-bounds.minY),corners=[[-size.w/2,-size.d/2],[size.w/2,-size.d/2],[size.w/2,size.d/2],[-size.w/2,size.d/2]].map(([x,z])=>[(x*c-z*s)*.1,0,(x*s+z*c)*zs]),front=Math.max(...corners.map(p=>rdot(p,toward))),base=(item._width||FURNITURE_CATALOG[item.kind].w)*.1*item.scale/baseAspect,width=base*aspect*item.stretchX,height=base*(.4*item.stretchX+.6*item.stretchY),foot=center.map((v,i)=>v+toward[i]*front);
 const point=(x,y)=>[foot[0]+right[0]*x,y,foot[2]+right[2]*x];
 return {points:[point(-width/2,0),point(width/2,0),point(width/2,height),point(-width/2,height)],foot,width,height,corners:corners.map(p=>p.map((v,i)=>v+center[i]))};
}

// The room is painted with the same CG, and furniture uses the same directional
// illustrations as gameplay. 3D coordinates/rays/depth remain live underneath.
export function createRoom3D({canvas,geometry,paintedRoom,texture='',onContextLost=()=>{}}){
 const gl=canvas.getContext('webgl',{alpha:false,antialias:false,preserveDrawingBuffer:true});if(!gl)return null;
 let disposed=false,frame=0,pending=false,items=[],selected=null,grid=true,step=4,invalid=false,yaw=0,pitch=ROOM_CAMERA_DEFAULT.pitch,distance=ROOM_CAMERA_DEFAULT.distance,camera,faces=[];
 const textures=new Map(),request=()=>{if(!pending&&!disposed){pending=true;frame=requestAnimationFrame(draw);}};
 const shader=(type,source)=>{const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw new Error('Room shader failed');return s;};
 const vs=shader(gl.VERTEX_SHADER,'attribute vec3 p;attribute vec3 uvw;attribute vec4 color;uniform mat4 matrix;varying vec3 vuv;varying vec4 vc;void main(){gl_Position=matrix*vec4(p,1.);vuv=uvw;vc=color;}'),fs=shader(gl.FRAGMENT_SHADER,'precision highp float;uniform sampler2D atlas;varying vec3 vuv;varying vec4 vc;void main(){vec2 uv=vuv.xy/vuv.z;if(uv.x<0.||uv.x>1.||uv.y<0.||uv.y>1.)discard;vec4 t=texture2D(atlas,uv);if(t.a<.08)discard;gl_FragColor=t*vc;}'),program=gl.createProgram();gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw new Error('Room program failed');gl.useProgram(program);
 const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);for(const [name,n,offset]of [['p',3,0],['uvw',3,3],['color',4,6]]){const loc=gl.getAttribLocation(program,name);gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,n,gl.FLOAT,false,40,offset*4);}
 function upload(source,key){if(textures.has(key))return textures.get(key);const tex=gl.createTexture(),entry={texture:tex,image:null,ready:false,masks:new Map()};textures.set(key,entry);gl.bindTexture(gl.TEXTURE_2D,tex);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([255,255,255,255]));
  const finish=image=>{if(disposed)return;entry.image=image;entry.ready=true;gl.bindTexture(gl.TEXTURE_2D,tex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);request();};
  if(typeof source==='string'){const image=new Image();entry.loading=image;image.onload=()=>finish(image);image.src=source;}else finish(source);return entry;
 }
 const white=document.createElement('canvas');white.width=white.height=1;white.getContext('2d').fillStyle='#fff';white.getContext('2d').fillRect(0,0,1,1);const plain=upload(white,'plain');
 const shadow=document.createElement('canvas');shadow.width=shadow.height=64;const sc=shadow.getContext('2d'),g=sc.createRadialGradient(32,32,4,32,32,31);g.addColorStop(0,'#2d1a1290');g.addColorStop(1,'#2d1a1200');sc.fillStyle=g;sc.fillRect(0,0,64,64);const shadowTexture=upload(shadow,'shadow');
 const room=paintedRoom?.image?upload(paintedRoom.image,'room'):null;
 const fullUV=[[0,1,1],[1,1,1],[1,0,1],[0,0,1]],quad=(points,entry=plain,uv=fullUV,color=[1,1,1,1],options={})=>faces.push({points,entry,uv,color,...options});
 function painted(points,reference,cover){if(!room)return;const m=reference.matrix,uv=points.map(p=>{const ndc=rtransform(m,p),q=m[3]*p[0]+m[7]*p[1]+m[11]*p[2]+m[15],u=((ndc[0]+1)*reference.width/2-cover.x)/cover.w,v=((1-ndc[1])*reference.height/2-cover.y)/cover.h;return [u*q,v*q,q];});quad(points,room,uv);}
 function sprite(item,fixed=false){
  const relative=((item.rotation||0)+yaw*180/Math.PI+360)%360,art=getObjectArt(item.kind,relative),base=getObjectArt(item.kind,0);if(!art||!base)return;const entry=upload(art.url,art.url),[x,y,w,h]=art.rect,aspect=w/h,baseAspect=base.rect[2]/base.rect[3],layout=roomIllustrationLayout(item,geometry.bounds,yaw,aspect,baseAspect),e=.5,uv=[[x+e,y+h-e],[x+w-e,y+h-e],[x+w-e,y+e],[x+e,y+e]].map(([u,v])=>[u/art.width,v/art.height,1]);
  const source=FURNITURE_CATALOG[item.kind]?.color||item.color,color=fixed?[1,1,1,1]:rcolor(item.color).map((n,i)=>Math.min(2,n/(rcolor(source)[i]||1))).concat(1);
  quad(layout.points,entry,uv,color,{id:fixed?null:item.id,occludes:true,alphaRect:art.rect,view:art.view??0,kind:item.kind});
 }
 function rebuild(){
  faces=[];const b=geometry.bounds,W=(b.maxX-b.minX)*.05,D=7,H=8.1,reference=roomCamera(camera.width,camera.height),iw=room?.image?.naturalWidth||paintedRoom?.width||512,ih=room?.image?.naturalHeight||paintedRoom?.height||768,scale=Math.max(camera.width/iw,camera.height/ih),cover={w:iw*scale,h:ih*scale,x:(camera.width-iw*scale)/2,y:(camera.height-ih*scale)/2};
  const fade=Math.max(0,1-Math.abs(yaw)*2-Math.abs(pitch-ROOM_CAMERA_DEFAULT.pitch)*2-Math.abs(distance-ROOM_CAMERA_DEFAULT.distance)*.18);
  if(room?.ready&&fade>0){quad([[-1,-1,.999],[1,-1,.999],[1,1,.999],[-1,1,.999]],room,[[(-cover.x)/cover.w,(camera.height-cover.y)/cover.h,1],[(camera.width-cover.x)/cover.w,(camera.height-cover.y)/cover.h,1],[(camera.width-cover.x)/cover.w,-cover.y/cover.h,1],[-cover.x/cover.w,-cover.y/cover.h,1]],[1,1,1,fade],{screen:true});}
  painted([[-W,0,D],[W,0,D],[W,0,-D],[-W,0,-D]],reference,cover);
  if(camera.eye[2]>-1)painted([[-W,0,-D],[W,0,-D],[W,H,-D],[-W,H,-D]],reference,cover);
  if(camera.eye[0]>-2)painted([[-W,0,D],[-W,0,-D],[-W,H,-D],[-W,H,D]],reference,cover);
  if(camera.eye[0]<2)painted([[W,0,-D],[W,0,D],[W,H,D],[W,H,-D]],reference,cover);
  const active=items.filter(i=>!i.stored&&i.scene==='house');
  for(const item of active){const shape=roomIllustrationLayout(item,b,yaw,1),p=shape.corners.map(v=>[v[0],.012,v[2]]);quad(p,shadowTexture,fullUV,[1,1,1,.45]);}
  for(const item of active.filter(i=>i.kind==='rug')){const art=getObjectArt('rug',0);if(art){const [x,y,w,h]=art.rect,uv=[[x,y+h],[x+w,y+h],[x+w,y],[x,y]].map(([u,v])=>[u/art.width,v/art.height,1]),p=roomIllustrationLayout(item,b,yaw,1).corners.map(v=>[v[0],.018,v[2]]);quad(p,upload(art.url,art.url),uv,[1,1,1,1],{id:item.id,alphaRect:art.rect,occludes:true,kind:'rug'});}}
  // These positions and widths are shared with the gameplay scene.
  for(const [kind,x,y,w,h]of [['wardrobe',78,40,16,18],['kitchen',78,62,22,18]])sprite({kind,id:'fixed-'+kind,x,y,scale:1,stretchX:1,stretchY:1,rotation:0,color:'#ffffff',_width:w,_height:h},true);
  for(const item of active.filter(i=>i.kind!=='rug'))sprite(item);
  const chosen=active.find(i=>i.id===selected);if(chosen){const p=roomIllustrationLayout(chosen,b,yaw,1).corners.map(v=>[v[0],.04,v[2]]),col=invalid?[1,.4,.3,.95]:[1,.86,.53,.95];for(let n=0;n<4;n++){const a=p[n],c=p[(n+1)%4],d=runit(rsub(c,a)),side=[-d[2]*.018,0,d[0]*.018];quad([a.map((v,i)=>v+side[i]),c.map((v,i)=>v+side[i]),c.map((v,i)=>v-side[i]),a.map((v,i)=>v-side[i])],plain,fullUV,col);}}
 }
 function drawFaces(list){for(const face of list){if(!face.entry.ready)continue;const data=[];for(const n of [0,1,2,0,2,3])data.push(...face.points[n],...face.uv[n],...face.color);gl.bindTexture(gl.TEXTURE_2D,face.entry.texture);gl.uniformMatrix4fv(gl.getUniformLocation(program,'matrix'),false,face.screen?new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]):camera.matrix);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.DYNAMIC_DRAW);gl.drawArrays(gl.TRIANGLES,0,6);}}
 function draw(){if(disposed)return;pending=false;const width=canvas.clientWidth||390,height=canvas.clientHeight||400,dpr=Math.min(devicePixelRatio||1,2);canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);gl.viewport(0,0,canvas.width,canvas.height);camera=roomCamera(width,height,{yaw,pitch,distance});rebuild();gl.clearColor(.07,.12,.095,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);drawFaces(faces);
  if(grid){const b=geometry.bounds,lines=[];for(let x=Math.ceil(b.minX/step)*step;x<=b.maxX;x+=step)for(const y of [b.minY,b.maxY])lines.push(roomCoordinates({x,y},b));for(let y=Math.ceil(b.minY/step)*step;y<=b.maxY;y+=step)for(const x of [b.minX,b.maxX])lines.push(roomCoordinates({x,y},b));const values=[];for(const p of lines)values.push(p[0],.025,p[2],.5,.5,1,.95,.85,.65,.15);gl.bindTexture(gl.TEXTURE_2D,plain.texture);gl.uniformMatrix4fv(gl.getUniformLocation(program,'matrix'),false,camera.matrix);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(values),gl.DYNAMIC_DRAW);gl.drawArrays(gl.LINES,0,lines.length);}
  canvas.dataset.renderer='webgl';canvas.dataset.artStyle='shared-2d';canvas.dataset.materials=room?.ready?'pixel-atlas':'loading';canvas.dataset.meshFaces=String(faces.length);canvas.dataset.cameraYaw=yaw.toFixed(3);canvas.dataset.cameraDistance=distance.toFixed(2);canvas.dataset.illustratedObjects=String(faces.filter(f=>f.kind).length);
 }
 function alphaHit(face,point){if(!face.alphaRect)return true;const [a,b,,d]=face.points,uAxis=rsub(b,a),vAxis=rsub(d,a),delta=rsub(point,a),u=rdot(delta,uAxis)/rdot(uAxis,uAxis),v=rdot(delta,vAxis)/rdot(vAxis,vAxis),[x,y,w,h]=face.alphaRect,key=face.alphaRect.join(':');let mask=face.entry.masks.get(key);if(!mask){const c=document.createElement('canvas');c.width=Math.ceil(w);c.height=Math.ceil(h);const ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(face.entry.image,x,y,w,h,0,0,c.width,c.height);const rgba=ctx.getImageData(0,0,c.width,c.height).data;mask={width:c.width,height:c.height,data:Uint8Array.from({length:c.width*c.height},(_,i)=>rgba[i*4+3])};face.entry.masks.set(key,mask);}const px=Math.max(0,Math.min(mask.width-1,Math.floor(u*mask.width))),py=Math.max(0,Math.min(mask.height-1,Math.floor((1-v)*mask.height)));return mask.data[py*mask.width+px]>32;}
 const lost=event=>{event.preventDefault();onContextLost();};canvas.addEventListener('webglcontextlost',lost);request();
 return {update(next){items=next.items;selected=next.selected;grid=next.grid;step=next.step;invalid=next.invalid;request();},resize:request,
  ground(clientX,clientY){if(!camera)return null;const r=canvas.getBoundingClientRect(),p=roomGround(camera,clientX-r.left,clientY-r.top);return p?roomWorldCoordinates(p,geometry.bounds):null;},
  pick(clientX,clientY){if(!camera)return null;const r=canvas.getBoundingClientRect(),ray=roomRay(camera,clientX-r.left,clientY-r.top);let id=null,nearest=Infinity;for(const face of faces){if(!face.occludes||!face.entry.ready)continue;const t=Math.min(rayTriangle(ray,face.points[0],face.points[1],face.points[2]),rayTriangle(ray,face.points[0],face.points[2],face.points[3]));if(t<nearest&&alphaHit(face,ray.origin.map((v,i)=>v+ray.direction[i]*t))){id=face.id;nearest=t;}}return id;},
  project(point,height=0){return camera?roomProject(camera,[...roomCoordinates(point,geometry.bounds)].map((v,i)=>i===1?height:v)):null;},
  orbit(dx,dy){yaw-=dx*.007;pitch=Math.max(.35,Math.min(1.3,pitch+dy*.004));request();},zoom(factor){distance=Math.max(10,Math.min(30,distance*factor));request();},reset(){yaw=0;pitch=ROOM_CAMERA_DEFAULT.pitch;distance=ROOM_CAMERA_DEFAULT.distance;request();},
  destroy(){disposed=true;cancelAnimationFrame(frame);canvas.removeEventListener('webglcontextlost',lost);for(const t of textures.values()){if(t.loading)t.loading.onload=null;t.masks.clear();gl.deleteTexture(t.texture);}gl.deleteBuffer(buffer);gl.deleteProgram(program);gl.deleteShader(vs);gl.deleteShader(fs);gl.getExtension('WEBGL_lose_context')?.loseContext();}
 };
}
