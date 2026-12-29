import {spawn,execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {fileURLToPath} from 'node:url';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {mkdir,mkdtemp,readFile,writeFile,rename} from 'node:fs/promises';
import {randomUUID} from 'node:crypto';


const root=fileURLToPath(new URL('../../',import.meta.url));
const base='fc40c2d65c218bfb5bf251d622e4f7a2bc31bf52';
const origin='https://git.spawn.co/@nana870419/game-2.git';
const branch='studio/integration';
const data=join(root,'.studio-data/chef');
const backup='studio/backups/chef.json';
const registry=JSON.parse(await readFile(join(root,'studio/registry/images.json'),'utf8'));
const original=registry.find(r=>r.spawnId==='ART.chef').url;
const cdn=/^cdn\/value\.[0-9a-f]{64}\.(webp|png)$/;
const run=promisify(execFile);
async function git(...args){
 return (await run('git',args,{cwd:root,timeout:60000,env:{...process.env,GIT_TERMINAL_PROMPT:'0'}})).stdout.trim();
}
async function load(file,fallback=null){
 try{return JSON.parse(await readFile(file,'utf8'))}catch(e){if(e.code==='ENOENT')return fallback;throw e}
}
async function atomic(file,obj){
 const temp=file+'.'+randomUUID();
 await writeFile(temp,JSON.stringify(obj,null,2)+'\n',{mode:0o600});
 await rename(temp,file);
}
export function inspect(bytes,url){
 if(url&&!cdn.test(url))throw Error('CDN 引用格式錯誤');
 return new Promise((resolve,reject)=>{
  const p=execFile('python3',[join(root,'studio/scripts/portrait-check.py'),...(url?[url]:[])],{timeout:25000},(err,out,stderr)=>{
   if(err)return reject(Error(stderr.startsWith('Traceback')||!stderr?'請確認 Python 3、Pillow 與網路連線。':stderr.trim()));
   resolve(JSON.parse(out));
  });
  p.stdin.on('error',()=>{});
  p.stdin.end(bytes);
 });
}
async function saveBackup(draft){
 const target='refs/heads/'+branch;
 const remote=await git('remote','get-url','origin');
 if(!/^(https:\/\/github.com\/|git@github.com:)nana9741630\/pixel-zombie-game(\.git)?$/.test(remote)||await git('branch','--show-current')!==branch)
  throw Error('請在指定 GitHub 專案的 studio/integration 分支備份。');
 const head=await git('rev-parse','HEAD');
 if((await git('ls-remote','origin',target)).split(/\s/)[0]!==head||await git('status','--porcelain'))
  throw Error('工作樹有變更或 GitHub 版本不同，請先檢查 git status 與遠端版本。');
 await mkdir(join(root,'studio/backups'),{recursive:true});
 await atomic(join(root,backup),draft);
 if(await git('status','--porcelain','--',backup)){
  await git('add','--',backup);
  await git('-c','user.email=351520033+nana9741630@users.noreply.github.com','commit','--only','-m','備份廚師正面立繪草稿','--',backup);
  await git('push','origin','HEAD:'+target).catch(()=>{
   throw Error('已在本機提交，GitHub 推送失敗。請確認權限和遠端版本，保留本機提交，勿強制推送。');
  });
 }
 return {message:'GitHub 備份完成 · '+await git('rev-parse','--short','HEAD')};
}
async function copyGame(){
 const dir=await mkdtemp(join(tmpdir(),'chef-preview-'));
 await git('init','--quiet',dir);
 const source=await git('cat-file','-t',base).then(()=>root,()=> 'https://github.com/nana9741630/pixel-zombie-game.git');
 await git('-C',dir,'fetch','--quiet','--depth=1',source,base);
 await git('-C',dir,'remote','add','origin',origin);
 await git('-C',dir,'checkout','--quiet','--detach',base);
 return dir;
}
const client=process.env.SPAWN_CLI||'spawn';
let live;
function preview(dir){
 return new Promise((resolve,reject)=>{
  const child=spawn(client,['preview'],{cwd:dir,stdio:['ignore','pipe','pipe']});
  let log='';
  const fail=()=>{clearTimeout(timer);child.kill();reject(Error('Spawn 測試啟動失敗。請檢查登入、快照及編譯結果，重新同步。'))};
  const timer=setTimeout(fail,90000);
  child.on('error',fail);
  child.once('exit',()=>{if(live?.child===child)live=null;clearTimeout(timer);reject(Error('Spawn 預覽已中止，請檢查登入與編譯。'))});
  function read(chunk){
   log=(log+chunk).slice(-16000);
   const url=log.match(/http:\/\/127\.0\.0\.1:\d+\/[a-f0-9-]{36}/i)?.[0];
   if(url&&log.includes('preview: ready')){
    clearTimeout(timer);
    resolve({child,url});
   }
  }
  child.stdout.on('data',read);
  child.stderr.on('data',read);
 });
}
process.once('exit',()=>live?.child.kill());
async function sync(draft,meta,restore){
 const dir=await copyGame();
 const file=join(dir,'art.js'),ui=join(dir,'ui.js');
 const art=await readFile(file,'utf8'),screen=await readFile(ui,'utf8');
 const needle='chef: "'+original+'"',start="coverOwner=own;cover='title';";
 if(art.split(needle).length!==2||screen.split(start).length!==2||!screen.includes('ART.chef'))
  throw Error('快照與角色引用不符，已停止。');
 const table=join(data,'images.json');
 const index=await load(table,{uploads:{}});
 let url=restore?original:index.uploads[meta.sha]||registry.find(r=>r.url?.startsWith('cdn/value.'+meta.sha+'.'))?.url;
 const reuse=!!url;
 if(!url){
  const path=join(data,meta.sha+'.'+meta.ext);
  await writeFile(path,Buffer.from(draft.image,'base64'));
  const {stdout}=await run(client,['upload',path],{cwd:dir,timeout:90000}).catch(()=>{
   throw Error('Spawn 上傳失敗，請檢查登入與素材庫是否已有這張圖，再重試。');
  });
  const keys=[...new Set(stdout.match(/value\.[a-f0-9]{64}\.(png|webp)/g))];
  if(keys.length!==1)throw Error('無法辨識上傳回傳值，請先核對 Spawn 素材庫。');
  url='cdn/'+keys[0];
 }
 const remote=await inspect(null,url);
 if(restore&&!original.includes(remote.sha))throw Error('原圖與快照不符，已保留目前測試版。');
 if(!restore&&(remote.width!==meta.width||remote.height!==meta.height||remote.pixels!==meta.pixels))
  throw Error('遠端圖片與草稿像素不符，已停止套用。');
 await writeFile(file,art.replace(needle,'chef: "'+url+'"'));
 await writeFile(ui,screen.replace(start,"coverOwner=own;homeOwner=own;hearth=false;cover='';own.story.step=I('reunion');"));
 if(!restore){
  index.uploads[meta.sha]=url;
  await atomic(table,index);
 }
 const candidate=await preview(dir);
 index['ART.chef']={url,original,sha:remote.sha,source:'art.js',screen:'reunion',base};
 try{await atomic(table,index)}catch(err){candidate.child.kill();throw err}
 live?.child.kill();
 live=candidate;
 return {url:candidate.url,message:(restore?'已還原原圖':reuse?'雜湊相符，沿用 CDN 圖片':'新圖已上傳並核對')+' · 測試版編譯成功，請開啟重逢場景確認。'};
}
export async function chefAction({action,image,sha}){
 await mkdir(data,{recursive:true});
 const file=join(data,'draft.json');
 const draft=await load(file)??await load(join(root,backup));
 if(action==='state')return {draft,url:live?.url};
 if(action==='restore')return sync(null,null,true);
 if(action==='save'){
  if(draft?.sha!==sha)throw Error('草稿已在其他視窗更新，請重新載入。');
  if(typeof image!=='string'||image.length>5592408||!/^[A-Za-z0-9+/]+={0,2}$/.test(image))throw Error('上傳檔案格式或大小無效。');
  const meta=await inspect(Buffer.from(image,'base64'));
  const next={...meta,image,spawnId:'ART.chef'};
  await atomic(file,next);
  return {draft:next,message:'已儲存至工作室 · '+meta.width+' × '+meta.height};
 }
 if(!draft||draft.sha!==sha)throw Error('草稿版本不同，請重新載入。');
 const meta=await inspect(Buffer.from(draft.image,'base64'));
 if(meta.sha!==sha)throw Error('草稿雜湊不符，請重新選圖。');
 if(action==='backup')return saveBackup(draft);
 if(action==='sync')return sync(draft,meta,false);
 throw Error('不支援的操作');
}
