// Alpha comes from the extracted furniture, while every RGB pixel comes from
// the original room. Thickening inward preserves both alignment and palette.
export const COMPOSED_OBJECT_IDS=['bed','plants','kitchen','chair','basket'];
export function validateComposedObjects(atlas,room){
 if(!atlas)return;if(!room||atlas.version!==1||typeof atlas.sourceHash!=='string'||!Array.isArray(atlas.layers)||atlas.layers.length!==5)throw new Error('房車物件分層格式不正確。');
 const ids=new Set();for(const layer of atlas.layers){const f=layer.frame;if(!COMPOSED_OBJECT_IDS.includes(layer.id)||ids.has(layer.id)||!Array.isArray(f)||f.length!==4||!f.every(Number.isInteger)||f[0]<0||f[1]<0||f[2]<1||f[3]<1||f[0]+f[2]>room.width||f[1]+f[3]>room.height||!Array.isArray(layer.rows)||layer.rows.length!==f[3])throw new Error('房車物件切圖或錨點超出範圍。');if(layer.asset!==undefined&&layer.asset!==`/assets/rv/interactive-objects/${layer.id}.png`||layer.image!==undefined&&!/^data:image\/png;base64,[A-Za-z0-9+/]+={0,2}$/.test(layer.image))throw new Error('房車物件圖片來源不正確。');ids.add(layer.id);for(const row of layer.rows){if(!Array.isArray(row)||row.length%2||row.length>f[2]*2)throw new Error('物件透明遮罩格式不正確。');let end=0;for(let i=0;i<row.length;i+=2){const x=row[i],length=row[i+1];if(!Number.isInteger(x)||!Number.isInteger(length)||x<end||length<1||x+length>f[2])throw new Error('物件透明遮罩超出切圖。');end=x+length;}}}
}
export function objectMaskPixels(layer){const [,,width,height]=layer.frame,mask=new Uint8Array(width*height);layer.rows.forEach((row,y)=>{for(let i=0;i<row.length;i+=2)mask.fill(1,y*width+row[i],y*width+row[i]+row[i+1]);});return mask;}
export function naturalObjectPixels(rgba,width,height,mask,lineWidth=3){
 const pixels=new Uint8ClampedArray(rgba),distance=new Uint16Array(mask.length),limit=width+height;
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){const i=y*width+x;distance[i]=mask[i]?Math.min(x?distance[i-1]+1:1,y?distance[i-width]+1:1,limit):0;}
 for(let y=height-1;y>=0;y--)for(let x=width-1;x>=0;x--){const i=y*width+x;if(!mask[i]){pixels[i*4+3]=0;continue;}distance[i]=Math.min(distance[i],x<width-1?distance[i+1]+1:1,y<height-1?distance[i+width]+1:1);if(distance[i]<=lineWidth){const tone=.72+(distance[i]-1)/Math.max(1,lineWidth-1)*.12;for(let k=0;k<3;k++)pixels[i*4+k]=Math.round(pixels[i*4+k]*tone);}}
 return pixels;
}
export function createComposedObjectLayers(image,atlas,art={}){
 const result={};if(!atlas)return result;for(const layer of atlas.layers){const [x,y,width,height]=layer.frame,canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;const ctx=canvas.getContext('2d',{willReadFrequently:true});ctx.imageSmoothingEnabled=false;ctx.drawImage(image,x,y,width,height,0,0,width,height);const pixels=ctx.getImageData(0,0,width,height);pixels.data.set(naturalObjectPixels(pixels.data,width,height,objectMaskPixels(layer)));ctx.putImageData(pixels,0,0);const authored=art[layer.id];if(authored?.naturalWidth===width&&authored?.naturalHeight===height){ctx.clearRect(0,0,width,height);ctx.drawImage(authored,0,0);}result[layer.id]={canvas,url:canvas.toDataURL('image/png'),frame:layer.frame,size:[image.naturalWidth,image.naturalHeight]};}return result;
}
export function drawComposedObjectLayers(ctx,box,room,layers){for(const layer of Object.values(layers)){const [x,y,w,h]=layer.frame;ctx.drawImage(layer.canvas,box.x+x/room.width*box.width,box.y+y/room.height*box.height,w/room.width*box.width,h/room.height*box.height);}}
