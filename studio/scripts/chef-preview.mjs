import {cardBase,cardSlot,cardScene,sources} from './card-scene.mjs';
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
const data=join(root,'.studio-data/portraits');
const registry=JSON.parse(await readFile(join(root,'studio/registry/images.json'),'utf8'));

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
export function inspect(bytes,url,card=false){
 if(url&&!cdn.test(url))throw Error('CDN 引用格式錯誤');
 return new Promise((resolve,reject)=>{
  const p=execFile('python3',[join(root,'studio/scripts/portrait-check.py'),...(url?[url]:[]),...(card?["--card"]:[])],{timeout:25000},(err,out,stderr)=>{
   if(err)return reject(Error(stderr.startsWith('Traceback')||!stderr?'請確認 Python 3、Pillow 與網路連線。':stderr.trim()));
   resolve(JSON.parse(out));
  });
  p.stdin.on('error',()=>{});
  p.stdin.end(bytes);
 });
}
async function saveBackup(draft,backup){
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
  await git('-c','user.email=351520033+nana9741630@users.noreply.github.com','commit','--only','-m','備份角色立繪草稿','--',backup);
  await git('push','origin','HEAD:'+target).catch(()=>{
   throw Error('已在本機提交，GitHub 推送失敗。請確認權限和遠端版本，保留本機提交，勿強制推送。');
  });
 }
 return {message:'GitHub 備份完成 · '+await git('rev-parse','--short','HEAD')};
}
export async function copyGame(snapshot=base){
 const dir=await mkdtemp(join(tmpdir(),'portrait-preview-'));
 await git('init','--quiet',dir);
 if(snapshot!==base){
  const helper='!f(){ if [ "$1" = get ]; then echo username=agent; printf "password=%s\\n" "\${SPAWN_TOKEN:-$(cat "\${SPAWN_TOKEN_FILE:-$HOME/.spawn/token}")}"; fi; };f';
  await git('-C',dir,'-c','credential.helper=','-c','credential.helper='+helper,'fetch','--quiet','--depth=1',origin,snapshot);
 }else{
 const source=await git('cat-file','-t',base).then(()=>root,()=> 'https://github.com/nana9741630/pixel-zombie-game.git');
 await git('-C',dir,'fetch','--quiet','--depth=1',source,base);
 }
 await git('-C',dir,'remote','add','origin',origin);
 await git('-C',dir,'checkout','--quiet','--detach',snapshot);
 return dir;
}
const client=process.env.SPAWN_CLI||'spawn';
let live;
export function preview(dir){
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
const scenes={chef:'reunion',police:'rescued',engineer:'rescued',hero:'waking',dog:'dog'};
export function slot(actor,variant){
 if(typeof actor!=='string'||!Object.hasOwn(scenes,actor)||!['female','male'].includes(variant))
  throw Error('角色或立繪版本不支援。');
 const id=actor+'-'+variant;
 const spawnId='ART.'+(actor==='hero'?'faces':actor);
 const original=registry.find(r=>r.spawnId===spawnId).url;
 const legacy=id==='chef-female';
 return {actor,variant,id,original,spawnId,scene:scenes[actor],
  backup:'studio/backups/'+(legacy?'chef':id)+'.json',
  folder:legacy?join(root,'.studio-data/chef'):join(data,id)};
}
function replaceOnce(text,needle,value){
 if(text.split(needle).length!==2)throw Error('快照場景定位已改變，已停止。');
 return text.replace(needle,()=>value);
}
export function prepare(art,screen,s,url){
 if(!cdn.test(url)||!art.includes(s.original))throw Error('快照或圖片引用不符。');
 const {actor,scene,variant}=s;
 const target={police:1,engineer:3}[actor];
 const setup=target?'own.story.target='+target+';':actor==='hero'?'own.story.gender='+(variant==='male'?1:0)+';':'';
 screen=replaceOnce(screen,"coverOwner=own;cover='title';",
  "coverOwner=own;homeOwner=own;hearth=false;cover='';"+setup+"own.story.step=I('"+scene+"');");
 if(url!==s.original){
  if(actor==='hero'){
   // A single portrait replaces dialogue only, never a walking or expression atlas.
   for(const key of ['hero','heroSad','heroWow']){
    const line=screen.split('\n').find(l=>l.startsWith('  '+key+': () => ')&&l.includes('ART.faces'));
    if(!line)throw Error('主角表情定位失效。');
    screen=replaceOnce(screen,line,'  '+key+': () => "background:url('+url+') center top/contain no-repeat",');
   }
   const layers=screen.split('\n').find(l=>l.trimStart().startsWith('if (who.startsWith("hero")) { const ps'));
   if(!layers?.endsWith('} }'))throw Error('主角造型圖層定位失效。');
   screen=replaceOnce(screen,layers,'  }');
   screen=replaceOnce(screen,'  waking() {','  waking() {\n    el(.12,.34,.4,.36,"background:url('+url+') center bottom/contain no-repeat;z-index:3");');
  }else if(actor==='dog'){
   for(const key of ['dog','ghostdog']){
    const prefix='  '+key+': () => ';
    const line=screen.split('\n').find(l=>l.startsWith(prefix)&&l.includes('ART.dog'));
    if(!line)throw Error('狗店長立繪定位失效。');
    screen=replaceOnce(screen,line,line.replace('$'+'{ART.dog}',url));
   }
  }else{
   art=replaceOnce(art,actor+': "'+s.original+'"',actor+': "'+url+'"');
  }
  if(!(art+screen).includes(url))throw Error('立繪引用未套用。');
 }
 return {art,screen};
}
export async function auditCards(urls){
 return new Promise((resolve,reject)=>{
  const p=execFile('python3',[join(root,'studio/scripts/check-card-art.py')],{timeout:120000},(e,out)=>{
   if(e)return reject(Error('無法完成卡圖檢查，請確認網路和 Pillow。'));
   resolve(JSON.parse(out));
  });
  p.stdin.on('error',()=>{});
  p.stdin.end(JSON.stringify(urls));
 });
}
async function sync(s,draft,restore,view){
 const base=s.base;
 const dir=await copyGame(base);
 const file=join(dir,'art.js'),ui=join(dir,'ui.js');
 const art=await readFile(file,'utf8'),screen=await readFile(ui,'utf8');
 const table=join(data,'images.json');
 const index=await load(table,{uploads:{},slots:{}});
 let url=restore?s.original:index.uploads[draft.sha]||sources.find(u=>u.includes(draft.sha))||registry.find(r=>r.url?.startsWith('cdn/value.'+draft.sha+'.'))?.url;
 const reuse=!!url;
 if(!restore&&!s.kind)prepare(art,screen,s,'cdn/value.'+draft.sha+'.'+draft.ext);
 if(!url){
  const path=join(data,draft.sha+'.'+draft.ext);
  await writeFile(path,Buffer.from(draft.image,'base64'));
  const {stdout}=await run(client,['upload',path],{cwd:dir,timeout:90000,maxBuffer:16000000}).catch(()=>{
   throw Error('Spawn 上傳失敗，請檢查登入與素材庫是否已有這張圖，再重試。');
  });
  const keys=[...new Set(stdout.match(/value\.[a-f0-9]{64}\.(png|webp)/g))];
  if(keys.length!==1)throw Error('無法辨識上傳回傳值，請先核對 Spawn 素材庫。');
  url='cdn/'+keys[0];
  index.uploads[draft.sha]=url;
  await atomic(table,index);
 }
 if(restore&&s.actor==='hero'&&!s.kind){
  // Original faces are a 6×3 sheet, not an uploadable single portrait.
  const {stdout}=await run('python3',['-c','import urllib.request,hashlib,sys;print(hashlib.sha256(urllib.request.urlopen(sys.argv[1],timeout=15).read(4194305)).hexdigest())','https://www.spawn.co/'+url]);
  if(!url.includes(stdout.trim()))throw Error('主角原始圖集與快照不符。');
 }else{
  const remote=await inspect(null,url,!!s.kind);
  if(restore?!url.includes(remote.sha):remote.width!==draft.width||remote.height!==draft.height||remote.pixels!==draft.pixels)
   throw Error('遠端圖片與草稿或快照不符，已停止套用。');
 }
 const test={revision:draft?.revision,url,original:s.original,spawnId:s.spawnId,sha:restore?null:draft.sha,scene:s.kind?view:s.scene,base,at:new Date().toISOString()};
 let warnings=[];
 if(s.kind){
  const slots={...index.slots,[s.id]:test};
  const urls=[...sources,...Object.values(slots).filter(t=>t.base===cardBase).map(t=>t.url)];
  const failures=await auditCards(urls);
  if(failures[url])throw Error('所選卡面驗證失敗，保留前次測試。');
  const gallery=join(dir,'gallery.js');
  const next=cardScene(screen,await readFile(gallery,'utf8'),s,slots,new Set(Object.keys(failures)),view);
  warnings=next.warnings;
  await writeFile(gallery,next.gallery);
  await writeFile(ui,next.ui);
 }else{
  const next=prepare(art,screen,s,url);
  await writeFile(file,next.art);
  await writeFile(ui,next.screen);
 }
 const candidate=await preview(dir);
 index.slots[s.id]=test;
 try{await atomic(table,index)}catch(err){candidate.child.kill();throw err}
 live?.child.kill();
 live={...candidate,id:s.id};
 return {test,url:candidate.url,message:warnings.join('、')+(restore?'已還原原圖':reuse?'沿用 CDN 圖片':'首次上傳並核對成功')+' · 私人測試已編譯，請開啟遊戲確認。'};
}
async function verify(draft,card){
 const meta=await inspect(Buffer.from(draft.image,'base64'),null,card);
 if(meta.sha!==draft.sha)throw Error('草稿雜湊不符，請重新選圖。');
 return {...draft,...meta};
}
export async function chefAction({actor='chef',variant='female',action,image,sha,version,testedAt,kind='portrait',view='gallery'}){
 const s=kind==='portrait'?slot(actor,variant):cardSlot(actor,variant,kind);
 if(!['gallery','detail','team'].includes(view))throw Error('不支援的測試畫面');
 if(s.kind){
  s.folder=join(data,s.id);
  s.backup='studio/backups/'+s.id+'.json';
 }else s.base=base;
 return handle(s,{actor,variant,action,image,sha,version,testedAt,view});
}
async function handle(s,{actor,variant,action,image,sha,version,testedAt,view}){
 const base=s.base;
 await mkdir(data,{recursive:true});
 await mkdir(s.folder,{recursive:true});
 const file=join(s.folder,'draft.json'),history=join(s.folder,'history.json');
 const draft=await load(file)??await load(join(root,s.backup));
 const versions=await load(history,[]);
 const test=(await load(join(data,'images.json')))?.slots?.[s.id];
 const review=await load(join(s.folder,'review.json'));
 const info={original:s.original,scene:s.scene,spawnId:s.spawnId,base,test,versions,url:live?.id===s.id?live.url:null,
  reviewed:!!review&&test?.revision===draft?.revision&&review.sha===draft?.sha&&review.testedAt===test?.at&&review.base===base};
 if(action==='state')return {draft,...info};
 if(draft?.sha!==sha)throw Error('草稿已在其他視窗更新，請重新載入。');
 if(action==='restore')return sync(s,null,true,view);
 if(action==='save'||action==='rollback'){
  let next;
  if(action==='rollback'){
   if(!versions.some(v=>v.sha===version))throw Error('版本不存在。');
   next=await verify(await load(join(s.folder,version+'.json')),!!s.kind);
   if(next.sha!==version)throw Error('版本內容不符。');
  }else{
   if(typeof image!=='string'||image.length>5592408||!/^[A-Za-z0-9+/]+={0,2}$/.test(image))throw Error('上傳檔案格式或大小無效。');
   next={...await inspect(Buffer.from(image,'base64'),null,!!s.kind),image,actor,variant,spawnId:s.spawnId};
  }
  for(const v of [draft,next]){
   if(!v||versions.some(row=>row.sha===v.sha))continue;
   if(!/^[a-f0-9]{64}$/.test(v.sha))throw Error('版本識別碼無效。');
   await atomic(join(s.folder,v.sha+'.json'),v);
   versions.unshift({sha:v.sha,width:v.width,height:v.height,at:new Date().toISOString()});
  }
  await atomic(history,versions);
  next.revision=randomUUID();
  await atomic(file,next);
  return {draft:next,versions,message:action==='rollback'?'已還原為草稿，請重新同步測試。':'已儲存至工作室'};
 }
 if(!draft)throw Error('請先儲存草稿。');
 const checked=await verify(draft,!!s.kind);
 if(action==='backup')return saveBackup(checked,s.backup);
 if(action==='sync')return sync(s,checked,false,view);
 if(action==='review'){
  if(!test||test.revision!==draft.revision||test.sha!==sha||testedAt!==test.at||test.base!==base||test.original!==s.original||test.url===s.original)
   throw Error('沒有相符的測試變更，請先同步新版。');
  await atomic(join(s.folder,'review.json'),{...test,testedAt,actor,variant,confirmedAt:new Date().toISOString()});
  return {message:'已記錄變更確認。未授權發布，正式版不變。'};
 }
 throw Error('不支援的操作');
}
