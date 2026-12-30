// Shared by the editor and detached trial. No player-state mutations.
export function sisterTemplate(){
 return {
  trust:40,opinion:0,roll:35,
  first:'廚師把一枚布扣放在我手心。「她的背包上也有一枚。」',
  later:'巷口的燈忽明忽暗。妹妹攥著背包帶，望著遠處的廚房。',
  sick:'她的腳步慢了下來，額頭燙得嚇人。',
  safe:'她喝了口水，呼吸漸漸平穩。',
  take:{label:'帶走',order:'later',trust:25,risk:15,opinion:20,
   scene:'我蹲下身，把手伸向她。她猶豫了一下，握住了我的指尖。',
   chef:'「謝謝你帶她回來。湯還熱著，坐下吧。」'},
  leave:{label:'放生',order:'first',trust:-15,risk:60,opinion:-20,
   scene:'我指向廚房的燈。她背起背包，獨自走進細雨裡。',
   chef:'「你見過她？那你最後一次看到她，是在哪裡？」'}
 }
}
export function validateSister(s){
 const number=(n,min=0,max=100)=>Number.isInteger(n)&&n>=min&&n<=max
 const text=(x,max=500)=>typeof x==='string'&&x.trim()&&x.length<=max
 if(!s||(s.enabled!==undefined&&typeof s.enabled!=='boolean')||!number(s.trust)||!number(s.opinion,-100)||!number(s.roll,1)||
  !['first','later','sick','safe'].every(k=>text(s[k])))throw Error('分支起始值或共用段落不完整')
 for(const k of ['take','leave']){
  const r=s[k]
  if(!r||!text(r.label,10)||!text(r.scene)||!text(r.chef)||!['first','later'].includes(r.order)||
   !number(r.trust,-100)||!number(r.risk)||!number(r.opinion,-100))throw Error('分支文字或數值無效，請檢查兩條路線')
 }
 if(s.take.label.trim()===s.leave.label.trim())throw Error('兩條路線需要不同的選項名稱')
 return s
}
export function sisterResult(s,key){
 const r=s[key],sick=s.roll<=r.risk
 const trust=Math.min(100,Math.max(0,s.trust+r.trust))
 const opinion=Math.min(100,Math.max(-100,s.opinion+r.opinion))
 const encounter={actor:'girl',title:r.label,text:r.scene}
 const chef={actor:'chef',title:'廚師',text:s.first}
 const health={actor:'girl',title:sick?'病倒':'平安',text:sick?s.sick:s.safe}
 const steps=r.order==='first'?[chef,encounter,health]:[{actor:'girl',title:'松林巷口',text:s.later},encounter,health]
 steps.push({actor:'chef',title:'廚師的回應',text:r.chef})
 return {steps,trust,opinion,sick}
}

// Older drafts use take/leave and chef as field names. Their labels and actors are editable.
export function branchList(book){
 if(book.branches)return book.branches
 const s=book.sister||sisterTemplate()
 return [{...s,id:'sister',episode:6,name:'妹妹',actor:'girl',partner:'chef',requires:'',
  enabled:!!book.sister&&s.enabled!==false,
  take:{...defaults(),...s.take},leave:{...defaults(),...s.leave}}]
}
function defaults(){
 return {join:'none',minTrust:0,minOpinion:-100,health:'any',feature:'',bond:0,bonus:''}
}
export function newBranch(id,episode){
 const route=label=>({...defaults(),label,order:'later',trust:0,risk:0,opinion:0,scene:'請填寫角色反應',chef:'請填寫隊友回應'})
 return {id,episode,enabled:true,name:'新角色',actor:'',partner:'engineer',requires:'',
  trust:40,opinion:0,roll:35,first:'先遇見隊友。',later:'先遇見同行者。',safe:'平安抵達。',sick:'需要休息。',
  take:{...route('邀請同行'),join:'both'},leave:route('各自出發')}
}
export function validateBranches(nodes,people){
 if(!Array.isArray(nodes)||!nodes.length)throw Error('分支清單格式錯誤')
 const ids=new Set(),episodes=new Set(),actors=new Set(people.map(p=>p.id))
 const str=(s,n)=>typeof s==='string'&&s.length<=n
 const integer=(n,a,b)=>Number.isInteger(n)&&n>=a&&n<=b
 for(const s of nodes){
  validateSister(s)
  if(!str(s.id,64)||!s.id||ids.has(s.id)||!str(s.name,16)||!s.name.trim()||!str(s.requires,30))throw Error('分支識別碼重複或名稱無效')
  ids.add(s.id)
  if(!integer(s.episode,1,32)||s.enabled&&episodes.has(s.episode))throw Error('每回只能啟用一個分支節點')
  if(typeof s.enabled!=='boolean'||!actors.has(s.partner)||(s.actor!==''&&!actors.has(s.actor))||s.actor===s.partner)throw Error('請選擇兩位不同的角色')
  if(s.enabled)episodes.add(s.episode)
  for(const r of [s.take,s.leave]){
   if(r.next!==undefined&&r.next!==''&&!nodes.some(n=>n?.id===r.next&&n.episode>s.episode&&(!s.enabled||n.enabled)))throw Error('請將箭頭連到後面已啟用的節點')
   if(!['none','actor','partner','both'].includes(r.join)||!integer(r.minTrust,0,100)||!integer(r.minOpinion,-100,100)||
     !['any','well','sick'].includes(r.health)||!str(r.feature,30)||!integer(r.bond,-25,25)||!str(r.bonus,500))throw Error('解鎖條件或功能影響無效')
  }
 }
 for(const s of nodes)if(s.enabled&&s.requires.trim()&&!nodes.some(a=>a.enabled&&a.episode<s.episode&&[a.take,a.leave].some(r=>r.feature.trim()===s.requires.trim())))throw Error(s.name+' 的前置功能需要由更早的回目解鎖')
}
export function resolveBranch(s,key,people){
 const result=sisterResult(s,key),r=s[key],partner=people.find(p=>p.id===s.partner).name
 const unlocked=result.trust>=r.minTrust&&result.opinion>=r.minOpinion&&(r.health==='any'||(r.health==='sick')===result.sick)
 const order=r.order==='first'?['partner','actor']:['actor','partner']
 const joined=order.filter(k=>r.join==='both'||r.join===k).map(k=>k==='actor'?s.name:partner)
 const steps=result.steps.map((step,i)=>({...step,actor:step.actor==='chef'?s.partner:s.actor,
  title:i===3?partner+'的回應':i===0?(r.order==='first'?partner:s.id==='sister'&&s.episode===6?'松林巷口':s.name):step.title}))
 if(unlocked&&r.bonus.trim())steps.push({actor:s.partner,title:r.feature.trim()||'後續故事',text:r.bonus})
 return {...result,steps,joined,partner:s.partner,unlocked,feature:unlocked?r.feature.trim():'',bond:unlocked?r.bond:0}
}
export function completed(nodes,choices,people){
 const effects=new Map(),flags=new Set()
 for(const s of nodes.filter(s=>s.enabled).sort((a,b)=>a.episode-b.episode)){
  if(s.requires.trim()&&!flags.has(s.requires.trim())||!choices.has(s.id))continue
  const result=resolveBranch(s,choices.get(s.id),people)
  effects.set(s.id,result)
  if(result.feature)flags.add(result.feature)
 }
 return {effects,flags}
}
