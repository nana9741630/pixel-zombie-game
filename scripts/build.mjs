import {packEmbeddedMedia,reviveEmbeddedMedia} from './embedded-content.mjs';
import {registeredModuleFiles} from './module-files.mjs';
import {resolveBuildRevision} from './build-version.mjs';
import {validateContentTables,CONTENT_TABLES} from './check-content.mjs';
import {ITEM_CATALOG} from '../content/items.js';
import {createHash} from 'node:crypto';
import {interactionAnchor,nearestInteraction} from '../src/movement.js';
import {validateItems} from '../src/inventory.js';
import {validateAvatarArt} from '../src/avatar-art.js';
import {readFile,writeFile,copyFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {validateArt} from '../src/art-config.js';
import {validateCharacters,assertCharacterReferences} from '../src/npc-content.js';
import {validateWorld,assertWorldCharacters} from '../src/world-content.js';
import {validateVisualPack,visualFingerprint} from '../src/visual-system.js';
import {parseStory,escapeHTML} from '../src/story-content.js';
import {encodeEmbeddedContent,embeddedContentDecoder,compactVisualAtlases,expandVisualAtlases,compactPlayerCSS} from './embedded-content.mjs';
const root=new URL('../',import.meta.url);
// Omit optional identifier-key quotes only; all values and image bytes are retained.
export const playerDataLiteral=value=>JSON.stringify(value).replace(/([{,])"([A-Za-z_$][\w$]*)":/g,(_,open,key)=>open+(key==='__proto__'?'["__proto__"]':key)+':');
const dataLiteral=playerDataLiteral;
const stripModule=code=>code.replace(/^import[^\n]+\n/gm,'').replace(/^export \{[^\n]+\n/gm,'').replace(/^export /gm,'').replace(/^(?:\s*\/\/[^\n]*(?:\n|$))+/,'');
export async function buildPlayer(storyText=undefined,{contentRoot=root,outputRoot=root}={}){
 validateContentTables();
 const revision=resolveBuildRevision(root);
 const read=path=>readFile(new URL(path,path.startsWith('content/')&&!path.endsWith('.js')?contentRoot:root),'utf8');
 const text=storyText??await read('content/story.txt');parseStory(text);
 const world=validateWorld(JSON.parse(await read('content/world.json')));
 const worldModule=stripModule(await read('src/world-content.js'));
 const characterConfig=validateCharacters(JSON.parse(await read('content/characters.json')));assertCharacterReferences(text,characterConfig);assertWorldCharacters(world,characterConfig);
 const npcs=stripModule(await read('src/npc-content.js'));
 const tutorial=stripModule(await read('src/tutorial.js'));
 const css=(await read('src/style.css')).replace(/^@import[^;]+;\s*/gm,'')+'\n'+await read('src/entry-screen.css')+'\n'+await read('src/room-3d.css')+'\n'+await read('src/inventory.css')+'\n'+await read('src/survival.css')+'\n'+await read('src/travel-map.css')+'\n'+await read('src/quests.css')+'\n'+await read('src/bond-face.css')+'\n'+await read('src/test-session.css')+'\n'+await read('src/rebirth.css');
 const coreCode=(await Promise.all(['core/hooks.js','core/save.js','core/game.js','core/ui.js','src/unified-core.js'].map(read))).map(stripModule).join('\n');
 const survivalCode=stripModule(await read('src/survival.js'));
 const survivalUI=stripModule(await read('src/survival-ui.js'));
 const inventoryCode=stripModule(await read('src/inventory.js'));
 const itemEffects=stripModule(await read('src/item-effects.js'));
 const questsCode=stripModule(await read('src/quests.js'));
 const questsUI=stripModule(await read('src/quest-ui.js'));
 const rebirthModules=(await Promise.all(registeredModuleFiles().map(path=>readFile(new URL(path,root),'utf8')))).map(stripModule).join('\n');
 const rebirthContent=stripModule(await read('src/rebirth-content.js'));
 const chapterCards=stripModule(await read('src/chapter-card-battle.js'))+'\n'+stripModule(await read('src/chapter-card-ui.js'));
 const rebirthChapter=stripModule(await read('src/rebirth-chapter.js'));
 const rebirthEconomy=stripModule(await read('src/rebirth-economy.js'));
 const rebirth=stripModule(await read('src/rebirth.js'));
 const rebirthJournal=stripModule(await read('src/rebirth-journal.js'));
 const rebirthUI=stripModule(await read('src/rebirth-ui.js'));
 const testSession=stripModule(await read('src/test-session.js'))+'\n'+stripModule(await read('src/chapter-card-trial.js'));
 const fuelTrialCode=stripModule(await read('src/fuel-trial.js'))+'\n'+stripModule(await read('src/fuel-trial-ui.js'));
 const inventoryUI=stripModule(await read('src/inventory-ui.js'));
 const legacyItems=validateItems(JSON.parse(await read('content/items.json').catch(error=>{if(error.code!=='ENOENT')throw error;return readFile(new URL('content/items.json',root),'utf8');})));
 // Preserve independently authored studio content roots; the project defaults come from JS tables.
 const itemData=new URL(contentRoot).href===root.href?structuredClone(ITEM_CATALOG):Object.fromEntries(Object.entries(legacyItems).filter(([key])=>key!=='art'));
 const items=validateItems({...legacyItems,...itemData});
 const contentCode=Object.fromEntries(Object.entries(CONTENT_TABLES).map(([file,table])=>[file,Object.entries(table).map(([name,value])=>typeof value==='function'?`const ${name}=${value.toString()};`:`${name==='TUTORIAL_REWARD'?'let':'const'} ${name}=${dataLiteral(name==='ITEM_CATALOG'?itemData:value)};`).join('\n')]));
 const art=validateArt(JSON.parse(await read('content/art.json')));
 const camper=stripModule(await read('src/camper-home.js'));
 const roomGrid=stripModule(await read('src/room-grid.js'));
 const roomSolids=stripModule(await read('src/room-3d.js')).replace(/\broomCamera\b/g,'legacySolidCamera');
 const isometricArtCode=stripModule(await read('src/isometric-art.js'));
 const isometricRoom=stripModule(await read('src/isometric-room.js'));
 const isometricInterior=stripModule(await read('src/isometric-interior.js'));
 const isometricCamper=stripModule(await read('src/isometric-camper.js'));
 const composedObjects=stripModule(await read('src/composed-objects.js'));
 const decorSceneCode=stripModule(await read('src/decor-scene.js'));
 const composedRoom=stripModule(await read('src/composed-room.js'));
 const camperRoutineCode=stripModule(await read('src/camper-routine.js'));
 const gardenGrowthCode=stripModule(await read('src/garden-growth.js'));
 const gardenSurfacesCode=stripModule(await read('src/garden-surfaces.js'));
 const quiltCode=stripModule(await read('src/camper-quilt.js'));
 const roomFurniture=stripModule(await read('src/room-furniture.js'));
 const depth=stripModule(await read('src/depth-world.js'));
 const dossierCode=stripModule(await read('src/character-dossier.js'));
 const navigationCode=stripModule(await read('src/player-navigation.js'));
 const artModule=stripModule(await read('src/art-config.js'));
 const content=stripModule(await read('src/story-content.js'));
 const cooking=stripModule(await read('src/cooking-game.js'));
 const movement=[interactionAnchor.toString(),nearestInteraction.toString()].join('\n');
 const characters=stripModule(await read('src/character-stage.js'));
 const scenes=stripModule(await read('src/world-scenes.js'));
 const reader=stripModule(await read('src/story-reader.js'));
 const profiles=stripModule(await read('core/slots.js'));
 const runtimeNamespaces=Object.entries(CONTENT_TABLES).map(([name,table])=>`const runtimeTable_${name}={${Object.keys(table).map(key=>key==='TUTORIAL_REWARD'?`get TUTORIAL_REWARD(){return TUTORIAL_REWARD;}`:key).join(',')}};`).join('\n');
 const contentTools=runtimeNamespaces+'\n'+stripModule(await read('content/validate.js'))+'\n'+stripModule(await read('content/runtime.js')).replace('const RUNTIME_TABLES={items,cards,zombies,furniture,recipes,quests,events,sites};','const RUNTIME_TABLES={'+Object.keys(CONTENT_TABLES).map(name=>name+':runtimeTable_'+name).join(',')+'};')+'\n'+stripModule(await read('src/content-inspector.js'));
 const entry=stripModule(await read('src/title-screen.js'));
 const buildInfo=stripModule(await read('src/build-info.js'));
 const furniture=stripModule(await read('src/furniture.js'));
 const furnitureEditor=stripModule(await read('src/furniture-editor.js'));
 const arrival=stripModule(await read('src/arrival.js'));
 const bondScene=stripModule(await read('src/bond-scene.js'));
 const relationships=stripModule(await read('src/relationships.js'));
 const relationshipUI=stripModule(await read('src/relationship-ui.js'));
 const avatarArt=validateAvatarArt(JSON.parse(await read('content/avatar-art.json')));
 const avatarArtModule=stripModule(await read('src/avatar-art.js'));
 const avatarModule=stripModule(await read('src/avatar.js'));
 const travel=stripModule(await read('src/travel-map.js'));
 const visuals=validateVisualPack(JSON.parse(await read('content/visuals.json')));
 const sourceVisuals=JSON.parse(await readFile(new URL('content/visuals.json',root),'utf8'));
 for(const key of ['isoRoom','isoFurniture'])if(visuals[key]?.image===sourceVisuals[key]?.image){const isRoom=key==='isoRoom',path=isRoom?'room-mobile.webp':'furniture-mobile.webp',oldWidth=visuals[key].width,oldHeight=visuals[key].height,width=isRoom?640:800,height=isRoom?800:800;visuals[key]={...visuals[key],width,height,image:'data:image/webp;base64,'+(await readFile(new URL('assets/rv/isometric/'+path,root))).toString('base64'),frames:visuals[key].frames.map(([x,y,w,h])=>[x/oldWidth*width,y/oldHeight*height,w/oldWidth*width,h/oldHeight*height])};}
 for(const key of ['decorRoom','decorDirections'])if(visuals[key]?.image===sourceVisuals[key]?.image){const path=key==='decorRoom'?'empty-room-mobile.webp':'directions-compact.webp';visuals[key].image='data:image/webp;base64,'+(await readFile(new URL('assets/rv/decor/'+path,root))).toString('base64');if(key==='decorRoom'){visuals[key].width=471;visuals[key].height=836;visuals[key].frames=[[0,0,471,836]];}else{visuals[key].width=640;visuals[key].height=640;visuals[key].frames=JSON.parse(await readFile(new URL('assets/rv/decor/mobile-frames.json',root),'utf8')).map(r=>r.map(n=>n*.8));}}
 const factoryEntry=JSON.parse(await readFile(new URL('content/art.json',root),'utf8')).entry;
 for(let i=0;i<art.entry.slides.length;i++)if(art.entry.slides[i].image===factoryEntry.slides[i]?.image)art.entry.slides[i].image='data:image/webp;base64,'+(await readFile(new URL('assets/entry/mobile/slide-'+i+'.webp',root))).toString('base64');
 const factoryObjects=JSON.parse(await readFile(new URL('content/visuals.json',root),'utf8')).composedObjects;
 for(const layer of visuals.composedObjects?.layers||[]){if(layer.asset){const bytes=await readFile(new URL('.'+layer.asset,root)),hash=createHash('sha256').update(bytes).digest('hex'),factory=factoryObjects?.layers.find(l=>l.id===layer.id),knownOld=factoryObjects?.previousAssetHashes?.[layer.id]?.includes(layer.assetHash)&&factory?.assetHash===hash&&visuals.composedObjects.sourceHash===factoryObjects.sourceHash&&JSON.stringify([layer.frame,layer.rows])===JSON.stringify([factory.frame,factory.rows]);if(!layer.image&&hash!==layer.assetHash&&!knownOld)layer.image='data:image/png;base64,'+bytes.toString('base64');delete layer.asset;delete layer.assetHash;}}
 if(visuals.composedObjects)delete visuals.composedObjects.previousAssetHashes;
 delete visuals.roomLayout; // Legacy projective surface atlas is not part of the fixed illustration scene.
 if(visuals.gardenGrowth?.integratedSoil)delete visuals.gardenPlanter; // Unused by combined soil cards; source/custom legacy art remains intact.
 // The isometric room shares these material tiles with every movable solid.
 if(visuals.materials?.image===sourceVisuals.materials?.image)visuals.materials={...visuals.materials,width:320,height:320,frames:visuals.materials.frames.map(r=>r.map(n=>n/2)),image:'data:image/webp;base64,'+(await readFile(new URL('assets/room-3d/materials-mobile.webp',root))).toString('base64')};
 // Compact only the exact factory wall atlas in portable downloads. Originals and
 // custom art are untouched; pixels keep their original dimensions/frame rectangles.
 const factoryWalls=await readFile(new URL('assets/rv/muted-natural/room-atlas.webp',root));
 const mobileWalls=await readFile(new URL('assets/rv/muted-natural/room-atlas-legacy-compact.webp',root));
 for(const key of ['room','roomBack','roomLeft','roomRight'])if(visuals[key]&&Buffer.from(visuals[key].image.split(',')[1],'base64').equals(factoryWalls)){visuals[key].image='data:image/webp;base64,'+mobileWalls.toString('base64');visuals[key].restoreFrameSize=true;}
 const emptyRoomSource=await readFile(new URL('assets/rv/interactive-bed/room.webp',root));if(visuals.composedRoom&&Buffer.from(visuals.composedRoom.image.split(',')[1],'base64').equals(emptyRoomSource)){const layersMatch=visuals.composedObjects?.sourceHash===visualFingerprint(visuals.composedRoom.image);visuals.composedRoom.image='data:image/webp;base64,'+(await readFile(new URL('assets/rv/interactive-bed/room-legacy-compact.webp',root))).toString('base64');visuals.composedRoom.restoreFrameSize=true;if(layersMatch)visuals.composedObjects.sourceHash=visualFingerprint(visuals.composedRoom.image);}
 // The dog portrait is displayed at thumbnail size; retain sharp pixel edges and
 // keep full-resolution originals and all authored images/crops untouched.
 const dogSource=await readFile(new URL('assets/characters/dog/portrait.webp',root));
 if(visuals.dogPortrait&&visuals.dogPortrait.width===1254&&visuals.dogPortrait.height===1254&&JSON.stringify(visuals.dogPortrait.frames)===JSON.stringify([[0,0,1254,1254]])&&Buffer.from(visuals.dogPortrait.image.split(',')[1],'base64').equals(dogSource))visuals.dogPortrait={...visuals.dogPortrait,width:512,height:512,frames:[[0,0,512,512]],image:'data:image/webp;base64,'+(await readFile(new URL('assets/characters/dog/portrait-mobile.webp',root))).toString('base64')};
 const visualModule=stripModule(await read('src/visual-system.js'));
 const game=(await read('src/game.js')).replace(/^import[^\n]+\n/gm,'');
 const originalPayloads={officialItems:{art:items.art},officialStoryText:text,officialAvatarArt:avatarArt,officialVisuals:compactVisualAtlases(visuals),officialArt:art,officialCharacters:characterConfig,officialWorld:world};
 const {payloads,media,marker}=packEmbeddedMedia(originalPayloads);
 let playerGame=game;
 for(const [key,value]of Object.entries(payloads)){
  const literal=`reviveEmbeddedMedia(${dataLiteral(value)},embeddedMedia,${JSON.stringify(marker)})`;
  playerGame=playerGame.replace(new RegExp('^const '+key+'=await fetch[^\\n]+','m'),()=>`const ${key}=${key==='officialVisuals'?'expandVisualAtlases(':''}${literal}${key==='officialVisuals'?')':''};`);
 }

 const moduleSource=`${contentCode.items}\n${coreCode}\n${contentCode.recipes}\n${inventoryCode}\n${itemEffects}\n${contentCode.quests}\n${questsCode}\n${questsUI}\n${contentCode.sites}\n${survivalCode}\n${survivalUI}\n${contentCode.cards}\n${contentCode.zombies}\n${contentCode.events}\n${rebirthContent}\n${rebirth}\n${chapterCards}\n${rebirthChapter}\n${rebirthEconomy}\n${rebirthJournal}\n${rebirthUI}\n${testSession}\n${fuelTrialCode}\n${inventoryUI}\n${avatarModule}\n${avatarArtModule}\n${contentCode.furniture}\n${roomGrid}\n${composedObjects}\n${composedRoom}\n${decorSceneCode}\n${camperRoutineCode}\n${gardenGrowthCode}\n${gardenSurfacesCode}\n${quiltCode}\n${roomFurniture}\n${visualModule}\n${travel}\n${cooking}\n${camper}\n${depth}\n${movement}\n${characters}\n${artModule}\n${navigationCode}\n${dossierCode}\n${worldModule}\n${relationships}\n${npcs}\n${tutorial}\n${content}\n${scenes}\n${reader}\n${bondScene}\n${relationshipUI}\n${arrival}\n${profiles}\n${buildInfo}\n${entry}\n${furniture}\n${furnitureEditor}\n${roomSolids}\n${isometricArtCode}\n${isometricRoom}\n${isometricInterior}\n${isometricCamper}\n${rebirthModules}\n${contentTools}\nconst esc=escapeHTML;\n${expandVisualAtlases.toString()}\n${reviveEmbeddedMedia.toString()}\nconst embeddedStyle=document.createElement('style');embeddedStyle.textContent=${JSON.stringify(compactPlayerCSS(css))};document.head.append(embeddedStyle);\n${playerGame}`;
 // Losslessly pack code too, retaining all artwork and the mobile preview size limit.
 // Native Blob modules need neither eval nor external network requests.
 const packedModule=encodeEmbeddedContent(moduleSource,{raw:true});
 const shell=`<!doctype html><html lang="zh-Hant"><head><meta charset="UTF-8"><meta name="game-build" content="${revision}"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="theme-color" content="#1a291f"><meta name="apple-mobile-web-app-capable" content="yes"><title>${escapeHTML(art.entry.title)} · 點開即玩</title><style>html,body{margin:0;background:#1a291f;color:#eee5cf}</style></head><body><div id="app"></div><script type="module">`;
 const html=shell+`${embeddedContentDecoder.replace('\n'+expandVisualAtlases.toString(),'')}\nconst source=await readEmbeddedContent(${JSON.stringify(packedModule.encoded)},${packedModule.length},true);const mediaPackets=${JSON.stringify(media.map(({prefix,encoded,length})=>[prefix,encoded,length]))},embeddedMedia=await Promise.all(mediaPackets.map(async([prefix,encoded,length])=>{const bytes=await readEmbeddedContent(encoded,length,'bytes');let binary='';for(let i=0;i<bytes.length;i+=32768)binary+=String.fromCharCode(...bytes.subarray(i,i+32768));return prefix+btoa(binary);}));const prelude='const embeddedMedia='+JSON.stringify(embeddedMedia)+';\\n';const moduleURL=URL.createObjectURL(new Blob([prelude,source],{type:'text/javascript'}));try{await import(moduleURL);}catch(error){document.getElementById('app').textContent='遊戲載入未完成，請重新下載最新版，並使用新版 Chrome 或 Edge 開啟。';throw error;}finally{URL.revokeObjectURL(moduleURL);}</script></body></html>`;
 const previewBytes=Buffer.byteLength(html);if(previewBytes>5*1024*1024)throw new Error(`手機預覽超過 5 MiB（${previewBytes} bytes），請先最佳化內嵌素材。`);
 await writeFile(new URL('play.html',outputRoot),html);
 const mobileTest=html.replace('<head>','<head><meta name="gameplay-test" content="1">');
 if(Buffer.byteLength(mobileTest)>5*1024*1024)throw new Error('測試版超過手機預覽大小上限。');
 await writeFile(new URL('play-mobile.html',outputRoot),mobileTest);
 const demoState={day:1,gold:500,wood:150,hp:100,energy:100,food:12,carrots:10,arrivalComplete:true,visitedScenes:{home:true,house:true},npcProgress:Object.fromEntries(characterConfig.characters.map(n=>[n.id,{affection:n.bond.route==='family'?Math.max(85,n.bond.moveInAt):n.bond.requiresDating?Math.max(80,n.bond.moveInAt):Math.max(50,n.bond.moveInAt),talkDay:0,meals:0}]))};
 const demoPrelude=`globalThis.__relationshipDemoSeed=${JSON.stringify(demoState)};const testKey='afterlight-relationship-test-v1';try{if(!localStorage.getItem(testKey))localStorage.setItem(testKey,${JSON.stringify(JSON.stringify(demoState))});}catch{}const bar=document.createElement('div');bar.className='relationship-test-banner';bar.innerHTML='<span>開發者關係測試 · 獨立存檔</span><button type="button">重設測試</button>';document.body.append(bar);bar.querySelector('button').onclick=()=>{if(confirm('只重設關係測試存檔，正式遊戲進度不受影響。')){try{localStorage.removeItem(testKey);}catch{}location.reload();}};`;
 const demo=html.replace('<head>','<head><meta name="relationship-test" content="1">').replace('<script type="module">','<script type="module">'+demoPrelude);
 await writeFile(new URL('relationship-demo.html',outputRoot),demo);

 return parseStory(text).length;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){const count=await buildPlayer(),revision=resolveBuildRevision(root),mobileName=`play-mobile-${revision}.html`;await copyFile(new URL('play-mobile.html',root),new URL(mobileName,root));console.log(`Built play.html with ${count} official chapters. Version ${revision}; mobile: ${mobileName}`);}
