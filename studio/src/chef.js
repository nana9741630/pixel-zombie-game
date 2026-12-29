const select=document.querySelector('#npc-select');
const panel=document.createElement('section');
panel.id='chef-test';
panel.style.cssText='margin:16px 0;padding:16px;border:1px solid #b49a69;border-radius:12px';
panel.innerHTML=`
 <h3>廚師 · 正面立繪測試</h3>
 <p>透明 PNG 或 WebP，11∶15，220 × 300 至 2200 × 3000，最多 4 MiB。</p>
 <label>選擇立繪 <input type="file" accept="image/png,image/webp"></label>
 <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:12px;margin:14px 0">
  <div>人物 · 正面<img alt="人物"></div>
  <div>劇情 · 重逢<img alt="重逢"></div>
  <div>戰鬥 · 原卡圖不變<img alt="戰鬥"></div>
 </div>
 <div style="display:flex;flex-wrap:wrap;gap:8px">
  <button type="button" data-op="save">儲存草稿</button>
  <button type="button" data-op="backup">備份至 GitHub</button>
  <button type="button" data-op="sync">同步至 Spawn 測試</button>
  <button type="button" disabled>正式發布</button>
 </div>
 <p>草稿只存本機。備份會推送至 studio/integration。測試會上傳新素材並啟動私人預覽。正式發布須經創作者確認，目前停用。</p>
 <p role="status"></p>
 <a hidden target="_blank" rel="noopener">開啟 Spawn 測試版</a>
 <button type="button" data-op="restore">測試版還原原圖</button>`;
document.querySelector('#spawn-gallery').before(panel);
function toggle(){panel.hidden=select.value!=='chef'}
select.addEventListener('change',toggle);
new MutationObserver(toggle).observe(select,{childList:true});
toggle();
const input=panel.querySelector('input'),note=panel.querySelector('[role=status]'),link=panel.querySelector('a');
const [person,scene,battle]=panel.querySelectorAll('img');
for(const img of [person,scene,battle]){
 img.style.cssText='display:block;width:100%;height:200px;object-fit:contain;background:#242623;border-radius:8px;margin-top:6px';
 img.onerror=()=>{note.textContent=img.alt+'圖片載入失敗，請檢查圖檔或 CDN 連線。'};
}
let draft,pending,busy=false,original;
function update(){
 input.disabled=busy;
 for(const button of panel.querySelectorAll('[data-op]')){
  const op=button.dataset.op;
  button.disabled=busy||(op==='save'?!pending:op!=='restore'&&(!draft||!!pending));
 }
}
function show(src){person.src=scene.src=src}
async function action(action){
 if(busy)return;
 if(action==='backup'&&!confirm('只將已儲存的廚師立繪備份至 GitHub 的 studio/integration？'))return;
 busy=true;
 update();
 note.textContent='處理中…';
 try{
  const response=await fetch('/api/chef',{method:'POST',headers:{'Content-Type':'application/json','X-Author-Token':document.querySelector('[name=author-token]').content},
   body:JSON.stringify({action,sha:draft?.sha,image:action==='save'?pending:undefined})});
  const result=await response.json();
  if(!response.ok)throw Error(result.error);
  if(result.draft){
   draft=result.draft;
   pending=null;
   show('data:image/'+draft.ext+';base64,'+draft.image);
  }
  if(result.url){link.href=result.url;link.hidden=false}
  note.textContent=result.message||(draft?'已載入草稿 · '+draft.sha.slice(0,12):'目前顯示快照原圖');
 }catch(e){note.textContent='操作失敗 · '+e.message+' 正式引用未更動。可重試或還原測試版。'}
 finally{busy=false;update()}
}
for(const button of panel.querySelectorAll('[data-op]'))button.onclick=()=>action(button.dataset.op);
input.onchange=async()=>{
 const file=input.files[0];
 if(!file)return;
 pending=null;
 update();
 if(file.size>4194304||!['image/png','image/webp'].includes(file.type)){
  note.textContent='請使用 4 MiB 以內的 PNG 或 WebP。';
  return;
 }
 const reader=new FileReader();
 reader.onload=()=>{
  pending=reader.result.split(',')[1];
  show(reader.result);
  note.textContent='尚未儲存 · 儲存時會檢查透明度和尺寸';
  update();
 };
 reader.readAsDataURL(file);
};
update();
try{
 const rows=await (await fetch('/studio/registry/images.json')).json();
 const url=id=>'https://www.spawn.co/'+rows.find(r=>r.spawnId===id).url;
 original=url('ART.chef');
 show(original);
 scene.style.background='url('+url('ART.room0')+') center 64%/cover';
 scene.style.objectPosition='25% bottom';
 scene.style.boxSizing='border-box';
 scene.style.paddingTop='54px';
 battle.src=url('pack[1]');
 await action('state');
}catch{note.textContent='無法載入圖片對照表，請重新載入。'}
