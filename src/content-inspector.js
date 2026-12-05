import {RUNTIME_TABLES,contentSnapshot,importContentTable,restoreContent} from '../content/runtime.js';
export function mountContentInspector({modal,onApply,onExport=downloadContentJSON}){
 let selected='items';
 function draw(){modal('內容檢視頁',`<section class="content-inspector"><p>開發者選單 · JSON 匯入後立即套用到此存檔。其他存檔使用各自的內容。</p><label>資料表<select data-content-table>${Object.keys(RUNTIME_TABLES).map(name=>`<option value="${name}" ${name===selected?'selected':''}>content/${name}.js</option>`).join('')}</select></label><div class="content-actions"><button data-content-export>匯出 JSON</button><button data-content-file>選擇 JSON</button><input type="file" accept=".json,application/json" data-content-upload hidden><button data-content-apply>匯入並套用</button></div><textarea data-content-json aria-label="資料表 JSON" spellcheck="false"></textarea><p data-content-result role="status"></p></section>`);
  const root=document.querySelector('.content-inspector'),text=root.querySelector('textarea'),message=root.querySelector('[data-content-result]');text.value=JSON.stringify(contentSnapshot()[selected],null,2);
  root.querySelector('select').onchange=event=>{selected=event.target.value;draw();};
  root.querySelector('[data-content-export]').onclick=()=>onExport(selected+'.json',JSON.stringify(contentSnapshot()[selected],null,2));
  root.querySelector('[data-content-file]').onclick=()=>root.querySelector('input').click();
  root.querySelector('input').onchange=async event=>{try{const file=event.target.files[0];if(!file)return;if(file.size>1000000)throw new Error('資料表過大。');text.value=await file.text();message.textContent='已讀取，按「匯入並套用」才會變更。';}catch(e){message.textContent=e.message;}};
  root.querySelector('[data-content-apply]').onclick=()=>{const previous=contentSnapshot();try{importContentTable(selected,text.value);onApply(contentSnapshot());message.textContent='已套用並儲存；重新打開功能即可看到更新。';}catch(e){restoreContent(previous);message.textContent='未套用：'+e.message;}};
 }
 draw();
}
function downloadContentJSON(name,text){const url=URL.createObjectURL(new Blob([text],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
