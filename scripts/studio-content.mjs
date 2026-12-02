import {createHash} from 'node:crypto';
import {readFile,writeFile,rename} from 'node:fs/promises';
import {join} from 'node:path';

export const studioContentFiles=['story.txt','art.json','characters.json','world.json','visuals.json','avatar-art.json','items.json'];
export const contentHash=bytes=>createHash('sha256').update(bytes).digest('hex');

// Add pictures to pre-icon inventories without replacing authored names or effects.
export async function initializeItemArt(dataDir,sourceDir){
 const file=join(dataDir,'content/items.json'),previous=await readFile(file,'utf8'),items=JSON.parse(previous);
 if(Object.hasOwn(items,'art'))return;
 const seed=JSON.parse(await readFile(join(sourceDir,'content/items.json'),'utf8'));if(!seed.art)return;
 items.art=seed.art;for(const item of items.items){const original=seed.items.find(i=>i.id===item.id);if(original&&item.iconFrame===undefined)item.iconFrame=original.iconFrame;}
 try{await writeFile(join(dataDir,'items-art-migration.json'),previous,{flag:'wx',mode:0o600});}catch(error){if(error.code!=='EEXIST')throw error;}
 const temporary=join(dataDir,'content/.items-art-writing.json');await writeFile(temporary,JSON.stringify(items)+'\n');await rename(temporary,file);
}

// Upgrade only factory food effects; authored effects and names remain untouched.
export async function initializeSurvivalItems(dataDir,sourceDir){
 const file=join(dataDir,'content/items.json'),previous=await readFile(file,'utf8'),items=JSON.parse(previous),seed=JSON.parse(await readFile(join(sourceDir,'content/items.json'),'utf8')),factory={vegetable_soup:{hp:35,energy:25},canned_food:{hp:10,energy:20},drinking_water:{energy:15}};let changed=false;
 for(const item of items.items){const old=factory[item.id],next=seed.items.find(i=>i.id===item.id);if(old&&next?.effects&&item.effects&&Object.keys(item.effects).length===Object.keys(old).length&&Object.entries(old).every(([key,value])=>item.effects[key]===value)&&(next.effects.satiety||next.effects.hydration)){item.effects=next.effects;changed=true;}}
 if(!changed)return;try{await writeFile(join(dataDir,'survival-items-migration.json'),previous,{flag:'wx',mode:0o600});}catch(error){if(error.code!=='EEXIST')throw error;}
 const temporary=join(dataDir,'content/.survival-items-writing.json');await writeFile(temporary,JSON.stringify(items)+'\n');await rename(temporary,file);
}

// Older persistent studios predate entry settings. Add only that missing field;
// retain all authored art and keep a local copy of the original configuration.
export async function initializeEntryArt(dataDir,sourceDir){
 const file=join(dataDir,'content/art.json'),previous=await readFile(file,'utf8'),art=JSON.parse(previous);
 if(Object.hasOwn(art,'entry'))return;
 const seed=JSON.parse(await readFile(join(sourceDir,'content/art.json'),'utf8'));if(!seed.entry)return;
 try{await writeFile(join(dataDir,'entry-migration-art.json'),previous,{flag:'wx',mode:0o600});}catch(error){if(error.code!=='EEXIST')throw error;}
 art.entry=seed.entry;const temporary=join(dataDir,'content/.entry-migration.json');await writeFile(temporary,JSON.stringify(art)+'\n');await rename(temporary,file);
}

// Record the seed, not edited content: this lets a later export detect collaborators' changes.
export async function initializeStudioSyncBase(dataDir,sourceDir){
 const file=join(dataDir,'github-base.json');
 try{const existing=JSON.parse(await readFile(file,'utf8'));if(existing.version===1&&existing.base&&!existing.base['items.json']){const source=await readFile(join(sourceDir,'content/items.json')),saved=await readFile(join(dataDir,'content/items.json'));if(contentHash(source)===contentHash(saved)){existing.base['items.json']=contentHash(source);const temporary=file+'.items-writing';await writeFile(temporary,JSON.stringify(existing,null,2)+'\n',{mode:0o600});await rename(temporary,file);}}return;}catch(error){if(error.code!=='ENOENT')throw error;}
 const base={};
 for(const name of studioContentFiles){
  const source=await readFile(join(sourceDir,'content',name));
  if(contentHash(source)!==contentHash(await readFile(join(dataDir,'content',name))))return;
  base[name]=contentHash(source);
 }
 try{await writeFile(file,JSON.stringify({version:1,base,pending:null},null,2)+'\n',{flag:'wx',mode:0o600});}catch(error){if(error.code!=='EEXIST')throw error;}
}

export async function initializeStudioVisuals(dataDir,sourceDir){
 const file=join(dataDir,'content/visuals.json'),previous=await readFile(file,'utf8'),pack=JSON.parse(previous),seed=JSON.parse(await readFile(join(sourceDir,'content/visuals.json'),'utf8'));let changed=false;
 const naturalKeys=['room','roomBack','roomLeft','roomRight','roomScene'],naturalFactory=contentHash(JSON.stringify(naturalKeys.map(key=>pack[key]),(key,value)=>value&&typeof value==='object'&&!Array.isArray(value)?Object.fromEntries(Object.keys(value).sort().map(k=>[k,value[k]])):value))==='638f097af6ac680a3c2b9c7e596d4bf26cf5f90714c7450d58caf8780be29690';
 for(const key of ['backs','materials','sidesFemale','sidesMale'])if(!pack[key]&&seed[key]){pack[key]=seed[key];changed=true;}
 // Upgrade only recognized shipped images. Unknown artwork and custom crops stay authored.
 const oldBackdrops={room:['1e635de99c7a5ed30e45bc6e549d0c87d0ea847e4eaf6c2124ce5b361359f466','ec2c0da6a00d18a3bd72bc1af8f4f9375b2cae34258044684ac234c2e3633c36','816222357dc6a3042be8095192bb4d8292e2e1c9955c9e055dce6bc4b33fbe4b'],travel:['c6974f49d93450198ca56d3216a35f3fa669befc0895e75c75f098ac6f093948','64168f9eedb653a4f4326c157e9407b60d51eba37406d0789c5a40caffeb0a8f','7d5198037573a85d668b1bb9dbf9af0c63c4bf56514ec674bc1fe5d355e826db','eba1c9a7ff412aef81f4b2e837426013eee0f6dc332c6244515dd8a6be829160']};
 oldBackdrops.travel.push('fa11f919181c45f4e3fcb8748a5cdad12c9811f3b01e6fd4bc6e6a3433155b03','ae20e146962d13ee7bebbcc271d0b85080a6506ed5b526e7044af99b2dc52735');
 for(const [key,hashes]of Object.entries(oldBackdrops)){const a=pack[key];if(a&&seed[key]&&hashes.includes(contentHash(a.image))&&!a.ground&&JSON.stringify(a.frames)===JSON.stringify([[0,0,a.width,a.height]])){pack[key]=seed[key];changed=true;}}
 const oldObjects=['141b5481153293203511932aa006cf719c35243dd72305b8d79256c074533d37'];
 if(pack.objects&&seed.objects&&oldObjects.includes(contentHash(pack.objects.image))&&pack.objects.width===seed.objects.width&&pack.objects.height===seed.objects.height){pack.objects.image=seed.objects.image;changed=true;}
 const camperAtlases={viewsA:{images:['25038734884ea835eb3c1aa6cb55691323fcee5e169497d91639c64a2d3a1c38','7cfa266974f7ff583f3521c38c2b13c448911a05d177178f166350af11777d81','f200766bca8c95d43a475ad711abf297e32769892616c8819f3d9c897aeb7890'],layout:'0ef6614a939c5bea42d9cbbba0933a06521fdfe5b7414660ca0850cc695d4ec5'},viewsB:{images:['13eaba620771f4d0d3d491408889e38e24691d9e54d6849070091a8b34894d86','e84e60079b33f90c597c33b411c9e1f7d49e42d0929673ed5066b4aece80b91f','aa6e540996f03ea536d35fd610fac6b99213a41d37e62da54cbf70fb851508d2'],layout:'77a2c49fc8d3eed1e47ae2c851ad9ca2d07c7c8a633e0e66b602500307b7ce47'}};
 for(const[key,{images,layout}]of Object.entries(camperAtlases)){const a=pack[key];if(a&&seed[key]&&images.includes(contentHash(a.image))&&contentHash(JSON.stringify([a.width,a.height,a.frames]))===layout){pack[key]=seed[key];changed=true;}}
 if(!pack.camperFixtures&&seed.camperFixtures&&pack.objects&&contentHash(pack.objects.image)==='acfad36bebc8fc42536dc53747efef3f5648b71c082edb28476434e0dfa06657'){pack.camperFixtures=seed.camperFixtures;changed=true;}
 const integratedAtlases={viewsA:['73f052d735aa1324f7ca63f3d1f30a8e55dc385afc1f4e06f194f662c212d0e7','649218ac59b6080728fa0f5d49fbb0008e1b99270d8c44c7488bb80af8558fea'],viewsB:['0af789c4f7960f971bc5daf33e49fcfcae93a028de075c45ff610e75517341ce','db63771c1d33dd395769b73f63c1ccd1e26aec680be56fb2cc8a6cf08bc17f07'],camperFixtures:['483a1be8090ef8d7d26891e29913531520135da637393de78b1d16b8b0e9ef00','31298cbd632ae87425d279b6c4a253f85e2ad481e113e30d2d37592a9fe515f1']};
 for(const[key,[image,layout]]of Object.entries(integratedAtlases)){const a=pack[key];if(a&&seed[key]&&(key==='camperFixtures'?a.visibleSides===undefined:a.roomPerspective===undefined)&&contentHash(a.image)===image&&contentHash(JSON.stringify([a.width,a.height,a.frames]))===layout){pack[key]=seed[key];changed=true;}}
 // Redraw only complete factory records; preserve custom floor, crops and camera metadata.
 const twoPointFactory={"room":["473bb92ace161f73df4165dc3e2b6b143a8178a61b081a443442e6a7bae7a2f9"],"viewsA":["41760d4514f8d1fec1c760500559cfeb6b4ff7eb703fb5192fd8096f82e943f0","f4f7f22909f2aec79ff5fbf17b29f0aa3cf738293840c35efced98f06dba2e2d"],"viewsB":["d309cb82616dd21d12253bd71334b564cbfce8f13b930cb4519492f2c21f82a5","089073c33f62cd2867a775d745f9759114a96897a95cff07f8e03c3ca1f239cb"],"camperFixtures":["24954e78283c91f8ae4e86f040aef3fec4563e66ccbe5549cae773fddf7a8ef6","09592db7c9270da9a92af792270fa95210e0acaf4eb7cd97f19000c31b6e06ef"]};
 for(const[key,hashes]of Object.entries(twoPointFactory))if(pack[key]&&seed[key]&&hashes.includes(contentHash(JSON.stringify(pack[key])))){pack[key]=seed[key];changed=true;}
 // Correct the tilted shipped room only; retain any custom camera, floor or image.
 if(pack.room&&seed.room&&contentHash(JSON.stringify(pack.room))==="199b74420563944f6ab958d99fbd0baba5ad04e824b596cf8bc823228ffd1103"){pack.room=seed.room;changed=true;}
 // Repacked direction sheets have new layouts: replace only the complete factory atlas.
 const oldDirections={backs:['567322f348cbb89d0d3f08cf1d6e4775e394770d7d2a500bdfa62fa6394f796c','0fbc77f25e1b4b002fc14d52ddd6eabfda72e53455022144e690a7cdfdbc57b9'],sidesFemale:['8c3d4af1d6a7088155e8fcdfe04e9f69eb8e938a94870e01fddc9534ee9b5230','f9274892e131e25036a4fe0290a05d7c4a9b33a5ebb68a9ad0ec53ec3911dded'],sidesMale:['8a4b61a042aee482aab3191a234d67da7b942dd4fe8f0d81d5578baa21fa4021','7a1d42923c8b4c12041dcc2dc10debb48e46165e68c8e4e3cd50ca171538264a'],materials:['2e7ba03801bec48fa44303098355ecba66a110776417d89e026e425c7ae2553f','c3669dc38ca4d33aaa227a578ce2e71736b0ae42f0bacaa144b08e09b382e949']};
 for(const[key,[image,layout]]of Object.entries(oldDirections)){const a=pack[key];if(a&&seed[key]&&contentHash(a.image)===image&&contentHash(JSON.stringify([a.width,a.height,a.frames]))===layout){pack[key]=seed[key];changed=true;}}
 const gridCameraArt={"roomLayout":"dd8af5486260a5a713fca387f37267cd20fd88fe9227038ec521a48c14d9e4a4","viewsA":"d22445db3d915fe30f3180da26c942fe1b11cbd040758bf5425b4c1149e4d9a1","viewsB":"c89dd202b0ec809fd90225c672e501b74ac6a7b49d59c31deb880447c649d7b9","camperFixtures":"d114023140192223a76e45fc47a68be93cc5ffb8ec271fa68730d25d48d249d7"};
 for(const[key,hash]of Object.entries(gridCameraArt))if(pack[key]&&seed[key]&&contentHash(JSON.stringify(pack[key]))===hash){pack[key]=seed[key];changed=true;}
 if(!pack.roomLayout&&seed.roomLayout&&pack.room&&contentHash(JSON.stringify(pack.room))===contentHash(JSON.stringify(seed.room))){pack.roomLayout=seed.roomLayout;changed=true;}
 // Add the shipped rear/side walls only to an unmodified flat scene with the factory front.
 const wallKeys=['roomBack','roomLeft','roomRight'],factoryFlat='96c76b9371f4011c110207fb657da0d8840c2e57dceb0657a237efea051d595e';
 if(seed.roomScene&&wallKeys.every(key=>seed[key]&&!pack[key])&&pack.room&&contentHash(JSON.stringify(pack.room))===contentHash(JSON.stringify(seed.room))&&(!pack.roomScene||contentHash(JSON.stringify(pack.roomScene))===factoryFlat)){for(const key of wallKeys)pack[key]=seed[key];pack.roomScene=seed.roomScene;changed=true;}
 if(naturalFactory&&seed.roomScene?.style==='muted-natural-pixel'){try{await writeFile(join(dataDir,'room-natural-migration.json'),previous,{flag:'wx',mode:0o600});}catch(error){if(error.code!=='EEXIST')throw error;}for(const key of naturalKeys)pack[key]=seed[key];if(!pack.dogPortrait&&seed.dogPortrait)pack.dogPortrait=seed.dogPortrait;changed=true;}
 // Add the complete scene beside the exact factory walls; never replace authored walls.
 const canonical=value=>JSON.stringify(value,(key,item)=>item&&typeof item==='object'&&!Array.isArray(item)?Object.fromEntries(Object.keys(item).sort().map(k=>[k,item[k]])):item);
 // The simplified room and its masks form one registered artwork. Upgrade the
 // complete shipped pair only; even one authored crop or PNG preserves the pair.
 if(['cozy-chibi-pixel-v1','refined-chibi-pixel-v2','muted-chibi-single-v3'].includes(seed.composedRoom?.style)&&pack.composedRoom&&['17b6c9f891f9defb17fb53b60495e5c659cc690fa0202750078f791bce77d65f','8e6763586834b999d2e150a628310c9869ccc5e3728eec77da2e5f32251fb594','d5e01688059894f6d178925241bd49d39863c0edee3999c9b6866645b6aedb38'].includes(contentHash(canonical(pack.composedRoom)))&&(!pack.composedObjects||['5075c105367fa7efced9ee611528c03095d450fc550ce73b880bf386b720edfc','ace4238e8d4b75703d91692b3b312f8674b5a554fde62ea89b4024f50fb4e72e','6ad6e4cafa52f747f3b0d7d1e2578ef1061b7b03478d1f7d0f8c80fdb01dc165'].includes(contentHash(canonical(pack.composedObjects))))) {
  try{await writeFile(join(dataDir,'cozy-chibi-migration.json'),previous,{flag:'wx',mode:0o600});}catch(error){if(error.code!=='EEXIST')throw error;}
  pack.composedRoom=seed.composedRoom;pack.composedObjects=seed.composedObjects;changed=true;
  if(seed.gardenGrowth&&(!pack.gardenGrowth||['788e1d4f9b786b1695d82433c9a547de46697c0d62107424eb88154d4938e07a','8d9d784ad6fd80a243620f3cb5397d21ac025e24659aae811738068542741461'].includes(contentHash(canonical(pack.gardenGrowth)))))pack.gardenGrowth=seed.gardenGrowth;
  if(seed.quiltCloth&&(!pack.quiltCloth||contentHash(canonical(pack.quiltCloth))==='05c304c73589bbabee52024ea47210c0b7ec2402221f9e9a3ccb579473494f81'))pack.quiltCloth=seed.quiltCloth;
 }
 if(!Object.hasOwn(pack,'composedRoom')&&seed.composedRoom&&naturalKeys.every(key=>canonical(pack[key])===canonical(seed[key]))){
  try{await writeFile(join(dataDir,'composed-room-migration.json'),previous,{flag:'wx',mode:0o600});}catch(error){if(error.code!=='EEXIST')throw error;}
  pack.composedRoom=seed.composedRoom;changed=true;
 }
 // Replace only the previously shipped planted illustration, with a durable backup.
 if(pack.composedRoom&&seed.composedRoom?.gardenBase==='empty-soil-v1'&&['93b365b06d44c42d2d05d5fd164085e833d1d5a6518863e6345522f982ab2fc9','2c106b0a1a6a0f7896c400e5c72ecffdc835dfd5a9692df84b3adfc4840c9b9e'].includes(contentHash(canonical(pack.composedRoom)))){
  try{await writeFile(join(dataDir,'garden-base-migration.json'),previous,{flag:'wx',mode:0o600});}catch(error){if(error.code!=='EEXIST')throw error;}
  pack.composedRoom=seed.composedRoom;changed=true;
 }
 if(!Object.hasOwn(pack,'camperRest')&&seed.camperRest&&pack.composedRoom&&canonical(pack.composedRoom)===canonical(seed.composedRoom)&&pack.bindings?.traveler===seed.bindings?.traveler){
  try{await writeFile(join(dataDir,'camper-routine-migration.json'),previous,{flag:'wx',mode:0o600});}catch(error){if(error.code!=='EEXIST')throw error;}
  pack.camperRest=seed.camperRest;changed=true;
 }
 if(pack.composedRoom&&canonical(pack.composedRoom)===canonical(seed.composedRoom))for(const key of ['camperClimb','gardenGrowth'])if(!Object.hasOwn(pack,key)&&seed[key]&&(key!=='camperClimb'||pack.bindings?.traveler===seed.bindings?.traveler)){
  try{await writeFile(join(dataDir,'garden-animation-migration.json'),previous,{flag:'wx',mode:0o600});}catch(error){if(error.code!=='EEXIST')throw error;}
  pack[key]=seed[key];changed=true;
 }
 if(!Object.hasOwn(pack,'composedObjects')&&seed.composedObjects&&pack.composedRoom&&canonical(pack.composedRoom)===canonical(seed.composedRoom)){
  try{await writeFile(join(dataDir,'composed-objects-migration.json'),previous,{flag:'wx',mode:0o600});}catch(error){if(error.code!=='EEXIST')throw error;}pack.composedObjects=seed.composedObjects;changed=true;
 }
 if(!pack.quiltCloth&&seed.quiltCloth&&canonical(pack.composedRoom)===canonical(seed.composedRoom)){pack.quiltCloth=seed.quiltCloth;changed=true;}
 if(pack.composedObjects&&seed.composedObjects&&pack.composedObjects.sourceHash===seed.composedObjects.sourceHash)for(const layer of pack.composedObjects.layers){const next=seed.composedObjects.layers.find(l=>l.id===layer.id);if(!layer.image&&next&&layer.assetHash!==next.assetHash&&seed.composedObjects.previousAssetHashes?.[layer.id]?.includes(layer.assetHash)&&canonical([layer.frame,layer.rows])===canonical([next.frame,next.rows])){try{await writeFile(join(dataDir,'composed-outline-migration.json'),previous,{flag:'wx',mode:0o600});}catch(error){if(error.code!=='EEXIST')throw error;}layer.assetHash=next.assetHash;changed=true;}}
 if(seed.gardenGrowth?.integratedSoil&&pack.gardenGrowth&&contentHash(canonical(pack.gardenGrowth))==='1c70b4b5e2a0bb3768249592a8935c5a58459189b293f0e256f9371246036aa3'&&canonical(pack.composedRoom)===canonical(seed.composedRoom)){
  try{await writeFile(join(dataDir,'garden-integrated-soil-migration.json'),previous,{flag:'wx',mode:0o600});}catch(error){if(error.code!=='EEXIST')throw error;}
  pack.gardenGrowth=seed.gardenGrowth;changed=true;
 }
 if(seed.gardenGrowth?.soilLayout==='painted-planter-planes-v1'&&pack.gardenGrowth&&contentHash(canonical(pack.gardenGrowth))==='8b7a0c32c6aba090aae456fbb3c44e7c48fbea071369876317157c2f4d9dc0a6'&&canonical(pack.composedRoom)===canonical(seed.composedRoom)){
  try{await writeFile(join(dataDir,'garden-soil-migration.json'),previous,{flag:'wx',mode:0o600});}catch(error){if(error.code!=='EEXIST')throw error;}
  pack.gardenGrowth=seed.gardenGrowth;changed=true;
 }
 if(!Object.hasOwn(pack,'gardenPlanter')&&seed.gardenPlanter&&canonical(pack.gardenGrowth)===canonical(seed.gardenGrowth)){
  try{await writeFile(join(dataDir,'garden-planter-migration.json'),previous,{flag:'wx',mode:0o600});}catch(error){if(error.code!=='EEXIST')throw error;}
  pack.gardenPlanter=seed.gardenPlanter;changed=true;
 }
 if(!Object.hasOwn(pack,'roadside')&&seed.roadside&&canonical(pack.travel)===canonical(seed.travel)){
  try{await writeFile(join(dataDir,'roadside-art-migration.json'),previous,{flag:'wx',mode:0o600});}catch(error){if(error.code!=='EEXIST')throw error;}
  pack.roadside=seed.roadside;changed=true;
 }
 if(!changed)return;try{await writeFile(join(dataDir,'visuals-migration.json'),previous,{flag:'wx',mode:0o600});}catch(error){if(error.code!=='EEXIST')throw error;}
 const temporary=join(dataDir,'content/.visuals-migration.json');await writeFile(temporary,JSON.stringify(pack)+'\n');await rename(temporary,file);
}
