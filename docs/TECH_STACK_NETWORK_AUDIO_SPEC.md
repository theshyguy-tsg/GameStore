# Kiến Trúc Tech Stack, Database, Network & Hệ Thống Âm Thanh/Mic — Sảnh Game **LOẠN BIỂN**

> Tài liệu kỹ thuật đầy đủ bổ sung sau khi phân tích **12 ảnh chụp mới** (Trang chủ Sảnh, Phòng chờ riêng/công khai, Menu phòng, Người chơi/Người xem, Chat Phòng/Thế giới, Bạn bè/Nhóm/Lời mời, Cài đặt Âm thanh & Thoại).

---

## 1. Đề xuất Ngôn ngữ & Tech Stack tối ưu nhất

| Tầng | Công nghệ đề xuất | Lý do chọn |
| :--- | :--- | :--- |
| **Giao diện (Web + iOS + Android)** | **Flutter (Dart)** | 1 codebase cho Web, App Store & Play Store; animation 60 FPS (Rive + Native); đã có sẵn khung `app/` |
| **Backend API + Game Server** | **Node.js + TypeScript** *(Fastify + WebSocket)* | Nhanh phát triển, tận dụng ngay engine `server/` hiện có, ecosystem mạnh cho JWT/OAuth/LiveKit/Redis *(khi >50k CCU có thể tách match worker sang Go)* |
| **Database bền vững** | **PostgreSQL** | Quan hệ chặt chẽ, `JSONB` mạnh cho `snapshot_state` & `match_logs`, dễ mở rộng đa game |
| **Cache & Real-time Pub/Sub** | **Redis** | Lưu presence online, room state nóng, hàng chờ Đấu xếp hạng, rate limit & sync nhiều server Node |
| **Voice Chat / Mic (Web + Mobile)** | **LiveKit (WebRTC SFU)** | Mã nguồn mở (self-host Docker hoặc LiveKit Cloud), SDK chính thức cho Flutter Web/iOS/Android, chịu tải 7–14 người/phòng cực mượt |
| **Logs & Monitoring** | **Pino / Structured JSONL → Loki + Grafana** | Ghi log trận đấu, lỗi audio/network, audit đăng nhập & replay |

---

## 2. Thiết kế Network (3 kênh giao tiếp tách biệt)

```mermaid
flowchart TB
  Client["Flutter Client (Web / Web Mobile / iOS / Android)"]
  API["HTTPS REST API (Auth, Profile, Friends, Groups, Rank, Replay)"]
  WS["WSS WebSocket (Lobby, Room, Game State, Timer 12s/45s, Chat, Spectators)"]
  LK["LiveKit SFU (WebRTC Audio: Mic, Noise Suppression, Gain Boost)"]
  PG[("PostgreSQL")]
  RD[("Redis")]

  Client --> API
  Client <--> WS
  Client <-->|"SRTP / Opus Audio"| LK
  API --> PG
  WS --> RD
  WS --> PG
  API -->|"Cấp token phòng thoại"| LK
```

### Quy ước mạng quan trọng
- **HTTPS REST:** Đăng nhập (Guest / Google / Apple / Email), refresh JWT, đổi avatar/khung/mũ, danh sách bạn bè/nhóm, bảng xếp hạng, Daily challenge, lịch sử trận đấu.
- **WSS (WebSocket):** Mỗi event game mang `seqNo` tăng dần; khi rớt mạng client gửi `lastSeqNo` để nhận bù hoặc tải `snapshot_state` ngay lập tức (không văng trận).
- **WebRTC Audio (LiveKit):**
  - Chạy qua **SFU** (mỗi máy chỉ upload **1 luồng mic duy nhất** lên server thay vì nối trực tiếp N-1 máy khác!).
  - Hỗ trợ **TURN server (coturn / LiveKit Cloud)** để **Web trên mạng 4G/5G di động** không bao giờ bị mất tiếng do NAT/firewall.

---

## 3. Thiết kế Hệ thống Âm Thanh & Mic (Cross-platform Web + Web Mobile + App)

> Mục tiêu: **Ổn định trên cả Web Desktop, Safari iOS, Chrome Android, iOS App & Android App**, đầy đủ **Lọc ồn, Chọn micro, Thử micro, Tăng âm lượng người chơi** như trong ảnh cài đặt.

> **Bản đang chạy (12/2026):** thoại nối thẳng giữa các máy bằng WebRTC, chưa dùng LiveKit. Xem `server/src/voice.js` và `web-preview/features/voice.js`. Khi một bàn cần hơn 16 người nghe thì chuyển sang LiveKit như thiết kế dưới đây.

### 3.1 Phân quyền Voice theo vai trò trong phòng
| Vai trò | `canPublish` (Nói) | `canSubscribe` (Nghe) | Ghi chú |
| :--- | :-: | :-: | :--- |
| **Người chơi trong phòng** | ✅ | ✅ | Có thể tự tắt/bật mic bất kỳ lúc nào |
| **Người xem (Spectator)** | ❌ | Theo toggle `Người xem nghe thoại` | Tối đa 30 người xem mặc định |
| **Người chơi đã chìm tàu** | Tùy cài đặt phòng | ✅ | Có thể bật chế độ chỉ nói sau trận hoặc giữ thoại vui |

### 3.2 Tính năng Âm thanh & Thoại bắt buộc (copy đầy đủ từ ảnh)
1. **Nhóm `ÂM THANH` (tách 4 bus riêng biệt):**
   - `Âm lượng tổng`: stepper `-  80%  +` (0%–100%).
   - Toggle **`Tiếng game`** (SFX đại bác, lật bài, rượu rum, nổ mìn).
   - Toggle **`UI`** (tiếng click nút, mở popup, thông báo mời).
   - Toggle **`Nhạc nền`** (nhạc đại dương / cảng biển nhẹ).
   - Toggle **`Rung`** (haptic feedback khi bị bắn, tới lượt, nổ mìn — mobile).
2. **Nhóm `THOẠI`:**
   - **Chọn `Micro`:** Dropdown danh sách thiết bị (`Mặc định`, tai nghe Bluetooth, mic rời...). *Chỉ gọi xin quyền & liệt kê sau khi bấm `Thử` hoặc vào thoại.*
   - **Chế độ `Lọc ồn`:** Dropdown **`Tắt` / `Nhẹ` / `Mạnh`**:
     - `Tắt`: chỉ giữ `echoCancellation: true`.
     - `Nhẹ`: bật WebRTC `echoCancellation + noiseSuppression + autoGainControl`.
     - `Mạnh`: bật **RNNoise (WASM trên Web / native library trên Mobile)** hoặc **LiveKit Enhanced Noise Cancellation** để lọc sạch tiếng quạt, bàn phím, gió, tiếng ồn xung quanh.
   - **`Thử micro` (Mic Test):** Nút `Thử` + **thanh đo âm lượng real-time (VU meter)** lấy từ `AnalyserNode` (Web) / audio level stream (Mobile).
   - **`Âm lượng thoại`:** Stepper **`-  100%  +`** (hỗ trợ **khuếch đại đến 150%–200%** qua Web Audio `GainNode` trên Web & volume gain trên Mobile) + có thể chỉnh riêng âm lượng từng người khi bấm vào avatar họ!
3. **Lưu ý sống còn cho Web trên Mobile (iOS Safari / Android Chrome):**
   - Bắt buộc **unlock `AudioContext` bằng thao tác chạm đầu tiên** của người dùng (nút Vào phòng / Bật mic).
   - Chạy hoàn toàn trên **HTTPS** (trình duyệt chặn `getUserMedia` trên HTTP thường).
   - Xử lý **khi đổi tab / khóa màn hình / có cuộc gọi tới**: tự khôi phục audio session và hiện badge báo *"Đang kết nối lại mic..."*.

---

## 4. Bổ sung Database cần thêm vào `database/schema.sql`

Ngoài các bảng đã có (`users`, `user_sessions`, `avatar_items`, `user_profiles`, `user_inventory`, `games`, `game_expansions`, `rooms`, `room_expansions`, `room_players`, `matches`, `match_players`, `match_logs`, `friendships`, `avatar_interactions`, `system_logs`), cần thêm:
- **`user_settings`**: lưu đồng bộ cài đặt âm thanh/thoại (`master_volume`, `sfx_enabled`, `ui_sound_enabled`, `bgm_enabled`, `haptics_enabled`, `noise_suppression_level`, `voice_volume`, `preferred_mic_id`).
- **`room_settings`**: `is_private`, `block_strangers` (`Chặn vãng lai`), `allow_spectators`, `spectators_hear_voice`, `rule_mode` (`full` | `basic`), `turn_timeout_sec` (`45`).
- **`room_spectators`**: danh sách người đang xem (`room_id`, `user_id`, `joined_at`, tối đa 30).
- **`chat_groups` & `chat_group_members` & `chat_messages`**: hỗ trợ tab **`Phòng` | `Kênh thế giới` | `Nhóm` (`+ Lập nhóm`)** + emoji.
- **`daily_challenges` & `user_streaks`**: hỗ trợ tab **`Daily`** và biểu tượng chuỗi lửa **🔥** cạnh tên bạn bè.
- **`leaderboard_ratings`**: hỗ trợ nút **`Đấu xếp hạng`** (ELO/rank theo từng game) và tab **`Xếp hạng`**.

---

## 5. Toàn bộ danh sách tính năng phụ sao chép từ 12 ảnh (TODO List)

### Sảnh chính (Hub Home)
- [ ] Header: Avatar + tên hiển thị + `@username`, icon **Chat**, **Bạn bè**, **Thông báo (badge đỏ)**.
- [ ] Nút lớn **`Đấu xếp hạng`** (ghép đối thủ cùng trình độ).
- [ ] Ô nhập **`Mã phòng`** (6 ký tự) + nút **`Vào`**.
- [ ] Dãy nút cộng đồng: `Discord` / `Messenger` / `Group` / `Fanpage`.
- [ ] Tab **`Phòng chờ` | `Đang diễn ra` | `Tất cả game`** với dòng phòng hiện: icon game, tên game + badge khiên, `@chủ_phòng`, số người (`3/7`), nút **`Vào`**.
- [ ] Bottom Nav 5 tab: **`Chơi` | `Daily` | `Hướng dẫn` | `Xếp hạng` | `Thêm`**.

### Phòng chờ (Private & Public Room)
- [ ] Header: `< Loạn Biển` | icon **Bạn bè** | icon **`...` (Menu phòng)**.
- [ ] Danh sách ghế `1/7` (hoặc `1/8` với *Cảng Bạc*), biểu tượng **chìa khóa vàng** cho chủ phòng, hiển thị `Lv. X`, ô trống nét đứt `Chỗ trống`, nút **`Mời`**.
- [ ] Đáy: **`MÃ [6 KÝ TỰ] 🔗`** kèm tooltip *"Gửi link mời bạn bè"*, nút **`Bắt đầu`** (chủ phòng) / **`Sẵn sàng`** (khách), góc phải có nút **Mic** + **Chat**.

### Menu Phòng (`...`) & Quản lý Người xem
- [ ] Sheet `PHÒNG [W8DMB5] 🔗` gồm: **`Mời`**, **`Người chơi`** (kèm icon mắt `👁 0`), **`Hướng dẫn`**, **`Cài đặt`**, **`Rời phòng`** (màu đỏ).
- [ ] Sheet `NGƯỜI CHƠI`: trạng thái phòng (*Mới mở* / *Đang chơi*), 2 tab **`Người chơi`** | **`Người xem (0/30)`**, 2 checkbox **`Cho phép người xem`** & **`Người xem nghe thoại`**.

### Bạn bè, Nhóm & Lời mời
- [ ] Tab **`Bạn bè`**: ô tìm bạn bè, trạng thái **`Đang chơi Loạn Biển`** + nút **`Xem`** (vào làm spectator!), **🔥 streak**, nút **`Mời`** vào phòng.
- [ ] Tab **`Nhóm`**: danh sách nhóm chat + nút **`+ Lập nhóm`**.
- [ ] Tab **`Lời mời`**: ô **`Nhập tên người dùng`** + nút **`Gửi lời mời`** kết bạn + danh sách lời mời đang chờ.

### Chat trong phòng
- [ ] Sheet Chat gồm 2 tab: **`Phòng` | `Kênh thế giới`**, ô **`Nhắn cho phòng...`** + nút **emoji/emote**.

### Cài đặt phòng, Âm thanh & Thoại
- [ ] Toggle **`Phòng riêng tư`**, **`Chặn vãng lai`**.
- [ ] Dropdown **`Luật chơi`** (`Đầy đủ` / `Cơ bản`), **`Thời gian mỗi lượt`** (`30 / 45 / 60 giây`).
- [ ] Âm thanh: **`Âm lượng tổng`** (`- 80% +`), toggle **`Tiếng game`**, **`UI`**, **`Nhạc nền`**, **`Rung`**.
- [ ] Thoại: dropdown **`Micro`**, dropdown **`Lọc ồn`** (`Tắt / Nhẹ / Mạnh`), **`Thử micro`** kèm thanh đo & nút **`Thử`**, **`Âm lượng thoại`** (`- 100% +` hỗ trợ boost).
