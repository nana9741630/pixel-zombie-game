import {test} from 'node:test';
import assert from 'node:assert/strict';
import {parseStory,serializeStory} from '../src/story-content.js';
import {assertCharacterReferences} from '../src/npc-content.js';
const script='# 測試章\n@出場：旅人、{{npc_01}}\n@文字特效：fade\n{{npc_01}}：早安\n選項：繼續｜木材+0';
test('chapter cast and text effect survive story serialization without changing dialogue',()=>{
 const chapters=parseStory(script);assert.deepEqual(chapters[0].cast,['旅人','{{npc_01}}']);assert.equal(chapters[0].textEffect,'fade');assert.equal(chapters[0].lines[0].speaker,'{{npc_01}}');assert.deepEqual(parseStory(serializeStory(chapters)),chapters);
 for(const effect of ['none','rise'])assert.equal(parseStory(script.replace('fade',effect))[0].textEffect,effect);
});
test('invalid metadata, late metadata, duplicate cast and unknown cast references are rejected',()=>{
 assert.throws(()=>parseStory(script.replace('fade','<script>')));
 assert.throws(()=>parseStory(script.replace('@出場：旅人、{{npc_01}}','@出場：旅人、旅人')));
 assert.throws(()=>parseStory(script+'\n@文字特效：rise'));
 assert.throws(()=>parseStory(script.replace('@文字特效：fade','@文字特效：fade\n@文字特效：rise')));
 assert.throws(()=>assertCharacterReferences(script,{characters:[]}));
 assert.doesNotThrow(()=>assertCharacterReferences(script,{characters:[{id:'npc_01'}]}));
});
test('cast lock survives save serialization, including explicitly unlocked chapters',()=>{
 for(const locked of ['是','否']){
  const chapters=parseStory(script.replace('@文字特效：fade',`@文字特效：fade\n@出場鎖定：${locked}`));
  assert.equal(chapters[0].castLocked,locked==='是');
  assert.deepEqual(parseStory(serializeStory(chapters)),chapters);
 }
 assert.throws(()=>parseStory(script.replace('@文字特效：fade','@出場鎖定：maybe')));
 assert.throws(()=>parseStory(script.replace('@文字特效：fade','@出場鎖定：是\n@出場鎖定：否')));
 assert.throws(()=>parseStory(script+'\n@出場鎖定：是'));
});
test('character chapter index separates declared cast, dialogue and mentions by exact stable ID',async()=>{
 const {characterChapterUsage}=await import('../src/story-content.js');
 const text='# 一\n@出場：{{npc_02}}\n{{npc_01}}：遇見{{npc_03}}。\n選項：找{{npc_03}}｜木材+0\n\n# 二\n{{npc_01}}：再次登場\n選項：繼續｜木材+0';
 const index=characterChapterUsage(text,['npc_01','npc_02','npc_03','npc_0']);
 assert.deepEqual(index[0].chapters.map(c=>c.index),[0,1]);
 assert.deepEqual(index[1].chapters[0].kinds,['出場名單']);
 assert.deepEqual(index[2].chapters[0].kinds,['文字提及']);
 assert.equal(index[2].chapters.length,1);
 assert.deepEqual(index[3].chapters,[]);
 assert.throws(()=>characterChapterUsage('invalid',['npc_01']));
});
