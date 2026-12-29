const select=document.querySelector('#npc-select');
const panel=document.createElement('section');
panel.id='chef-test';
panel.hidden=true;
panel.innerHTML=`
<style>
#chef-test{margin:16px 0;padding:16px;border:1px solid #b49a69;border-radius:12px;overflow-wrap:anywhere}
#chef-test .portraits{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:12px;margin:14px 0}
#chef-test img{display:block;width:100%;height:190px;object-fit:contain;background:#242623;border-radius:8px;margin-top:6px}
#chef-test .actions{display:flex;flex-wrap:wrap;gap:8px;margin:12px 0}
#chef-test pre{white-space:pre-wrap;font:inherit;line-height:1.6}
#chef-test [hidden]{display:none!important}
</style>
<h3></h3>
<label>立繪版本 <select id="portrait-variant"><option value="female">女</option><option value="male">男</option></select></label>
<p>男女版本獨立儲存，不改玩家性別。透明 PNG 或 WebP，11∶15、3∶4 或正方形，寬 220 至 2200 像素，最多 4 MiB。</p>
<label>選擇新立繪 <input type="file" accept="image/png,image/webp"></label>
<div class="portraits">
 <div>快照原圖<img alt="快照原圖"></div>
 <div>人物 · 草稿<img alt="人物"></div>
 <div><span></span><img alt="劇情"></div>
 <div>戰鬥 · 原卡圖不變<img alt="戰鬥"></div>
</div>
<div class="actions">
 <button type="button" data-op="save">儲存草稿</button>
 <button type="button" data-op="backup">備份至 GitHub</button>
 <button type="button" data-op="sync">同步至 Spawn 測試</button>
 <button type="button" data-op="restore">測試版還原原圖</button>
</div>
<p>草稿只存本機。備份推送至 studio/integration。同步會把新素材上傳到 Spawn，並用私人預覽取代上一次測試。</p>
<p role="status"></p>
<a hidden target="_blank" rel="noopener">開啟 Spawn 測試版</a>
<h4>版本紀錄</h4>
<select id="portrait-history" aria-label="歷史版本"></select>
<button type="button" data-op="rollback">還原為草稿</button>
<h4>發布前變更確認</h4>
<pre></pre>
<button type="button" data-op="review">確認已核對測試畫面</button>
<button type="button" disabled>正式發布</button>
<p>確認只記錄這次測試的版本。正式發布尚未開放，仍需創作者另行授權。</p>`;
document.querySelector('#spawn-gallery').before(panel);
const get=q=>panel.querySelector(q);
const input=get('input'),variant=get('#portrait-variant'),history=get('#portrait-history');
const note=get('[role=status]'),link=get('a');
const [original,person,scene,battle]=panel.querySelectorAll('img');
const actors={
 police:['警察','救援','alley',0],chef:['廚師','重逢','room0',1],engineer:['工程師','救援','alley',2],
 hero:['主角','醒來','room0'],dog:['狗店長','店鋪','shop']
};
const rows=await (await fetch('/studio/registry/images.json')).json();
const asset=id=>'https://www.spawn.co/'+rows.find(r=>r.spawnId===id).url;
let current='',state,pending,busy=false;
const unsaved=new Map();
const identity=()=>select.value+'-'+variant.value;
function refresh(){
 const d=state?.draft,t=state?.test;
 const matches=d&&t&&t.revision===d.revision&&t.sha===d.sha&&t.url!==state.original;
 const allowed={save:pending,backup:d&&!pending,sync:d&&!pending,restore:true,
  rollback:history.value&&!pending&&history.value!==d?.sha,review:matches&&!pending&&!state?.reviewed};
 input.disabled=busy||!state;
 variant.disabled=busy;
 for(const b of panel.querySelectorAll('[data-op]'))b.disabled=busy||!state||!allowed[b.dataset.op];
}
function paint(){
 const [name,location,bg,card]=actors[select.value];
 const {draft,test,versions}=state;
 const gender=variant.selectedOptions[0].text;
 get('h3').textContent=name+' · '+gender+'版正面立繪';
 get('span').textContent='劇情 · '+location;
 original.src='https://www.spawn.co/'+state.original;
 person.src=scene.src=pending||(draft?'data:image/'+draft.ext+';base64,'+draft.image:original.src);
 scene.style.cssText='box-sizing:border-box;padding-top:48px;object-position:25% bottom;background:url('+asset('ART.'+bg)+') center 64%/cover';
 battle.parentElement.hidden=card===undefined;
 if(card!==undefined)battle.src=asset('pack['+card+']');
 link.hidden=!state.url;
 if(state.url)link.href=state.url;
 history.replaceChildren(new Option(versions.length?'選擇要還原的版本':'尚無版本紀錄',''),
  ...versions.map(v=>new Option((v.sha===draft?.sha?'目前 · ':'')+new Date(v.at).toLocaleString()+' · '+v.sha.slice(0,12)+' · '+v.width+'×'+v.height,v.sha)));
 get('pre').textContent=[
  name+' / '+gender+' · '+state.scene+' · 快照 '+state.base.slice(0,7),
  '原圖 '+state.spawnId+' · '+state.original,
  '草稿 '+(pending?'尚未儲存':draft?draft.sha+' · '+draft.width+'×'+draft.height:'無'),
  '測試 '+(test?test.url+' · '+new Date(test.at).toLocaleString():'尚未同步'),
  select.value==='hero'?'只替換對話立繪，保留表情圖集和行走動畫。':select.value==='dog'?'店鋪與鬼魂共用新立繪，跟隨動畫不變。':'立繪和對話頭像共用，原戰鬥卡不變。',
  pending?'請先儲存草稿':state.reviewed?'此版本已確認，尚未發布':test?.sha&&test.revision===draft?.revision&&test.sha===draft?.sha&&test.url!==state.original?'待核對遊戲畫面':'尚無相符的新版測試'
 ].join('\n');
 refresh();
}
async function request(action){
 const r=await fetch('/api/chef',{method:'POST',headers:{'Content-Type':'application/json','X-Author-Token':document.querySelector('[name=author-token]').content},
  body:JSON.stringify({action,actor:select.value,variant:variant.value,sha:state?.draft?.sha,
   version:history.value,testedAt:state?.test?.at,image:action==='save'?pending.split(',')[1]:undefined})});
 const result=await r.json();
 if(!r.ok)throw Error(result.error);
 return result;
}
async function run(op){
 if(busy)return;
 const prompts={backup:'將此版本備份至 GitHub studio/integration？',rollback:'將選取的歷史版本還原為草稿？目前版本仍會保留。',review:'已在遊戲內核對這一版立繪及頭像？只記錄確認，不會發布。'};
 if(prompts[op]&&!confirm(prompts[op]))return;
 busy=true;
 refresh();
 note.textContent='處理中…';
 try{
  const result=await request(op);
  if(op==='save')unsaved.delete(current);
  if(current!==identity())return;
  state=op==='state'?result:await request('state');
  pending=unsaved.get(current);
  paint();
  note.textContent=result.message||(pending?'尚未儲存':state.draft?'已載入草稿':'目前顯示原圖');
 }catch(e){note.textContent='操作失敗 · '+e.message+' 正式引用未更動。可重新載入或還原測試版。'}
 finally{busy=false;refresh();toggle()}
}
function toggle(){
 panel.hidden=!Object.hasOwn(actors,select.value);
 if(busy||current===identity())return;
 current=identity();
 input.value='';
 state=pending=null;
 link.hidden=true;
 get('pre').textContent='';
 get('h3').textContent='';
 history.replaceChildren();
 for(const img of panel.querySelectorAll('img'))img.removeAttribute('src');
 if(!panel.hidden)run('state');
}
for(const button of panel.querySelectorAll('[data-op]'))button.onclick=()=>run(button.dataset.op);
input.onchange=()=>{
 const file=input.files[0],key=current;
 if(!file)return;
 if(file.size>4194304||!['image/png','image/webp'].includes(file.type)){
  note.textContent='請使用 4 MiB 以內的 PNG 或 WebP。';
  input.value='';
  return;
 }
 const reader=new FileReader();
 reader.onload=()=>{
  unsaved.set(key,reader.result);
  if(key!==current||!state)return;
  pending=reader.result;
  paint();
  note.textContent='尚未儲存 · 儲存時會檢查透明度和尺寸';
 };
 reader.readAsDataURL(file);
};
history.onchange=refresh;
variant.onchange=toggle;
select.addEventListener('change',toggle);
new MutationObserver(toggle).observe(select,{childList:true});
toggle();
