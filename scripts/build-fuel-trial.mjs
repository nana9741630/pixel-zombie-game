import {mkdtemp,readFile,writeFile,mkdir,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {buildPlayer} from './build.mjs';
import {resolveBuildRevision} from './build-version.mjs';
export async function buildFuelTrial(outputDir='/workspace/artifacts'){
 const temporary=await mkdtemp(join(tmpdir(),'camper-fuel-trial-')),revision=resolveBuildRevision(new URL('../',import.meta.url));
 try{
  await buildPlayer(undefined,{outputRoot:pathToFileURL(temporary+'/')});
  const html=(await readFile(join(temporary,'play-mobile.html'),'utf8')).replace('<head>','<head><meta name="fuel-trial" content="1">');
  if(Buffer.byteLength(html)>5*1024*1024)throw new Error('手機汽油試玩檔超過 5 MiB');
  await mkdir(outputDir,{recursive:true});const file=resolve(outputDir,`twilight-basement-${revision}.html`);await writeFile(file,html);
  return {file,revision,bytes:Buffer.byteLength(html)};
 }finally{await rm(temporary,{recursive:true,force:true});}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)console.log(JSON.stringify(await buildFuelTrial(process.argv[2]),null,2));
