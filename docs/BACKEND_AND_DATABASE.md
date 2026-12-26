# Backend & Database Architecture — Game Hub + Dust & Lead

> **Sảnh Game đa trò chơi** có tài khoản & phân quyền riêng, avatar & tương tác riêng, hệ thống **Logs có cấu trúc** (phục vụ animation, replay & audit), và **Dust & Lead (BANG! IP-safe)** là game đầu tiên.

## 0. Bản đang chạy (Node + SQLite)

- **8080 là client, 8081 là quản trị.** Người chơi chỉ nói chuyện với 8080. Studio 8081 chỉ mở trên máy chủ, ghi nội dung vào file và đọc cơ sở dữ liệu ở chế độ chỉ đọc.
- **Vào Studio từ xa:** chỉ qua `/studio/` trên tên miền của game, do `server/src/studioGate.js` gác. Bấm nút Quản trị trong Hồ sơ, máy chủ xét tài khoản (Google đã xác thực, đúng `ADMIN_EMAILS`, chưa khai thì chỉ chủ game), đặt cookie 12 giờ rồi mới chuyển tiếp. Tài khoản nhận tiền và mã đăng nhập Google không mở từ xa. Trong Studio, đường dẫn gọi bằng JS phải ghép `BASE` (`studio/public/lib/core.js`), import và iframe dùng đường tương đối.
- **API chia theo phần:** mỗi phần là một file trong `server/src/api/` (tài khoản, hồ sơ, bạn bè, chat, phòng, trận, nhiệm vụ, cửa hàng, bang hội, nội dung, vận hành); `router.js` lo đăng nhập, quyền và giới hạn chung, `socket.js` là phần trực tiếp trong bàn. Danh sách đủ ở `docs/API.md`, sinh bằng `node scripts/api-docs.mjs`.
- **Một file dữ liệu:** `server/data/tuban.sqlite`. Danh sách bảng nằm ở `TABLES` trong `server/src/db/store.js` (tài khoản, bạn bè, phòng, trận, sổ xu, cửa hàng, thông báo). Lần chạy đầu tự chuyển `hub_db.json` và `shop_db.json` sang, file cũ giữ nguyên.
- **Thời gian thực:** mọi lần `store.save()` phát sự kiện `changes`; `server/src/realtime.js` gửi tin `sync` cho đúng người bị ảnh hưởng.
- **Nội dung:** Studio ghi `shared/data/shop`, `shared/data/hub`, `web-preview/games/loan-bien/design`; game thấy file đổi thì đẩy `shop_updated`, `hub_updated`, `design_updated`.
- **Nội dung sảnh không nằm trong code:** `shared/data/hub/{missions,ranks,ui,guide.<slug>}.json`. Mỗi file có một bản mô tả trường trong `server/src/content/hubSchema.js`; game và Studio cùng kiểm bằng bản đó, và ô nhập trong Studio được dựng từ nó. `ui.json` là màu, bo góc, cỡ chữ `--pg-*` của mọi màn sảnh.
- **Chất liệu (gỗ, đồng, nút):** mỗi chất liệu là một biến `--mat-*` trong `themes/platform.tokens.css`; `ui.json` chỉ ghi tên đã chọn. Thêm chất liệu: thêm một biến và một lựa chọn trong `hubSchema.js`.
- **Thoại trong bàn:** `server/src/voice.js` giữ quyền nghe, nói và chuyển lời chào kết nối; `web-preview/features/voice.js` nối WebRTC thẳng giữa các máy (tối đa 16 người một bàn). Máy chủ không nghe, không ghi, không lưu tiếng. Người xem theo `spectatorsHearVoice` và `spectatorsSpeak` của bàn. Người chặn nhau không nối với nhau. Mạng 4G cần TURN: điền `TURN_KEY_ID`, `TURN_KEY_TOKEN` trong `.env`.
- **Bạn bè:** `getFriendsData` trả thêm `recent` (vừa chơi cùng) và `blocked`; mọi thay đổi tự tới client qua tin `sync`.
- **Nhiệm vụ, thưởng, bậc hạng:** `server/src/progression.js`. Mỗi lần cộng xu ghi một dòng `wallet_ledger` có `refId` (điểm danh là ngày, nhiệm vụ là `ngày:mã`, thành tựu là mã, trận là mã trận). Studio → Quản trị → Kiểm tra nhiệm vụ đối chiếu các dòng này.
- **Phòng chờ và trận** được lưu liên tục vào bảng `rooms`, nên khởi động lại máy chủ không mất bàn.
- **Kiểm tra:** chạy `npm test` trong thư mục `server`.

Các mục bên dưới là thiết kế PostgreSQL cho giai đoạn sau.

## 1. Các phân hệ chính

1. **Auth & Phân quyền (`users`, `user_sessions`)**
   - Hỗ trợ đăng nhập riêng (`local`, `google`, `apple`, `guest`).
   - JWT Access Token + Refresh Token lưu tại `user_sessions`.
   - Role: `player` | `moderator` | `admin`.
2. **Avatar & Tương tác Sảnh (`avatar_items`, `user_profiles`, `user_inventory`, `avatar_interactions`)**
   - Mỗi người chơi có avatar, khung viền, mũ, trang phục, emote riêng.
   - Tương tác trực tiếp trên sảnh / trong phòng (`wave`, `cheers`, `lasso`, `laugh`, `emote`).
3. **Sảnh Đa Game (`games`, `game_expansions`)**
   - Mỗi game là 1 bản ghi trong `games` (`dust_and_lead` là game đầu tiên).
   - Mỗi game có danh sách gói mở rộng riêng (`game_expansions`), phòng chơi bật/tắt độc lập qua `room_expansions`.
4. **Phòng chơi & Match Engine (`rooms`, `room_players`, `matches`, `match_players`)**
   - Node.js WebSocket server xử lý toàn bộ luật chơi ở phía server (server-authoritative), chống gian lận.
   - Lưu `snapshot_state` (JSONB) để reconnect không mất ván.
5. **Hệ thống Logs & Animation Events (`match_logs`, `system_logs`, `server/src/logger.js`)**
   - Mọi hành động đều phát ra event log có cấu trúc (`seq_no`, `round_no`, `actor_seat`, `target_seat`, `event_type`, `payload`).
   - Client (Flutter) đọc `event_type` để phát **hoạt ảnh tương ứng** (bắn súng, né đòn, hồi máu, nổ thùng thuốc súng, tàu về ga, mở khóa Huyền thoại).
   - Lưu file JSONL tại `server/logs/events.jsonl` (hoặc đẩy sang PostgreSQL / Loki).

## 2. Khởi tạo Database (PostgreSQL)

```bash
psql "$DATABASE_URL" -f database/schema.sql
psql "$DATABASE_URL" -f database/seed.sql
```

## 3. Đẩy dự án lên GitHub riêng

```powershell
# Tạo 1 repository trống trên GitHub (ví dụ: dust-and-lead-hub), sau đó chạy:
cd c:\Users\congk\bang
git remote add origin https://github.com/<USERNAME>/<REPO_NAME>.git
git branch -M main
git push -u origin main
```
