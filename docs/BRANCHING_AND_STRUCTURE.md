# Bố Cục Source Code & Chiến Lược Nhánh Git (Multi-Game Hub)

> Mỗi trò chơi là **1 gói (package) độc lập hoàn toàn** nằm trong `games/<slug>/` và phát triển trên **1 nhánh Git riêng**, giúp dễ sửa lỗi, cấu hình, cập nhật và cho nhiều dev làm song song mà không đụng code của nhau.

---

## 1. Cấu trúc thư mục chuẩn

```text
gamestore/
├── Cargo.toml                           # Rust Workspace gốc (gom hub-core, hub-server và games/*/engine)
├── database/                            # Single Source of Truth cho PostgreSQL (tách theo domain)
│   ├── README.md
│   ├── migrate.js                       # Trình kiểm tra & chạy migration + tự quét games/*/db/
│   ├── migrations/
│   │   ├── 001_extensions_and_auth.sql
│   │   ├── 002_profiles_and_cosmetics.sql
│   │   ├── 003_hub_games_and_rooms.sql
│   │   ├── 004_matches_and_logs.sql
│   │   └── 005_social_and_engagement.sql
│   └── seeds/
│       ├── 001_hub_games.sql            # Danh mục 9 game trong Sảnh
│       └── 002_hub_avatars.sql          # Avatar/mũ/khung/emote dùng chung của Sảnh
├── games/                               # Mỗi game 1 thư mục tự chủ (config + data + engine + db + assets)
│   ├── loan-bien/                       # Nhánh: game/loan-bien
│   │   ├── game.config.json             # Metadata để Hub tự nhận diện
│   │   ├── data/                        # 7 file JSON của riêng Loạn Biển (11 gói mở rộng)
│   │   ├── db/
│   │   │   └── seed.sql                 # Seed DB riêng của Loạn Biển (11 mở rộng)
│   │   ├── engine/                      # Rust crate `loan-bien` (thuộc workspace gốc)
│   │   │   ├── Cargo.toml
│   │   │   └── src/lib.rs
│   │   └── assets/                      # Logo & tài nguyên riêng của Loạn Biển
│   ├── bai-thu/game.config.json
│   ├── ma-soi/game.config.json
│   └── meo-no/game.config.json
├── backend-rust/                        # ĐANG NGỪNG: bản Rust thử nghiệm, đừng chạy cho người chơi
│   └── crates/
│       ├── hub-core/                    # GameConfig, LogEnvelope, trait dùng chung
│       └── hub-server/                  # Auth, Profile, Phòng chờ, WS, mount engine từ games/*
├── server/                              # Máy chủ game duy nhất (Node.js): luật, máy chơi, API, WebSocket
├── web-preview/                         # Giao diện Web (màn hình dọc Modern Retro-Clean)
├── app/                                 # Flutter client (Web / iOS / Android) theo cấu trúc core/ + hub/ + games/
├── studio/                              # Xưởng vẽ & script sinh pixel art
└── scripts/
    └── sync_shared_data.js              # Đồng bộ games/loan-bien/data -> app/assets/data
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
1. **Không sửa code của game khác** và không sửa bảng lõi trong `database/migrations/` trừ khi thay đổi toàn Sảnh.
2. Tạo nhánh `game/<ten-game>` từ `develop`.
3. Tạo thư mục `games/<ten-game>/` gồm `game.config.json`, `data/`, `db/seed.sql` (tự động được `database/migrate.js` phát hiện), và `app/lib/games/<ten_game>/` kế thừa `HubGameModule`. Luật và máy chơi viết ở `server/src/games/<ten-game>/`, theo `docs/MAY_CHOI.md`.
