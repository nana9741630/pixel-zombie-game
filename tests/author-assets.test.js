import test from 'node:test';
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {readFile} from 'node:fs/promises';
import {createAuthorServer} from '../scripts/author-server.mjs';
test('studio preview serves each extracted furniture PNG as original binary bytes',async t=>{const server=createAuthorServer();server.listen(0,'127.0.0.1');await once(server,'listening');t.after(()=>new Promise(resolve=>server.close(resolve)));for(const id of ['bed','plants','kitchen','chair','basket']){const response=await fetch(`http://127.0.0.1:${server.address().port}/assets/rv/interactive-objects/${id}.png`);assert.equal(response.status,200);assert.match(response.headers.get('content-type'),/^image\/png/);assert.deepEqual(Buffer.from(await response.arrayBuffer()),await readFile(new URL(`../assets/rv/interactive-objects/${id}.png`,import.meta.url)));}});
