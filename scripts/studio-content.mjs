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
 for(const key of ['backs','materials'])if(!pack[key]&&seed[key]){pack[key]=seed[key];changed=true;}
 const oldBackdrops={room:'ec2c0da6a00d18a3bd72bc1af8f4f9375b2cae34258044684ac234c2e3633c36',travel:'7d5198037573a85d668b1bb9dbf9af0c63c4bf56514ec674bc1fe5d355e826db'};
 for(const [key,hash]of Object.entries(oldBackdrops)){const a=pack[key];if(a&&seed[key]&&contentHash(a.image)===hash&&JSON.stringify(a.frames)===JSON.stringify([[0,0,a.width,a.height]])){pack[key]=seed[key];changed=true;}}
 if(!changed)return;try{await writeFile(join(dataDir,'visuals-migration.json'),previous,{flag:'wx',mode:0o600});}catch(error){if(error.code!=='EEXIST')throw error;}
 const temporary=join(dataDir,'content/.visuals-migration.json');await writeFile(temporary,JSON.stringify(pack)+'\n');await rename(temporary,file);
}
