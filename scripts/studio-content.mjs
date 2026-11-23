import {createHash} from 'node:crypto';
import {readFile,writeFile} from 'node:fs/promises';
import {join} from 'node:path';

export const studioContentFiles=['story.txt','art.json','characters.json','world.json','visuals.json','avatar-art.json'];
export const contentHash=bytes=>createHash('sha256').update(bytes).digest('hex');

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
