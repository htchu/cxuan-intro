# 澄軒飲水說明會

說明會線上報名網站（Next.js + SQLite/libSQL + Resend）。

## 功能

- **前台**：顯示目前進行中的說明會（時間、地點），民眾填寫姓名 / Email / 電話報名，成功後寄確認信。
- **後台** `/admin`：
  - 設定活動名稱、時間、地點、說明；同一時間只會有一場進行中的活動（資料庫層級保證）。
  - 結束活動（關閉報名）、建立新活動（自動下架舊活動，舊報名資料保留）。
  - 檢視報名名單、下載 CSV。
- **管理者** `/admin/admins`：新增 / 刪除管理者。第一次使用時，`/admin/login` 會引導建立第一位管理者。

## 本機開發

```bash
npm install
cp .env.example .env.local   # 依需要填入 RESEND_API_KEY 等
npm run dev
```

- 預設資料庫為 `data/app.db`（SQLite 檔案，自動建立）。
- 未設定 `RESEND_API_KEY` 時報名仍會成功，只是不寄信（後台 log 會有提示）。
- 開啟 http://localhost:3000/admin/login 建立第一位管理者。

## 部署到 Vercel

> **重要**：Vercel 的檔案系統每次部署 / 冷啟動都會重置，本機 SQLite 檔案無法持久保存。
> 因此正式環境請使用 [Turso](https://turso.tech)（託管的 libSQL，與 SQLite 完全相容），
> 程式碼不需更動，只要改環境變數。未設定 `TURSO_DATABASE_URL` 時，程式在 Vercel 上會直接報錯，避免資料默默遺失。

1. 建立 Turso 資料庫，取得 `libsql://...` 網址與 auth token。
2. 在 GitHub 匯入此 repo 到 Vercel，於 Project Settings → Environment Variables 設定：
   - `TURSO_DATABASE_URL`、`TURSO_AUTH_TOKEN`
   - `RESEND_API_KEY`
   - `MAIL_FROM`（需為 Resend 已驗證網域的寄件者，例如 `澄軒飲水機 <info@你的網域>`）
3. 部署後到 `/admin/login` 建立第一位管理者。

## 目錄結構

```
app/            頁面與路由（前台 page.tsx、後台 admin/）
app/actions.ts  所有表單的 Server Actions（報名、登入、活動設定、管理者）
lib/db.ts       資料庫連線與資料表定義
lib/auth.ts     管理者密碼雜湊（scrypt）與 session
lib/events.ts   活動查詢與時間格式（台北時間）
lib/mail.ts     Resend 寄信
```
