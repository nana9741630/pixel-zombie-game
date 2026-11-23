import {createHash} from 'node:crypto';
import {readFile,writeFile,rename} from 'node:fs/promises';
import {join} from 'node:path';

export const studioContentFiles=['story.txt','art.json','characters.json','world.json','visuals.json','avatar-art.json'];
export const contentHash=bytes=>createHash('sha256').update(bytes).digest('hex');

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
 try{await readFile(file);return;}catch(error){if(error.code!=='ENOENT')throw error;}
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
 for(const key of ['backs','materials','sidesFemale','sidesMale'])if(!pack[key]&&seed[key]){pack[key]=seed[key];changed=true;}
 // Upgrade only recognized shipped images. Unknown artwork and custom crops stay authored.
 const oldBackdrops={room:['ec2c0da6a00d18a3bd72bc1af8f4f9375b2cae34258044684ac234c2e3633c36','816222357dc6a3042be8095192bb4d8292e2e1c9955c9e055dce6bc4b33fbe4b'],travel:['7d5198037573a85d668b1bb9dbf9af0c63c4bf56514ec674bc1fe5d355e826db','eba1c9a7ff412aef81f4b2e837426013eee0f6dc332c6244515dd8a6be829160']};
 for(const [key,hashes]of Object.entries(oldBackdrops)){const a=pack[key];if(a&&seed[key]&&hashes.includes(contentHash(a.image))&&JSON.stringify(a.frames)===JSON.stringify([[0,0,a.width,a.height]])){pack[key]=seed[key];changed=true;}}
 const oldFurniture={objects:['141b5481153293203511932aa006cf719c35243dd72305b8d79256c074533d37'],viewsA:['25038734884ea835eb3c1aa6cb55691323fcee5e169497d91639c64a2d3a1c38','7cfa266974f7ff583f3521c38c2b13c448911a05d177178f166350af11777d81'],viewsB:['13eaba620771f4d0d3d491408889e38e24691d9e54d6849070091a8b34894d86','e84e60079b33f90c597c33b411c9e1f7d49e42d0929673ed5066b4aece80b91f']};
 for(const [key,hashes]of Object.entries(oldFurniture)){const a=pack[key],next=seed[key];if(a&&next&&hashes.includes(contentHash(a.image))&&a.width===next.width&&a.height===next.height){a.image=next.image;changed=true;}}
 // Repacked direction sheets have new layouts: replace only the complete factory atlas.
 const oldDirections={backs:['567322f348cbb89d0d3f08cf1d6e4775e394770d7d2a500bdfa62fa6394f796c','0fbc77f25e1b4b002fc14d52ddd6eabfda72e53455022144e690a7cdfdbc57b9'],sidesFemale:['8c3d4af1d6a7088155e8fcdfe04e9f69eb8e938a94870e01fddc9534ee9b5230','f9274892e131e25036a4fe0290a05d7c4a9b33a5ebb68a9ad0ec53ec3911dded'],sidesMale:['8a4b61a042aee482aab3191a234d67da7b942dd4fe8f0d81d5578baa21fa4021','7a1d42923c8b4c12041dcc2dc10debb48e46165e68c8e4e3cd50ca171538264a'],materials:['2e7ba03801bec48fa44303098355ecba66a110776417d89e026e425c7ae2553f','c3669dc38ca4d33aaa227a578ce2e71736b0ae42f0bacaa144b08e09b382e949']};
 for(const[key,[image,layout]]of Object.entries(oldDirections)){const a=pack[key];if(a&&seed[key]&&contentHash(a.image)===image&&contentHash(JSON.stringify([a.width,a.height,a.frames]))===layout){pack[key]=seed[key];changed=true;}}
 if(!changed)return;try{await writeFile(join(dataDir,'visuals-migration.json'),previous,{flag:'wx',mode:0o600});}catch(error){if(error.code!=='EEXIST')throw error;}
 const temporary=join(dataDir,'content/.visuals-migration.json');await writeFile(temporary,JSON.stringify(pack)+'\n');await rename(temporary,file);
}
