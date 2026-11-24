# 線上開發者後台

這是有伺服器驗證的工作室，不可用 GitHub Pages 取代。GitHub 上傳、遊戲發布、後台內容儲存是不同動作。原本 `npm run dev:story` 仍只供本機使用。

## 免費臨時分享（不需主機帳號）

在自己的電腦安裝 Node.js 22+ 及 [cloudflared](https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/downloads/)。Windows 可執行：

```powershell
winget install --id Cloudflare.cloudflared
```

Windows 也可以把下載的 `cloudflared-windows-amd64.exe` 放在專案資料夾或上一層，程式會自動找到它。雙擊 `start-studio.cmd`，或在專案資料夾執行：

```sh
npm run studio:share
```

程式建立隨機登入密碼和 HTTPS 臨時網址，顯示在自己的終端機，並保存到已排除 Git 的 `.studio-data/access.txt`。登入後可管理劇情、角色、美術和地圖。不要把登入資料貼到公開 Issue 或 PR。停止程式即停止分享，重開會換網址和密碼，內容仍在 `.studio-data/content/`。這不是永久託管，也沒有保證可用時間。

此雲端工作區目前拒絕 api.trycloudflare.com，因此**尚未從此環境建立可驗證的公開網址**。請在自己的電腦執行，或在已授權的免費平台部署。僅有這份程式不代表已上線。

## 工作室儲存後，一次同步 GitHub

日常流程：**雙擊 start-studio.cmd → 工作室編輯並按儲存 → 雙擊 sync-studio.cmd**。同步會檢查版本、匯出已儲存內容、建置手機遊戲、Commit、Push 到 `development/latest-prototype`；不需要手動搬 content 檔案，也不會發布網站。同步期間先不要繼續修改內容或操作 GitHub Desktop。

### 第一次設定（只做一次）

1. 安裝 [GitHub Desktop](https://desktop.github.com/)，登入已獲此專案權限的 GitHub 帳號。
2. 選 **File → Clone repository → URL**，填入 `https://github.com/nana9741630/pixel-zombie-game`，選好電腦儲存位置，按 **Clone**。ZIP 解壓縮資料夾沒有 Git 連線，不能直接用它上傳。
3. 在 **Current branch** 選 `development/latest-prototype`，按 **Fetch origin**，若有 **Pull origin** 再按一次。不要選 main。
4. 在 **File → Options → Git** 確認提交者的姓名及電子郵件。
5. 選 **Repository → Show in Explorer** 打開這個新資料夾。如果舊 ZIP 資料夾已使用工作室，把其中完整的 `.studio-data` 複製到新資料夾，保留原資料夾作備份；不要覆蓋新資料夾裡另一份已編輯的 `.studio-data`。尚未啟動過工作室則不用複製。
6. 把 cloudflared 應用程式複製到新資料夾，雙擊 `start-studio.cmd`。此後固定使用這個 Clone 下來的資料夾。

若舊工作室已編輯，但當時版本沒有 `github-base.json`，同步程式不會猜測原稿並覆蓋朋友內容。請保留舊 `.studio-data`、從工作室各頁下載備份，先以開發流程人工整合一次；以新版本建立的工作室會自動記錄同步基準。

### 每次編輯後

先在工作室按儲存，看到成功訊息，再雙擊 `sync-studio.cmd`（若 Windows 隱藏副檔名，檔名顯示為 `sync-studio`，類型為 Windows 命令指令碼）。也可以在新開的終端機執行：

```sh
npm run studio:sync
```

顯示「同步完成」才代表 GitHub 已收到；朋友在相同分支按 **Fetch origin → Pull origin** 即可下載。若上傳失敗，本機提交保留，重試會接續上傳，不重複提交。GitHub Desktop 若尚未配置指令列認證，請先在 Desktop 完成登入，或直接使用它的 **Push origin** 上傳已建立的提交。

GitHub Desktop 登入和指令列 Git 的登入可能分開。若 Desktop 可以 Fetch，但同步工具仍無法讀取 GitHub，可安裝 [Git for Windows](https://git-scm.com/downloads/win)，保留預設 Git Credential Manager，再執行同步並完成它開啟的瀏覽器登入；不要把 GitHub 密碼或 Token 貼進此對話或工作室。之後同步使用電腦儲存的認證。

同步只提交七個正式內容檔（包含物品定義 `items.json`）及三個建置的遊戲 HTML，`.studio-data`、登入密碼、環境變數和 cloudflared 執行檔不提交。程式會拒絕其他分支／儲存庫、未整理的本機變更、遠端有新提交，以及工作室與專案同時修改同一檔案；沒有 force push 或自動解衝突。

這是從工作室送回 GitHub 的流程，**不會把朋友的更新自動匯入已使用的工作室資料庫**。朋友改過的同一份內容需要先人工合併；工作室儲存尚未同步時，請不要刪除 `.studio-data` 或用新版預設資料蓋掉它。玩家的遊戲存檔也不在同步範圍。

## 正式託管配置

可用 Docker 或 `npm run start:studio`；需要可寫入且重新部署後仍保留的持久目錄。不能把資料放在會清空的免費容器暫存磁碟；不要為了部署自動升級付費磁碟。

必要設定：

- `PUBLIC_ORIGIN`：真正的 HTTPS 根網址。
- `ADMIN_USER`：3～64 字元帳號。
- `ADMIN_PASSWORD_HASH`：在自己的終端機執行 `npm run admin:hash` 產生，僅將雜湊填入主機秘密設定。
- `DATA_DIR`：持久儲存目錄，例如 `/data`。
- `PORT`：服務連接埠，預設 3001。
- `TRUST_PROXY=1`：僅在平台提供、受信任的 HTTPS 反向代理後啟用。

原始密碼不寫程式、不寫 GitHub。後台使用 scrypt 驗證、HttpOnly/Secure/SameSite Cookie、登入頻率限制、同來源寫入檢查、版本衝突檢查；頁面、API、素材、預覽都受保護。工作階段最長 8 小時，伺服器重啟後需重新登入。這版為單一管理帳號，可供受信任協作者共用；尚未提供個別帳號、權限分級或密碼找回。

伺服器首次啟動把預設內容複製到 DATA_DIR，之後保留該目錄的內容，不會用新部署覆蓋線上編輯。程式與編輯內容分開：後台儲存只保存草稿；在自己的 Git Clone 資料夾執行上述同步工具才會 Commit／Push。正式容器沒有 Git 或認證時，仍請下載備份後交由開發流程整合，不要把 GitHub 憑證填入公開頁面。

更新至 CG 登入版後，關閉並重開工作室。舊持久資料若缺少 `art.entry`，只補入新的登入畫面預設，不更換其他美術或已存在的登入設定；原設定備份在 DATA_DIR 的 `entry-migration-art.json`。若工作室與 GitHub 同時改過美術，第一次同步仍可能要求人工合併，請保留兩邊資料。

背面／3D 版會補入缺少的 `visuals.backs` 與 `visuals.materials`，並將已辨識的原廠室內／旅行背景換成手機版尺寸，以維持預覽大小上限。只更新雜湊吻合且沒有自訂裁切的原廠圖，自訂圖片與已有背面／材質保留。完整原圖集備份於 DATA_DIR 的 `visuals-migration.json`，原 PNG 仍在專案素材目錄。更新後需要重新啟動工作室，瀏覽器重新整理玩家頁。

## 檢查

```sh
npm run check
npm test
npm run build
```

未登入的 `/api/story` 應回 401，後台頁面應導向 `/login`；錯誤密碼不得取得 Cookie。登入後才能讀取、儲存，跨來源寫入應回 403；登出後的舊 Cookie 不得重用。持久資料應能通過重啟測試。
