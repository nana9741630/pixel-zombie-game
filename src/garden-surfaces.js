import {gardenPlantSprites} from './garden-growth.js';

// The new source already contains earth overlapping buried stems and shoulders.
// Keep that contact intact. Only the leaf canopy may extend past a soil polygon;
// its earth pixels are clipped to the actual painted bed. No skew or stretching.
export async function createGardenSurfaces(pack,image){
 const a=pack.gardenGrowth,room=pack.composedRoom;if(!a?.integratedSoil||!room||!image)return null;
 const states=[{day:2,minute:480},{day:2,minute:440},{day:2,minute:180},{day:1,minute:480}].map(plot=>({day:2,survival:{minute:480},plots:Array(4).fill(plot)})),phases=states.map(state=>gardenPlantSprites(state,pack)),planters=a.planters;
 const bounds=planters.map(p=>{const plants=phases.flat().filter(s=>s.plot===p.id),xs=plants.flatMap(s=>[(s.u-s.width*s.anchor[0])*room.width,(s.u+s.width*(1-s.anchor[0]))*room.width]),ys=plants.flatMap(s=>[(s.v-s.height*s.anchor[1])*room.height,(s.v+s.height*(1-s.anchor[1]))*room.height]),x=Math.floor(Math.min(...xs))-1,y=Math.floor(Math.min(...ys))-1;return [x,y,Math.ceil(Math.max(...xs))-x+2,Math.ceil(Math.max(...ys))-y+2];});
 const cellW=Math.max(...bounds.map(b=>b[2])),cellH=Math.max(...bounds.map(b=>b[3])),canvas=document.createElement('canvas');canvas.width=cellW*4;canvas.height=cellH*4;const ctx=canvas.getContext('2d');ctx.imageSmoothingEnabled=false;const frames=[],tiles=new Map();
 function tile(rect,stage){const key=rect.join(',');if(tiles.has(key))return tiles.get(key);const ground=document.createElement('canvas'),canopy=document.createElement('canvas');ground.width=canopy.width=rect[2];ground.height=canopy.height=rect[3];const g=ground.getContext('2d'),c=canopy.getContext('2d');g.imageSmoothingEnabled=false;g.drawImage(image,...rect,0,0,rect[2],rect[3]);const pixels=g.getImageData(0,0,ground.width,ground.height),leaves=c.createImageData(ground.width,ground.height);for(let y=0;y<ground.height;y++)for(let x=0;x<ground.width;x++){const i=(y*ground.width+x)*4,R=pixels.data[i],G=pixels.data[i+1],B=pixels.data[i+2],A=pixels.data[i+3];if(A<180){pixels.data[i+3]=0;continue;}if(stage>0&&y<=ground.height*2/3+2&&G>R*.82&&G>B*1.55&&G>25){leaves.data.set(pixels.data.subarray(i,i+4),i);}else pixels.data[i+3]=A*Math.min(1,Math.min(x,ground.width-1-x,y,ground.height-1-y)/8);}g.putImageData(pixels,0,0);c.putImageData(leaves,0,0);const value={ground,canopy};tiles.set(key,value);return value;}
 for(let plot=0;plot<4;plot++)for(let stage=0;stage<4;stage++){
  const [bx,by,w,h]=bounds[plot],ox=stage*cellW,oy=plot*cellH;frames[plot*4+stage]=[ox,oy,w,h];ctx.save();ctx.beginPath();ctx.rect(ox,oy,w,h);ctx.clip();ctx.translate(ox-bx,oy-by);
  for(const p of phases[stage].filter(s=>s.plot===plot)){const art=tile(p.rect,stage),x=(p.u-p.width*p.anchor[0])*room.width,y=(p.v-p.height*p.anchor[1])*room.height,pw=p.width*room.width,ph=p.height*room.height;ctx.save();ctx.beginPath();planters[plot].soil.forEach(([u,v],i)=>ctx[i?'lineTo':'moveTo'](u*room.width,v*room.height));ctx.closePath();ctx.clip();ctx.drawImage(art.ground,x,y,pw,ph);ctx.restore();ctx.drawImage(art.canopy,x,y,pw,ph);}
  ctx.restore();
 }
 const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));if(!blob)throw new Error('種植土面圖無法建立。');return {canvas,url:URL.createObjectURL(blob),width:canvas.width,height:canvas.height,frames,bounds,style:a.style};
}
