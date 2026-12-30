import {mkdir,readFile,writeFile,rename} from 'node:fs/promises';
import {createHash,randomUUID} from 'node:crypto';
import {validateBook} from '../src/book-model.js';
const seed=JSON.parse(await readFile(new URL('../registry/book.json',import.meta.url),'utf8'));
export function bookStore(root){
 const dir=new URL('.studio-data/',root),file=new URL('book.json',dir);
 async function read(){
  let raw;
  try{raw=await readFile(file,'utf8')}catch(e){
   if(e.code!=='ENOENT')throw e;
   raw=JSON.stringify({book:seed,savedAt:null});
  }
  return {...JSON.parse(raw),revision:createHash('sha256').update(raw).digest('hex')};
 }
 async function save({book,revision}){
  validateBook(book,seed);
  if((await read()).revision!==revision)throw Error('另一個視窗已更新草稿。請匯出備份後重新載入。');
  await mkdir(dir,{recursive:true});
  const temp=new URL('book-'+randomUUID()+'.tmp',dir);
  const savedAt=new Date().toISOString();
  await writeFile(temp,JSON.stringify({book,savedAt}),{mode:0o600});
  await rename(temp,file);
  return read();
 }
 return {read,save};
}
