export const backgrounds=['alley','duskTitle','campNight','campNoon','camp','room0']
export const portraits=['','dog','girl','police','chef','engineer']
export function scene(book,i){
 const e=book.chapters[Math.floor(i/8)].episodes[i%8]
 return book.scenes?.find(x=>x.id===e.sceneId)||{bg:['alley','alley','campNoon','camp','campNight','alley','alley','campNight'][i]||'duskTitle',actor:i===0?'dog':i===5?'girl':''}
}
export function validateScenes(b){
 const ids=new Set()
 if(b.scenes!==undefined&&!Array.isArray(b.scenes))throw Error('場景清單格式錯誤')
 for(const s of b.scenes||[]){
  if(!s||typeof s.id!=='string'||!s.id||ids.has(s.id)||!backgrounds.includes(s.bg)||!portraits.includes(s.actor)||typeof s.name!=='string'||!s.name.trim())throw Error('請檢查場景名稱和圖片')
  ids.add(s.id)
 }
 for(const e of b.chapters.flatMap(ch=>ch.episodes))if(e.sceneId&&!ids.has(e.sceneId))throw Error('章節引用了不存在的場景')
}
export function connect(nodes,source,key,target){
 const next=nodes.find(n=>n.id===target)
 if(target&&(!next||source.episode>=next.episode))throw Error('請連到較後面的回目，避免故事繞回原處')
 if(next){
  if(nodes.some(n=>n.enabled&&n!==next&&n.episode===next.episode))throw Error('目標回目已有其他節點')
  if(nodes.some(n=>n.enabled&&n!==source&&n.episode===source.episode))throw Error('起點回目已有其他節點')
  source.enabled=next.enabled=true
 }
 source[key].next=target
}
export function removeNode(nodes,id){
 if(!nodes.some(s=>s.id===id))return
 for(const s of nodes)for(const k of ['take','leave'])if(s[k].next===id)s[k].next=''
 nodes.splice(nodes.findIndex(s=>s.id===id),1)
}
