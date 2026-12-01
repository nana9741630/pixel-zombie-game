export const STUDIO_AUTOSAVE_MS=180000;
export function createStudioDraftStore(storage,prefix='afterlight-studio-draft-v1'){
 const key=id=>prefix+':'+id;
 return {
  read(id){try{const record=JSON.parse(storage.getItem(key(id))||'null');return record?.version===1&&Number.isFinite(record.savedAt)&&Number.isFinite(new Date(record.savedAt).getTime())?{ok:true,record}:{ok:true,record:null};}catch(error){return {ok:false,error:'無法讀取瀏覽器暫存：'+error.message};}},
  write(id,payload){try{const record={version:1,savedAt:Date.now(),payload};storage.setItem(key(id),JSON.stringify(record));return {ok:true,record};}catch(error){return {ok:false,error:'暫存失敗，請立即下載文字備份：'+error.message};}},
  remove(id){try{storage.removeItem(key(id));return {ok:true};}catch(error){return {ok:false,error:'暫存清理失敗：'+error.message};}}
 };
}
