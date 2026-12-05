import {visualFingerprint} from './visual-system.js';
// The editor changes only artwork. Frames, masks, interaction geometry and gameplay remain intact.
export const CAMPER_OBJECT_NAMES={bed:'床鋪',plants:'菜園',kitchen:'廚房',chair:'椅子',basket:'收納籃'};
export function validateCamperPNG(image,width,height){
 if(typeof image!=='string'||image.length>6*1024*1024||!/^data:image\/png;base64,[A-Za-z0-9+/]+={0,2}$/.test(image))throw new Error('請使用 4 MB 以下的 PNG 圖片。');
 let bytes;try{bytes=Uint8Array.from(atob(image.split(',')[1]),c=>c.charCodeAt(0));}catch{throw new Error('PNG 圖片編碼不正確。');}
 if(bytes.length>4*1024*1024||bytes.length<33||!([137,80,78,71,13,10,26,10].every((v,i)=>bytes[i]===v))||String.fromCharCode(...bytes.slice(12,16))!=='IHDR')throw new Error('PNG 圖片格式不正確。');
 const view=new DataView(bytes.buffer);if(view.getUint32(16)!==width||view.getUint32(20)!==height)throw new Error(`圖片必須為 ${width} × ${height}，以保留家具與互動位置。`);
 let offset=8,hasData=false,ended=false;
 while(offset+12<=bytes.length){const size=view.getUint32(offset),type=String.fromCharCode(...bytes.slice(offset+4,offset+8)),end=offset+8+size;if(end+4>bytes.length)throw new Error('PNG 圖片資料不完整。');let crc=0xffffffff;for(let i=offset+4;i<end;i++){crc^=bytes[i];for(let j=0;j<8;j++)crc=(crc>>>1)^((crc&1)?0xedb88320:0);}if(((crc^0xffffffff)>>>0)!==view.getUint32(end))throw new Error('PNG 圖片完整性檢查失敗。');if(offset===8&&(type!=='IHDR'||size!==13))throw new Error('PNG 標頭不正確。');if(type==='IDAT'&&size>0)hasData=true;offset=end+4;if(type==='IEND'){ended=size===0&&offset===bytes.length;break;}}
 if(!hasData||!ended)throw new Error('PNG 圖片資料不完整。');
 return image;
}
export function applyCamperArt(pack,changes,factory=pack){
 if(!pack?.composedRoom||!pack.composedObjects?.layers||!changes||typeof changes!=='object'||Array.isArray(changes)||Object.keys(changes).some(k=>!['background','objects'].includes(k)))throw new Error('房車美術設定不正確。');
 const next=structuredClone(pack),room=next.composedRoom;
 if(Object.hasOwn(changes,'background')){if(changes.background===null){if(factory.composedRoom.width!==room.width||factory.composedRoom.height!==room.height)throw new Error('原廠尺寸已更新，請先備份並重新載入。');room.image=factory.composedRoom.image;}else room.image=validateCamperPNG(changes.background,room.width,room.height);next.composedObjects.sourceHash=visualFingerprint(room.image);}
 if(changes.objects!==undefined){if(!changes.objects||typeof changes.objects!=='object'||Array.isArray(changes.objects))throw new Error('家具圖片格式不正確。');for(const [id,image]of Object.entries(changes.objects)){const layer=next.composedObjects.layers.find(l=>l.id===id);if(!Object.hasOwn(CAMPER_OBJECT_NAMES,id)||!layer)throw new Error('不存在的房車家具。');if(image===null)delete layer.image;else layer.image=validateCamperPNG(image,layer.frame[2],layer.frame[3]);}}
 return next;
}
