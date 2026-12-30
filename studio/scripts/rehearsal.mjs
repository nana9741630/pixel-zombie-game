// Offline rehearsal only. No Spawn credentials, player storage or publish adapter.
import {createHash,randomUUID} from 'node:crypto'
import {mkdir,readFile,writeFile,rename} from 'node:fs/promises'
import {join} from 'node:path'
const digest=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex')
const check=(ok,msg)=>{if(!ok)throw Error(msg)}
const films=['filmAt','filmMemo','filmChoice']
const masks=['filmRead','filmSkip']
const vectors={filmAt:8,filmMemo:8,filmChoice:8,bond:3,dawnBond:3,cores:510}
const zeros=n=>Array(n).fill(0)
function legacy(s){
 for(const [k,n] of Object.entries(vectors)){
  const max=k==='cores'?9000:255
  check(Array.isArray(s[k])&&s[k].length===n&&s[k].every(x=>Number.isInteger(x)&&x>=0&&x<=max),'舊存檔欄位異常 '+k)
 }
 for(const k of masks)check(Number.isInteger(s[k])&&s[k]>=0&&s[k]<=255,'進度遮罩異常')
 check(Number.isInteger(s.filmLast)&&s.filmLast>=0&&s.filmLast<=8,'回目異常')
}
export function migrate(old){
 legacy(old)
 const data=structuredClone(old)
 for(const key of films)data[key].push(...zeros(24))
 for(const key of ['bond','dawnBond'])data[key].push(...zeros(6))
 const ranks=data.cores.map(code=>code?(code-1)%5+1:0)
 return {version:2,data,ranks,previousLast:old.filmLast}
}
export function forOld(v){
 check(v.version===2&&v.ranks?.length===510,'不支援的版本')
 const data=structuredClone(v.data)
 for(const k of films){
  check(data[k].length===32,'回目長度異常')
  data[k]=data[k].slice(0,8)
 }
 for(const k of ['bond','dawnBond']){
  check(data[k].length===9,'隊友數量異常')
  data[k]=data[k].slice(0,3)
 }
 for(const k of masks)data[k]&=255
 if(data.filmLast>8)data.filmLast=v.previousLast
 // Retain packed type, rarity and attributes. Only project the representable rank.
 data.cores=data.cores.map((code,i)=>{
  const rank=v.ranks[i]
  check(Number.isSafeInteger(rank)&&(code?rank>0:rank===0),'核心等級異常')
  if(!code)return 0
  const cap=3+Math.floor((code-1)/25)%3
  return code-(code-1)%5-1+Math.min(rank,cap)
 })
 legacy(data)
 return data
}
export function fixture(){
 const s={filmRead:255,filmSkip:0,filmLast:8,bond:[100,65,37],dawnBond:[90,60,30],cores:zeros(510),bookSeen:31,step:7}
 for(const key of films)s[key]=Array.from({length:8},(_,i)=>key==='filmChoice'?1:i+1)
 s.cores[0]=55
 return s
}
export function exercise(old=fixture()){
 const v=migrate(old)
 check(digest(forOld(v))===digest(old),'舊進度未完整保留')
 v.data.filmLast=32
 v.data.filmRead=(v.data.filmRead|2**31)>>>0
 v.data.filmAt[31]=1
 v.data.bond[8]=100
 v.ranks[0]=6
 const reloaded=JSON.parse(JSON.stringify(v))
 check(digest(forOld(reloaded))===digest(old),'跨版投影失敗')
 check(reloaded.ranks[0]===6&&reloaded.data.filmRead>>>31===1&&reloaded.data.bond[8]===100,'擴充資料遺失')
 return reloaded
}
export function rehearsal(dir){
 const file=join(dir,'release-rehearsal.json')
 async function put(record){
  await mkdir(dir,{recursive:true})
  const tmp=file+'.'+randomUUID()
  await writeFile(tmp,JSON.stringify(record),{mode:0o600})
  await rename(tmp,file)
 }
 return async(action,plan,receipt)=>{
  let active
  try{active=JSON.parse(await readFile(file,'utf8'))}catch(e){if(e.code!=='ENOENT')throw e}
  const id=digest(plan)
  if(action==='review')return {receipt:id,pending:active?.id}
  if(action==='undoRun'){
   check(active?.id&&receipt===active.id,'演練版本已改變，請刷新清單')
   check(digest(active.backup)===active.hash,'備份校驗失敗，已停止還原')
   await put({current:active.backup})
   const saved=JSON.parse(await readFile(file,'utf8'))
   check(digest(saved.current)===active.hash,'還原校驗失敗')
   return {restored:true,hash:active.hash}
  }
  check(action==='dryRun'&&id===receipt&&!active?.id,'清單已變更或已有演練，請重新檢視')
  const backup=active?.current??{book:plan.base,美術:[],卡面:[],save:fixture()}
  const current={book:plan.book,美術:plan.list.美術,卡面:plan.list.卡面,save:exercise(backup.save)}
  const pending=randomUUID()
  await put({id:pending,current,backup,hash:digest(backup),receipt:id})
  return {pending,hash:digest(backup)}
 }
}
