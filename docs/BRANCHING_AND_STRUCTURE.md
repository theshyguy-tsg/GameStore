# Bố Cục Source Code & Chiến Lược Nhánh Git (Multi-Game Hub)

> Mỗi trò chơi là **1 module độc lập hoàn toàn** và phát triển trên **1 nhánh Git riêng**, giúp dễ sửa lỗi, cấu hình, cập nhật và cho nhiều dev làm song song mà không đụng code của nhau.

---

## 1. Cấu trúc thư mục chuẩn

```text
c:\Users\congk\bang\
├── database/                    # PostgreSQL schema (auth, profile, settings, rooms, matches, logs)
│   ├── schema.sql
│   └── seed.sql
├── shared/data/                 # Dữ liệu JSON dùng chung (Loạn Biển: 11 gói nội dung)
├── games/                       # Mỗi game 1 thư mục độc lập (config + metadata + hooks)
│   ├── loan-bien/
│   │   └── game.config.json
│   ├── bai-thu/
│   │   └── game.config.json
│   └── meo-no/
│       └── game.config.json
├── server/                      # Backend localhost hiện tại (Hub API + Auth + DB + Loạn Biển WS + Web UI)
│   ├── data/hub_db.json         # Database cục bộ (tự tạo, mô phỏng schema PostgreSQL khi chưa chạy Postgres)
│   └── src/
│       ├── db/hubStore.js       # Repository: users, sessions, profiles, settings, friends, rooms
│       ├── auth/authRoutes.js   # Gmail/Google OAuth + Guest login + /me + /logout
│       ├── profile/profileRoutes.js # Hồ sơ cá nhân, avatar, cài đặt âm thanh & mic
│       ├── gameRegistry.js      # Tự đọc toàn bộ games/*/game.config.json
│       ├── index.js             # HTTP REST + WebSocket + serve web-preview/
│       ├── gameEngine.js        # Engine Loạn Biển
│       └── logger.js            # Structured Logs (events.jsonl)
├── web-preview/                 # Giao diện Web localhost (màn hình dọc Modern Retro-Clean)
│   ├── index.html
│   ├── styles.css
│   └── app.js
└── app/                         # Flutter client (Web / iOS / Android) theo cùng cấu trúc core/ + hub/ + games/
```

---

## 2. Chiến lược nhánh Git (Branch Strategy)

| Nhánh | Mục đích | Ai được merge vào |
| :--- | :--- | :--- |
| `main` | Bản ổn định sẵn sàng phát hành Web / App Store / Play Store | Release từ `develop` |
| `develop` | Nhánh tích hợp toàn bộ Sảnh + các game đã test | PR đã review |
| `feat/hub-core` | Sảnh chính, điều hướng 5 tab, phòng chờ, chat, spectator | Core / Lead Dev |
| `feat/hub-auth` | Đăng nhập Gmail/Google, Guest, phân quyền, sessions | Core / Lead Dev |
| `feat/hub-audio-voice` | LiveKit SFU, lọc ồn, thử mic, boost âm lượng thoại | Core / Lead Dev |
| `game/loan-bien` | Toàn bộ code, dữ liệu, mở rộng & animation của **Loạn Biển** | Team *Loạn Biển* |
| `game/bai-thu` | Toàn bộ code & cấu hình của **Bài Thú** | Team *Bài Thú* |
| `game/meo-no` | Toàn bộ code & cấu hình của **Mèo Nổ** | Team *Mèo Nổ* |
| `fix/<scope>-<mota>` | Nhánh vá lỗi nhanh (vd: `fix/loan-bien-range-bug`) | Merge vào nhánh game / `develop` |

### Quy tắc vàng khi thêm game mới
1. **Không sửa code của game khác.**
2. Tạo nhánh `game/<ten-game>` từ `develop`.
3. Thêm `games/<ten-game>/game.config.json` (backend tự nhận diện) và `app/lib/games/<ten_game>/` kế thừa `HubGameModule` (Flutter tự gắn vào Sảnh).
