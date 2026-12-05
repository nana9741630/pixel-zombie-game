import {buildPlayer} from './build.mjs';
import {resolveBuildRevision} from './build-version.mjs';
import {mkdtemp,mkdir,readFile,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
export async function buildChapterCardTrial(outputDir='/workspace/artifacts'){
 const temporary=await mkdtemp(join(tmpdir(),'chapter-card-trial-')),revision=resolveBuildRevision(new URL('../',import.meta.url));
 try{await buildPlayer(undefined,{outputRoot:pathToFileURL(temporary+'/')});const html=(await readFile(join(temporary,'play-mobile.html'),'utf8')).replace('<head>','<head><meta name="chapter-card-trial" content="1">');if(Buffer.byteLength(html)>5*1024*1024)throw new Error('第一章試玩超過手機檔案上限。');await mkdir(outputDir,{recursive:true});const file=resolve(outputDir,'twilight-chapter1-cards-'+revision+'.html');await writeFile(file,html);return {file,revision,bytes:Buffer.byteLength(html)};}finally{await rm(temporary,{recursive:true,force:true});}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)console.log(JSON.stringify(await buildChapterCardTrial(process.argv[2]),null,2));
