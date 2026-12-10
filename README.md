# 慢融 SLOW MELT 官方網站

純靜態網站（HTML + CSS + JS），可直接放在 GitHub Pages。

## 上線到 GitHub Pages
1. 在 GitHub 建立新的 repository，例如 `slowmelt`
2. 把這個資料夾裡的所有檔案（index.html 與所有圖片）上傳到 repository
3. Settings → Pages → Source 選 `Deploy from a branch`，Branch 選 `main` / `(root)` → Save
4. 約 1 分鐘後網址會是 `https://你的帳號.github.io/slowmelt/`
5. 有自己的網域（例如 slowmelt.tw）可在同一頁的 Custom domain 設定

## 要改的地方（都在 app.js 最上方的 `CONFIG` 和 `PRODUCTS`）
- `PRODUCTS`：品名、說明、入數與價格（目前價格為暫定）
- `CONFIG.bank`：轉帳的銀行、帳號、戶名
- `CONFIG.freeShip` / `shipFee`：免運門檻與運費
- `CONFIG.maxBoxes`：每筆訂單限購盒數（目前 6）
- 折扣碼：只設定在後台程式（Apps Script）的 `COUPONS`，不放在網站原始碼
- `CONFIG.orderEndpoint`：訂單送出的接收網址（例如 Google Apps Script 寫入 Google Sheet）。沒填的話，訂單只顯示在客人畫面上，你收不到。
- `CONFIG.payUrl`：串好綠界／藍新等金流後，填入信用卡、LINE Pay 付款頁網址

## 圖片
圖片檔（logo.png、p-*.jpg、sq-*.jpg 等）在根目錄，換圖時保持同檔名即可。

## 待補資料
購買區的「成分與過敏原」「內容量（每顆克數）」「賞味期限」目前標示為待補，請依實際配方與檢驗結果填寫。Tips 的退冰時間也請依實測調整。

## 安全
- 訂單管理後台不放在網站上，改用 Google Apps Script（只有店主 Google 帳號可開）
- 網站設有 CSP；折扣碼、價格驗證、頻率限制都在後台執行
