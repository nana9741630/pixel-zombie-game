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
<details id="all-cards"><summary>卡面一覽 · 40 張</summary>
<p>選擇快照卡圖可切換角色與版本。主角常服沿用遊戲的換裝圖集。</p>
<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(125px,1fr));gap:8px"></div></details>
<label>美術類型 <select id="card-kind"></select></label>
<label>性別版本 <select id="portrait-variant"><option value="female">女</option><option value="male">男</option></select></label>
<label id="destination">測試入口 <select id="card-view"><option value="gallery">卡面一覽</option><option value="detail">單卡詳情</option><option value="team">編隊列</option></select></label>
<p id="rules">男女版本獨立儲存，不改玩家性別。透明 PNG 或 WebP，11∶15、3∶4 或正方形，寬 220 至 2200 像素，最多 4 MiB。</p>
<label>選擇新圖 <input type="file" accept="image/png,image/webp"></label>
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
const [original,person,scene,battle]=panel.querySelectorAll('.portraits img');
const actors={
 police:['警察','救援','alley',0],chef:['廚師','重逢','room0',1],engineer:['工程師','救援','alley',2],
 hero:['主角','醒來','room0'],dog:['狗店長','店鋪','shop']
};
const kind=get('#card-kind'),view=get('#card-view'),rules=get('#rules'),portraitRules=rules.textContent;
const cards=(await (await fetch('/studio/registry/card-art.json')).json()).slots;
const currentCard=()=>cards.find(r=>r.id===select.value&&r.g===variant.selectedIndex);
const listing=get('#all-cards div');
function spriteFrame(img){
 const frame=document.createElement('div');
 frame.style.cssText='display:block;margin:6px auto 0;background-color:#242623;border-radius:8px;aspect-ratio:1;max-width:100%;height:'+(img.style.height||'190px');
 frame.style.backgroundImage='url('+img.src+')';
 frame.style.backgroundPosition='0% 100%';
 frame.style.backgroundSize='400% 400%';
 frame.setAttribute('role','img');
 frame.setAttribute('aria-label','主角常服');
 return frame;
}
for(const r of cards)for(const type of ['normal','special']){
 const button=document.createElement('button'),img=document.createElement('img');
 button.type='button';
 button.style.cssText='height:auto;white-space:normal;font-size:13px;padding:6px';
 img.style.height='96px';
 img.loading='lazy';
 img.alt=r.name;
 img.src='https://www.spawn.co/'+r[type];
 const thumb=r.id==='hero'&&type==='normal'?spriteFrame(img):img;
 const label=document.createElement('div');
 label.textContent=r.name+' · '+(r.g?'男':'女');
 const detail=document.createElement('div');
 detail.textContent=(type==='normal'?'常服':r.coat)+' · '+(type==='special'&&r.coat==='星夜'?'特別':r.rarity);
 detail.style.cssText='color:#766041;font-size:12px';
 button.style.cssText+=';border:1px solid #cec6b2;background:#fffaf0;border-radius:10px;cursor:pointer;color:#302c24';
 button.append(thumb,label,detail);
 button.onclick=()=>{
  if(busy)return;
  select.value=r.id;
  variant.selectedIndex=r.g;
  configure(type);
  select.dispatchEvent(new Event('change'));
  get('#all-cards').open=false;
  toggle();
 };
 const edit=document.createElement('a')
 edit.href='/studio/book.html#card='+[r.id,r.g?'male':'female',type].join('-')
 edit.textContent='人物、技能與劇情 ↗'
 edit.style.cssText='font-size:12px;color:#466148;display:block;padding:6px'
 const tile=document.createElement('section')
 tile.append(button,edit)
 listing.append(tile);
}
let configured='';
function configure(preferred){
 configured=select.value;
 const row=currentCard(),modes=[];
 if(Object.hasOwn(actors,configured))modes.push(new Option('正面立繪','portrait'));
 if(row)modes.push(new Option('常服 · '+row.rarity,'normal'),new Option('新衣 · '+row.coat+' · '+(row.coat==='星夜'?'特別':row.rarity),'special'));
 kind.replaceChildren(...modes);
 if(preferred)kind.value=preferred;
}
const rows=await (await fetch('/studio/registry/images.json')).json();
const asset=id=>'https://www.spawn.co/'+rows.find(r=>r.spawnId===id).url;
let current='',state,pending,busy=false;
const unsaved=new Map();
const identity=()=>select.value+'-'+variant.value+'-'+kind.value;
function refresh(){
 const d=state?.draft,t=state?.test;
 const matches=d&&t&&t.revision===d.revision&&t.sha===d.sha&&t.url!==state.original;
 const allowed={save:pending,backup:d&&!pending,sync:d&&!pending,restore:true,
  rollback:history.value&&!pending&&history.value!==d?.sha,review:matches&&!pending&&!state?.reviewed};
 input.disabled=busy||!state;
 variant.disabled=kind.disabled=view.disabled=busy;
 for(const b of panel.querySelectorAll('[data-op]'))b.disabled=busy||!state||!allowed[b.dataset.op];
}
function paint(){
 const row=currentCard(),isCard=kind.value!=='portrait';
 const [name,location,bg,card]=actors[select.value]||[row.name,'卡面','room0',row.i];
 const heroSheet=isCard&&row.id==='hero'&&kind.value==='normal';
 get('#destination').hidden=!isCard;
 view.querySelector('[value=team]').disabled=select.value==='hero';
 if(select.value==='hero'&&view.value==='team')view.value='gallery';
 rules.textContent=isCard?'男女與服裝分開儲存。PNG 或 WebP，寬 220–2200、高 220–3000，寬高比 0.55 至 1.6，最多 4 MiB。同步後可在私人測試查看。':portraitRules;
 const {draft,test,versions}=state;
 const gender=variant.selectedOptions[0].text;
 get('h3').textContent=name+' · '+gender+'版 · '+kind.selectedOptions[0].text;
 get('span').textContent=isCard?'卡面預覽':'劇情 · '+location;
 original.src='https://www.spawn.co/'+state.original;
 person.src=scene.src=pending||(draft?'data:image/'+draft.ext+';base64,'+draft.image:original.src);
 scene.style.cssText='box-sizing:border-box;padding-top:48px;object-position:25% bottom;background:url('+asset('ART.'+bg)+') center 64%/cover';
 if(isCard)scene.style.cssText='object-fit:contain;background:radial-gradient(#9a7561,#312428);padding:15px;box-sizing:border-box';
 for(const img of [original,person,scene]){
  const sheet=heroSheet&&(img===original||!pending&&!draft);
  img.parentElement.querySelector('[role=img]')?.remove();
  img.hidden=sheet;
  if(sheet)img.after(spriteFrame(img));
 }
 battle.parentElement.hidden=card===undefined||isCard;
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
  isCard?'測試版卡圖與立繪草稿分開。卡面同步不會修改戰鬥動作、抽卡機率或存檔。':select.value==='hero'?'只替換對話立繪，保留表情圖集和行走動畫。':select.value==='dog'?'店鋪與鬼魂共用新立繪，跟隨動畫不變。':'立繪和對話頭像共用，原戰鬥卡不變。',
  pending?'請先儲存草稿':state.reviewed?'此版本已確認，尚未發布':test?.sha&&test.revision===draft?.revision&&test.sha===draft?.sha&&test.url!==state.original?'待核對遊戲畫面':'尚無相符的新版測試'
 ].join('\n');
 refresh();
}
async function request(action){
 const r=await fetch('/api/chef',{method:'POST',headers:{'Content-Type':'application/json','X-Author-Token':document.querySelector('[name=author-token]').content},
  body:JSON.stringify({action,kind:kind.value,view:view.value,actor:select.value,variant:variant.value,sha:state?.draft?.sha,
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
 if(configured!==select.value)configure();
 panel.hidden=!kind.value;
 if(busy||current===identity())return;
 current=identity();
 input.value='';
 state=pending=null;
 link.hidden=true;
 get('pre').textContent='';
 get('h3').textContent='';
 history.replaceChildren();
 for(const img of panel.querySelectorAll('.portraits img'))img.removeAttribute('src');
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
kind.onchange=variant.onchange=toggle;
select.addEventListener('change',toggle);
new MutationObserver(toggle).observe(select,{childList:true});
toggle();
