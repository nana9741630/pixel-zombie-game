import {CAMPER_STARTERS,FURNITURE_CATALOG} from '../content/furniture.js';

// Keep original furniture pixels intact. Warm, low-opacity contact shadows
// sit underneath the object without tracing or darkening its silhouette.
export const COMPOSED_OBJECT_IDS=['bed','plants','kitchen','chair','basket'];
export function validateComposedObjects(atlas,room){
 if(!atlas)return;if(!room||atlas.version!==1||typeof atlas.sourceHash!=='string'||!Array.isArray(atlas.layers)||atlas.layers.length!==5)throw new Error('房車物件分層格式不正確。');
 if(atlas.layers.some(l=>!COMPOSED_OBJECT_IDS.includes(l.id))||atlas.foregrounds!==undefined&&(!Array.isArray(atlas.foregrounds)||atlas.foregrounds.length>1||atlas.foregrounds.some(l=>l.id!=='solar')))throw new Error('房車前景遮罩不正確。');
 const ids=new Set();for(const layer of [...atlas.layers,...(atlas.foregrounds||[])]){const f=layer.frame;if(!COMPOSED_OBJECT_IDS.includes(layer.id)&&layer.id!=='solar'||ids.has(layer.id)||!Array.isArray(f)||f.length!==4||!f.every(Number.isInteger)||f[0]<0||f[1]<0||f[2]<1||f[3]<1||f[0]+f[2]>room.width||f[1]+f[3]>room.height||!Array.isArray(layer.rows)||layer.rows.length!==f[3])throw new Error('房車物件切圖或錨點超出範圍。');if(layer.asset!==undefined&&layer.asset!==`/assets/rv/interactive-objects/${layer.id}.png`||layer.image!==undefined&&!/^data:image\/png;base64,[A-Za-z0-9+/]+={0,2}$/.test(layer.image))throw new Error('房車物件圖片來源不正確。');ids.add(layer.id);for(const row of layer.rows){if(!Array.isArray(row)||row.length%2||row.length>f[2]*2)throw new Error('物件透明遮罩格式不正確。');let end=0;for(let i=0;i<row.length;i+=2){const x=row[i],length=row[i+1];if(!Number.isInteger(x)||!Number.isInteger(length)||x<end||length<1||x+length>f[2])throw new Error('物件透明遮罩超出切圖。');end=x+length;}}}
}
export function objectMaskPixels(layer){const [,,width,height]=layer.frame,mask=new Uint8Array(width*height);layer.rows.forEach((row,y)=>{for(let i=0;i<row.length;i+=2)mask.fill(1,y*width+row[i],y*width+row[i]+row[i+1]);});return mask;}
export function naturalObjectPixels(rgba,width,height,mask){const pixels=new Uint8ClampedArray(rgba);for(let i=0;i<mask.length;i++)if(!mask[i])pixels[i*4+3]=0;return pixels;}
export const COMPOSED_CONTACT_SHADOWS={bed:[.65,.624,.22,.020],plants:[.16,.644,.15,.012],kitchen:[.12,.826,.15,.019],chair:[.86,.783,.14,.021],basket:[.91,.903,.12,.018]};
const LEGACY_CONTACT_SHADOWS={bed:[.65,.601,.22,.020],plants:[.16,.626,.15,.012],kitchen:[.12,.810,.15,.019],chair:[.86,.752,.14,.021],basket:[.91,.865,.12,.018]};
export const COMPOSED_BASE_COLORS={bed:CAMPER_STARTERS.find(i=>i.kind==='bed').color,chair:CAMPER_STARTERS.find(i=>i.kind==='bench').color,kitchen:FURNITURE_CATALOG.kitchen.color};

export function tintComposedPixels(rgba,color,base){
 const out=new Uint8ClampedArray(rgba);
 if(!/^#[0-9a-f]{6}$/i.test(color||'')||!/^#[0-9a-f]{6}$/i.test(base||''))return out;
 const ratios=[1,3,5].map(i=>parseInt(color.slice(i,i+2),16)/(parseInt(base.slice(i,i+2),16)||1));
 for(let i=0;i<out.length;i+=4)if(out[i+3])for(let k=0;k<3;k++)out[i+k]=Math.round(out[i+k]*ratios[k]);
 return out;
}

// Scene and foreground share these same recolored cutouts; originals stay untouched.
export function colorComposedFurniture(layers,decor,bindings,cache=new Map()){
 const result={...layers};
 for(const binding of bindings){
  const layer=layers[binding.sceneId],item=decor.find(i=>i.id===binding.itemId&&!i.stored),color=item?.color;
  if(!layer?.baseColor||!/^#[0-9a-f]{6}$/i.test(color||'')||color.toLowerCase()===layer.baseColor.toLowerCase())continue;
  const key=binding.sceneId+':'+color.toLowerCase();
  if(!cache.has(key)){
   const canvas=document.createElement('canvas');canvas.width=layer.canvas.width;canvas.height=layer.canvas.height;
   const ctx=canvas.getContext('2d');ctx.drawImage(layer.canvas,0,0);
   const pixels=ctx.getImageData(0,0,canvas.width,canvas.height);pixels.data.set(tintComposedPixels(pixels.data,color,layer.baseColor));ctx.putImageData(pixels,0,0);
   cache.set(key,{...layer,canvas,url:canvas.toDataURL('image/png'),color});
   if(cache.size>24)cache.delete(cache.keys().next().value);
  }
  result[binding.sceneId]=cache.get(key);
 }
 return result;
}
export function createComposedObjectLayers(image,atlas,art={}){
 const result={};if(!atlas)return result;for(const layer of [...atlas.layers,...(atlas.foregrounds||[])]){const [x,y,width,height]=layer.frame,canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;const ctx=canvas.getContext('2d',{willReadFrequently:true});ctx.imageSmoothingEnabled=false;ctx.drawImage(image,x,y,width,height,0,0,width,height);const pixels=ctx.getImageData(0,0,width,height);pixels.data.set(naturalObjectPixels(pixels.data,width,height,objectMaskPixels(layer)));ctx.putImageData(pixels,0,0);const authored=art[layer.id];if(authored?.naturalWidth===width&&authored?.naturalHeight===height){ctx.clearRect(0,0,width,height);ctx.drawImage(authored,0,0);}result[layer.id]={canvas,url:canvas.toDataURL('image/png'),frame:layer.frame,size:[image.naturalWidth,image.naturalHeight],baseColor:COMPOSED_BASE_COLORS[layer.id]};}return result;
}
export function drawComposedObjectLayers(ctx,box,room,layers){
 for(const [id,layer]of Object.entries(layers)){const contact=room.bedLayout?.kind==='chibi-single-v3'&&id==='bed'?[.62,.603,.17,.018]:(room.style==='cozy-chibi-pixel-v1'?COMPOSED_CONTACT_SHADOWS:LEGACY_CONTACT_SHADOWS)[id];if(contact){const [u,v,rx,ry]=contact;ctx.save();ctx.translate(box.x+u*box.width,box.y+v*box.height);ctx.scale(rx*box.width,ry*box.height);const shade=ctx.createRadialGradient(0,0,0,0,0,1);shade.addColorStop(0,'rgba(160,119,77,.22)');shade.addColorStop(.5,'rgba(173,133,88,.10)');shade.addColorStop(1,'rgba(173,133,88,0)');ctx.fillStyle=shade;ctx.fillRect(-1,-1,2,2);ctx.restore();}const [x,y,w,h]=layer.frame;ctx.drawImage(layer.canvas,box.x+x/room.width*box.width,box.y+y/room.height*box.height,w/room.width*box.width,h/room.height*box.height);}
}
