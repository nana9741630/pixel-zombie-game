// Sprite art and camera data are independent. Existing art is retained for archived views.
const isoArtCache=new WeakMap();
export function isometricArt(pack){
 if(!pack)return null;if(isoArtCache.has(pack))return isoArtCache.get(pack);
 const art={room:pack.isoRoom?{...pack.isoRoom,url:pack.isoRoom.image}:null,sprites:pack.isoFurniture?{...pack.isoFurniture,url:pack.isoFurniture.image}:null,cloth:pack.quiltCloth?.image,garden:pack.gardenGrowth,legacy:pack};isoArtCache.set(pack,art);
 // Material color-keying happens at load time, just as with the existing crop sprites.
 // It removes the generator's transparent-edge matte; the source image remains untouched.
 art.ready=art.sprites?new Promise(resolve=>{const image=new Image();image.onload=()=>{try{const c=document.createElement('canvas');c.width=image.naturalWidth;c.height=image.naturalHeight;const ctx=c.getContext('2d');ctx.drawImage(image,0,0);const pixels=ctx.getImageData(0,0,c.width,c.height),d=pixels.data;for(let i=0;i<d.length;i+=4){const r=d[i],g=d[i+1],b=d[i+2];if(d[i+3]<150||r>180&&g<90&&b<90||r>180&&g>180&&b<80||g>160&&g>r*1.5&&g>b*1.5)d[i+3]=0;}ctx.putImageData(pixels,0,0);art.sprites.url=c.toDataURL('image/png');}catch{}resolve(art);};image.onerror=()=>resolve(art);image.src=art.sprites.url;}):Promise.resolve(art);return art;
}
export function isoArtFrame(art,kind,rotation=0){const view=((Math.round(rotation/90)%4)+4)%4,row={bed:0,bench:1,chair:1,kitchen:2,wardrobe:3}[kind];if(row!==undefined&&art?.sprites)return {...art.sprites,rect:art.sprites.frames[row*4+view]};const a=['bed','large_bed','table','bench'].indexOf(kind),b=['chair','shelf','planter','rug'].indexOf(kind),atlas=a>=0?art?.legacy?.viewsA:b>=0?art?.legacy?.viewsB:null;return atlas?{...atlas,url:atlas.image,rect:atlas.frames[(a>=0?a:b)*4+view]}:null;}
