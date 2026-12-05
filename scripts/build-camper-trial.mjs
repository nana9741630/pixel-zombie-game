// Build a self-contained fresh trial without changing published/default HTML or player saves.
import {readFile,writeFile,mkdtemp,mkdir,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {gunzipSync} from 'node:zlib';
import {buildPlayer} from './build.mjs';
import {encodeEmbeddedContent} from './embedded-content.mjs';
import {resolveBuildRevision} from './build-version.mjs';
const trialRoot=new URL('../',import.meta.url);
function unpackTrialModule(encoded,length){
 const alphabet=Array.from({length:94},(_,i)=>String.fromCharCode(33+i)).filter(c=>!['"',"'",'\\','`','<','>'].includes(c)).slice(0,85).join(''),bytes=Buffer.alloc(encoded.length/5*4);let offset=0;
 for(let i=0;i<encoded.length;i+=5){let n=0;for(let j=0;j<5;j++)n=n*85+alphabet.indexOf(encoded[i+j]);bytes[offset++]=n>>>24;bytes[offset++]=n>>>16;bytes[offset++]=n>>>8;bytes[offset++]=n;}
 return gunzipSync(bytes.subarray(0,length)).toString('utf8');
}
export async function buildCamperTrial(outputDir='/workspace/artifacts'){
 const buildDir=await mkdtemp(join(tmpdir(),'camper-four-view-')),revision=resolveBuildRevision(trialRoot);await mkdir(outputDir,{recursive:true});
 try{
  await buildPlayer(undefined,{outputRoot:pathToFileURL(buildDir+'/')});
  let html=await readFile(join(buildDir,'play-mobile.html'),'utf8');const expression=/const source=await readEmbeddedContent\(("[^"]+"),(\d+),true\);/,match=html.match(expression);if(!match)throw new Error('找不到手機版程式封包');
  let source=unpackTrialModule(JSON.parse(match[1]),Number(match[2]));
  const config=JSON.parse(await readFile(new URL('content/rv-four-view.json',trialRoot),'utf8'));
  for(const asset of [...Object.values(config.rooms),config.fixtureAtlas,config.tableRug])asset.url='data:image/webp;base64,'+(await readFile(new URL(asset.url.slice(1),trialRoot))).toString('base64');
  const configLine=/^const rvPrototypeConfig=[^\n]+;/m;if(!configLine.test(source))throw new Error('找不到試玩素材入口');
  source=source.replace(configLine,()=>`const rvPrototypeConfig=${JSON.stringify(config)};`).replace('測試用 · 物資／任務每次重備',`四視角試玩 ${revision} · 每次重備`);
  const packed=encodeEmbeddedContent(source,{raw:true});html=html.replace(expression,()=>`const source=await readEmbeddedContent(${JSON.stringify(packed.encoded)},${packed.length},true);`);
  // All four backgrounds and original game media remain inside this offline prototype.
  if(Buffer.byteLength(html)>12*1024*1024)throw new Error('四視角試玩檔超過 12 MiB');
  const name=`暮光小鎮-四視角試玩-${revision}.html`,file=resolve(outputDir,name);await writeFile(file,html);return {file,revision,bytes:Buffer.byteLength(html)};
 }finally{await rm(buildDir,{recursive:true,force:true});}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)console.log(JSON.stringify(await buildCamperTrial(process.argv[2]),null,2));
