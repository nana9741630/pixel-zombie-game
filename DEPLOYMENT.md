# 線上開發者後台

這是有伺服器驗證的工作室，不可用 GitHub Pages 取代。GitHub 上傳、遊戲發布、後台內容儲存是不同動作。原本 `npm run dev:story` 仍只供本機使用。

## 免費臨時分享（不需主機帳號）

在自己的電腦安裝 Node.js 22+ 及 [cloudflared](https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/downloads/)。Windows 可執行：

```powershell
winget install --id Cloudflare.cloudflared
```

在專案資料夾執行：

```sh
npm run studio:share
```

程式建立隨機登入密碼和 HTTPS 臨時網址，顯示在自己的終端機，並保存到已排除 Git 的 `.studio-data/access.txt`。登入後可管理劇情、角色、美術和地圖。不要把登入資料貼到公開 Issue 或 PR。停止程式即停止分享，重開會換網址和密碼，內容仍在 `.studio-data/content/`。這不是永久託管，也沒有保證可用時間。

此雲端工作區目前拒絕 api.trycloudflare.com，因此**尚未從此環境建立可驗證的公開網址**。請在自己的電腦執行，或在已授權的免費平台部署。僅有這份程式不代表已上線。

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

伺服器首次啟動把預設內容複製到 DATA_DIR，之後保留該目錄的內容，不會用新部署覆蓋線上編輯。程式與編輯內容分開：**後台儲存不會自動產生 GitHub commit**。每次編輯後請從各頁下載備份；要同步回 GitHub 時交由開發流程整合，避免覆蓋協作者修改。

## 檢查

```sh
npm run check
npm test
npm run build
```

未登入的 `/api/story` 應回 401，後台頁面應導向 `/login`；錯誤密碼不得取得 Cookie。登入後才能讀取、儲存，跨來源寫入應回 403；登出後的舊 Cookie 不得重用。持久資料應能通過重啟測試。
