import {realpathSync} from 'node:fs';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {readFile,writeFile,mkdir,readdir,mkdtemp,rm,rename} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {buildPlayer} from '../../scripts/build.mjs';
import {studioContentFiles,contentHash} from './studio-content.mjs';

const exec=promisify(execFile),appRoot=fileURLToPath(new URL('../../',import.meta.url));
const branch='development/latest-prototype';
const githubRemotes=new Set(['https://github.com/nana9741630/pixel-zombie-game.git','https://github.com/nana9741630/pixel-zombie-game','git@github.com:nana9741630/pixel-zombie-game.git','ssh://git@github.com/nana9741630/pixel-zombie-game.git']);

async function findGit(){
 try{await exec('git',['--version']);return 'git';}catch{}
 if(process.platform==='win32'&&process.env.LOCALAPPDATA){
  const desktop=join(process.env.LOCALAPPDATA,'GitHubDesktop');
  for(const entry of (await readdir(desktop).catch(()=>[])).filter(n=>n.startsWith('app-')).sort().reverse()){
   const candidate=join(desktop,entry,'resources','app','git','cmd','git.exe');
   try{await exec(candidate,['--version']);return candidate;}catch{}
  }
 }
 throw new Error('找不到 Git。請先安裝 GitHub Desktop 並登入 GitHub。');
}

export async function syncStudio({repoDir=appRoot,dataDir=resolve(repoDir,'.studio-data'),gitBin,allowedRemote,log=console.log,build=buildPlayer}={}){
 repoDir=resolve(repoDir);dataDir=resolve(dataDir);gitBin??=await findGit();
 const git=async args=>(await exec(gitBin,args,{cwd:repoDir,encoding:'utf8',maxBuffer:1024*1024,windowsHide:true})).stdout.trim();
 const stateFile=join(dataDir,'github-base.json');
 let state;
 try{state=JSON.parse(await readFile(stateFile,'utf8'));}catch(error){if(error.code!=='ENOENT')throw error;}
 if(!state||state.version!==1||studioContentFiles.some(name=>!/^[a-f0-9]{64}$/.test(state.base?.[name]||'')))throw new Error('尚無工作室同步基準。請先用新版啟動工作室；既有編輯內容請先下載備份，勿刪除 .studio-data。');
 try{if(resolve(await git(['rev-parse','--show-toplevel']))!==repoDir)throw new Error();}catch{throw new Error('這是 ZIP 資料夾，沒有 Git 同步連線。請用 GitHub Desktop 的 Clone repository 下載專案，選 development/latest-prototype 分支，再複製 .studio-data 到新資料夾。');}
 if(await git(['branch','--show-current'])!==branch)throw new Error(`請先在 GitHub Desktop 切換到 ${branch} 分支。同步不會修改 main 或發布網站。`);
 const remote=await git(['remote','get-url','origin']);
 if(!(allowedRemote?remote===allowedRemote:githubRemotes.has(remote)))throw new Error('origin 不是預期的 pixel-zombie-game 儲存庫，已停止同步。');
 if(await git(['status','--porcelain']))throw new Error('專案有其他尚未提交的檔案。請先在 GitHub Desktop 整理這些變更，再同步工作室。');
 await git(['ls-files','--error-unmatch','--',...studioContentFiles.map(name=>'content/'+name),'play.html','play-mobile.html','relationship-demo.html']);
 try{await git(['config','user.name']);await git(['config','user.email']);}catch{throw new Error('請先在 GitHub Desktop 的 Options → Git 設定提交者姓名與電子郵件。');}
 try{await git(['fetch','--no-tags','origin',`refs/heads/${branch}`]);}catch{throw new Error('無法讀取 GitHub 最新版本。請確認網路，並先在 GitHub Desktop 登入、按 Fetch origin。');}
 let head=await git(['rev-parse','HEAD']);
 const remoteHead=await git(['rev-parse','FETCH_HEAD']);
 const saveState=async()=>{const temporary=stateFile+'.writing';await writeFile(temporary,JSON.stringify(state,null,2)+'\n',{mode:0o600});await rename(temporary,stateFile);};
 const push=async()=>{try{await git(['push','origin',`HEAD:refs/heads/${branch}`]);}catch{throw new Error('內容已提交至本機，但上傳 GitHub 未完成。請在 GitHub Desktop 確認登入及 Fetch origin；若朋友有新提交，先整合，再重新同步。修改與本機提交已保留，沒有強制覆蓋遠端。');}state.pending=null;await saveState();};
 if(head!==remoteHead){
  if(state.pending!==head)throw new Error('本機與 GitHub 版本不同。請先到 GitHub Desktop 按 Fetch origin，依畫面 Pull origin 或整合自己的提交，再同步；程式不會自動覆蓋朋友的版本。');
  try{await git(['merge-base','--is-ancestor',remoteHead,head]);}catch{throw new Error('朋友已更新同一分支。請先在 GitHub Desktop 整合遠端版本，再上傳已保留的本機提交。');}
  log('重試上傳上次保留的工作室提交…');await push();
 }else if(state.pending){state.pending=null;await saveState();}

 const snapshot=new Map(),repository=new Map(),changed=[];
 for(const name of studioContentFiles){
  const source=await readFile(join(dataDir,'content',name)),current=await readFile(join(repoDir,'content',name));snapshot.set(name,source);repository.set(name,current);
  if(contentHash(source)===state.base[name])continue;
  if(contentHash(current)!==state.base[name]&&contentHash(current)!==contentHash(source))throw new Error(`${name} 在工作室和專案都被修改，請先下載工作室備份並人工合併。已停止，沒有覆蓋任何檔案。`);
  changed.push(name);
 }
 if(!changed.length){log('沒有待上傳的工作室修改。既有工作室不會自動載入朋友的更新。');return {changed:[],head};}

 const temporary=await mkdtemp(join(tmpdir(),'afterlight-sync-')),originals=new Map(),replacements=new Map();let committed=false;
 try{
  await mkdir(join(temporary,'content'));
  for(const name of studioContentFiles)await writeFile(join(temporary,'content',name),changed.includes(name)?snapshot.get(name):repository.get(name));
  log('檢查內容並產生遊戲檔…');const url=pathToFileURL(temporary+'/');await build(undefined,{contentRoot:url,outputRoot:url});
  for(const name of changed)replacements.set('content/'+name,snapshot.get(name));
  for(const name of ['play.html','play-mobile.html','relationship-demo.html'])replacements.set(name,await readFile(join(temporary,name)));
  for(const [name,bytes]of replacements){const previous=await readFile(join(repoDir,name));if(previous.equals(bytes))replacements.delete(name);else originals.set(name,previous);}
  if(await git(['rev-parse','HEAD'])!==head||await git(['status','--porcelain']))throw new Error('產生遊戲檔期間專案有其他變更，請完成該操作後重試。');
  for(const name of studioContentFiles)if(contentHash(await readFile(join(dataDir,'content',name)))!==contentHash(snapshot.get(name)))throw new Error('工作室正在儲存新內容，請等儲存完成後再同步。');
  if(replacements.size){
   for(const [name,bytes]of replacements)await writeFile(join(repoDir,name),bytes);
   const paths=[...replacements.keys()];await git(['add','--',...paths]);
   await git(['commit','-m','Sync saved author studio content','--',...paths]);committed=true;head=await git(['rev-parse','HEAD']);
  }
  for(const name of changed)state.base[name]=contentHash(snapshot.get(name));
  state.pending=head;await saveState();
  await push();log(`同步完成：${branch}，提交 ${head.slice(0,7)}。朋友按 Fetch origin → Pull origin 即可取得。`);
  return {changed,head};
 }catch(error){
  if(!committed&&await git(['rev-parse','HEAD'])===head&&originals.size){
   // Restore only this operation's writes; preserve any concurrent user's edits.
   const ours=[];for(const [name,bytes]of originals)if((await readFile(join(repoDir,name))).equals(replacements.get(name))){await writeFile(join(repoDir,name),bytes);ours.push(name);}
   if(ours.length)await git(['reset','-q','HEAD','--',...ours]);
  }
  throw error;
 }finally{await rm(temporary,{recursive:true,force:true});}
}

if(process.argv[1]&&import.meta.url===pathToFileURL(realpathSync(process.argv[1])).href){
 const dataDir=resolve(process.env.STUDIO_DATA_DIR||join(appRoot,'.studio-data')),lock=join(dataDir,'github-sync.lock');let locked=false;
 try{await mkdir(dataDir,{recursive:true});try{await writeFile(lock,String(process.pid),{flag:'wx'});locked=true;}catch(error){if(error.code==='EEXIST')throw new Error('另一個同步正在執行。若上次被強制關閉，確認沒有同步視窗後移除 .studio-data/github-sync.lock 再重試。');throw error;}await syncStudio({dataDir});}catch(error){console.error('同步未完成：'+error.message);process.exitCode=1;}finally{if(locked)await rm(lock,{force:true});}
}
