# Backend & Database Architecture — Game Hub + Dust & Lead

> **Sảnh Game đa trò chơi** có tài khoản & phân quyền riêng, avatar & tương tác riêng, hệ thống **Logs có cấu trúc** (phục vụ animation, replay & audit), và **Dust & Lead (BANG! IP-safe)** là game đầu tiên.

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
