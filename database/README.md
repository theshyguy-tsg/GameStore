# Database Architecture — Multi-Game Hub

Toàn bộ lược đồ cơ sở dữ liệu (PostgreSQL 15+ / Neon / Supabase) được quản lý tập trung theo **domain migration** và tách riêng dữ liệu của từng game.

## Cấu trúc thư mục

```text
database/
├── migrations/                       # Lược đồ lõi của Sảnh (chạy tuần tự, idempotent)
│   ├── 001_extensions_and_auth.sql   # pgcrypto, schema_migrations, users, user_sessions, email_otps
│   ├── 002_profiles_and_cosmetics.sql# avatar_items, user_profiles, user_inventory, user_settings
│   ├── 003_hub_games_and_rooms.sql   # games, game_expansions, rooms, room_*, room_spectators
│   ├── 004_matches_and_logs.sql      # matches, match_players, match_logs, leaderboard_ratings, system_logs
│   ├── 005_social_and_engagement.sql # friendships, chat_groups, chat_messages, avatar_interactions, daily_*
│   └── 006_rust_settings_compatibility.sql # đồng bộ user_settings với Rust Hub API
├── seeds/                            # Dữ liệu khởi tạo chung của Sảnh
│   ├── 001_hub_games.sql             # Danh mục 9 game trong Sảnh
│   └── 002_hub_avatars.sql           # Avatar, mũ, khung, emote mặc định
└── migrate.js                        # Trình kiểm tra & chạy migration + tự quét games/*/db/

games/<slug>/db/                      # Schema & seed RIÊNG của từng game (nếu cần)
├── migrations/                       # (Tùy chọn) Bảng đặc thù của riêng game đó
└── seed.sql                          # Seed đặc thù (vd: games/loan-bien/db/seed.sql chứa 11 bản mở rộng)
```

## Cách sử dụng

```powershell
# 1. Kiểm tra lược đồ (dry-run, không cần DATABASE_URL)
node database/migrate.js

# 2. Chạy migration lên PostgreSQL / Neon / Supabase
$env:DATABASE_URL="postgres://..."
node database/migrate.js --apply --seed
```

## Quy tắc khi thêm game mới
1. **Không sửa** các bảng lõi trong `database/migrations/` nếu không ảnh hưởng toàn Sảnh.
2. Thêm game vào `database/seeds/001_hub_games.sql`.
3. Mọi dữ liệu mở rộng hoặc bảng riêng của game đặt trong `games/<slug>/db/seed.sql` hoặc `games/<slug>/db/migrations/` — `migrate.js` sẽ tự động phát hiện và chạy đúng thứ tự.
