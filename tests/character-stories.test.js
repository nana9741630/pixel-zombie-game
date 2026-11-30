import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {validateCharacters,validateCharacterStories} from '../src/npc-content.js';
import {createAuthorServer} from '../scripts/author-server.mjs';
const sample={biography:'以前的故事\n與基礎人設分開。',sideStories:[{id:'event_memory',title:'第一次談心',hearts:2.5,text:'# 第一次談心\n{{npc_01}}：那是很久以前的事了。\n選項：繼續聆聽｜木材+0'}]};
const source=await readFile(new URL('../content/characters.json',import.meta.url),'utf8');
test('character stories round-trip independently of profiles, greetings and images',()=>{
 const original=validateCharacters(JSON.parse(source)),draft=structuredClone(original);draft.characters[0].stories=structuredClone(sample);const saved=validateCharacters(draft);assert.deepEqual(saved.characters[0].stories,sample);const {stories,...unchanged}=saved.characters[0];assert.deepEqual(unchanged,original.characters[0]);
 const imageEdit=structuredClone(saved);imageEdit.characters[0].backPortrait='';assert.deepEqual(validateCharacters(imageEdit).characters[0].stories,sample);
});
test('story validators reject invalid thresholds, duplicated events, multiple chapters and removed references',()=>{
 for(const hearts of [-1,11,0.1,NaN])assert.throws(()=>validateCharacterStories({...sample,sideStories:[{...sample.sideStories[0],hearts}]}));
 assert.throws(()=>validateCharacterStories({...sample,biography:'a'.repeat(10001)}));assert.throws(()=>validateCharacterStories({...sample,sideStories:[sample.sideStories[0],sample.sideStories[0]]}));
 assert.throws(()=>validateCharacterStories({...sample,sideStories:[{...sample.sideStories[0],text:sample.sideStories[0].text+'\n'+sample.sideStories[0].text}]}));
 const draft=JSON.parse(source);draft.characters[0].stories={...sample,biography:'{{missing_character}} 的故事'};assert.throws(()=>validateCharacters(draft),/missing_character/);
 draft.characters[0].stories=sample;draft.characters=draft.characters.filter(c=>c.id!=='npc_01');assert.doesNotThrow(()=>validateCharacters(draft));
 const reference=JSON.parse(source);reference.characters[1].stories=sample;reference.characters=reference.characters.filter(c=>c.id!=='npc_01');assert.throws(()=>validateCharacters(reference),/npc_01/);
});
test('character API persists authored stories and protects stale saves',async t=>{
 let text=source;const server=createAuthorServer({readCharacters:async()=>text,writeCharacters:async next=>{text=next;},buildCharacters:async()=>{}});await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));t.after(()=>new Promise(resolve=>server.close(resolve)));const base=`http://127.0.0.1:${server.address().port}`,html=await fetch(base+'/').then(r=>r.text()),token=html.match(/name="author-token" content="([^"]+)"/)[1],data=await fetch(base+'/api/characters').then(r=>r.json());data.config.characters[0].stories=sample;
 const put=()=>fetch(base+'/api/characters',{method:'PUT',headers:{Origin:base,'Content-Type':'application/json','X-Author-Token':token},body:JSON.stringify(data)});
 assert.equal((await put()).status,200);assert.deepEqual(JSON.parse(text).characters[0].stories,sample);assert.equal((await put()).status,409);
});
test('authored biography feeds the existing read-only dossier without replacing basic profiles or legacy chronicles',async()=>{
 const {characterDossier,characterDossierMarkup}=await import('../src/character-dossier.js');
 const characters=validateCharacters(JSON.parse(source)).characters,npc=structuredClone(characters[0]),chronicles=structuredClone(npc.chronicles),state={};npc.stories=sample;
 const info=characterDossier(state,npc,characters,{items:[]});assert.equal(info.bio,sample.biography);assert.equal(npc.bio,characters[0].bio);assert.deepEqual(npc.chronicles,chronicles);assert.deepEqual(state,{});assert.match(characterDossierMarkup(info,''),/以前的故事/);
 delete npc.stories;assert.equal(characterDossier(state,npc,characters,{items:[]}).bio,npc.bio);
});
