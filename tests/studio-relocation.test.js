import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,realpath} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const root=new URL('../',import.meta.url);
test('relocated studio pages, editors and helpers retain their exact original content and compatibility paths',async()=>{
 const manifest=JSON.parse(await readFile(new URL('studio/relocation-checksums.json',root),'utf8'));
 for(const [name,hash]of Object.entries(manifest)){
  const bytes=await readFile(new URL('studio/'+name,root));assert.equal(createHash('sha256').update(bytes).digest('hex'),hash,name);assert.equal(await realpath(new URL(name,root)),await realpath(new URL('studio/'+name,root)),name);
 }
});
test('the complete player module graph does not import a studio editor or backend',async()=>{
 const visited=new Set();async function walk(url){const path=await realpath(url);assert.ok(!path.includes('/studio/'),path);if(visited.has(path))return;visited.add(path);const source=await readFile(path,'utf8');for(const match of source.matchAll(/(?:from\s*|import\s*)['"]([^'"]+)['"]/g)){if(match[1].startsWith('.'))await walk(new URL(match[1],url));}}
 await walk(new URL('src/game.js',root));assert.ok(visited.size>50);
});
