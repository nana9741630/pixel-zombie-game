import test from 'node:test';
import assert from 'node:assert/strict';
import {ENTRY_PROVIDERS,previewEntryLogin} from '../legacy/title/entry-screen.js';
import {DEFAULT_ART,validateArt} from '../src/art-config.js';
import {encodeEmbeddedContent,embeddedContentDecoder} from '../scripts/embedded-content.mjs';
import {initializeEntryArt,initializeStudioVisuals} from '../scripts/studio-content.mjs';
import {validateCharacters} from '../src/npc-content.js';
import {mkdtemp,mkdir,readFile,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';

test('all four login channels are explicit previews without external accounts or tokens',async()=>{
 assert.deepEqual(ENTRY_PROVIDERS.map(p=>p.id),['google','line','facebook','phone']);
 for(const p of ENTRY_PROVIDERS){const session=await previewEntryLogin(p.id);assert.equal(session.mode,'preview');assert.equal(session.authenticated,false);assert.equal(session.provider,p.id);assert.equal(session.token,undefined);assert.equal(session.user,undefined);}
 await assert.rejects(()=>previewEntryLogin('unsupported'));
});

test('legacy art gets editable entry defaults; CG titles and crop focus survive saving',()=>{
 const legacy=structuredClone(DEFAULT_ART);delete legacy.entry;assert.deepEqual(validateArt(legacy).entry,DEFAULT_ART.entry);
 const image='data:image/webp;base64,UklGRgAAAABXRUJQ',custom=structuredClone(DEFAULT_ART);
 custom.entry={title:'下一站的家',subtitle:'NEXT HOME',tagline:'等你回來。',interval:9000,slides:[{title:'料理',caption:'一起吃晚餐。',image,focusX:30,focusY:65}]};
 assert.deepEqual(validateArt(JSON.parse(JSON.stringify(custom))).entry,custom.entry);
 for(const entry of [null,[],{title:''},{title:'字'.repeat(33)},{interval:3999},{interval:Infinity},{slides:Array(7).fill(custom.entry.slides[0])},{slides:[{...custom.entry.slides[0],image:'javascript:alert(1)'}]},{slides:[{...custom.entry.slides[0],focusX:101}]}])assert.throws(()=>validateArt({...DEFAULT_ART,entry}));
});

test('portable packaging reconstructs exact Unicode content and arbitrary image bytes without script delimiters',async()=>{
 const decode=new Function(embeddedContentDecoder+';return readEmbeddedContent;')();
 const cases=['',null,'<script>"中文 🧟‍♀️"</script>',{title:'暮光小鎮',bytes:Array.from({length:256},(_,i)=>String.fromCharCode(i)).join(''),image:'data:image/webp;base64,'+Buffer.from(Array.from({length:2048},(_,i)=>i%256)).toString('base64')}];
 for(const value of cases){const {encoded,length}=encodeEmbeddedContent(value);assert(!/[<>"'\\`]/.test(encoded));assert.deepEqual(await decode(encoded,length),value);}
});

test('existing studios gain only missing entry art and keep their own art and later title changes',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'entry-migration-')),source=fileURLToPath(new URL('../',import.meta.url));
 try{await mkdir(join(dir,'content'));const legacy=JSON.parse(await readFile(join(source,'content/art.json'),'utf8'));delete legacy.entry;legacy.ui.textSize=18;const original=JSON.stringify(legacy);await writeFile(join(dir,'content/art.json'),original);
  await initializeEntryArt(dir,source);let migrated=JSON.parse(await readFile(join(dir,'content/art.json'),'utf8'));assert.equal(migrated.ui.textSize,18);assert.equal(migrated.entry.slides.length,2);assert.equal(await readFile(join(dir,'entry-migration-art.json'),'utf8'),original);const expected=structuredClone(migrated);delete expected.entry;assert.deepEqual(expected,legacy);
  migrated.entry.title='自己的遊戲名';await writeFile(join(dir,'content/art.json'),JSON.stringify(migrated));await initializeEntryArt(dir,source);assert.equal(JSON.parse(await readFile(join(dir,'content/art.json'),'utf8')).entry.title,'自己的遊戲名');
 }finally{await rm(dir,{recursive:true,force:true});}
});

test('direction atlas migration preserves custom artwork and authored NPC rear portraits',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'rear-material-migration-')),source=fileURLToPath(new URL('../',import.meta.url));
 try{await mkdir(join(dir,'content'));const legacy=JSON.parse(await readFile(join(source,'content/visuals.json'),'utf8'));delete legacy.backs;delete legacy.materials;delete legacy.sidesFemale;delete legacy.sidesMale;const custom='data:image/webp;base64,UklGRgAAAABXRUJQ';legacy.room.image=custom;const original=JSON.stringify(legacy);await writeFile(join(dir,'content/visuals.json'),original);await initializeStudioVisuals(dir,source);let next=JSON.parse(await readFile(join(dir,'content/visuals.json'),'utf8'));assert.equal(next.room.image,custom);assert.equal(next.backs.frames.length,30);assert.equal(next.materials.frames.length,16);assert.equal(next.sidesFemale.frames.length,30);assert.equal(next.sidesMale.frames.length,30);assert.equal(await readFile(join(dir,'visuals-migration.json'),'utf8'),original);next.materials.image=custom;next.sidesFemale.image=custom;await writeFile(join(dir,'content/visuals.json'),JSON.stringify(next));await initializeStudioVisuals(dir,source);assert.equal(JSON.parse(await readFile(join(dir,'content/visuals.json'),'utf8')).materials.image,custom);assert.equal(JSON.parse(await readFile(join(dir,'content/visuals.json'),'utf8')).sidesFemale.image,custom);
  const characters=JSON.parse(await readFile(join(source,'content/characters.json'),'utf8'));characters.characters[0].backPortrait=custom;assert.equal(validateCharacters(characters).characters[0].backPortrait,custom);characters.characters[0].backPortrait='data:image/svg+xml;base64,PHN2Zz4=';assert.throws(()=>validateCharacters(characters));
 }finally{await rm(dir,{recursive:true,force:true});}
});

test('factory direction atlases upgrade completely while custom crops and original front art survive',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'direction-upgrade-')),source=fileURLToPath(new URL('../',import.meta.url));
 try{await mkdir(join(dir,'content'));const seed=JSON.parse(await readFile(join(source,'content/visuals.json'),'utf8')),legacy=structuredClone(seed),layouts=JSON.parse(await readFile(new URL('./fixtures/direction-layouts-v1.json',import.meta.url),'utf8'));
  for(const[key,file]of [['backs','directions/backs.webp'],['sidesFemale','directions/sides-female.webp'],['sidesMale','directions/sides-male.webp'],['materials','room-3d/materials.webp']])legacy[key]={...layouts[key],image:'data:image/webp;base64,'+(await readFile(join(source,'assets',file))).toString('base64')};
  const original=JSON.stringify(legacy);await writeFile(join(dir,'content/visuals.json'),original);await initializeStudioVisuals(dir,source);const next=JSON.parse(await readFile(join(dir,'content/visuals.json'),'utf8'));for(const key of Object.keys(layouts))assert.deepEqual(next[key],seed[key]);assert.deepEqual(next.walk,legacy.walk);assert.equal(await readFile(join(dir,'visuals-migration.json'),'utf8'),original);
  const upgraded=await readFile(join(dir,'content/visuals.json'),'utf8');await initializeStudioVisuals(dir,source);assert.equal(await readFile(join(dir,'content/visuals.json'),'utf8'),upgraded);
  legacy.backs.frames[0][0]+=1;const custom=structuredClone(legacy.backs);await writeFile(join(dir,'content/visuals.json'),JSON.stringify(legacy));await initializeStudioVisuals(dir,source);assert.deepEqual(JSON.parse(await readFile(join(dir,'content/visuals.json'),'utf8')).backs,custom);
 }finally{await rm(dir,{recursive:true,force:true});}
});
