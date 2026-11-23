import {furnitureSize,FURNITURE_CATALOG} from './furniture.js';

const rsub=(a,b)=>a.map((v,i)=>v-b[i]),rdot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),rcross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],runit=a=>{const n=Math.hypot(...a)||1;return a.map(v=>v/n);};
function rmul(a,b){const c=new Float32Array(16);for(let col=0;col<4;col++)for(let row=0;row<4;row++)for(let k=0;k<4;k++)c[col*4+row]+=a[k*4+row]*b[col*4+k];return c;}
export function roomInverse(m){const rows=Array.from({length:4},(_,r)=>Array.from({length:8},(_,c)=>c<4?m[c*4+r]:Number(c-4===r)));for(let i=0;i<4;i++){let p=i;for(let r=i+1;r<4;r++)if(Math.abs(rows[r][i])>Math.abs(rows[p][i]))p=r;if(Math.abs(rows[p][i])<1e-10)throw new Error('Invalid room camera');[rows[i],rows[p]]=[rows[p],rows[i]];const d=rows[i][i];rows[i]=rows[i].map(v=>v/d);for(let r=0;r<4;r++)if(r!==i){const n=rows[r][i];rows[r]=rows[r].map((v,c)=>v-n*rows[i][c]);}}return Array.from({length:16},(_,i)=>rows[i%4][4+Math.floor(i/4)]);}
const rtransform=(m,p)=>{const v=[...p,1],o=Array.from({length:4},(_,r)=>v.reduce((s,x,c)=>s+m[c*4+r]*x,0));return o.slice(0,3).map(x=>x/o[3]);};
export function roomCamera(width,height,{yaw=0,pitch=.77,distance=17}={}){
 const eye=[Math.sin(yaw)*distance*Math.cos(pitch),.7+Math.sin(pitch)*distance,Math.cos(yaw)*distance*Math.cos(pitch)],target=[0,.7,0],z=runit(rsub(eye,target)),x=runit(rcross([0,1,0],z)),y=rcross(z,x),view=[x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-rdot(x,eye),-rdot(y,eye),-rdot(z,eye),1],f=1/Math.tan(Math.PI/7.5),near=.1,far=100,projection=[f/(width/height),0,0,0,0,f,0,0,0,0,(far+near)/(near-far),-1,0,0,2*far*near/(near-far),0],matrix=rmul(projection,view);
 return {eye,matrix,inverse:roomInverse(matrix),width,height};
}
export function roomProject(camera,point){const p=rtransform(camera.matrix,point);return {x:(p[0]+1)*camera.width/2,y:(1-p[1])*camera.height/2,depth:p[2]};}
export function roomRay(camera,x,y){const p=[x/camera.width*2-1,1-y/camera.height*2],origin=rtransform(camera.inverse,[...p,-1]),far=rtransform(camera.inverse,[...p,1]);return {origin,direction:runit(rsub(far,origin))};}
export function roomGround(camera,x,y){const ray=roomRay(camera,x,y);if(Math.abs(ray.direction[1])<1e-7)return null;const t=-ray.origin[1]/ray.direction[1];return t>=0?ray.origin.map((v,i)=>v+ray.direction[i]*t):null;}
export function roomCoordinates(point,bounds){return [(point.x-(bounds.minX+bounds.maxX)/2)*.1,0,(point.y-(bounds.minY+bounds.maxY)/2)*.1];}
export function roomWorldCoordinates(point,bounds){return {x:point[0]*10+(bounds.minX+bounds.maxX)/2,y:point[2]*10+(bounds.minY+bounds.maxY)/2};}
function rayTriangle(ray,a,b,c){const e1=rsub(b,a),e2=rsub(c,a),h=rcross(ray.direction,e2),det=rdot(e1,h);if(Math.abs(det)<1e-8)return Infinity;const f=1/det,s=rsub(ray.origin,a),u=f*rdot(s,h);if(u<0||u>1)return Infinity;const q=rcross(s,e1),v=f*rdot(ray.direction,q);if(v<0||u+v>1)return Infinity;const t=f*rdot(e2,q);return t>.001?t:Infinity;}
const rcolor=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255);

// Each face is actual geometry with its own UVs; yaw never rotates a flat sprite.
export function roomFurnitureMesh(item,bounds){
 const faces=[],anchor=roomCoordinates(item,bounds),size=furnitureSize(item),w=size.w*.1,d=size.d*.1,h=Math.max(.025,size.h*.1),a=item.rotation*Math.PI/180,c=Math.cos(a),s=Math.sin(a),base=FURNITURE_CATALOG[item.kind].color,tint=rcolor(item.color).map((v,i)=>Math.min(1.8,v/(rcolor(base)[i]||1)));
 const transform=p=>[anchor[0]+p[0]*c-p[2]*s,p[1],anchor[2]+p[0]*s+p[2]*c];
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

export function createRoom3D({canvas,geometry,texture='',onContextLost=()=>{}}){
 const gl=canvas.getContext('webgl',{alpha:false,antialias:false,preserveDrawingBuffer:true});if(!gl)return null;
 const shader=(type,source)=>{const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw new Error('Room shader failed');return s;};
 const vs=shader(gl.VERTEX_SHADER,'attribute vec3 p;attribute vec2 uv;attribute vec4 color;attribute float shade;uniform mat4 matrix;varying vec2 vuv;varying vec4 vc;void main(){gl_Position=matrix*vec4(p,1.);vuv=uv;vc=vec4(color.rgb*shade,color.a);}'),fs=shader(gl.FRAGMENT_SHADER,'precision mediump float;uniform sampler2D atlas;varying vec2 vuv;varying vec4 vc;void main(){vec4 t=texture2D(atlas,vuv);gl_FragColor=t*vc;}'),program=gl.createProgram();gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw new Error('Room program failed');gl.useProgram(program);
 const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);for(const [name,n,offset]of [['p',3,0],['uv',2,3],['color',4,5],['shade',1,9]]){const loc=gl.getAttribLocation(program,name);gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,n,gl.FLOAT,false,40,offset*4);}
 const atlas=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,atlas);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
 const fallback=document.createElement('canvas');fallback.width=fallback.height=64;const fc=fallback.getContext('2d');for(let n=0;n<16;n++){fc.fillStyle=['#ad6d35','#9d622d','#614431','#e0ce9e','#71804b','#7c8052','#ead7ac','#935d32','#8a9155','#72814b','#6b824a','#a66d48','#a5b087','#50483b','#798154','#dac395'][n];fc.fillRect(n%4*16,Math.floor(n/4)*16,16,16);}gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,fallback);
 let disposed=false,image,frame=0,items=[],selected=null,grid=true,step=4,invalid=false,camera,faces=[],yaw=0,pitch=.77,distance=17,pending=false;
 const request=()=>{if(!pending&&!disposed){pending=true;frame=requestAnimationFrame(draw);}};
 if(texture){image=new Image();image.onload=()=>{if(disposed)return;gl.bindTexture(gl.TEXTURE_2D,atlas);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);canvas.dataset.materials='pixel-atlas';request();};image.src=texture;}
 function quad(points,tile=2,color=[1,1,1],id=null){faces.push({points,tile,color,id});}
 function staticBox(x,y,z,w,h,d,tile=0){const A=[x,y,z],B=[x+w,y,z],C=[x+w,y,z+d],D=[x,y,z+d],E=[x,y+h,z],F=[x+w,y+h,z],G=[x+w,y+h,z+d],H=[x,y+h,z+d];for(const p of [[A,B,F,E],[B,C,G,F],[C,D,H,G],[D,A,E,H],[E,F,G,H]])quad(p,tile);}
 function rebuild(){
  faces=[];const b=geometry.bounds,W=(b.maxX-b.minX)*.05,D=(b.maxY-b.minY)*.05,H=3.1;
  for(let x=-W;x<W;x+=1.1)for(let z=-D;z<D;z+=1.8)quad([[x,0,z],[x,0,Math.min(D,z+1.8)],[Math.min(W,x+1.1),0,Math.min(D,z+1.8)],[Math.min(W,x+1.1),0,z]],0);
  if(camera.eye[2]>-1){quad([[-W,0,-D],[W,0,-D],[W,H,-D],[-W,H,-D]],1);quad([[-W*.63,1.05,-D+.01],[W*.63,1.05,-D+.01],[W*.63,2.65,-D+.01],[-W*.63,2.65,-D+.01]],12);for(const x of [-W*.65,-.035,W*.63])staticBox(x,1,-D+.025,.07,1.75,.1,2);for(const y of [1,2.68])staticBox(-W*.65,y,-D+.025,W*1.3,.07,.12,2);for(const x of [-W*.77,W*.65])quad([[x,.95,-D+.15],[x+.5,.95,-D+.15],[x+.5,2.8,-D+.15],[x,2.8,-D+.15]],15);staticBox(-W,H-.12,-D+.04,W*2,.12,.16,2);}
  if(camera.eye[0]>-2)quad([[-W,0,D],[-W,0,-D],[-W,H,-D],[-W,H,D]],1);
  if(camera.eye[0]<2)quad([[W,0,-D],[W,0,D],[W,H,D],[W,H,-D]],1);
  // Fixed wardrobe and galley use the same ground coordinates as collision zones.
  for(const [i,ob]of (geometry.obstacles||[]).entries()){const p=roomCoordinates({x:ob.x,y:ob.y},b),w=ob.w*.1,d=ob.h*.1,h=i?1.02:1.85;staticBox(p[0],0,p[2],w,h,d,14);quad([[p[0],.05,p[2]+d+.003],[p[0]+w,.05,p[2]+d+.003],[p[0]+w,h-.04,p[2]+d+.003],[p[0],h-.04,p[2]+d+.003]],9);if(i){staticBox(p[0]-.05,h,p[2]-.02,w+.1,.07,d+.04,2);staticBox(p[0]+w*.45,h+.08,p[2]+d*.2,w*.38,.15,d*.45,13);}}
  for(const item of items.filter(v=>!v.stored&&v.scene==='house'))faces.push(...roomFurnitureMesh(item,b));
  const chosen=items.find(i=>i.id===selected&&!i.stored);if(chosen){const size=furnitureSize(chosen),a=chosen.rotation*Math.PI/180,c=Math.cos(a),s=Math.sin(a),center=roomCoordinates(chosen,b),w=size.w*.05,d=size.d*.05,local=(x,z)=>[center[0]+x*c-z*s,.035,center[2]+x*s+z*c],color=invalid?[1.7,.5,.4]:[1.7,1.55,.8];for(const [x,z,bw,bd]of [[-w,-d,w*2,.025],[-w,d-.025,w*2,.025],[-w,-d,.025,d*2],[w-.025,-d,.025,d*2]])quad([local(x,z),local(x+bw,z),local(x+bw,z+bd),local(x,z+bd)],6,color);}
 }
 function draw(){if(disposed)return;pending=false;const width=canvas.clientWidth||390,height=canvas.clientHeight||400,dpr=Math.min(devicePixelRatio||1,2);canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);gl.viewport(0,0,canvas.width,canvas.height);camera=roomCamera(width,height,{yaw,pitch,distance});rebuild();const data=[];
  const append=(p,uv,color,shade)=>data.push(...p,...uv,...color.slice(0,3),color[3]??1,shade);
  for(const face of faces){const n=runit(rcross(rsub(face.points[1],face.points[0]),rsub(face.points[2],face.points[0]))),shade=.73+.27*Math.abs(rdot(n,runit([-.4,.9,.3]))),x=face.tile%4*.25,y=Math.floor(face.tile/4)*.25,e=.003,uv=[[x+e,y+.25-e],[x+.25-e,y+.25-e],[x+.25-e,y+e],[x+e,y+e]];for(const i of [0,1,2,0,2,3])append(face.points[i],uv[i],face.color,shade);}
  gl.clearColor(.075,.13,.105,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.uniformMatrix4fv(gl.getUniformLocation(program,'matrix'),false,camera.matrix);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.DYNAMIC_DRAW);gl.drawArrays(gl.TRIANGLES,0,data.length/10);
  if(grid){const lines=[],b=geometry.bounds;for(let x=Math.ceil(b.minX/step)*step;x<=b.maxX;x+=step)for(const y of [b.minY,b.maxY])lines.push(roomCoordinates({x,y},b));for(let y=Math.ceil(b.minY/step)*step;y<=b.maxY;y+=step)for(const x of [b.minX,b.maxX])lines.push(roomCoordinates({x,y},b));const values=[];for(const p of lines)values.push(p[0],.012,p[2],.625,.375,1,1,1,.3,1);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(values),gl.DYNAMIC_DRAW);gl.drawArrays(gl.LINES,0,lines.length);}
  canvas.dataset.renderer='webgl';canvas.dataset.meshFaces=String(faces.length);canvas.dataset.cameraYaw=yaw.toFixed(3);canvas.dataset.cameraDistance=distance.toFixed(2);
 }
 const lost=event=>{event.preventDefault();onContextLost();};canvas.addEventListener('webglcontextlost',lost);
 request();
 return {update(next){items=next.items;selected=next.selected;grid=next.grid;step=next.step;invalid=next.invalid;request();},resize:request,
  ground(clientX,clientY){if(!camera)return null;const r=canvas.getBoundingClientRect(),p=roomGround(camera,clientX-r.left,clientY-r.top);return p?roomWorldCoordinates(p,geometry.bounds):null;},
  pick(clientX,clientY){if(!camera)return null;const r=canvas.getBoundingClientRect(),ray=roomRay(camera,clientX-r.left,clientY-r.top);let id=null,nearest=Infinity;for(const face of faces){if(!face.id)continue;const t=Math.min(rayTriangle(ray,face.points[0],face.points[1],face.points[2]),rayTriangle(ray,face.points[0],face.points[2],face.points[3]));if(t<nearest){id=face.id;nearest=t;}}return id;},
  project(point,height=0){return camera?roomProject(camera,[...roomCoordinates(point,geometry.bounds)].map((v,i)=>i===1?height:v)):null;},
  orbit(dx,dy){yaw-=dx*.009;pitch=Math.max(.28,Math.min(1.35,pitch+dy*.006));request();},zoom(factor){distance=Math.max(9,Math.min(27,distance*factor));request();},reset(){yaw=0;pitch=.77;distance=17;request();},
  destroy(){disposed=true;cancelAnimationFrame(frame);canvas.removeEventListener('webglcontextlost',lost);if(image)image.onload=null;gl.deleteBuffer(buffer);gl.deleteTexture(atlas);gl.deleteProgram(program);gl.deleteShader(vs);gl.deleteShader(fs);gl.getExtension('WEBGL_lose_context')?.loseContext();}
 };
}
