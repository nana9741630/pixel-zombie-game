import {test} from 'node:test';
import assert from 'node:assert/strict';
import {parseStory,serializeStory,exampleText,escapeHTML} from '../src/story-content.js';
test('example round-trips without losing character portraits or choice rewards',()=>{const c=parseStory(exampleText);assert.equal(c.length,2);assert.equal(c[1].lines[1].speaker,'訪客');assert.equal(c[1].lines[1].portrait,'traveler');assert.deepEqual(parseStory(serializeStory(c)),c);});
test('reports invalid line and refuses incomplete or excessive rewards',()=>{assert.throws(()=>parseStory('# 開始\n沒有角色'),/第 2 行/);assert.throws(()=>parseStory('# 開始\n林沐：你好'),/結尾選項/);assert.throws(()=>parseStory('# 開始\n林沐：你好\n選項：好｜好感+999'),/最多 20/);});
test('supports narration and neutral portraits for new speakers',()=>{const [c]=parseStory('# 章節\n旁白：晨光。\n阿禾：你好\n訪客[無]：再見\n選項：再見｜木材+0');assert.deepEqual(c.lines.map(l=>l.portrait),['none','unknown','none']);assert.deepEqual(parseStory(serializeStory([c])),[c]);});
test('imported markup stays text, including chapter names, dialogue and options',()=>{const [c]=parseStory('# <img src=x onerror=alert(1)>\n林沐：<script>alert(1)</script>\n選項：<b>回覆</b>｜好感+1');assert(!escapeHTML(c.title).includes('<'));assert(!escapeHTML(c.lines[0].text).includes('<'));assert(!escapeHTML(c.choices[0].text).includes('<'));});
