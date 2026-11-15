import {execFileSync} from 'node:child_process';
import {mkdtemp,copyFile,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {buildPlayer} from './build.mjs';
const root=new URL('../',import.meta.url).pathname;
const git=(args,cwd=root)=>execFileSync('git',args,{cwd,encoding:'utf8',stdio:['ignore','pipe','inherit']}).trim();
const expected='nana9741630/pixel-zombie-game';
if(!git(['remote','get-url','origin']).endsWith(expected+'.git'))throw new Error('Unexpected repository; preview publishing stopped.');
execFileSync('npm',['run','check'],{cwd:root,stdio:'inherit'});
execFileSync('npm',['test'],{cwd:root,stdio:'inherit'});
await buildPlayer();
git(['fetch','origin','gh-pages']);
const temporary=await mkdtemp(join(tmpdir(),'afterlight-preview-')),site=join(temporary,'site');
git(['worktree','add','--detach',site,'FETCH_HEAD']);
let pushed=false;
try{
 await copyFile(join(root,'play.html'),join(site,'index.html'));
 await writeFile(join(site,'.nojekyll'),'');
 await writeFile(join(site,'version.json'),JSON.stringify({updatedAt:new Date().toISOString(),features:['guest-entry','immersive-story','furniture-storage','free-angle-rotation']},null,2)+'\n');
 git(['add','index.html','.nojekyll','version.json'],site);
 git(['-c','user.email=nana9741630@users.noreply.github.com','commit','-m','Update mobile game preview'],site);
 git(['push','origin','HEAD:refs/heads/gh-pages'],site);pushed=true;
 console.log('Preview files pushed. GitHub Pages must use gh-pages / (root).');
 console.log('Site URL (availability depends on GitHub Pages deployment): https://nana9741630.github.io/pixel-zombie-game/');
}finally{
 if(pushed)git(['worktree','remove',site]);
 else console.error(`Publish did not finish. Review files preserved at ${site}`);
}
