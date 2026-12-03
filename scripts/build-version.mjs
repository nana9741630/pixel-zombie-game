import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

export function resolveBuildRevision(root=new URL('../',import.meta.url)){
 try{
  const revision=execFileSync('git',['rev-parse','--short=7','HEAD'],{cwd:root instanceof URL?fileURLToPath(root):root,encoding:'utf8',stdio:['ignore','pipe','ignore']}).trim();
  return /^[0-9a-f]{7,40}$/.test(revision)?revision:'unversioned';
 }catch{return 'unversioned';}
}
