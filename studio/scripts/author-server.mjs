import {trials} from './book-preview.mjs';
import {bookStore} from './book-store.mjs';
import {chefAction} from './chef-preview.mjs';
import {realpathSync} from 'node:fs';
import {registeredModuleFiles} from '../../scripts/module-files.mjs';
import {applyCamperArt,CAMPER_OBJECT_NAMES} from '../../src/camper-art.js';
import {validateVisualPack} from '../../src/visual-system.js';
import http from 'node:http';
import {readFile,writeFile,rename} from 'node:fs/promises';
import {createHash,randomBytes} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {validateArt} from '../../src/art-config.js';
import {validateCharacters,assertCharacterReferences} from '../../src/npc-content.js';
import {validateWorld,assertWorldCharacters} from '../../src/world-content.js';
import {parseStory} from '../../src/story-content.js';
import {buildPlayer} from '../../scripts/build.mjs';
const root=new URL('../../',import.meta.url),storyFile=new URL('content/story.txt',root);
const hash=text=>createHash('sha256').update(text).digest('hex');
export function createAuthorServer({dataRoot=root,showLogout=false,readStory=()=>readFile(new URL('content/story.txt',dataRoot),'utf8'),writeStory=async text=>{const temp=new URL('content/.story-writing.txt',dataRoot);await writeFile(temp,text);await rename(temp,new URL('content/story.txt',dataRoot));},build=text=>buildPlayer(text,{contentRoot:dataRoot,outputRoot:dataRoot}),readArt=()=>readFile(new URL('content/art.json',dataRoot),'utf8'),writeArt=async text=>{const temp=new URL('content/.art-writing.json',dataRoot);await writeFile(temp,text);await rename(temp,new URL('content/art.json',dataRoot));},buildArt=()=>build(),readCharacters=()=>readFile(new URL('content/characters.json',dataRoot),'utf8'),writeCharacters=async text=>{const temp=new URL('content/.characters-writing.json',dataRoot);await writeFile(temp,text);await rename(temp,new URL('content/characters.json',dataRoot));},buildCharacters=()=>build(),readWorld=()=>readFile(new URL('content/world.json',dataRoot),'utf8'),writeWorld=async text=>{const temp=new URL('content/.world-writing.json',dataRoot);await writeFile(temp,text);await rename(temp,new URL('content/world.json',dataRoot));},buildWorld=()=>build(),readVisuals=()=>readFile(new URL('content/visuals.json',dataRoot),'utf8'),writeVisuals=async text=>{const temp=new URL('content/.visuals-writing.json',dataRoot);await writeFile(temp,text);await rename(temp,new URL('content/visuals.json',dataRoot));},buildVisuals=()=>build()}={}){
 const books=bookStore(dataRoot),trial=trials(dataRoot);
 const token=randomBytes(32).toString('hex');let writing=false;
 const files={...Object.fromEntries(registeredModuleFiles().map(file=>['/'+file,file])),'/content/items.js':'content/items.js','/content/cards.js':'content/cards.js','/content/zombies.js':'content/zombies.js','/content/furniture.js':'content/furniture.js','/content/recipes.js':'content/recipes.js','/content/quests.js':'content/quests.js','/content/events.js':'content/events.js','/content/sites.js':'content/sites.js','/core/game.js':'core/game.js','/core/save.js':'core/save.js','/core/hooks.js':'core/hooks.js','/core/ui.js':'core/ui.js','/src/unified-core.js':'src/unified-core.js','/src/studio-nav.js':'src/studio-nav.js','/src/studio-drafts.js':'src/studio-drafts.js','/src/camper-art.js':'src/camper-art.js','/assets/rv/interactive-objects/bed.png':'assets/rv/interactive-objects/bed.png','/assets/rv/interactive-objects/plants.png':'assets/rv/interactive-objects/plants.png','/assets/rv/interactive-objects/kitchen.png':'assets/rv/interactive-objects/kitchen.png','/assets/rv/interactive-objects/chair.png':'assets/rv/interactive-objects/chair.png','/assets/rv/interactive-objects/basket.png':'assets/rv/interactive-objects/basket.png','/play-mobile.html':'play-mobile.html','/relationship-demo.html':'relationship-demo.html','/maps.html':'maps.html','/src/maps-editor.js':'src/maps-editor.js','/src/world-content.js':'src/world-content.js','/content/world.json':'content/world.json','/characters.html':'characters.html','/src/characters-editor.js':'src/characters-editor.js','/src/npc-content.js':'src/npc-content.js','/src/tutorial.js':'src/tutorial.js','/content/characters.json':'content/characters.json','/art.html':'art.html','/src/art-editor.js':'src/art-editor.js','/src/art-config.js':'src/art-config.js','/preview':'index.html','/src/story-reader.js':'src/story-reader.js','/src/traveler-profiles.js':'src/traveler-profiles.js','/src/room-3d.js':'src/room-3d.js','/src/room-3d.css':'src/room-3d.css','/src/entry-screen.js':'src/entry-screen.js','/src/entry-screen.css':'src/entry-screen.css','/src/furniture.js':'src/furniture.js','/src/furniture-editor.js':'src/furniture-editor.js','/src/arrival.js':'src/arrival.js','/src/camper-home.js':'src/camper-home.js','/src/relationships.js':'src/relationships.js','/src/bond-scene.js':'src/bond-scene.js','/src/bond-face.css':'src/bond-face.css','/src/relationship-ui.js':'src/relationship-ui.js','/src/travel-map.css':'src/travel-map.css','/src/quests.js':'src/quests.js','/src/quest-ui.js':'src/quest-ui.js','/src/quests.css':'src/quests.css','/src/item-effects.js':'src/item-effects.js','/src/travel-map.js':'src/travel-map.js','/src/visual-system.js':'src/visual-system.js','/content/visuals.json':'content/visuals.json','/content/avatar-art.json':'content/avatar-art.json','/src/avatar-art.js':'src/avatar-art.js','/src/avatar.js':'src/avatar.js','/src/survival.js':'src/survival.js','/src/survival-ui.js':'src/survival-ui.js','/src/survival.css':'src/survival.css','/src/inventory.js':'src/inventory.js','/src/inventory-ui.js':'src/inventory-ui.js','/src/inventory.css':'src/inventory.css','/content/items.json':'content/items.json','/src/rebirth-journal.js':'src/rebirth-journal.js','/src/rebirth-content.js':'src/rebirth-content.js','/src/rebirth-chapter.js':'src/rebirth-chapter.js','/src/rebirth-economy.js':'src/rebirth-economy.js','/src/rebirth.js':'src/rebirth.js','/src/rebirth-ui.js':'src/rebirth-ui.js','/src/rebirth.css':'src/rebirth.css','/src/test-session.js':'src/test-session.js','/src/test-session.css':'src/test-session.css','/src/character-dossier.js':'src/character-dossier.js','/src/player-navigation.js':'src/player-navigation.js','/src/game.js':'src/game.js','/src/world-scenes.js':'src/world-scenes.js','/src/character-stage.js':'src/character-stage.js','/src/movement.js':'src/movement.js','/src/depth-world.js':'src/depth-world.js','/src/camper-quilt.js':'src/camper-quilt.js','/src/garden-growth.js':'src/garden-growth.js','/src/garden-surfaces.js':'src/garden-surfaces.js','/src/camper-routine.js':'src/camper-routine.js','/src/composed-objects.js':'src/composed-objects.js','/src/composed-room.js':'src/composed-room.js','/src/room-grid.js':'src/room-grid.js','/src/room-furniture.js':'src/room-furniture.js','/src/cooking-game.js':'src/cooking-game.js','/content/art.json':'content/art.json','/content/story.txt':'content/story.txt','/':'author.html','/author.html':'author.html','/src/author.js':'src/author.js','/src/style.css':'src/style.css','/src/story-content.js':'src/story-content.js'};
 for(const path of ['src/decor-scene.js','mods/farm-state.js','core/slots.js','content/runtime.js','content/validate.js','src/title-screen.js','src/content-inspector.js','src/chapter-card-battle.js','src/chapter-card-ui.js','src/chapter-card-trial.js'])files['/'+path]=path;
 for(const page of ['author.html','art.html','characters.html','maps.html'])files['/studio/'+page]='studio/'+page;
 for(const f of ['classic.html','src/desk.js','src/desk-model.js','src/desk.css','book.html','src/book.js','src/book.css','src/book-model.js','src/sister-model.js','src/sister.js','src/card-base.js','src/card-model.js','src/card-editor.js','src/debug-model.js','src/debug.js','src/debug.css','src/studio-nav.js','registry/book.json','registry/images.json','registry/card-art.json','registry/characters.json','src/spawn-gallery.js','src/chef.js'])files['/studio/'+f]='studio/'+f;
 files['/studio/']=files['/studio/index.html']='studio/index.html';
 for(const image of ['entry/mobile/slide-0','entry/mobile/slide-1','characters/dog/portrait-mobile','region-map/pine-region-muted']){
  files['/assets/'+image+'.webp']='assets/'+image+'.webp';
 }
 return http.createServer(async(req,res)=>{
 const json=(status,data)=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});res.end(JSON.stringify(data));};
 try{
  const host=req.headers.host,port=req.socket.localPort;if(![`127.0.0.1:${port}`,`localhost:${port}`].includes(host)){json(403,{error:'開發者工具僅允許本機存取。'});return;}
  const path=new URL(req.url,`http://${host}`).pathname;
  if(path==='/api/book'||path==='/api/book/test'){
   if(req.method==='GET')return json(200,await books.read());
   if(req.method!=='PUT'||req.headers.origin!=='http://'+host||req.headers['x-author-token']!==token||req.headers['content-type']!=='application/json')
    return json(403,{error:'請從工作室儲存草稿。'});
   const chunks=[];let size=0;
   for await(const part of req){size+=part.length;if(size>8000000)return json(413,{error:'草稿超過 8 MB。'});chunks.push(part)}
   if(writing)return json(409,{error:'工作室忙碌，請重試。'});
   writing=true;
   try{const input=JSON.parse(Buffer.concat(chunks).toString('utf8'));return json(200,path==='/api/book'?await books.save(input):await trial(await books.read(),input))}
   catch(e){return json(400,{error:e.message})}
   finally{writing=false}
  }
  if(path==='/api/chef'){
   if(req.method!=='POST'||req.headers.origin!=='http://'+host||req.headers['x-author-token']!==token||req.headers['content-type']!=='application/json')
    return json(403,{error:'請從本機工作室操作。'});
   let body='';
   for await(const chunk of req){
    body+=chunk;
    if(body.length>5600000)return json(413,{error:'圖檔超過 4 MiB。'});
   }
   if(writing)return json(409,{error:'工作室忙碌，請稍後再試。'});
   writing=true;
   try{return json(200,await chefAction(JSON.parse(body)))}
   catch(e){return json(400,{error:e.cmd||e.code?'外部指令失敗，請檢查 Git 狀態、快照、Spawn 登入與連線。':e.message})}
   finally{writing=false}
  }
  if(path==='/api/camper-art'){
   if(req.method==='GET'){const text=await readVisuals(),pack=validateVisualPack(JSON.parse(text));if(!pack.composedRoom||!pack.composedObjects){json(409,{error:'這份素材尚未設定互動房車。'});return;}const factory=JSON.parse(await readFile(new URL('content/visuals.json',root),'utf8')),room=pack.composedRoom,objects=await Promise.all(pack.composedObjects.layers.map(async layer=>({id:layer.id,name:CAMPER_OBJECT_NAMES[layer.id],frame:layer.frame,defaultImage:layer.asset?'data:image/png;base64,'+(await readFile(new URL('.'+layer.asset,root))).toString('base64'):factory.composedObjects?.layers.find(l=>l.id===layer.id)?.image||null,image:layer.image||(layer.asset?'data:image/png;base64,'+(await readFile(new URL('.'+layer.asset,root))).toString('base64'):null)})));json(200,{revision:hash(text),background:{image:room.image,defaultImage:factory.composedRoom.image,width:room.width,height:room.height},objects});return;}
   if(req.method!=='PUT'){json(405,{error:'Method not allowed'});return;}
   if(req.headers.origin!==`http://${host}`||req.headers['x-author-token']!==token||!req.headers['content-type']?.startsWith('application/json')){json(403,{error:'請從工作室儲存房車美術。'});return;}
   let body='';for await(const chunk of req){body+=chunk;if(Buffer.byteLength(body)>36000000){json(413,{error:'房車圖片總量過大。'});return;}}
   if(writing){json(409,{error:'專案正在儲存，請稍後再試。'});return;}writing=true;
   try{const previous=await readVisuals();let data,next;try{data=JSON.parse(body);if(data.revision!==hash(previous)){json(409,{error:'房車素材已在其他視窗更新，請先下載備份再重新載入。'});return;}const factory=JSON.parse(await readFile(new URL('content/visuals.json',root),'utf8'));next=validateVisualPack(applyCamperArt(JSON.parse(previous),data.changes,factory));}catch(error){json(400,{error:error.message});return;}await writeVisuals(JSON.stringify(next)+'\n');try{await buildVisuals();}catch(error){await writeVisuals(previous);try{await buildVisuals();}catch{}throw error;}json(200,{revision:hash(JSON.stringify(next)+'\n')});}finally{writing=false;}return;
  }
  if(path==='/api/world'){
   if(req.method==='GET'){const text=await readWorld();json(200,{config:validateWorld(JSON.parse(text)),revision:hash(text)});return;}
   if(req.method!=='PUT'){json(405,{error:'Method not allowed'});return;}
   if(req.headers.origin!==`http://${host}`||req.headers['x-author-token']!==token||!req.headers['content-type']?.startsWith('application/json')){json(403,{error:'請從本機開發者工具儲存。'});return;}
   let body='';for await(const chunk of req){body+=chunk;if(Buffer.byteLength(body)>28000000){json(413,{error:'世界設定過大。'});return;}}
   let data,config;try{data=JSON.parse(body);config=validateWorld(data.config);assertWorldCharacters(config,validateCharacters(JSON.parse(await readCharacters())));}catch(e){json(400,{error:e.message});return;}
   if(writing){json(409,{error:'專案正在儲存，請稍後重試。'});return;}writing=true;
   try{const previous=await readWorld();if(data.revision!==hash(previous)){json(409,{error:'地圖資料已被其他視窗更新。請先備份，再重新載入合併。'});return;}try{assertWorldCharacters(config,validateCharacters(JSON.parse(await readCharacters())));}catch(e){json(400,{error:e.message});return;}const text=JSON.stringify(config,null,2)+'\n';await writeWorld(text);try{await buildWorld();}catch(error){await writeWorld(previous);try{await buildWorld();}catch{}throw error;}json(200,{revision:hash(text)});}finally{writing=false;}return;
  }
  if(path==='/api/characters'){
   if(req.method==='GET'){const text=await readCharacters();json(200,{config:validateCharacters(JSON.parse(text)),revision:hash(text)});return;}
   if(req.method!=='PUT'){json(405,{error:'Method not allowed'});return;}
   if(req.headers.origin!==`http://${host}`||req.headers['x-author-token']!==token||!req.headers['content-type']?.startsWith('application/json')){json(403,{error:'請從本機開發者工具儲存。'});return;}
   let body='';for await(const chunk of req){body+=chunk;if(Buffer.byteLength(body)>18000000){json(413,{error:'角色資料過大。'});return;}}
   let data,config;try{data=JSON.parse(body);config=validateCharacters(data.config);assertWorldCharacters(validateWorld(JSON.parse(await readWorld())),config);assertCharacterReferences(await readStory(),config);}catch(e){json(400,{error:e.message});return;}
   if(writing){json(409,{error:'專案正在儲存，請稍後重試。'});return;}writing=true;
   try{const previous=await readCharacters();if(data.revision!==hash(previous)){json(409,{error:'角色資料已被其他視窗更新。請先下載備份，再重新載入合併。'});return;}try{assertWorldCharacters(validateWorld(JSON.parse(await readWorld())),config);assertCharacterReferences(await readStory(),config);}catch(e){json(400,{error:e.message});return;}const text=JSON.stringify(config,null,2)+'\n';await writeCharacters(text);try{await buildCharacters();}catch(error){await writeCharacters(previous);try{await buildCharacters();}catch{}throw error;}json(200,{revision:hash(text)});}finally{writing=false;}return;
  }
  if(path==='/api/art'){
   if(req.method==='GET'){const text=await readArt();json(200,{config:validateArt(JSON.parse(text)),revision:hash(text)});return;}
   if(req.method!=='PUT'){json(405,{error:'Method not allowed'});return;}
   if(req.headers.origin!==`http://${host}`||req.headers['x-author-token']!==token||!req.headers['content-type']?.startsWith('application/json')){json(403,{error:'請從本機開發者工具儲存。'});return;}
   let body='';for await(const chunk of req){body+=chunk;if(Buffer.byteLength(body)>18000000){json(413,{error:'美術設定過大。'});return;}}
   let data,config;try{data=JSON.parse(body);config=validateArt(data.config);}catch(e){json(400,{error:e.message});return;}
   if(writing){json(409,{error:'專案正在儲存，請稍後重試。'});return;}writing=true;
   try{const previous=await readArt();if(data.revision!==hash(previous)){json(409,{error:'美術設定已被更新。請先下載設定備份，再重新載入合併。'});return;}const text=JSON.stringify(config,null,2)+'\n';await writeArt(text);try{await buildArt();}catch(error){await writeArt(previous);try{await buildArt();}catch{}throw error;}json(200,{revision:hash(text)});}finally{writing=false;}return;
  }
  if(path==='/api/story'){
   if(req.method==='GET'){const text=await readStory();json(200,{text,revision:hash(text)});return;}
   if(req.method!=='PUT'){json(405,{error:'Method not allowed'});return;}
   if(req.headers.origin!==`http://${host}`||req.headers['x-author-token']!==token||!req.headers['content-type']?.startsWith('application/json')){json(403,{error:'請從本機開發者工作室儲存。'});return;}
   let body='';for await(const chunk of req){body+=chunk;if(Buffer.byteLength(body)>500000){json(413,{error:'劇本內容過大。'});return;}}
   let data,chapters;try{data=JSON.parse(body);chapters=parseStory(data.text);assertCharacterReferences(data.text,validateCharacters(JSON.parse(await readCharacters())));}catch(e){json(400,{error:e.message});return;}
   if(writing){json(409,{error:'另一份劇本正在儲存，請稍後重新載入。'});return;}writing=true;
   try{const previous=await readStory();if(data.revision!==hash(previous)){json(409,{error:'專案劇本已被其他視窗更新。請先下載備份，再重新載入合併。'});return;}try{assertCharacterReferences(data.text,validateCharacters(JSON.parse(await readCharacters())));}catch(e){json(400,{error:e.message});return;}await writeStory(data.text);try{await build(data.text);}catch(error){await writeStory(previous);try{await build();}catch{}throw error;}json(200,{revision:hash(data.text),chapters:chapters.length});}finally{writing=false;}return;
  }
  if(req.method!=='GET'||!files[path]){res.writeHead(404).end('Not found');return;}
  let body=await readFile(new URL(files[path],files[path].startsWith('content/')||['play-mobile.html','relationship-demo.html'].includes(files[path])?dataRoot:root),(path.endsWith('.png')||path.endsWith('.webp'))?undefined:'utf8').catch(error=>{if(path==='/content/items.json'&&error.code==='ENOENT')return readFile(new URL('content/items.json',root),'utf8');throw error;});const editor=path==='/studio/classic.html'||path==='/studio/book.html'||path==='/'||['author.html','art.html','characters.html','maps.html'].some(page=>path==='/'+page||path==='/studio/'+page);
  if(editor)body=body.replace('__TOKEN__',token);
  if(showLogout&&(editor||files[path]==='studio/index.html'))body=body.replace('</body>','<form method="post" action="/logout" style="position:fixed;right:12px;top:10px;z-index:9999"><button style="padding:8px 14px;background:#243c2c;color:#f3e1bc;border:1px solid #8c825f;border-radius:8px">登出</button></form></body>');
  const type=path.endsWith('.webp')?'image/webp':path.endsWith('.png')?'image/png':path.endsWith('.js')?'text/javascript':path.endsWith('.css')?'text/css':path.endsWith('.json')?'application/json':path.endsWith('.txt')?'text/plain':'text/html';res.writeHead(200,{'Content-Type':type+'; charset=utf-8','Cache-Control':'no-store','Content-Security-Policy':path.endsWith('/maps.html')&&new URL(req.url,`http://${host}`).searchParams.get('embedded')==='1'?"frame-ancestors 'self'":"frame-ancestors 'none'",'X-Content-Type-Options':'nosniff'});res.end(body);
 }catch(e){json(500,{error:'儲存或建置未完成：'+e.message+'。請保留文字備份，確認專案檔案後重試。'});}
 });
}
if(process.argv[1]&&import.meta.url===pathToFileURL(realpathSync(process.argv[1])).href){const port=Number(process.env.AUTHOR_PORT)||3001;createAuthorServer().listen(port,'127.0.0.1',()=>console.log(`Developer story studio running on local port ${port}. Does not publish.`));}
