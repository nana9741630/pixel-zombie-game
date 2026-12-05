// Sprite art and camera data are independent. Existing art is retained for archived views.
const isoArtCache=new WeakMap(),isoPrototypePacks=new WeakMap();
// Opt-in artwork only. Neither this configuration nor the camera is game/save data.
export function configureIsoPrototype(pack,config){
 const legacy=config?.version===1&&JSON.stringify(config.views)==='[0,180]'&&config.room180?.url;
 const interior=config?.version===2&&JSON.stringify(config.views)==='[0,90,180,270]'&&config.views.every(v=>config.rooms?.[v]?.url)&&config.fixtureAtlas?.frames?.length===12;
 if((!legacy&&!interior)||config.tableRug?.frames?.length!==8)throw new Error('斜俯視原型素材不完整。');
 isoPrototypePacks.set(pack,config);isoArtCache.delete(pack);
}
function prepareIsoAtlas(atlas){
 return new Promise(resolve=>{const image=new Image();image.onload=()=>{try{const c=document.createElement('canvas');c.width=image.naturalWidth;c.height=image.naturalHeight;const ctx=c.getContext('2d');ctx.drawImage(image,0,0);const pixels=ctx.getImageData(0,0,c.width,c.height),d=pixels.data;for(let i=0;i<d.length;i+=4){const r=d[i],g=d[i+1],b=d[i+2];if(d[i+3]<150||r>180&&g<90&&b<90||r>180&&g>180&&b<80||g>160&&g>r*1.5&&g>b*1.5)d[i+3]=0;}ctx.putImageData(pixels,0,0);atlas.url=c.toDataURL('image/png');}catch{}resolve();};image.onerror=()=>resolve();image.src=atlas.url;});
}
export function isometricArt(pack){
 if(!pack)return null;if(isoArtCache.has(pack))return isoArtCache.get(pack);
 const art={room:pack.isoRoom?{...pack.isoRoom,url:pack.isoRoom.image}:null,sprites:pack.isoFurniture?{...pack.isoFurniture,url:pack.isoFurniture.image}:null,cloth:pack.quiltCloth?.image,garden:pack.gardenGrowth,legacy:pack};isoArtCache.set(pack,art);
 // Material color-keying happens at load time, just as with the existing crop sprites.
 // It removes the generator's transparent-edge matte; the source image remains untouched.
 const prototype=isoPrototypePacks.get(pack);if(prototype){art.room180={...prototype.room180};art.tableRug={...prototype.tableRug};art.bedPoses=prototype.bedPoses;art.twoView=true;art.views=prototype.views;
 if(prototype.version===2){art.fullBleed=true;art.confirmRest=true;art.rooms=prototype.rooms;art.cameras=prototype.cameras;art.fixtures=prototype.fixtures;art.fixtureAtlas={...prototype.fixtureAtlas};art.primaryHitPaths=prototype.primaryHitPaths;art.legacyHitPaths=prototype.legacyHitPaths;art.soilAnchors=prototype.soilAnchors;}}
 art.ready=Promise.all([art.sprites,art.tableRug,art.fixtureAtlas].filter(Boolean).map(prepareIsoAtlas)).then(()=>art);return art;
}
export function isoArtFrame(art,kind,rotation=0,camera=0){rotation-=camera;const view=((Math.round(rotation/90)%4)+4)%4,prototypeRow={table:0,rug:1}[kind],row={bed:0,bench:1,chair:1,kitchen:2,wardrobe:3}[kind];const fixtureRow={garden:0,door:1,basket:2}[kind];if(fixtureRow!==undefined&&art?.fixtureAtlas)return {...art.fixtureAtlas,rect:art.fixtureAtlas.frames[fixtureRow*4+view],hitPath:art.fixtureAtlas.hitPaths[fixtureRow*4+view]};if(prototypeRow!==undefined&&art?.tableRug)return {...art.tableRug,rect:art.tableRug.frames[prototypeRow*4+view],hitPath:art.tableRug.hitPaths?.[prototypeRow*4+view]};if(row!==undefined&&art?.sprites)return {...art.sprites,rect:art.sprites.frames[row*4+view],hitPath:art.primaryHitPaths?.[row*4+view]};const a=['bed','large_bed','table','bench'].indexOf(kind),b=['chair','shelf','planter','rug'].indexOf(kind),atlas=a>=0?art?.legacy?.viewsA:b>=0?art?.legacy?.viewsB:null;return atlas?{...atlas,url:atlas.image,rect:atlas.frames[(a>=0?a:b)*4+view],hitPath:art.legacyHitPaths?.[a>=0?'viewsA':'viewsB']?.[(a>=0?a:b)*4+view]}:null;}
