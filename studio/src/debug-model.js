import {addLevel} from './book-model.js'
export function debugCopy(source,p){
 const book=structuredClone(source)
 const inRange=(x,min,max)=>Number.isInteger(x)&&x>=min&&x<=max
 if(!p||!inRange(p.episode,1,32)||!inRange(p.actor,0,8)||!inRange(p.hearts,0,25)||
    !inRange(p.rank,1,10)||!inRange(p.grade,4,6)||!inRange(p.level,1,book.tracks[0].levels.length))
  throw Error('偵錯數值超出範圍，請確認回目、角色及等級')
 if(p.curves&&(!Array.isArray(p.curves)||p.curves.length!==3))throw Error('核心表不完整')
 const tables=p.curves??[p.curve]
 tables.forEach((curve,index)=>{
 const t=book.tracks[p.curves?4+index:p.grade]
 while(t.levels.length<10)addLevel(t)
 if(!Array.isArray(curve)||curve.length!==10)throw Error('請填滿核心十級數值')
 curve.forEach((r,i)=>{
  for(const k of ['cores','main','extra']){
   if(!inRange(r?.[k],0,65535))throw Error('核心數值須為 0 至 65535 的整數')
   t.levels[i][k]=r[k]
  }
 })
 })
 const {episode,actor,hearts,rank,grade,level}=p
 book.trialPreset={episode,actor,hearts,rank,grade,level}
 return book
}
