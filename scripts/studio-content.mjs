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
