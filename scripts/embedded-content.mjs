import {gzipSync} from 'node:zlib';

// Printable base85 keeps the portable HTML under the mobile preview limit.
// Exclude quotes, backslashes, backticks and angle brackets from script payloads.
const alphabet=Array.from({length:94},(_,i)=>String.fromCharCode(33+i)).filter(c=>!['"',"'",'\\','`','<','>'].includes(c)).slice(0,85).join('');
export function encodeEmbeddedContent(value){
 const bytes=gzipSync(JSON.stringify(value),{level:9}),parts=[];
 for(let i=0;i<bytes.length;i+=4){let n=bytes[i]*16777216+(bytes[i+1]??0)*65536+(bytes[i+2]??0)*256+(bytes[i+3]??0);const digits=Array(5);for(let j=4;j>=0;j--){digits[j]=alphabet[n%85];n=Math.floor(n/85);}parts.push(digits.join(''));}
 return {encoded:parts.join(''),length:bytes.length};
}
export const embeddedContentDecoder=`async function readEmbeddedContent(encoded,length){
 if(typeof DecompressionStream!=='function'){document.getElementById('app').textContent='請使用新版 Chrome、Edge、Firefox 或 Safari 開啟遊戲。';throw new Error('Browser does not support embedded content');}
 const alphabet=${JSON.stringify(alphabet)},lookup=new Uint8Array(128);for(let i=0;i<alphabet.length;i++)lookup[alphabet.charCodeAt(i)]=i;
 const bytes=new Uint8Array(encoded.length/5*4);let offset=0;
 for(let i=0;i<encoded.length;i+=5){let n=0;for(let j=0;j<5;j++)n=n*85+lookup[encoded.charCodeAt(i+j)];bytes[offset++]=n>>>24;bytes[offset++]=n>>>16;bytes[offset++]=n>>>8;bytes[offset++]=n;}
 const stream=new Blob([bytes.subarray(0,length)]).stream().pipeThrough(new DecompressionStream('gzip'));return JSON.parse(await new Response(stream).text());
}`;
