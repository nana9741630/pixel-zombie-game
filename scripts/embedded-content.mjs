import {gzipSync} from 'node:zlib';

// Printable base85 keeps the portable HTML under the mobile preview limit.
// Exclude quotes, backslashes, backticks and angle brackets from script payloads.
const alphabet=Array.from({length:94},(_,i)=>String.fromCharCode(33+i)).filter(c=>!['"',"'",'\\','`','<','>'].includes(c)).slice(0,85).join('');
export function encodeEmbeddedContent(value,{raw=false}={}){
 const input=raw?value:JSON.stringify(value);let bytes=gzipSync(input,{level:9,memLevel:9});if(raw&&typeof value==='string'){for(const memLevel of [6,7,8]){const candidate=gzipSync(input,{level:9,memLevel});if(candidate.length<bytes.length)bytes=candidate;}}else if(raw){const stored=gzipSync(input,{level:0});if(stored.length<bytes.length)bytes=stored;}const parts=[];
 for(let i=0;i<bytes.length;i+=4){let n=bytes[i]*16777216+(bytes[i+1]??0)*65536+(bytes[i+2]??0)*256+(bytes[i+3]??0);const digits=Array(5);for(let j=4;j>=0;j--){digits[j]=alphabet[n%85];n=Math.floor(n/85);}parts.push(digits.join(''));}
 return {encoded:parts.join(''),length:bytes.length};
}
// Identical atlas bytes are stored once; frame rectangles remain independent.
export function compactVisualAtlases(pack){const result=structuredClone(pack),seen=new Map();for(const [key,atlas]of Object.entries(result)){if(!atlas||typeof atlas.image!=='string')continue;const owner=seen.get(atlas.image);if(owner){delete atlas.image;atlas.embeddedAtlas=owner;}else seen.set(atlas.image,key);}for(const layer of [...(result.composedObjects?.layers||[]),...(result.composedObjects?.foregrounds||[])]){let previous=[];layer.rowDeltas=layer.rows.map(row=>{const encoded=row.length===previous.length?[1,...row.map((v,i)=>v-previous[i])]:[0,...row];previous=row;return encoded;});delete layer.rows;}return result;}
export function expandVisualAtlases(pack){for(const atlas of Object.values(pack)){if(!atlas||typeof atlas.embeddedAtlas!=='string')continue;const source=pack[atlas.embeddedAtlas];if(!source||typeof source.image!=='string')throw new Error('Embedded atlas reference is missing');atlas.image=source.image;delete atlas.embeddedAtlas;}for(const layer of [...(pack.composedObjects?.layers||[]),...(pack.composedObjects?.foregrounds||[])])if(layer.rowDeltas){let previous=[];layer.rows=layer.rowDeltas.map(([delta,...values])=>{const row=delta?values.map((v,i)=>v+previous[i]):values;previous=row;return row;});delete layer.rowDeltas;}return pack;}
export const embeddedContentDecoder=`async function readEmbeddedContent(encoded,length,raw=false){
 if(typeof DecompressionStream!=='function'){document.getElementById('app').textContent='請使用新版 Chrome、Edge、Firefox 或 Safari 開啟遊戲。';throw new Error('Browser does not support embedded content');}
 const alphabet=${JSON.stringify(alphabet)},lookup=new Uint8Array(128);for(let i=0;i<alphabet.length;i++)lookup[alphabet.charCodeAt(i)]=i;
 const bytes=new Uint8Array(encoded.length/5*4);let offset=0;
 for(let i=0;i<encoded.length;i+=5){let n=0;for(let j=0;j<5;j++)n=n*85+lookup[encoded.charCodeAt(i+j)];bytes[offset++]=n>>>24;bytes[offset++]=n>>>16;bytes[offset++]=n>>>8;bytes[offset++]=n;}
 const stream=new Blob([bytes.subarray(0,length)]).stream().pipeThrough(new DecompressionStream('gzip'));if(raw==='bytes')return new Uint8Array(await new Response(stream).arrayBuffer());const text=await new Response(stream).text();return raw?text:JSON.parse(text);
}\n${expandVisualAtlases.toString()}`;

// Strip nonvisual CSS comments/spacing without touching quoted values or calc operators.
export function compactPlayerCSS(css){
 let result='',quote='',space=false;
 for(let i=0;i<css.length;i++){
  const c=css[i];
  if(quote){result+=c;if(c==='\\'&&i+1<css.length)result+=css[++i];else if(c===quote)quote='';continue;}
  if(c==='/'&&css[i+1]==='*'){const end=css.indexOf('*/',i+2);if(end<0)throw new Error('CSS 註解未結束');space=true;i=end+1;continue;}
  if(/\s/.test(c)){space=true;continue;}
  if(space&&result&&!/[{};,]$/.test(result)&&!/[{};,]/.test(c))result+=' ';
  space=false;result+=c;if(c==='"'||c==="'")quote=c;
 }
 return result;
}

// Keep large compressed images as binary rather than base64 inside another gzip.
// This changes transport bytes only; decoded artwork is byte-for-byte identical.
export function packEmbeddedMedia(payloads){
 let marker='__afterlight_media_';const original=JSON.stringify(payloads);while(original.includes(marker))marker+='_';const media=[],seen=new Map();
 function visit(value){
  if(typeof value==='string'&&value.length>10000){const match=/^(data:image\/[a-zA-Z0-9.+-]+;base64,)([A-Za-z0-9+/]+=*)$/.exec(value);if(match){const bytes=Buffer.from(match[2],'base64');if(bytes.toString('base64')===match[2]){if(!seen.has(value)){seen.set(value,media.length);media.push({prefix:match[1],...encodeEmbeddedContent(bytes,{raw:true})});}return marker+seen.get(value);}}}
  if(Array.isArray(value))return value.map(visit);if(value&&typeof value==='object')return Object.fromEntries(Object.entries(value).map(([k,v])=>[k,visit(v)]));return value;
 }
 return {payloads:visit(payloads),media,marker};
}
export function reviveEmbeddedMedia(value,media,marker){if(typeof value==='string'&&value.startsWith(marker)){const id=Number(value.slice(marker.length));if(!Number.isSafeInteger(id)||id<0||id>=media.length)throw new Error('Embedded image reference is missing');return media[id];}if(value&&typeof value==='object')for(const key of Object.keys(value))value[key]=reviveEmbeddedMedia(value[key],media,marker);return value;}
