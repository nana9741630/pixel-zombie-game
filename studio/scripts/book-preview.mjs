import {initialDeck,validateDeck} from '../src/card-model.js'
import {branchList,sisterTemplate} from '../src/sister-model.js'
import {debugCopy} from '../src/debug-model.js'
import {rehearsal} from './rehearsal.mjs'
import {copyGame,preview} from './chef-preview.mjs'
import {readFile,writeFile,mkdir,rename,readdir} from 'node:fs/promises'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {validateBook} from '../src/book-model.js'
const base='88af05bf039a1626f364779b9849f10f5811637b'
const read=async f=>JSON.parse(await readFile(f,'utf8'))
const seed=await read(new URL('../registry/book.json',import.meta.url))
export function patchGrowth(src,b){
 return src.replace('levelMax=10','levelMax='+b.tracks[0].levels.length)
 .replace(/export const required=.*\nexport const price=.*/, 'const steps='+JSON.stringify(b.tracks[0].levels)+'\nexport const required=lv=>steps[lv]?.xp||0\nexport const price=lv=>steps[lv]?.parts||0')
 .replace(/export const curves=\[[\s\S]*?\n\]/,'export const curves='+JSON.stringify(b.growth.map(g=>[g.hp,g.attack,g.defense,g.speed])))
 .replace('||!parts||','||').replace('if(lv<5&&s.experience','if(!price(lv)&&s.experience').replace('if(level(s,c)>=5&&','if(price(level(s,c))&&')
}
export async function prepareTrial(book){
 validateBook(book,seed)
 const dir=await copyGame(base)
 const ui=join(dir,'ui.js')
 const source=await readFile(ui,'utf8')
 const target="if(cover==='title')coverPage(s);"
 if(!source.includes(target))throw Error('快照不符')
 for(const [name,apply] of Object.entries(gameModules(book))){
  const file=join(dir,name)
  await writeFile(file,apply(await readFile(file,'utf8')))
 }
 await writeFile(join(dir,'desk-model.js'),await readFile(new URL('../src/desk-model.js',import.meta.url)))
 await writeFile(join(dir,'sister-model.js'),await readFile(new URL('../src/sister-model.js',import.meta.url)))
 await writeFile(join(dir,'card-game.js'),await readFile(new URL('card-game.js',import.meta.url)))
 await writeFile(join(dir,'trial.js'),await readFile(new URL('book-game.js',import.meta.url)))
 await writeFile(ui,"import {testBook} from './trial.js'\nconst trialData="+JSON.stringify(book)+"\n"+source.replace(target,"if(trialData){noStick=true;testBook(trialData,el,fs,(q,f)=>btns.push([q,f]),()=>dirty=true,key=>bg(ART[key]||ART.duskTitle))}else "+target))
 return dir
}
export async function launch(book){return preview(await prepareTrial(book))}
export function compatibility(b){
 const issues=[]
 const track=b.tracks[0]
 if(b.tracks.some(t=>t.type!=='core'&&t.levels.length>255))issues.push('角色、技能或房車等級超出 u8')
 if(b.tracks.some(t=>t.levels.some(l=>l.parts>255||l.wood>65535||l.ink>65535||l.hearts>25)))issues.push('升級材料或好感需求超出舊存檔容量')
 if(track.levels.reduce((n,r)=>n+r.xp,0)>65535)issues.push('累積經驗超出 u16')
 b.people.forEach((p,i)=>{
  if(p.segments.some(s=>s.hearts>25))issues.push(p.name+' 好感超出 u8（每心 10 點）')
  if(i>=3&&p.segments.some(s=>s.text||s.family.length))issues.push(p.name+' 沒有原版 bond 欄位')
 })
 if(b.chapters.slice(1).some(c=>c.episodes.some(e=>e.title||e.event)))issues.push('原版 filmMemo 僅 8 回，後續回目需擴充進度紀錄')
 if(b.people.some(p=>p.segments.some(s=>s.family.length)))issues.push('家人依門檻即時計算，沒有獨立存檔欄位')
 for(let i=0;i<b.tracks.length;i++){
  const t=b.tracks[i]
  if(t.type==='core'&&t.levels.length>5)issues.push(t.name+' 超過五級，舊核心編碼無法保存，僅供試玩')
  if(t.levels.length<seed.tracks[i].levels.length)issues.push(t.name+' 上限降低，需檢查既有高等級')
  if(t.levels.length>seed.tracks[i].levels.length)issues.push(t.name+' 新增等級，回退舊版可能截斷')
  if(t.levels.some(l=>l.materials?.length))issues.push(t.name+' 自訂材料未綁定背包')
 }
 return issues
}
export function changes(book){
 const out={劇情:[],數值:[]}
 function walk(a,b,path,group){
  if(a===b)return
  if(a&&b&&typeof a==='object'&&typeof b==='object'){
   for(const key of new Set([...Object.keys(a),...Object.keys(b)])){
    walk(a[key],b[key],path+(Array.isArray(a)?'['+(+key+1)+']':'.'+key),['hearts','trust','risk','opinion','roll','hp','atk','def','spd','crit','power','bond','minTrust','minOpinion'].includes(key)?'數值':group)
   }
  }else out[group].push(path+'　'+JSON.stringify(a??'無')+' → '+JSON.stringify(b??'無'))
 }
 for(const k of Object.keys(seed))walk(seed[k],book[k],k,['growth','tracks'].includes(k)?'數值':'劇情')
 if(book.scenes)walk([],book.scenes,'場景','劇情')
 if(book.deck)walk(initialDeck(seed),book.deck,'卡面','劇情')
 if(book.branches)walk(branchList(seed),book.branches,'分支節點','劇情')
 if(book.sister)out.劇情.push('第六回 · 妹妹分支'+(book.sister.enabled===false?'停用':'啟用'))
 if(book.sister)walk(sisterTemplate(),book.sister,'妹妹分支','劇情')
 return out
}
async function optional(f,def){
 try{return await read(f)}catch(e){if(e.code==='ENOENT')return def;throw e}
}
async function images(){
 const dir=fileURLToPath(new URL('../../.studio-data/portraits/',import.meta.url))
 const {slots}=await optional(join(dir,'images.json'),{slots:{}})
 const out={美術:[],卡面:[]}
 const legacy=join(dir,'../chef'),backups=fileURLToPath(new URL('../backups/',import.meta.url))
 const ids=(await readdir(backups)).filter(f=>f.endsWith('.json')).map(f=>f==='chef.json'?'chef-female':f.slice(0,-5))
 const previous=await optional(join(legacy,'images.json'),{})
 if(previous['ART.chef'])slots['chef-female']??=previous['ART.chef']
 for(const id of new Set([...ids,...Object.keys(slots),...await readdir(dir).catch(e=>{if(e.code==='ENOENT')return [];throw e})])){
  if(!/^[a-z0-9-]+$/.test(id))continue
  const folder=id==='chef-female'?legacy:join(dir,id)
  const d=await optional(join(folder,'draft.json'),null)??await optional(join(backups,(id==='chef-female'?'chef':id)+'.json'),null),t=slots[id]
  if(!d&&!t||t&&t.original===t.url&&(!d||t.url.includes(d.sha)))continue
  out[id.startsWith('card-')?'卡面':'美術'].push(id+'　'+(t?.original||'尚未測試')+' → '+(t?.url||'未同步')+(d&&d.sha!==t?.sha?'　待測草稿 '+d.sha:''))
 }
 return out
}
export function trials(root,start=launch){
 const dir=fileURLToPath(new URL('.studio-data/',root)),file=join(dir,'trial.json')
 const run=rehearsal(dir)
 let live
 const cleanup=()=>live?.child.kill()
 return async (state,{action,revision,receipt,preset,draft})=>{
  if(state.revision!==revision)throw Error('草稿已更新，請重新載入')
  if(action==='debug'){
   validateBook(draft,seed)
   let copy
   if(preset?.card!==undefined){
    copy=structuredClone(draft)
    const deck=copy.deck||initialDeck(copy)
    validateDeck(deck,copy)
    if(!Number.isInteger(preset.hearts)||preset.hearts<0||preset.hearts>25)throw Error('好感須為 0 至 25')
    const team=[deck.hero,...deck.team]
    const slots=(await read(new URL('../registry/card-art.json',import.meta.url))).slots
    const lineup=[...new Set([preset.card,...team])].map(id=>{
     const c=deck.cards.find(card=>card.id===id)
     if(!c)throw Error('找不到卡片')
     const [actor,gender,kind]=c.art.split('-')
     const slot=slots.find(r=>r.id===actor&&r.g===Number(gender==='male'))
     return {...c,url:slot[kind]}
    })
    copy.trialPreset={card:preset.card,hearts:preset.hearts,team,lineup}
    delete copy.deck
   }else if(preset?.route!==undefined){
    if(!['take','leave'].includes(preset.route))throw Error('不支援的分支路線')
    copy=structuredClone(draft)
    if(preset.nodeId!==undefined||copy.branches){
     copy.branches=branchList(copy)
     const node=copy.branches.find(n=>n.id===(preset.nodeId??'sister'))
     if(!node)throw Error('找不到指定分支節點')
     for(const n of copy.branches)if(n.episode===node.episode)n.enabled=n===node
     node.requires=''
     copy.trialPreset={route:preset.route,episode:node.episode,actor:copy.people.findIndex(p=>p.id===node.partner),hearts:0,level:1,grade:4,rank:1}
    }else{
    copy.sister??=sisterTemplate()
    copy.sister.enabled=true
    copy.trialPreset={route:preset.route,episode:6,actor:1,hearts:0,level:1,grade:4,rank:1}
    }
   }else copy=debugCopy(draft,preset)
   validateBook(copy,seed)
   const candidate=await start(copy)
   if(!live)process.once('exit',cleanup)
   live?.child.kill();live=candidate
   return {url:live.url,preset:copy.trialPreset}
  }
  const history=await optional(file,{current:seed})
  if(!['review','test','restore','dryRun','undoRun'].includes(action))throw Error('正式發布停用')
  const book=structuredClone(action==='restore'?history.previous:state.book)
  if(!book)throw Error('沒有上一個測試版本')
  validateBook(book,seed)
  delete book.trialPreset
  const list={...await images(),...changes(book)},warnings=compatibility(book)
  if(['review','dryRun','undoRun'].includes(action)){
   const result=await run(action,{book,base:seed,list,warnings,revision},receipt)
   return {list,warnings,...result}
  }
  {
   await mkdir(dir,{recursive:true})
   const candidate=await start(book)
   try{
    await writeFile(file+'.tmp',JSON.stringify({current:book,previous:history.current}),{mode:0o600})
    await rename(file+'.tmp',file)
   }catch(e){candidate.child.kill();throw e}
   if(!live)process.once('exit',cleanup)
   live?.child.kill();live=candidate
  }
  return {list,warnings,url:action==='review'?null:live.url}
 }
}

// Preserve the original 1..9000 core codes. Higher ranks use a preview-only side table.
export function gameModules(book){
 const [,...rest]=book.tracks.map(t=>t.levels)
 const skills=rest.slice(0,3),cores=rest.slice(3,6),rv=rest[6]
 const episodes=book.chapters[0].episodes
 return {
  'growth.js':s=>patchGrowth(s,book),
  'skills.js':s=>'const lessons='+JSON.stringify(skills)+'\n'+s
    .replace('Math.min(5,s.technique','Math.min(lessons[i].length,s.technique')
    .replace('old>=5||s.skillInk<costs[old]||i===2&&hearts(s,c)<gates[old]','!lessons[i][old]||s.skillInk<lessons[i][old].ink||hearts(s,c)<lessons[i][old].hearts')
    .replace('s.skillInk-=costs[old]','s.skillInk-=lessons[i][old].ink'),
  'fleet.js':s=>'const garageLevels='+JSON.stringify(rv)+'\n'+s
    .replace('Math.min(5,s.rvLevel','Math.min(garageLevels.length,s.rvLevel')
    .replace('[[4,1,1],[6,1,2],[8,2,2],[10,2,3]][lv-1]','garageLevels.map(r=>[r.wood,r.parts,r.ink])[lv]')
    .replace('Math.min(5,lv+1)','Math.min(garageLevels.length,lv+1)')
    .replace('Math.min(5,pts[t]+(c===preview?lv:levelRV(s,c)))','Math.min(Math.max(...garageLevels.map(r=>r.points)),pts[t]+garageLevels[(c===preview?lv:levelRV(s,c))-1].points)'),
  'cores.js':s=>'const gradesData='+JSON.stringify(cores)+'\n'+s
    .replace('ceilings=[3,4,5]','ceilings=gradesData.map(rows=>rows.length)')
    .replace('decode(id,code)','decode(id,code,trialLevel)')
    .replace('lv=n%5+1','lv=trialLevel||n%5+1')
    .replace('i===0?lv+1:Math.ceil(lv/2)','i===0?gradesData[q][lv-1]?.main||0:gradesData[q][lv-1]?.extra||0')
    .replace('x.lv>=x.top','x.lv>=5||x.lv>=x.top'),
  'reel.js':s=>s.replace(/export const names=.*\nexport const locations=.*/,()=> 'export const names='+JSON.stringify(episodes.map(e=>e.title))+'\nexport const locations='+JSON.stringify(episodes.map(e=>e.place)))
    .replace(/export function recap\(s,i\)[\s\S]*?\n}/,()=> 'export function recap(s,i){return '+JSON.stringify(episodes.map(e=>e.event))+'[i]}')
 }
}
