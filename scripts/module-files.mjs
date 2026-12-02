import {readFileSync} from 'node:fs';
import {dirname,resolve,relative} from 'node:path';
import {fileURLToPath} from 'node:url';
const project=fileURLToPath(new URL('../',import.meta.url));
// One registry drives checks, source previews and the standalone bundle.
export function registeredModuleFiles(root=project){
 const visited=new Set(),pending=new Set(),files=[];
 function visit(file){
  if(pending.has(file))throw new Error('模組依賴循環：'+file);if(visited.has(file))return;
  pending.add(file);const text=readFileSync(resolve(root,file),'utf8');
  for(const match of text.matchAll(/^import[^\n]*?from\s*['"]([^'"]+)['"]/gm)){
   const path=relative(root,resolve(root,dirname(file),match[1])).replaceAll('\\','/');
   if((path.startsWith('mods/')||path.startsWith('legacy/'))&&path.endsWith('.js'))visit(path);
  }
  pending.delete(file);visited.add(file);files.push(file);
 }
 visit('mods/registry.js');return files;
}
