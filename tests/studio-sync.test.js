import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdtemp,mkdir,readFile,writeFile,copyFile,rm} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {syncStudio} from '../scripts/sync-studio.mjs';
import {initializeStudioSyncBase,initializeItemArt,initializeSurvivalItems,studioContentFiles} from '../scripts/studio-content.mjs';

const branch='development/latest-prototype';
const git=(dir,args)=>execFileSync('git',args,{cwd:dir,encoding:'utf8',stdio:['ignore','pipe','pipe']}).trim();
async function fixture(){
 const root=await mkdtemp(join(tmpdir(),'studio-sync-test-')),repo=join(root,'repo'),remote=join(root,'remote.git'),data=join(repo,'.studio-data');
 await mkdir(repo);await mkdir(join(repo,'content'));await mkdir(join(data,'content'),{recursive:true});
 git(root,['init','--bare',remote]);git(repo,['init','-b',branch]);git(repo,['config','user.name','Studio Test']);git(repo,['config','user.email','studio@example.test']);git(repo,['remote','add','origin',remote]);
 await writeFile(join(repo,'.gitignore'),'.studio-data/\n');
 for(const name of studioContentFiles){await copyFile(new URL('../content/'+name,import.meta.url),join(repo,'content',name));await copyFile(join(repo,'content',name),join(data,'content',name));}
 for(const name of ['play.html','play-mobile.html','relationship-demo.html'])await writeFile(join(repo,name),'original player');
 await writeFile(join(data,'access.txt'),'A private password which must never enter Git');
 await initializeStudioSyncBase(data,repo);
 git(repo,['add','.']);git(repo,['commit','-m','Initial fixture']);git(repo,['push','origin',branch]);
 return {root,repo,remote,data,options:{repoDir:repo,dataDir:data,allowedRemote:remote,log:()=>{}}};
}
const editStory=async f=>{const path=join(f.data,'content/story.txt'),text=await readFile(path,'utf8');await writeFile(path,text+'\n');return text+'\n';};
const fakeBuild=async(_,options)=>{for(const name of ['play.html','play-mobile.html','relationship-demo.html'])await writeFile(new URL(name,options.outputRoot),'built player');};

test('old studio item artwork upgrades keep authored item values and a pre-upgrade backup',async()=>{
 const f=await fixture();try{
  const path=join(f.data,'content/items.json'),items=JSON.parse(await readFile(path,'utf8'));delete items.art;for(const item of items.items)delete item.iconFrame;items.items[0].name='自訂木材';items.items[0].stackLimit=42;const previous=JSON.stringify(items);await writeFile(path,previous);
  await initializeItemArt(f.data,f.repo);const upgraded=JSON.parse(await readFile(path,'utf8'));assert(upgraded.art.image.startsWith('data:image/webp;base64,'));assert.equal(upgraded.items[0].name,'自訂木材');assert.equal(upgraded.items[0].stackLimit,42);assert.equal(upgraded.items[0].iconFrame,0);assert.equal(await readFile(join(f.data,'items-art-migration.json'),'utf8'),previous);
  upgraded.art.image='custom-author-art';const authored=JSON.stringify(upgraded);await writeFile(path,authored);await initializeItemArt(f.data,f.repo);assert.equal(await readFile(path,'utf8'),authored);
 }finally{await rm(f.root,{recursive:true,force:true});}
});

test('existing studio baselines add only the new unedited item seed and retain authored data',async()=>{
 const f=await fixture();try{
  const path=join(f.data,'github-base.json'),previous=JSON.parse(await readFile(path,'utf8')),itemHash=previous.base['items.json'];delete previous.base['items.json'];previous.pending='retained-pending-commit';await writeFile(path,JSON.stringify(previous));
  const story=await editStory(f);await initializeStudioSyncBase(f.data,f.repo);
  const upgraded=JSON.parse(await readFile(path,'utf8'));assert.deepEqual(upgraded,{...previous,base:{...previous.base,'items.json':itemHash}});assert.equal(await readFile(join(f.data,'content/story.txt'),'utf8'),story);
  delete upgraded.base['items.json'];await writeFile(path,JSON.stringify(upgraded));const items=(await readFile(join(f.data,'content/items.json'),'utf8'))+'\n';await writeFile(join(f.data,'content/items.json'),items);
  await initializeStudioSyncBase(f.data,f.repo);assert.deepEqual(JSON.parse(await readFile(path,'utf8')),upgraded);assert.equal(await readFile(join(f.data,'content/items.json'),'utf8'),items);
 }finally{await rm(f.root,{recursive:true,force:true});}
});

test('sync exports saved content, builds the actual game and pushes only content/player files; rerun is a no-op',async()=>{
 const f=await fixture();try{
  const text=await editStory(f),before=git(f.repo,['rev-parse','HEAD']);
  const result=await syncStudio(f.options);assert.notEqual(result.head,before);assert.deepEqual(result.changed,['story.txt']);
  assert.equal(git(f.root,['--git-dir='+f.remote,'rev-parse','refs/heads/'+branch]),result.head);
  assert.equal(await readFile(join(f.repo,'content/story.txt'),'utf8'),text);
  assert.equal(await readFile(join(f.data,'content/story.txt'),'utf8'),text);
  const html=await readFile(join(f.repo,'play-mobile.html'),'utf8');assert(html.startsWith('<!doctype html>'));assert(html.includes('<meta name="gameplay-test" content="1">'));assert.equal(html.replace('<meta name="gameplay-test" content="1">',''),await readFile(join(f.repo,'play.html'),'utf8'));assert(!(await readFile(join(f.repo,'relationship-demo.html'),'utf8')).includes('<meta name="gameplay-test" content="1">'));
  assert(!git(f.repo,['ls-files']).includes('.studio-data'));assert.equal(git(f.repo,['status','--porcelain']),'');
  const again=await syncStudio(f.options);assert.deepEqual(again.changed,[]);assert.equal(again.head,result.head);
 }finally{await rm(f.root,{recursive:true,force:true});}
});

test('remote changes and same-file conflicts stop before overwriting collaborators',async()=>{
 const f=await fixture();try{
  await editStory(f);const peer=join(f.root,'peer');git(f.root,['clone','-b',branch,f.remote,peer]);git(peer,['config','user.name','Peer']);git(peer,['config','user.email','peer@example.test']);
  const peerText=(await readFile(join(peer,'content/story.txt'),'utf8'))+'\n\n';await writeFile(join(peer,'content/story.txt'),peerText);git(peer,['commit','-am','Peer story']);git(peer,['push','origin',branch]);
  const before=git(f.repo,['rev-parse','HEAD']);await assert.rejects(()=>syncStudio(f.options),/本機與 GitHub 版本不同/);assert.equal(git(f.repo,['rev-parse','HEAD']),before);assert.equal(git(f.repo,['status','--porcelain']),'');
  git(f.repo,['pull','--ff-only','origin',branch]);await assert.rejects(()=>syncStudio(f.options),/工作室和專案都被修改/);assert.equal(await readFile(join(f.repo,'content/story.txt'),'utf8'),peerText);assert.equal(git(f.repo,['status','--porcelain']),'');
 }finally{await rm(f.root,{recursive:true,force:true});}
});

test('invalid content/build and unrelated local changes cannot be committed',async()=>{
 const f=await fixture();try{
  await editStory(f);const before=git(f.repo,['rev-parse','HEAD']),source=await readFile(join(f.repo,'content/story.txt'),'utf8');
  await assert.rejects(()=>syncStudio({...f.options,build:async()=>{throw new Error('Invalid story');}}),/Invalid story/);assert.equal(git(f.repo,['status','--porcelain']),'');assert.equal(await readFile(join(f.repo,'content/story.txt'),'utf8'),source);
  await writeFile(join(f.repo,'other.txt'),'Unrelated work');await assert.rejects(()=>syncStudio(f.options),/尚未提交/);assert.equal(git(f.repo,['rev-parse','HEAD']),before);
  await rm(join(f.repo,'other.txt'));git(f.repo,['switch','-c','main']);await assert.rejects(()=>syncStudio(f.options),/切換到/);
 }finally{await rm(f.root,{recursive:true,force:true});}
});

test('rejected push keeps its local commit and baseline, then retries without a duplicate commit',async()=>{
 const f=await fixture();try{
  await editStory(f);const before=git(f.repo,['rev-parse','HEAD']),hook=join(f.remote,'hooks/pre-receive');await writeFile(hook,'#!/bin/sh\nexit 1\n',{mode:0o755});
  await assert.rejects(()=>syncStudio({...f.options,build:fakeBuild}),/上傳 GitHub 未完成/);
  const committed=git(f.repo,['rev-parse','HEAD']);assert.notEqual(committed,before);assert.equal(JSON.parse(await readFile(join(f.data,'github-base.json'),'utf8')).pending,committed);assert.equal(git(f.repo,['status','--porcelain']),'');
  await rm(hook);const result=await syncStudio(f.options);assert.equal(result.head,committed);assert.equal(git(f.root,['--git-dir='+f.remote,'rev-parse','refs/heads/'+branch]),committed);assert.equal(JSON.parse(await readFile(join(f.data,'github-base.json'),'utf8')).pending,null);
 }finally{await rm(f.root,{recursive:true,force:true});}
});

test('failed commit restores only the exporter changes and leaves studio data intact',async()=>{
 const f=await fixture();try{
  const text=await editStory(f),source=await readFile(join(f.repo,'content/story.txt'),'utf8');await writeFile(join(f.repo,'.git/hooks/pre-commit'),'#!/bin/sh\nexit 1\n',{mode:0o755});
  await assert.rejects(()=>syncStudio({...f.options,build:fakeBuild}));assert.equal(git(f.repo,['status','--porcelain']),'');assert.equal(await readFile(join(f.repo,'content/story.txt'),'utf8'),source);assert.equal(await readFile(join(f.data,'content/story.txt'),'utf8'),text);
 }finally{await rm(f.root,{recursive:true,force:true});}
});

test('unchanged studio files do not overwrite newer repository files; legacy edits get no guessed baseline',async()=>{
 const f=await fixture();try{
  await editStory(f);const art=JSON.parse(await readFile(join(f.repo,'content/art.json'),'utf8'));art.actorScale=1.01;
  const peerArt=JSON.stringify(art,null,2)+'\n';await writeFile(join(f.repo,'content/art.json'),peerArt);git(f.repo,['commit','-am','Peer art']);git(f.repo,['push','origin',branch]);
  await syncStudio({...f.options,build:fakeBuild});assert.equal(await readFile(join(f.repo,'content/art.json'),'utf8'),peerArt);
  await rm(join(f.data,'github-base.json'));await writeFile(join(f.data,'content/story.txt'),'Legacy edited data');await initializeStudioSyncBase(f.data,f.repo);
  await assert.rejects(()=>syncStudio(f.options),/尚無工作室同步基準/);assert.equal(await readFile(join(f.data,'content/story.txt'),'utf8'),'Legacy edited data');
 }finally{await rm(f.root,{recursive:true,force:true});}
});

test('survival food upgrades preserve authored effects and back up factory definitions',async()=>{
 const f=await fixture();try{const path=join(f.data,'content/items.json'),items=JSON.parse(await readFile(path,'utf8'));const soup=items.items.find(i=>i.id==='vegetable_soup'),water=items.items.find(i=>i.id==='drinking_water'),can=items.items.find(i=>i.id==='canned_food');soup.name='自訂湯名';soup.effects={hp:35,energy:25};water.effects={energy:15};can.effects={hp:99,energy:20};const original=JSON.stringify(items);await writeFile(path,original);await initializeSurvivalItems(f.data,f.repo);const upgraded=JSON.parse(await readFile(path,'utf8'));assert.equal(upgraded.items.find(i=>i.id==='vegetable_soup').name,'自訂湯名');assert.equal(upgraded.items.find(i=>i.id==='vegetable_soup').effects.satiety,25);assert.equal(upgraded.items.find(i=>i.id==='drinking_water').effects.hydration,40);assert.deepEqual(upgraded.items.find(i=>i.id==='canned_food').effects,{hp:99,energy:20});assert.equal(await readFile(join(f.data,'survival-items-migration.json'),'utf8'),original);const first=await readFile(path,'utf8');await initializeSurvivalItems(f.data,f.repo);assert.equal(await readFile(path,'utf8'),first);}finally{await rm(f.root,{recursive:true,force:true});}
});
