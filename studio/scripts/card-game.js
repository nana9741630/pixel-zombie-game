// Private card trial. Input is a validated, detached copy of the studio deck.
let index=0,tab=0,item=0,page=0,hits=0
const hearts=new Map()
export function cardTrial(boot,el,fs,listen,refresh,bg){
 const cards=boot.lineup
 const c=cards[index],skill=c.skills[tab===1?item:0],story=c.stories[item]
 bg('campNight')
 const affinity=hearts.get(c.actor)??boot.hearts
 const sprite=c.art.startsWith('hero-')&&c.art.endsWith('normal')
 el(.06,.06,.88,.57,'background:url('+c.url+') '+(sprite?'0% 100%/400% 400%':'center/contain')+' no-repeat;z-index:680')
 el(0,0,1,1,'background:linear-gradient(180deg,#101321,transparent 14%,transparent 35%,rgba(12,13,24,.95) 62%,#10111c 100%);z-index:690')
 function button(x,y,w,label,fn){
  const q=el(x,y,w,.062,'display:flex;align-items:center;justify-content:center;text-align:center;color:#ffdda3;font:600 '+fs(.86)+' serif;z-index:730;text-shadow:0 1px 3px #070811',label,true)
  listen(q,()=>{fn();if(!label.startsWith('翻頁'))page=0;refresh()})
 }
 const reset=()=>{item=hits=0}
 ;['人物','技能','劇情','隊伍'].forEach((label,i)=>button(.03+.235*i,.024,.23,(tab===i?'◆ ':'')+label,()=>{tab=i;reset()}))
 const title=c.name+' · '+c.title
 el(.075,.49,.86,.07,'color:#ffe3af;font:700 '+fs(1.16)+' serif;text-shadow:0 2px 6px #000;z-index:715',title)
 let body=''
 if(tab===0)body='生命 '+c.hp+'　攻擊 '+c.atk+'　防禦 '+c.def+'\n速度 '+c.spd+'　暴擊 '+c.crit+'%\n'+c.bio
 if(tab===1){
  const damage=Math.round(c.atk*skill.power/100)
  body=skill.name+'　'+skill.power+'%\n試擊 '+damage+'　累計 '+hits*damage+'\n'+skill.text
  button(.04,.825,.4,'試擊',()=>hits++)
  button(.54,.825,.4,'下一招 ›',()=>{item=(item+1)%c.skills.length;hits=0})
 }
 if(tab===2){
  body=story?'♥ '+affinity+' / '+story.hearts+'\n'+(affinity>=story.hearts?story.title+'\n'+story.text:'尚未解鎖'):'此卡尚無劇情'
  if(story){
   button(.04,.825,.4,'好感 +1',()=>hearts.set(c.actor,Math.min(25,affinity+1)))
   button(.54,.825,.4,'下一段 ›',()=>item=(item+1)%c.stories.length)
  }
 }
 if(tab===3)body=boot.team.map((id,i)=>{
  const row=cards.find(x=>x.id===id)
  return (i?'隊友 '+i:'主角')+'　'+row.name+' · '+row.title
 }).join('\n')+(boot.team.includes(c.id)?'':'\n目前展示卡未編入隊伍')
 const lines=body.split('\n').flatMap(t=>t.match(/.{1,17}/gu)||[''])
 const pages=Math.ceil(lines.length/6)
 if(page>=pages)page=0
 el(.08,.563,.85,.26,'white-space:pre-wrap;color:#fff4e3;font:500 '+fs(.91)+' serif;line-height:1.48;z-index:713',lines.slice(page*6,page*6+6).join('\n'))
 if(pages>1)button(.62,.413,.34,'翻頁 '+(page+1)+' / '+pages,()=>page=(page+1)%pages)
 function move(d){index=(index+d+cards.length)%cards.length;reset()}
 button(.04,.91,.32,'‹ 上一張',()=>move(-1))
 button(.64,.91,.32,'下一張 ›',()=>move(1))
}
