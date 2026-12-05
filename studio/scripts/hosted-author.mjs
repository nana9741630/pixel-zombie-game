import {realpathSync} from 'node:fs';
import http from 'node:http';
import {randomBytes,scryptSync,timingSafeEqual,createHash} from 'node:crypto';
import {readFile,mkdir,writeFile,copyFile} from 'node:fs/promises';
import {resolve,join} from 'node:path';
import {pathToFileURL,fileURLToPath} from 'node:url';
import {createAuthorServer} from './author-server.mjs';
import {buildPlayer} from '../../scripts/build.mjs';
import {initializeStudioSyncBase,initializeEntryArt,initializeStudioVisuals,initializeItemArt,initializeSurvivalItems} from './studio-content.mjs';
const appRoot=new URL('../../',import.meta.url);
export function hashAdminPassword(password){if(typeof password!=='string'||password.length<12||password.length>512)throw new Error('密碼請使用 12～512 字元。');const salt=randomBytes(16).toString('hex');return `scrypt:${salt}:${scryptSync(password,salt,64).toString('hex')}`;}
function verifyPassword(password,hash){if(typeof password!=='string'||password.length>512)return false;const [,salt,hex]=hash.split(':');return timingSafeEqual(scryptSync(password,salt,64),Buffer.from(hex,'hex'));}
export async function createHostedAuthorServer({origin,username,passwordHash,dataDir,trustProxy=false,allowInsecureLocal=false,authorOptions={}}){
 const publicURL=new URL(origin);if(!['http:','https:'].includes(publicURL.protocol)||publicURL.username||publicURL.password||publicURL.pathname!=='/'||publicURL.search||publicURL.hash)throw new Error('PUBLIC_ORIGIN 必須為網站根網址。');
 const insecure=publicURL.protocol==='http:';if(insecure&&!(allowInsecureLocal&&['localhost','127.0.0.1'].includes(publicURL.hostname)))throw new Error('線上工作室必須使用 HTTPS。');
 if(!/^[\w.-]{3,64}$/.test(username||'')||!/^scrypt:[a-f0-9]{32}:[a-f0-9]{128}$/.test(passwordHash||''))throw new Error('必須設定有效 ADMIN_USER 與 ADMIN_PASSWORD_HASH。');
 if(!dataDir)throw new Error('必須設定持久儲存 DATA_DIR。');const dataRoot=pathToFileURL(resolve(dataDir)+'/');await mkdir(new URL('content/',dataRoot),{recursive:true});
 for(const name of ['story.txt','art.json','characters.json','world.json','visuals.json','avatar-art.json','items.json']){try{await copyFile(new URL('content/'+name,appRoot),new URL('content/'+name,dataRoot),1);}catch(error){if(error.code!=='EEXIST')throw error;}}
 await initializeSurvivalItems(resolve(dataDir),fileURLToPath(appRoot));
 await initializeItemArt(resolve(dataDir),fileURLToPath(appRoot));
 await initializeEntryArt(resolve(dataDir),fileURLToPath(appRoot));
 await initializeStudioVisuals(resolve(dataDir),fileURLToPath(appRoot));
 await initializeStudioSyncBase(resolve(dataDir),fileURLToPath(appRoot));
 await buildPlayer(undefined,{contentRoot:dataRoot,outputRoot:dataRoot});
 const internal=createAuthorServer({...authorOptions,dataRoot,showLogout:true});await new Promise((yes,no)=>{internal.once('error',no);internal.listen(0,'127.0.0.1',yes);});const port=internal.address().port;
 const cookieName=insecure?'afterlight_session':'__Host-afterlight_session',sessions=new Map(),attempts=new Map(),ttl=8*60*60*1000;
 const digest=value=>createHash('sha256').update(value).digest('hex');
 const cookie=(value,maxAge)=>`${cookieName}=${value}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${maxAge}${insecure?'':'; Secure'}`;
 const loginPage=error=>`<!doctype html><html lang="zh-Hant"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>暮光工作室 · 登入</title><style>body{margin:0;background:#14261e;color:#efe2c1;font:16px/1.7 system-ui;min-height:100dvh;display:grid;place-items:center}form{box-sizing:border-box;width:min(92vw,380px);padding:30px;background:#23382c;border-radius:16px}label{display:grid;margin:18px 0;gap:6px}input,button{box-sizing:border-box;width:100%;padding:12px;font:inherit;border-radius:7px;border:1px solid #8b845c}input{background:#15281f;color:#fff2d4}button{background:#d5bd85;color:#24362a;cursor:pointer}small{color:#c6bd9d}.error{color:#ffbca5}</style><form method="post" action="/login"><small>AFTERLIGHT AUTHOR STUDIO</small><h1>開發者工作室</h1><p>登入後管理劇情、角色、美術與地圖。</p>${error?'<p class="error">帳號或密碼錯誤，或嘗試過於頻繁。</p>':''}<label>帳號<input name="username" autocomplete="username" maxlength="64" required></label><label>密碼<input name="password" type="password" autocomplete="current-password" maxlength="512" required></label><button>登入</button></form></html>`;
 const gateway=http.createServer(async(req,res)=>{const headers={'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'same-origin','Content-Security-Policy':"frame-ancestors 'none'; base-uri 'self'; form-action 'self'"};if(!insecure)headers['Strict-Transport-Security']='max-age=31536000';for(const [k,v]of Object.entries(headers))res.setHeader(k,v);
 const send=(status,text,type='text/plain; charset=utf-8')=>{res.writeHead(status,{'Content-Type':type});res.end(text);};
 try{if(req.headers.host!==publicURL.host){send(403,'Host not allowed');return;}if(!insecure&&!req.socket.encrypted&&!(trustProxy&&req.headers['x-forwarded-proto']==='https')){send(400,'HTTPS required');return;}
 const url=new URL(req.url,publicURL);if(url.pathname==='/healthz'&&req.method==='GET'){send(200,'ok');return;}
 const currentCookie=(req.headers.cookie||'').split(';').map(v=>v.trim()).find(v=>v.startsWith(cookieName+'='))?.slice(cookieName.length+1),sessionKey=currentCookie&&digest(currentCookie),session=sessionKey&&sessions.get(sessionKey);const authenticated=!!session&&session.expires>Date.now();if(session&&!authenticated)sessions.delete(sessionKey);
 if(url.pathname==='/login'&&req.method==='GET'){send(200,loginPage(false),'text/html; charset=utf-8');return;}
 if(url.pathname==='/login'&&req.method==='POST'){
  if(req.headers.origin!==publicURL.origin||!req.headers['content-type']?.startsWith('application/x-www-form-urlencoded')){send(403,'Invalid origin');return;}
  const address=trustProxy?String(req.headers['x-forwarded-for']||req.socket.remoteAddress).split(',').at(-1).trim():req.socket.remoteAddress;const key=address;const now=Date.now();for(const [id,v]of attempts)if(v.until<now)attempts.delete(id);const attempt=attempts.get(key)||{count:0,until:now+15*60*1000};if(attempt.count>=8||attempts.size>=5000&&!attempts.has(key)){res.setHeader('Retry-After','900');send(429,loginPage(true),'text/html; charset=utf-8');return;}
  let body='';for await(const chunk of req){body+=chunk;if(Buffer.byteLength(body)>4096){send(413,'Request too large');return;}}const form=new URLSearchParams(body);attempt.count++;attempts.set(key,attempt);const passwordCorrect=verifyPassword(form.get('password'),passwordHash);if(form.get('username')!==username||!passwordCorrect){send(401,loginPage(true),'text/html; charset=utf-8');return;}attempts.delete(key);
  for(const [id,v]of sessions)if(v.expires<now)sessions.delete(id);if(sessions.size>=1000){send(503,'請稍後重試');return;}if(sessionKey)sessions.delete(sessionKey);const token=randomBytes(32).toString('hex');sessions.set(digest(token),{expires:now+ttl});res.writeHead(303,{'Set-Cookie':cookie(token,ttl/1000),Location:'/'});res.end();return;
 }
 if(!authenticated){if(url.pathname.startsWith('/api/'))send(401,'Authentication required');else{res.writeHead(303,{Location:'/login'});res.end();}return;}
 if(!['GET','HEAD'].includes(req.method)&&req.headers.origin!==publicURL.origin){send(403,'Invalid origin');return;}
 if(url.pathname==='/logout'){if(req.method!=='POST'){send(405,'Use POST');return;}sessions.delete(sessionKey);res.writeHead(303,{'Set-Cookie':cookie('',0),Location:'/login'});res.end();return;}
 const proxyHeaders={...req.headers,host:`127.0.0.1:${port}`};delete proxyHeaders.cookie;delete proxyHeaders.authorization;delete proxyHeaders['x-forwarded-for'];delete proxyHeaders['x-forwarded-host'];if(req.headers.origin)proxyHeaders.origin=`http://127.0.0.1:${port}`;
 const upstream=http.request({hostname:'127.0.0.1',port,path:req.url,method:req.method,headers:proxyHeaders},response=>{res.writeHead(response.statusCode,response.headers);response.pipe(res);});upstream.on('error',()=>{if(!res.headersSent)send(502,'工作室暫時無法使用');else res.destroy();});req.on('aborted',()=>upstream.destroy());req.pipe(upstream);
 }catch{if(!res.headersSent)send(500,'工作室暫時無法使用');else res.destroy();}});
 gateway.on('close',()=>{sessions.clear();attempts.clear();internal.close();});return gateway;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(realpathSync(process.argv[1])).href){const server=await createHostedAuthorServer({origin:process.env.PUBLIC_ORIGIN,username:process.env.ADMIN_USER,passwordHash:process.env.ADMIN_PASSWORD_HASH,dataDir:process.env.DATA_DIR,trustProxy:process.env.TRUST_PROXY==='1'});server.listen(Number(process.env.PORT)||3001,'0.0.0.0',()=>console.log('Authenticated author studio started.'));}
