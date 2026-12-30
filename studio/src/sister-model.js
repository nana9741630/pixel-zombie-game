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
  !['first','later','sick','safe'].every(k=>text(s[k])))throw Error('妹妹分支起始值或共用段落不完整')
 for(const k of ['take','leave']){
  const r=s[k]
  if(!r||!text(r.label,10)||!text(r.scene)||!text(r.chef)||!['first','later'].includes(r.order)||
   !number(r.trust,-100)||!number(r.risk)||!number(r.opinion,-100))throw Error('妹妹分支文字或數值無效，請檢查兩條路線')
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
