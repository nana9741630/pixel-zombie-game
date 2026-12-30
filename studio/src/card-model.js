import {baseStats} from './card-base.js'
export const stats={hp:'生命',atk:'攻擊',def:'防禦',spd:'速度',crit:'暴擊 %'}
export function initialDeck(book){
 const cards=[]
 for(const base of baseStats)for(const sex of ['female','male'])for(const kind of ['normal','special']){
  const p=book.people.find(p=>p.id===base.actor)
  const id=[base.actor,sex,kind].join('-')
  cards.push({...structuredClone(base),id,art:id,name:p.name,title:kind==='normal'?'常服':['police','chef','engineer','hero'].includes(base.actor)?'星夜':'夜雨',bio:p.bio,
   stories:p.segments.filter(s=>s.text).map(s=>({title:s.title,text:s.text,hearts:s.hearts}))})
 }
 return {cards,custom:[],team:[],hero:'hero-female-normal'}
}
export function teamError(deck,team=deck.team){
 if(!Array.isArray(team)||team.length>3)return '最多三位隊友'
 const seen=new Set(['hero'])
 if(deck.cards.find(c=>c.id===deck.hero)?.actor!=='hero')return '請指定一張主角卡'
 for(const id of team){
  const c=deck.cards.find(c=>c.id===id)
  if(!c)return '編隊引用不存在的卡片'
  if(seen.has(c.actor))return c.name+' 已在隊伍，同一人只能上場一次'
  seen.add(c.actor)
 }
 return ''
}
export function validateDeck(deck,book){
 const check=(ok,msg)=>{if(!ok)throw Error(msg)}
 const text=(s,n=500)=>typeof s==='string'&&s.length<=n
 const name=s=>text(s,40)&&s.trim()
 const num=(v,max=99999)=>Number.isInteger(v)&&v>=0&&v<=max
 check(Array.isArray(deck?.cards)&&Array.isArray(deck.custom),'卡組格式錯誤')
 const actors=new Set(book.people.map(p=>p.id)),names=new Set(book.people.map(p=>p.name.trim()))
 for(const p of deck.custom){
  check(name(p.name)&&!names.has(p.name.trim())&&name(p.id)&&!actors.has(p.id),'角色重複，請直接使用既有角色')
  actors.add(p.id);names.add(p.name.trim())
 }
 const originals=new Map(initialDeck(book).cards.map(c=>[c.id,c.actor])),seen=new Set()
 for(const c of deck.cards){
  check(name(c.id)&&!seen.has(c.id)&&actors.has(c.actor)&&originals.has(c.art),'卡片 ID、人物或圖片無效')
  check(!originals.has(c.id)||originals.get(c.id)===c.actor,'既有卡片不可更換角色 ID')
  seen.add(c.id)
  check(name(c.name)&&name(c.title)&&text(c.bio,2000),'請填寫卡片顯示名與卡名')
  check(c.hp>0&&Object.keys(stats).every(k=>num(c[k],k==='crit'?100:99999)),'卡片屬性無效')
  check(Array.isArray(c.skills)&&c.skills.length&&c.skills.every(x=>name(x.name)&&text(x.text)&&num(x.power,10000)),'技能名稱或倍率無效')
  check(Array.isArray(c.stories)&&c.stories.every(x=>name(x.title)&&text(x.text,3000)&&num(x.hearts,25)),'卡片劇情或好感門檻無效')
 }
 for(const id of originals.keys())check(seen.has(id),'缺少原始卡片')
 const error=teamError(deck);check(!error,error)
}
