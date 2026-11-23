// Run on the owner's computer to share a temporary HTTPS studio without a hosting account.
import {spawn} from 'node:child_process';
import {randomBytes} from 'node:crypto';
import {writeFile,mkdir,access} from 'node:fs/promises';
import {resolve,join} from 'node:path';
import http from 'node:http';
import {createHostedAuthorServer,hashAdminPassword} from './hosted-author.mjs';
const dataDir=resolve(process.env.STUDIO_DATA_DIR||'.studio-data');await mkdir(dataDir,{recursive:true});
const probe=http.createServer();await new Promise(r=>probe.listen(0,'127.0.0.1',r));const port=probe.address().port;await new Promise(r=>probe.close(r));
let cloudflared=process.env.CLOUDFLARED_BIN||'cloudflared';
if(!process.env.CLOUDFLARED_BIN&&process.platform==='win32')for(const candidate of [resolve('cloudflared-windows-amd64.exe'),resolve('../cloudflared-windows-amd64.exe')]){try{await access(candidate);cloudflared=candidate;break;}catch{}}
const child=spawn(cloudflared,['tunnel','--url',`http://127.0.0.1:${port}`,'--protocol','http2','--no-autoupdate'],{stdio:['ignore','pipe','pipe'],windowsHide:true});
let server,started=false,buffer='',settling=false,username='owner',password=randomBytes(18).toString('base64url');
const clean=()=>{server?.close();child.kill();};process.on('SIGINT',()=>{clean();process.exit(0);});process.on('SIGTERM',()=>{clean();process.exit(0);});
child.on('error',()=>{console.error('找不到 cloudflared。請先安裝：https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/downloads/');process.exitCode=1;});
child.on('exit',code=>{server?.close();if(!started){console.error('免費通道未連線成功，請確認網路允許 api.trycloudflare.com 及 Cloudflare Tunnel 連線。');process.exitCode=code||1;}});
async function output(chunk){if(started)return;buffer=(buffer+chunk.toString()).slice(-20000);const match=buffer.match(/https:\/\/[a-z0-9-]+\.trycloudflare\.com/);if(!match||settling)return;settling=true;try{const origin=match[0];server=await createHostedAuthorServer({origin,username,passwordHash:hashAdminPassword(password),dataDir,trustProxy:true});await new Promise((yes,no)=>{server.once('error',no);server.listen(port,'127.0.0.1',yes);});await writeFile(join(dataDir,'access.txt'),`網址：${origin}\n帳號：${username}\n密碼：${password}\n暫時分享，關閉此程式網址即失效。請勿將此檔提交到 GitHub。\n`,{mode:0o600});started=true;console.log(`\n工作室啟動：${origin}\n帳號：${username}\n密碼：${password}\n\n登入資料另存 .studio-data/access.txt（勿上傳或公開）。\n關閉此終端機即停止分享；資料仍留在 .studio-data/。\n編輯完成後雙擊 sync-studio.cmd 或執行 npm run studio:sync，即可整理內容並提交、上傳 GitHub。`);password='';}catch(error){console.error('啟動失敗：'+error.message);clean();process.exitCode=1;}}
child.stdout.on('data',output);child.stderr.on('data',output);
