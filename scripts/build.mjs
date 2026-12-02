import {createHash} from 'node:crypto';
import {interactionAnchor,nearestInteraction} from '../src/movement.js';
import {validateItems} from '../src/inventory.js';
import {validateAvatarArt} from '../src/avatar-art.js';
import {readFile,writeFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {validateArt} from '../src/art-config.js';
import {validateCharacters,assertCharacterReferences} from '../src/npc-content.js';
import {validateWorld,assertWorldCharacters} from '../src/world-content.js';
import {validateVisualPack,visualFingerprint} from '../src/visual-system.js';
import {parseStory,escapeHTML} from '../src/story-content.js';
import {encodeEmbeddedContent,embeddedContentDecoder,compactVisualAtlases} from './embedded-content.mjs';
const root=new URL('../',import.meta.url);
export async function buildPlayer(storyText=undefined,{contentRoot=root,outputRoot=root}={}){
 const read=path=>readFile(new URL(path,path.startsWith('content/')?contentRoot:root),'utf8');
 const text=storyText??await read('content/story.txt');parseStory(text);
 const world=validateWorld(JSON.parse(await read('content/world.json')));
 const worldModule=(await read('src/world-content.js')).replace(/^import[^\n]+\n/gm,'').replace(/^export /gm,'');
 const characterConfig=validateCharacters(JSON.parse(await read('content/characters.json')));assertCharacterReferences(text,characterConfig);assertWorldCharacters(world,characterConfig);
 const npcs=(await read('src/npc-content.js')).replace(/^import[^\n]+\n/gm,'').replace(/^export /gm,'');
 const tutorial=(await read('src/tutorial.js')).replace(/^export /gm,'');
 const css=(await read('src/style.css')).replace(/^@import[^;]+;\s*/gm,'')+'\n'+await read('src/entry-screen.css')+'\n'+await read('src/room-3d.css')+'\n'+await read('src/inventory.css')+'\n'+await read('src/survival.css')+'\n'+await read('src/travel-map.css')+'\n'+await read('src/quests.css')+'\n'+await read('src/bond-face.css')+'\n'+await read('src/test-session.css')+'\n'+await read('src/rebirth.css');
 const packedCSS=encodeEmbeddedContent(css);
 const coreCode=(await Promise.all(['core/hooks.js','core/save.js','core/game.js','core/ui.js','src/unified-core.js'].map(read))).map(code=>code.replace(/^import[^\n]+\n/gm,'').replace(/^export /gm,'')).join('\n');
 const survivalCode=(await read('src/survival.js')).replace(/^import[^\n]+\n/gm,'').replace(/^export /gm,'');
 const survivalUI=(await read('src/survival-ui.js')).replace(/^import[^\n]+\n/gm,'').replace(/^export /gm,'');
 const inventoryCode=(await read('src/inventory.js')).replace(/^import[^\n]+\n/gm,'').replace(/^export /gm,'');
 const itemEffects=(await read('src/item-effects.js')).replace(/^import[^\n]+\n/gm,'').replace(/^export /gm,'');
 const questsCode=(await read('src/quests.js')).replace(/^import[^\n]+\n/gm,'').replace(/^export /gm,'');
 const questsUI=(await read('src/quest-ui.js')).replace(/^import[^\n]+\n/gm,'').replace(/^export /gm,'');
 const rebirthContent=(await read('src/rebirth-content.js')).replace(/^export /gm,'');
 const rebirthChapter=(await read('src/rebirth-chapter.js')).replace(/^import[^\n]+\n/gm,'').replace(/^export /gm,'');
 const rebirthEconomy=(await read('src/rebirth-economy.js')).replace(/^import[^\n]+\n/gm,'').replace(/^export /gm,'');
 const rebirth=(await read('src/rebirth.js')).replace(/^import[^\n]+\n/gm,'').replace(/^export /gm,'');
 const rebirthJournal=(await read('src/rebirth-journal.js')).replace(/^import[^\n]+\n/gm,'').replace(/^export /gm,'');
 const rebirthUI=(await read('src/rebirth-ui.js')).replace(/^import[^\n]+\n/gm,'').replace(/^export /gm,'');
 const testSession=(await read('src/test-session.js')).replace(/^import[^\n]+\n/gm,'').replace(/^export /gm,'');
 const inventoryUI=(await read('src/inventory-ui.js')).replace(/^import[^\n]+\n/gm,'').replace(/^export /gm,'');
 const items=validateItems(JSON.parse(await read('content/items.json').catch(error=>{if(error.code!=='ENOENT')throw error;return readFile(new URL('content/items.json',root),'utf8');})));
 const art=validateArt(JSON.parse(await read('content/art.json')));
 const camper=(await read('src/camper-home.js')).replace(/^export /gm,'');
 const roomGrid=(await read('src/room-grid.js')).replace(/^export /gm,'');
 const composedObjects=(await read('src/composed-objects.js')).replace(/^import[^\n]+\n/gm,'').replace(/^export /gm,'');
 const composedRoom=(await read('src/composed-room.js')).replace(/^import[^\n]+\n/gm,'').replace(/^export /gm,'');
 const camperRoutineCode=(await read('src/camper-routine.js')).replace(/^import[^\n]+\n/gm,'').replace(/^export /gm,'');
 const gardenGrowthCode=(await read('src/garden-growth.js')).replace(/^import[^\n]+\n/gm,'').replace(/^export /gm,'');
 const gardenSurfacesCode=(await read('src/garden-surfaces.js')).replace(/^import[^\n]+\n/gm,'').replace(/^export /gm,'');
 const quiltCode=(await read('src/camper-quilt.js')).replace(/^import[^\n]+\n/gm,'').replace(/^export /gm,'');
 const roomFurniture=(await read('src/room-furniture.js')).replace(/^import[^\n]+\n/gm,'').replace(/^export /gm,'');
 const depth=(await read('src/depth-world.js')).replace(/^import[^\n]+\n/gm,'').replace(/^export /gm,'');
 const dossierCode=(await read('src/character-dossier.js')).replace(/^import[^\n]+\n/gm,'').replace(/^export /gm,'');
 const navigationCode=(await read('src/player-navigation.js')).replace(/^import[^\n]+\n/gm,'').replace(/^export /gm,'');
 const artModule=(await read('src/art-config.js')).replace(/^import[^\n]+\n/gm,'').replace(/^export /gm,'');
 const content=(await read('src/story-content.js')).replace(/^export /gm,'');
 const cooking=(await read('src/cooking-game.js')).replace(/^export /gm,'');
 const movement=[interactionAnchor.toString(),nearestInteraction.toString()].join('\n');
 const characters=(await read('src/character-stage.js')).replace(/^export /gm,'');
 const scenes=(await read('src/world-scenes.js')).replace(/^export /gm,'');
 const reader=(await read('src/story-reader.js')).replace(/^import[^\n]+\n/gm,'').replace(/^export /gm,'');
 const profiles=(await read('src/traveler-profiles.js')).replace(/^export /gm,'');
 const entry=(await read('src/entry-screen.js')).replace(/^import[^\n]+\n/gm,'').replace(/^export /gm,'');
 const furniture=(await read('src/furniture.js')).replace(/^import[^\n]+\n/gm,'').replace(/^export /gm,'');
 const furnitureEditor=(await read('src/furniture-editor.js')).replace(/^import[^\n]+\n/gm,'').replace(/^export /gm,'');
 const arrival=(await read('src/arrival.js')).replace(/^import[^\n]+\n/gm,'').replace(/^export /gm,'');
 const bondScene=(await read('src/bond-scene.js')).replace(/^export /gm,'');
 const relationships=(await read('src/relationships.js')).replace(/^export /gm,'');
 const relationshipUI=(await read('src/relationship-ui.js')).replace(/^import[^\n]+\n/gm,'').replace(/^export /gm,'');
 const avatarArt=validateAvatarArt(JSON.parse(await read('content/avatar-art.json')));
 const avatarArtModule=(await read('src/avatar-art.js')).replace(/^import[^\n]+\n/gm,'').replace(/^export /gm,'');
 const avatarModule=(await read('src/avatar.js')).replace(/^export /gm,'');
 const travel=(await read('src/travel-map.js')).replace(/^export /gm,'');
 const visuals=validateVisualPack(JSON.parse(await read('content/visuals.json')));
 const factoryObjects=JSON.parse(await readFile(new URL('content/visuals.json',root),'utf8')).composedObjects;
 for(const layer of visuals.composedObjects?.layers||[]){if(layer.asset){const bytes=await readFile(new URL('.'+layer.asset,root)),hash=createHash('sha256').update(bytes).digest('hex'),factory=factoryObjects?.layers.find(l=>l.id===layer.id),knownOld=factoryObjects?.previousAssetHashes?.[layer.id]?.includes(layer.assetHash)&&factory?.assetHash===hash&&visuals.composedObjects.sourceHash===factoryObjects.sourceHash&&JSON.stringify([layer.frame,layer.rows])===JSON.stringify([factory.frame,factory.rows]);if(!layer.image&&hash!==layer.assetHash&&!knownOld)layer.image='data:image/png;base64,'+bytes.toString('base64');delete layer.asset;delete layer.assetHash;}}
 if(visuals.composedObjects)delete visuals.composedObjects.previousAssetHashes;
 delete visuals.roomLayout; // Legacy projective surface atlas is not part of the fixed illustration scene.
 if(visuals.gardenGrowth?.integratedSoil)delete visuals.gardenPlanter; // Unused by combined soil cards; source/custom legacy art remains intact.
 delete visuals.materials; // The current 2.5D editor uses the illustrated direction atlases.
 // Compact only the exact factory wall atlas in portable downloads. Originals and
 // custom art are untouched; pixels keep their original dimensions/frame rectangles.
 const factoryWalls=await readFile(new URL('assets/rv/muted-natural/room-atlas.webp',root));
 const mobileWalls=await readFile(new URL('assets/rv/muted-natural/room-atlas-mobile.webp',root));
 for(const key of ['room','roomBack','roomLeft','roomRight'])if(visuals[key]&&Buffer.from(visuals[key].image.split(',')[1],'base64').equals(factoryWalls))visuals[key].image='data:image/webp;base64,'+mobileWalls.toString('base64');
 const emptyRoomSource=await readFile(new URL('assets/rv/interactive-bed/room.webp',root));if(visuals.composedRoom&&Buffer.from(visuals.composedRoom.image.split(',')[1],'base64').equals(emptyRoomSource)){const layersMatch=visuals.composedObjects?.sourceHash===visualFingerprint(visuals.composedRoom.image);visuals.composedRoom.image='data:image/webp;base64,'+(await readFile(new URL('assets/rv/interactive-bed/room-mobile.webp',root))).toString('base64');if(layersMatch)visuals.composedObjects.sourceHash=visualFingerprint(visuals.composedRoom.image);}
 // The dog portrait is displayed at thumbnail size; retain sharp pixel edges and
 // keep full-resolution originals and all authored images/crops untouched.
 const dogSource=await readFile(new URL('assets/characters/dog/portrait.webp',root));
 if(visuals.dogPortrait&&visuals.dogPortrait.width===1254&&visuals.dogPortrait.height===1254&&JSON.stringify(visuals.dogPortrait.frames)===JSON.stringify([[0,0,1254,1254]])&&Buffer.from(visuals.dogPortrait.image.split(',')[1],'base64').equals(dogSource))visuals.dogPortrait={...visuals.dogPortrait,width:512,height:512,frames:[[0,0,512,512]],image:'data:image/webp;base64,'+(await readFile(new URL('assets/characters/dog/portrait-mobile.webp',root))).toString('base64')};
 const visualModule=(await read('src/visual-system.js')).replace(/^import[^\n]+\n/gm,'').replace(/^export /gm,'');
 const game=(await read('src/game.js')).replace(/^import[^\n]+\n/gm,'');
 const payloads={officialItems:items,officialStoryText:text,officialAvatarArt:avatarArt,officialVisuals:compactVisualAtlases(visuals),officialArt:art,officialCharacters:characterConfig,officialWorld:world};
 let playerGame=game;
 for(const [key,value]of Object.entries(payloads)){
  const literal=`JSON.parse(${JSON.stringify(JSON.stringify(value))})`;
  playerGame=playerGame.replace(new RegExp('^const '+key+'=await fetch[^\\n]+','m'),()=>`const ${key}=${key==='officialVisuals'?'expandVisualAtlases(':''}${literal}${key==='officialVisuals'?')':''};`);
 }

 const moduleSource=`${coreCode}\n${inventoryCode}\n${itemEffects}\n${questsCode}\n${questsUI}\n${survivalCode}\n${survivalUI}\n${rebirthContent}\n${rebirth}\n${rebirthChapter}\n${rebirthEconomy}\n${rebirthJournal}\n${rebirthUI}\n${testSession}\n${inventoryUI}\n${avatarModule}\n${avatarArtModule}\n${roomGrid}\n${composedObjects}\n${composedRoom}\n${camperRoutineCode}\n${gardenGrowthCode}\n${gardenSurfacesCode}\n${quiltCode}\n${roomFurniture}\n${visualModule}\n${travel}\n${cooking}\n${camper}\n${depth}\n${movement}\n${characters}\n${artModule}\n${navigationCode}\n${dossierCode}\n${worldModule}\n${relationships}\n${npcs}\n${tutorial}\n${content}\n${scenes}\n${reader}\n${bondScene}\n${relationshipUI}\n${arrival}\n${profiles}\n${entry}\n${furniture}\n${furnitureEditor}\nconst esc=escapeHTML;\n${embeddedContentDecoder}\nconst embeddedStyle=document.createElement('style');embeddedStyle.textContent=await readEmbeddedContent(${JSON.stringify(packedCSS.encoded)},${packedCSS.length});document.head.append(embeddedStyle);\n${playerGame}`;
 // Losslessly pack code too, retaining all artwork and the mobile preview size limit.
 // Native Blob modules need neither eval nor external network requests.
 const packedModule=encodeEmbeddedContent(moduleSource);
 const shell=`<!doctype html><html lang="zh-Hant"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="theme-color" content="#1a291f"><meta name="apple-mobile-web-app-capable" content="yes"><title>${escapeHTML(art.entry.title)} · 點開即玩</title><style>html,body{margin:0;background:#1a291f;color:#eee5cf}</style></head><body><div id="app"></div><script type="module">`;
 const html=shell+`${embeddedContentDecoder}\nconst source=await readEmbeddedContent(${JSON.stringify(packedModule.encoded)},${packedModule.length});const moduleURL=URL.createObjectURL(new Blob([source],{type:'text/javascript'}));try{await import(moduleURL);}catch(error){document.getElementById('app').textContent='遊戲載入未完成，請重新下載最新版，並使用新版 Chrome 或 Edge 開啟。';throw error;}finally{URL.revokeObjectURL(moduleURL);}</script></body></html>`;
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
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){const count=await buildPlayer();console.log(`Built play.html with ${count} official chapters.`);}
