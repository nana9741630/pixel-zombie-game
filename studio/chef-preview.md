# 廚師正面立繪測試

在 studio/integration 的乾淨工作樹執行 `node studio/scripts/author-server.mjs`，開啟本機工作室的 /studio/characters.html，選廚師。需要 Node 24、Git、Python 3 與 Pillow、已登入的 Spawn CLI（可用 SPAWN_CLI 指定執行檔）。預覽使用支援 WebGPU 的本機瀏覽器。後端只接受本機工作室的請求。

- 選圖會預覽人物、房車重逢場景與戰鬥卡。戰鬥使用 pack[1]，不會隨 ART.chef 一起換。輸入為單張透明 PNG 或 WebP，11∶15，220 × 300 至 2200 × 3000，最多 4 MiB。透明四角和至少 1% 全透明像素是初步檢查，仍須人工確認邊緣。
- 儲存草稿以原子替換寫入 .studio-data/chef/draft.json，只有這台機器可見。原有角色表單的儲存功能不會同步此圖。
- 備份至 GitHub 需另行確認，僅提交 studio/backups/chef.json（包含圖檔的 Base64 與雜湊），只推送 studio/integration。分支或版本不符會停止。若本機沒有草稿，開啟時會讀取此備份。要找回更早版本可從 GitHub 歷史取回 JSON，將 image 欄位解碼後重新選圖。
- 同步至 Spawn 測試使用 fc40c2d 快照建立獨立暫存 Git 副本。先比對 SHA-256 與快照、已驗證的上傳紀錄。新圖才會呼叫 spawn upload 寫入世界素材庫，這一步會保留遠端素材，即使後續測試失敗也不刪除。驗證 CDN 回傳的解碼像素與尺寸後，僅替換副本 art.js 的 chef 引用，讓副本 ui.js 直達 reunion，再啟動 spawn preview。測試網址只在預覽程序運作時有效。啟動成功代表編譯成功，還要在遊戲畫面確認。
- 測試用對照表 .studio-data/chef/images.json 與正式快照分開。啟動失敗保留上一次測試引用。若啟動後畫面不符，按「測試版還原原圖」重新開啟原始 CDN 圖片的私人預覽，草稿仍保留。正式發布沒有後端操作，須另經創作者核准。
