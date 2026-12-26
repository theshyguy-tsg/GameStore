# Hướng dẫn triển khai Loạn Biển Hub (Neon + Cloudflare R2 + Vercel + Gmail)

## Kiến trúc tổng thể
- **Frontend (Web Hub):** **Vercel** serve thư mục `web-preview/` (cấu hình sẵn ở [vercel.json](../../vercel.json)).
- **Backend Realtime (HTTP API + WebSocket phòng chơi):** Chạy bằng `Dockerfile` (hỗ trợ cả `rust-runtime` và `node-runtime`) trên Render / Railway / Fly.io / VPS (vì Vercel Serverless không giữ WebSocket dài hạn).
- **Database:** **Neon PostgreSQL (1 GB Free)** — quản lý bằng migration theo domain tại `database/migrations/` + `database/seeds/` + `games/*/db/seed.sql` (chạy qua `node database/migrate.js --apply --seed`).
- **Ảnh avatar tải riêng:** **Cloudflare R2 (10 GB Free)** — tự kích hoạt qua [server/src/storage/r2Storage.js](../../server/src/storage/r2Storage.js).
- **Auth & Email:** **Google OAuth 2.0 + Resend hoặc Gmail API** — sẵn ở [server/src/mail/gmailService.js](../../server/src/mail/gmailService.js).

---

## Bước 1 — Tạo Neon Postgres (1 GB Free)
1. Vào **Vercel Dashboard → Storage → Create Database → Neon** (hoặc https://neon.tech).
2. Chọn region gần Việt Nam nhất (**Singapore — `ap-southeast-1`**).
3. Copy `DATABASE_URL` vào biến môi trường `.env` của backend.
4. Chạy migration & seed tự động lên Neon (tự quét `database/migrations/`, `database/seeds/`, và `games/*/db/seed.sql`):
   ```bash
   cd server && npm install pg && cd ..
   node database/migrate.js --apply --seed
   ```
5. Hoặc chạy cục bộ bằng Docker Compose kèm PostgreSQL 16 thật:
   ```bash
   docker compose up --build
   ```

## Bước 2 — Tạo bucket Cloudflare R2 (10 GB Free)
1. Vào Cloudflare Dashboard → **R2 Object Storage → Create bucket** → đặt tên `loan-bien-avatars`.
2. Bật **Public Development URL** (dạng `https://pub-xxxx.r2.dev`) hoặc gắn domain riêng.
3. Tạo **R2 API Token** quyền **Object Read & Write** chỉ cho bucket `loan-bien-avatars`.
4. Điền 5 biến vào `.env`:
   `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET`, `R2_PUBLIC_URL`.
   *(Khi chưa điền, backend vẫn tự fallback lưu ổ cứng cục bộ để chạy dev ở `localhost:8080` bình thường.)*

## Bước 3 — Nối Google OAuth 2.0 + Gmail / Resend
1. Vào **Google Cloud Console → APIs & Services → Credentials → Create OAuth Client ID (Web application)**.
2. Thêm **Authorized JavaScript origins**: `http://localhost:8080` và domain Vercel của bạn.
3. Copy `GOOGLE_CLIENT_ID` và `GOOGLE_CLIENT_SECRET` vào `.env`.
4. Gửi email OTP / thông báo:
   - **Cách dễ nhất (khuyên dùng):** Đăng ký **Resend** (free 3.000 mail/tháng), lấy `RESEND_API_KEY`.
   - **Cách dùng Gmail trực tiếp:** Bật Gmail API trong Google Cloud, tạo `GMAIL_REFRESH_TOKEN` scope `gmail.send` và điền `GMAIL_SENDER`.

## Bước 4 — Deploy lên Vercel
1. Đổi `https://YOUR_BACKEND_DOMAIN/api/$1` trong [vercel.json](../../vercel.json) thành URL backend thật (VD: `https://api.loanbien.vn/api/$1`).
2. Import repo vào **Vercel** (Vercel tự nhận `outputDirectory: "web-preview"`).
3. Khai báo env vars theo mẫu [.env.example](../../.env.example).
