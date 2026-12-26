# Kiến Trúc Quy Mô Chuẩn — Multi-Game Hub & Loạn Biển

> Tài liệu quy hoạch lại quy mô codebase giúp **code nhanh hơn, không xung đột nhánh, dễ thêm 9+ game và 9 bản mở rộng**, và không bị phình file đơn lẻ.

---

## 1. Bốn nút thắt đã xử lý & đang xử lý

| Vấn đề trước đây | Giải pháp kiến trúc | Trạng thái |
| :--- | :--- | :---: |
| `loan-bien` rải ở 6 thư mục khác nhau | Gom toàn bộ vào `games/loan-bien/` (`engine/`, `data/`, `db/`, `assets/`, `game.config.json`) | ✅ Xong |
| `database/schema.sql` xung đột với `server/src/db/schema.sql` | Tách thành 5 domain migration (`database/migrations/001..005`), seed Hub (`database/seeds/`), seed riêng từng game (`games/<slug>/db/seed.sql`) | ✅ Xong |
| `hub-server/src/main.rs` dài 798 dòng & hard-code `loan_bien` | Tạo trait `GamePlugin` + `GameInstance` + `GameEvent` trong `hub-core`; tách `hub-server` thành `state`, `routes/{auth,hub,social}`, `ws`, `main` (~57 dòng) | ✅ Xong |
| `loan-bien/src/lib.rs` dài 939 dòng (trộn RNG, catalog, rules, abilities, bot) | Xé tách thành `rng`, `catalog`, `state`, `rules/{mod,abilities,actions}`, `expansions/`, `bot`, `lib` | ✅ Xong |
| `web-preview/app.js` (3.517 dòng) & `styles.css` (2.411 dòng) nguyên khối | Tách theo native ES Modules (`<script type="module">`) không cần bundler nặng | 🔜 Bước kế tiếp |
| Song song 2 backend (`backend-rust/` và `server/` Node.js) | Chốt **Node.js** (`server/`) là backend duy nhất. Bản Rust ngừng, giữ lại để tham khảo | ✅ Chốt 26/12/2026 |

---

## 2. Cấu trúc chuẩn của một Game Module (`games/<slug>/`)

Mọi game mới (*Ma Sói*, *Mèo Nổ*, *Bài Thú*, *Cờ Tỷ Phú*, ...) chỉ cần sao chép đúng khung này — **không chạm vào code của Sảnh hay game khác**:

```text
games/<slug>/
├── game.config.json         # Metadata để Sảnh tự nhận diện (tên, số người, màu nhấn, tính năng)
├── data/                    # Dữ liệu JSON tĩnh của riêng game (nguồn chuẩn duy nhất)
├── db/
│   ├── migrations/          # (Tùy chọn) Bảng PostgreSQL đặc thù của game
│   └── seed.sql             # Seed dữ liệu đặc thù (tự động nạp bởi `database/migrate.js`)
├── assets/                  # Sprite, thẻ bài, nhân vật, hiệu ứng riêng của game
├── engine/                  # Rust crate triển khai `hub_core::GamePlugin` + `GameInstance`
│   ├── Cargo.toml           # Đăng ký vào `Cargo.toml` workspace ở gốc
│   └── src/
│       ├── lib.rs           # Entrypoint + impl GamePlugin & GameInstance + unit test
│       ├── catalog.rs       # Load JSON trong `../data`
│       ├── state.rs         # Struct trạng thái + `public_state(viewer_id)` ẩn thông tin mật
│       ├── rules/           # Chia rõ `mod.rs`, `actions.rs`, `abilities.rs`
│       ├── expansions/      # Mỗi bản mở rộng 1 file riêng (vd: `dodge_city.rs`, `gold_rush.rs`)
│       └── bot.rs           # Bot AI
└── web/                     # (Bước kế tiếp) UI bàn chơi Web riêng của game
```

### Quy chuẩn kích thước file (để code & AI review tối ưu)
- **Mỗi file code lý tưởng: 100 – 300 dòng** (tối đa ~450 dòng; vượt ngưỡng thì tách module).
- **Không hard-code ID nhân vật/bài rải rác:** Gom toàn bộ hook kỹ năng vào `rules/abilities.rs` (hoặc trait/table dispatch).
- **Mọi hành động sinh `GameEvent` chuẩn:** Client chỉ cần lắng nghe danh sách `events[]` trong bản tin WS (`turn_start`, `attack_fired`,`attack_evaded`, `damage_taken`, `heal_rum`, `player_sunk`, `event_flipped`, `match_finished`) để chạy animation & âm thanh đồng bộ giữa Web và Flutter.

---

## 3. Kế hoạch tách Frontend (`web-preview/` — 3.517 dòng JS & 2.411 dòng CSS)

Không cần thêm toolchain nặng — dùng **native ES Modules** trực tiếp trên trình duyệt:

```text
web-preview/
├── index.html               # <script type="module" src="/js/main.js"></script>
├── css/
│   ├── tokens.css           # Biến màu, font, spacing dùng chung toàn Sảnh
│   ├── layout.css           # Header, sidebar, 5 tab, modal, responsive dọc/ngang
│   ├── hub.css              # Sảnh chính, phòng chờ, bạn bè, chat, hồ sơ, BXH
│   └── table-loan-bien.css  # Giao diện bàn chơi Loạn Biển (sau chuyển về games/loan-bien/web/)
└── js/
    ├── main.js              # Khởi tạo app & điều hướng màn hình
    ├── core/
    │   ├── api.js           # Fetch wrapper + Bearer token
    │   ├── ws.js            # WebSocket reconnect & event bus
    │   ├── store.js         # State tập trung (user, room, game, settings)
    │   └── audio.js         # SFX, BGM, voice chat, mic test
    ├── hub/
    │   ├── auth.js          # Guest / Google / OTP login
    │   ├── lobby.js         # Chọn game, danh sách phòng, chơi nhanh
    │   ├── room.js          # Phòng chờ, thêm bot, bật/tắt mở rộng
    │   ├── social.js        # Bạn bè, chat thế giới/phòng, daily, BXH
    │   └── profile.js       # Hồ sơ, avatar, khung, mũ, cài đặt
    └── games/
        └── loan-bien/       # Tách riêng UI bàn chơi, lá bài, popup vai, hướng dẫn, animation
```

---

## 4. Lộ trình tối ưu Backend & Database

1. **Hoàn thiện `HubStore` thành Trait `HubRepository` trong `hub-server`:**
   - Giữ `JsonRepository` cho chạy local không cần cài DB.
   - Bổ sung `PostgresRepository` (dùng `sqlx` nối thẳng với 5 migration trong `database/migrations/`).
   - Đổi giữa local và production chỉ bằng 1 biến môi trường `DATABASE_URL`.
2. **Backend duy nhất là Node.js (`server/`), chốt 26/12/2026:**
   - Mọi luật và máy chơi chỉ viết ở `server/src/`. Không sửa luật trong `backend-rust/` hay `games/*/engine/`.
   - Muốn đổi ngôn ngữ thì đợi luật đứng yên, cho hai bản chạy cùng một ván và so từng bước trước khi thay.
