import test from 'node:test';
import assert from 'node:assert/strict';
import {playerDataLiteral} from '../scripts/build.mjs';
import {encodeEmbeddedContent,embeddedContentDecoder} from '../scripts/embedded-content.mjs';
test('compact embedded objects preserve Unicode, markup as text, special own keys and nested arrays',()=>{
 const value=JSON.parse('{"__proto__":{"marker":7},"story":"中文 </script> \\n \\\"quoted\\\"","rows":[[1,2],[3,4]]}');
 const decoded=new Function('return ('+playerDataLiteral(value)+');')();assert.deepEqual(decoded,value);assert.equal(Object.getPrototypeOf(decoded),Object.prototype);assert.equal(decoded.marker,undefined);assert(Object.hasOwn(decoded,'__proto__'));
});
test('compact gzip variants decode exact binary image bytes and executable module text',async()=>{
 const decode=new Function(embeddedContentDecoder+';return readEmbeddedContent;')();
 const bytes=Uint8Array.from({length:65536},(_,i)=>(i*131+Math.floor(i/256))%256),binary=encodeEmbeddedContent(Buffer.from(bytes),{raw:true});assert.deepEqual(await decode(binary.encoded,binary.length,'bytes'),bytes);
 const source='const text="中文 </script>";\n'.repeat(2000),packed=encodeEmbeddedContent(source,{raw:true});assert.equal(await decode(packed.encoded,packed.length,true),source);
});
