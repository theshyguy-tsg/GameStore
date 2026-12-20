# PROJECT MASTER PLAN — Sảnh Game & **LOẠN BIỂN** (Tài liệu đặc tả chi tiết)

> **Single Source of Truth (Nguồn chuẩn duy nhất)** cho toàn bộ đội ngũ phát triển.
> Mọi thay đổi về thiết kế UI/UX, luật chơi, mở rộng, Backend, Database, Logs, Animation và phân chia công việc đều phải cập nhật tại tài liệu này.
> *Phiên bản: 2.0 · Cập nhật: 2026-12-20*

---

## 1. Bối cảnh, Tầm nhìn & Định vị thương hiệu

### 1.1 Mục tiêu dự án
- Xây dựng **1 nền tảng Sảnh Game đa trò chơi (Multi-Game Hub)** chạy chung 1 codebase client cho **Web, iOS (App Store) và Android (Google Play)**.
- **Loạn Biển** là trò chơi đầu tiên (flagship) được hoàn thiện đầy đủ từ **bản gốc → 9 bản mở rộng + Promo → hoạt ảnh & âm thanh**.
- Các trò chơi tiếp theo (*Bài Thú*, *Mèo Nổ*, *Ma Sói*, ...) sẽ do các thành viên khác phát triển **độc lập theo module** và gắn vào Sảnh thông qua **`HubGameModule`**.

### 1.2 Quyết định thương hiệu & Bản quyền (IP-Safe)
- **Tên cũ trong prototype:** `BANG!` → `Dust & Lead` (Viễn Tây).
- **Tên chính thức đã chốt:** **`Loạn Biển`** *(chủ đề: **Hải Quân vs Hải Tặc**)*.
- **Lý do chọn `Loạn Biển`:**
  - An toàn bản quyền 100% khi phát hành thương mại trên App Store / Google Play (tách hoàn toàn khỏi bối cảnh Viễn Tây, tên nhân vật, tên lá bài và art gốc).
  - Ngắn gọn (2 âm tiết tiếng Việt), dễ nhớ, gợi rõ tinh thần hỗn chiến & phản loạn.
  - Phù hợp mở rộng ngoại trang avatar (mũ đô đốc, mũ ba sừng, bịt mắt, vẹt, khung bánh lái vàng, hiệu ứng đại bác, cụng ly rum).
  - *(Ghi chú: Đã cân nhắc `AVARICE` & `BOOTY` — loại `BOOTY` vì rủi ro nghĩa lóng tiếng Anh trên Store/Ads; chọn tên Việt `Loạn Biển` cho gần gũi và dễ nhận diện.)*

### 1.3 Phân công đội ngũ
| Vai trò | Phạm vi phụ trách | Đầu ra chính |
| :--- | :--- | :--- |
| **Core / Lead Dev** | Sảnh chính dùng chung, Auth/Phân quyền, Avatar/Shop/Emote, Phòng chờ, Backend/DB/Logs, Game **Loạn Biển** | `app/lib/core/`, `app/lib/hub/`, `app/lib/games/loan_bien/`, `server/`, `database/`, `shared/data/` |
| **Game Dev phụ** | Các game sau (*Bài Thú*, *Mèo Nổ*, ...) | Tạo thư mục riêng `app/lib/games/<ten_game>/` kế thừa `HubGameModule`, không sửa lõi Sảnh |
| **Artist / UI** | Sprite Pixel (`32×32`–`64×64`), avatar ghép lớp, icon lá bài | PNG không làm mờ (`FilterQuality.none`), đúng lưới chẵn & bảng màu `HubDesignTokens` |

---

## 2. Quy chuẩn Giao diện & Nghệ thuật (`Modern Retro-Clean`)

*Đã chốt từ **15 ảnh chụp thực tế của Loạn Triều** (`dautri.com`) và nhu cầu đồng bộ với các dev khác đang làm Pixel Art.*

### 2.1 Nguyên tắc cốt lõi
1. **Màn hình dọc (Portrait-first):** Ưu tiên thao tác 1 tay / 2 ngón cái trên điện thoại iOS & Android; trên Web hiển thị căn giữa khung dọc rộng rãi hoặc mở rộng sidebar phòng mở hai bên.
2. **Lai giữa Pixel sắc nét & UI sạch thoáng:**
   - **Pixel Art (`FilterQuality.none`):** Dùng cho **chân dung avatar, thuyền trưởng, icon giữa lá bài, icon nhỏ trang bị cạnh ghế, sơ đồ hướng dẫn**.
   - **UI & Typography hiện đại:** Font chữ tiếng Việt rõ dấu (`Inter` / `Be Vietnam Pro` hoặc font sans-serif sắc nét) — **tuyệt đối không dùng font pixel vỡ dấu** cho mô tả lá bài và luật chơi.
3. **Thống nhất toàn Sảnh:**
   - Mọi game con dùng chung `HubDesignTokens`, `Header`, `RoomLobby`, `EmoteBar`, `Chat`, `MatchLogs`.
   - Mỗi game con chỉ được đổi **`accentColor`**, **nền bàn chơi**, **bộ lá bài / bàn riêng**.

### 2.2 Bảng màu chuẩn (`HubDesignTokens` & `LoanBienTheme`)
| Token | Hex | Mục đích sử dụng |
| :--- | :--- | :--- |
| `bgDeep` / `oceanTableDark` | `#081420` / `#0E1726` | Nền sâu nhất của app & viền ngoài bàn chơi |
| `oceanTable` | `#0E2236` → `#153252` | Gradient radial mặt bàn đại dương |
| `surfaceCard` / `cardSurface` | `#182438` / `#131922` | Nền panel sảnh & mặt trước lá bài dọc |
| `brass` / `cardBorder` | `#E6B84F` / `#D8A948` | Viền lá bài, nút chính, máu khiên vàng, nhãn Đô Đốc |
| `parchment` | `#F5E6C4` | Nền thẻ Hướng dẫn giấy kem & chữ chính sáng |
| `parchmentInk` | `#2B1E12` | Chữ tối trên nền giấy kem |
| `tagAction` (**LỆNH**) | `#D64545` | Ruy-băng đỏ — bài hành động dùng ngay |
| `tagWeapon` (**PHÁO**) | `#3A82D6` | Ruy-băng xanh dương — vũ khí tăng tầm hải lý |
| `tagEquip` (**VẬT**) | `#D89E2A` | Ruy-băng vàng — trang bị giữ trước mặt |
| `tagTrap` (**BẪY**) | `#8C52C7` | Ruy-băng tím — bài gài hại đối thủ/bản thân |
| `tagGreen` (**CẢNG BẠC**) | `#3E9C67` | Ruy-băng xanh lá — bài kích hoạt lượt sau |
| `tagHazard` (**NẠP PHÁO**) | `#E06D2F` | Ruy-băng cam — bài tích lũy token Thuốc Súng |

### 2.3 Đặc tả chi tiết từng màn hình
1. **Splash & Đăng nhập nhanh** *(Pha 1 - chưa code)*
   - Logo **Loạn Biển**, nút **Chơi ngay (Khách)** không ép đăng ký + nút **Đăng nhập / Đăng ký** (Google, Apple, Email) để lưu avatar, bạn bè, vàng, xếp hạng.
2. **Sảnh chính (`LobbyScreen` - cần nâng cấp từ bản tạm sang `Modern Retro-Clean`)**
   - Header: Avatar khung bánh lái, cấp độ, vàng/ngọc, thông báo, cài đặt.
   - 3 luồng ghép trận học từ `dautri.com`:
     - **Chơi nhanh:** Tự ghép bàn công khai hoặc lấp Bot AI.
     - **Phòng riêng:** Tạo mã **6 ký tự** + copy link mời.
     - **Phòng công khai:** Danh sách bàn đang mở (game, số người `3/7`, mở rộng đang bật).
   - Lưới chọn game từ `hubGameRegistry`: **Loạn Biển** (mở), **Bài Thú** (sắp ra mắt), **Mèo Nổ** (sắp ra mắt).
   - Thanh điều hướng 5 tab: `Sảnh` | `Phòng` | `Avatar & Shop` | `Bạn Bè` | `Hồ Sơ`.
3. **Phòng chờ (`Waiting Room`)**
   - Vòng ghế avatar pixel + nút tương tác/emote (*Cụng ly rum, Bắn pháo hiệu, Vẫy tay*).
   - Chủ phòng có quyền: **Thêm Bot AI**, **bật/tắt gói mở rộng**, chọn **luật Đầy đủ / Cơ bản**, **Bắt đầu**.
   - Tích hợp **Chat chữ & Chat thoại (Voice)** ở góc dưới phải.
4. **Bàn chơi màn hình dọc (`LoanBienTableScreen` — ĐÃ DỰNG KHUNG)**
   - **AppBar:** `< Loạn Biển • V{round}`, nút **Hướng dẫn** (`Icons.menu_book_outlined`), nút **Xem vai** (`Icons.badge_outlined`).
   - **Banner hành động đỉnh bàn:** Pill tối hiển thị log mới nhất (vd: *"Mọi người đang xem vai"*, *"Hải Tặc 3 Khai Hỏa! vào Đô Đốc"*).
   - **Tâm bàn:** Chồng bài rút (hiển thị **số lá còn lại**) + ô bỏ bài viền đứt.
   - **Vòng ghế oval (3–8 tàu, người chơi hiện tại luôn ở đáy):**
     - Hàng chỉ số trên avatar: `▯{handCount}` (số lá trên tay) · `⌖{range}` (tầm pháo hải lý) · icon trang bị nhỏ cạnh bên.
     - Ô avatar vuông `48×48` viền sáng vàng khi tới lượt, viền đỏ khi là mục tiêu hợp lệ.
     - Nhãn vai/nhân vật (`Đô Đốc` nền vàng đồng lộ mặt; người khác hiện tên thuyền trưởng).
     - Tên người chơi + **hàng khiên máu vàng**.
   - **Đáy màn hình:**
     - Chip **Vai bí mật + máu** (chạm để mở lại popup 2 thẻ).
     - Nút **Hết lượt** (chỉ hiện khi tới lượt mình).
     - Dải cảnh báo + **đếm ngược 12 giây** khi đang bị *Khai Hỏa!*.
     - Hàng lá bài dọc (`LbCardWidget`: rộng `88` × cao `122`, **số + chất góc trái**, **ruy-băng tam giác góc phải**, icon giữa, tên Việt dưới).
     - Thanh dưới cùng: sự kiện thời tiết hiện tại + nút **Mic/Voice** & **Chat**.
5. **Popup mở màn 2 thẻ song song (`LbRoleRevealDialog` — ĐÃ DỰNG)**
   - Trái: Thẻ **Vai bí mật** (màu theo phe) + chân dung + mục tiêu thắng.
   - Phải: Thẻ **Thuyền trưởng** + chân dung + máu khiên + badge `Kỹ năng` + mô tả ngắn.
   - Chạm bất kỳ đâu để đóng.
6. **Bottom Sheet Hướng dẫn (`LbGuideSheet` — ĐÃ DỰNG)**
   - Header giới thiệu *Loạn Biển* (3–8 người, bộ gốc + 9 mở rộng).
   - 7 bước đánh số đỏ trên thẻ giấy kem (`#F5E6C4`):
     1. Ba phe, vai giấu kín
     2. Máu tàu là sinh mạng
     3. Lượt của bạn (Rút 2 → Đánh bài → Bỏ lá thừa → Hết lượt)
     4. Khai Hỏa! & Bẻ Lái! (**12 giây** phản hồi)
     5. Tầm pháo (hải lý — ghế gần nhất, bỏ qua tàu chìm)
     6. Lật kiểm tra (Xin quẻ biển: ♥ Cơ / ♠ Bích 2–9 / ♦ Rô)
     7. Chìm tàu, thưởng phạt & Đơn đấu cuối
   - Bảng phân loại 4 nhóm bài: **LỆNH** · **PHÁO** · **VẬT** · **BẪY**.

---

## 3. Luật chơi chuẩn & Chi tiết cơ chế **Loạn Biển (Bộ gốc)**

### 3.1 Phân bổ vai trò theo số người chơi (`shared/data/roles.json`)
| Số người | Đô Đốc (`marshal`) | Sĩ Quan (`deputy`) | Hải Tặc (`bandit`) | Đánh Thuê (`drifter`) |
| :-: | :-: | :-: | :-: | :-: |
| 3 | 1 | 0 | 1 | 1 |
| 4 | 1 | 0 | 2 | 1 |
| 5 | 1 | 1 | 2 | 1 |
| 6 | 1 | 1 | 3 | 1 |
| 7 | 1 | 2 | 3 | 1 |
| 8 *(Cảng Bạc)* | 1 | 2 | 3 | 2 |

### 3.2 Quy tắc xử lý edge-case (rất quan trọng khi code thực tế)
- **Hết giờ (12 giây phản hồi / timeout lượt):**
  - Đang bị *Khai Hỏa!* → server **tự đánh `Bẻ Lái!`** nếu có trên tay; nếu không thì tự mất 1 máu.
  - Hết giờ lượt → tự kết thúc lượt và tự bỏ lá thừa về bằng số máu còn lại.
- **Rời bàn giữa trận (Disconnect / Quit):**
  - Nếu rớt mạng: cho phép **reconnect** đọc lại `matches.snapshot_state`.
  - Nếu chủ động rời bàn: chuyển sang Bot AI hoặc đánh chìm tàu (không phát thưởng bừa).
- **Chìm tàu & Thưởng/Phạt:**
  - Bất kỳ ai đánh chìm **Hải Tặc** → thưởng rút **3 lá**.
  - **Đô Đốc** bắn nhầm **Sĩ Quan** → bỏ **toàn bộ bài trên tay và trước mặt**.
  - Sắp về `0` máu: nếu còn **> 2 tàu sống** và trên tay có **Rượu Rum**, tự/cho phép dùng để cứu (`còn 2 tàu` thì Rượu Rum vô tác dụng!).
- **Đơn đấu cuối (tham khảo nâng cấp từ *Loạn Triều*):**
  - Tùy chọn chế độ: khi chỉ còn **Đô Đốc** và **1 tàu cuối** (thường là Lính Đánh Thuê), hồi đầy máu & rút thêm 2 lá để đấu tay đôi kịch tính.
- **3 kỹ năng riêng cho Đô Đốc (chọn ngẫu nhiên đầu trận ở luật Đầy đủ — TODO server):**
  1. **Hộ Giá (Tàu Hộ Tống):** Khi bị *Khai Hỏa!*, chỉ định 1 tàu khác đỡ *Bẻ Lái!* thay; nếu họ từ chối thì Đô Đốc tự đỡ.
  2. **Quân Lệnh Tiếp Tế:** Khi chưa đầy máu, đầu lượt rút 3 lá, giữ 2, bỏ 1.
  3. **Ống Nhòm Hoàng Gia:** Mỗi ván 1 lần, soi 2 tàu bất kỳ để biết họ có **cùng phe** hay không.

### 3.3 Phân bổ 80 lá bộ gốc (`shared/data/cards.json`)
- **LỆNH (Action):** `25` Khai Hỏa!, `12` Bẻ Lái!, `6` Rượu Rum, `4` Phá Hoại, `4` Móc Câu Cướp, `3` Đơn Đấu Mạn Tàu, `2` Chợ Nổi, `2` Quái Vật Biển!, `2` Thuyền Tiếp Tế, `1` Loạt Pháo Mạn, `1` Cảng Nghỉ, `1` Đoàn Thuyền Hoàng Gia.
- **PHÁO (Weapon):** `3` Pháo Đôi (tầm 2), `2` Pháo Xoay Liên Thanh (tầm 1, bắn vô hạn), `1` Đại Bác 12-Pounder (tầm 3), `1` Pháo Mũi Tàu (tầm 4), `1` Cối Đại Dương (tầm 5).
- **VẬT (Equipment):** `2` Vỏ Tàu Bọc Thép, `1` Kính Viễn Vọng (-1 hải lý công), `1` Buồm Xuôi Gió (+1 hải lý thủ).
- **BẪY (Delay):** `3` Hầm Giam, `1` Mìn Biển.

---

## 4. Ma trận 11 gói nội dung (Bộ gốc + 9 Mở rộng + Promo)

| # | ID | Tên **Loạn Biển** | Số lượng chính | Trạng thái Data | Trạng thái Logic Server |
| :-: | :--- | :--- | :--- | :-: | :--- |
| 0 | `base` | Loạn Biển (Bộ gốc) | 4 vai, 16 thuyền trưởng, 80 lá | ✅ Xong | ✅ Đã chạy cơ bản (cần thêm timer 12s + 3 skill Đô Đốc + full skill 16 nhân vật) |
| 1 | `high_noon` | Thời Tiết Biển | 13 lá sự kiện vòng | ✅ Xong | 🟡 Mới lật sự kiện & log, chưa áp hiệu ứng từng lá |
| 2 | `dodge_city` | Cảng Bạc | 15 thuyền trưởng, 40 lá (có viền xanh lá), 8 tàu | ✅ Xong | 🟡 Đã hỗ trợ 8 người & lá cơ bản, chưa kích hoạt luật trễ xanh lá |
| 3 | `a_fistful_of_cards` | Sương Mù Định Mệnh | 15 lá sự kiện vòng | ✅ Xong | 🟡 Mới lật sự kiện & log |
| 4 | `wild_west_show` | Hội Chợ Cảng Đen | 10 sự kiện, 8 thuyền trưởng | ✅ Xong | 🟡 Mới lật sự kiện & log |
| 5 | `gold_rush` | Đảo Kho Báu | 24 trang bị vàng, 8 thuyền trưởng, Tàu Ma | ✅ Xong | ⏳ Cần thêm shop vàng & luật mua trang bị |
| 6 | `valley_of_shadows` | Vực Sâu Đen | 16 lá phục kích/sinh tồn, 8 thuyền trưởng | ✅ Xong | ⏳ Cần kịch bản hóa từng lá đặc biệt |
| 7 | `armed_and_dangerous` | Nạp Pháo Sẵn Sàng | 13 lá cam, 15 lá nâu, 32 token Thuốc Súng, 8 thuyền trưởng | ✅ Xong | ⏳ Cần quản lý token `loads` & kích hoạt chiêu |
| 8 | `great_train_robbery` | Cướp Đoàn Thuyền Bạc | Soái hạm, 16 tàu hàng, 13 quân cảng, 16 lá, 8 thuyền trưởng | ✅ Xong | 🟡 Đã chọn cảng & tàu hàng đầu ván, chưa có action di chuyển/cướp |
| 9 | `legends` | Huyền Thoại Đại Dương | 16 Huyền thoại, 16 Chiến Công, 35 Danh Vọng | ✅ Xong | ⏳ Cần tracker `feats` & nâng cấp kỹ năng |
| 10 | `promo` | Thuyền Trưởng Đặc Biệt | 5 thuyền trưởng sưu tập | ✅ Xong | ⏳ Cần kịch bản hóa kỹ năng riêng |

---

## 5. Backend, Database & Hệ thống Logs / Animation

### 5.1 Database PostgreSQL (`database/schema.sql` & `seed.sql`)
- **Auth & Quyền:** `users` (`local | google | apple | guest`; role `player | moderator | admin`), `user_sessions` (refresh token).
- **Avatar & Tương tác:** `avatar_items` (`base_avatar | frame | hat | outfit | emote | badge`), `user_profiles`, `user_inventory`, `friendships`, `avatar_interactions`.
- **Multi-Game Hub:** `games` (`loan_bien`, `bai_thu`, `meo_no`), `game_expansions`.
- **Phòng & Trận đấu:** `rooms`, `room_expansions`, `room_players`, `matches` (có `snapshot_state` JSONB để reconnect), `match_players`.
- **Logs & Replay:**
  - `match_logs` (`match_id, seq_no, round_no, actor_seat, target_seat, event_type, payload`).
  - `system_logs` (`level, service, user_id, action, metadata`).

### 5.2 Chuẩn Event Log kích hoạt Animation trên Client
Mỗi hành động trên server nên phát theo envelope thống nhất:
```json
{ "roomCode": "AB12CD", "seqNo": 42, "roundNo": 3, "eventType": "attack_fired", "actorSeat": 2, "targetSeat": 0, "payload": { "cardId": "quickdraw", "timeoutMs": 12000 } }
```

| `eventType` | Hoạt ảnh Flutter / Rive tương ứng |
| :--- | :--- |
| `turn_start` | Viền vàng sáng quanh ghế đang đến lượt + âm chuông tàu |
| `draw_cards` | Lá bài bay từ tâm bàn về tay (lật 3D nếu là tay mình) |
| `attack_fired` | Tia đạn pháo cong + khói + **vòng đếm ngược 12s** quanh mục tiêu |
| `attack_evaded` | Lá *Bẻ Lái!* trượt ngang + sóng bắn + nhãn **"HỤT!"** |
| `damage_taken` | **Hit-stop 80ms + rung bàn (screen shake)** + mảnh gỗ văng + mất 1 khiên vàng |
| `heal_rum` | Hiệu ứng bọt vàng/xanh hồi 1 khiên máu |
| `trap_exploded` | Nổ *Mìn Biển* 3 sát thương + chớp sáng + rung mạnh |
| `player_sunk` | Đóng dấu chìm tàu + lật vai trò bí mật |
| `event_flipped` | Lá thời tiết lật ở đỉnh bàn + đổi sắc độ nhẹ mặt biển |
| `match_finished` | Mưa đồng vàng + bảng vinh danh phe thắng & thưởng XP |

---

## 6. Sơ đồ file hiện tại trong repository (`c:\Users\congk\bang`)

```text
bang/
├── PROJECT_MASTER_PLAN.md              # [TÀI LIỆU GỐC NÀY]
├── README.md                           # Hướng dẫn chạy server & Flutter
├── BANG_RESOURCES.md                   # Tổng hợp nguồn gốc tham khảo
├── .gitignore
├── docs/
│   ├── BACKEND_AND_DATABASE.md         # Kiến trúc DB & cách push GitHub
│   ├── DESIGN_SYSTEM_AND_MODULE_SPEC.md# Quy chuẩn Modern Retro-Clean & HubGameModule
│   ├── LOAN_BIEN_LOBBY_BLUEPRINT.md    # Đúc kết UX từ dautri.com & Loạn Triều
│   └── mockups/                        # 4 ảnh concept v1 & v2
├── database/
│   ├── schema.sql                      # Schema PostgreSQL đầy đủ
│   └── seed.sql                        # Seed Loạn Biển, Bài Thú, Mèo Nổ, 11 mở rộng, avatar
├── shared/data/                        # Dữ liệu JSON Loạn Biển (100% Hải quân vs Hải tặc)
│   ├── expansions.json                 # 11 gói
│   ├── roles.json                      # 4 vai trò (3–8 tàu)
│   ├── characters.json                 # 76 thuyền trưởng
│   ├── cards.json                      # 63 định nghĩa lá bài
│   ├── events.json                     # 38 sự kiện biển
│   ├── train.json                      # Soái hạm, 16 tàu hàng, 13 quân cảng
│   └── legends.json                    # 16 Huyền thoại, 16 Chiến công
├── server/                             # Node.js thuần (HTTP + WebSocket, 0 dependency)
│   ├── package.json
│   └── src/
│       ├── index.js                    # /health, /api/catalog, /api/logs, WS /ws
│       ├── dataLoader.js
│       ├── wsServer.js
│       ├── logger.js                   # Structured JSONL logger (server/logs/events.jsonl)
│       ├── roomManager.js
│       ├── gameEngine.js               # Đã đổi log sang Loạn Biển
│       ├── botAI.js
│       └── selfTest.js                 # Pass 6 Bot AI bật đủ 11 gói (165 bước / vòng 21)
└── app/                                # Flutter client (Web / iOS / Android)
    ├── pubspec.yaml
    └── lib/
        ├── main.dart                   # Đã nối LoanBienTableScreen
        ├── core/
        │   ├── hub_design_tokens.dart  # Token màu/lưới pixel chung toàn Sảnh
        │   └── game_module.dart        # abstract class HubGameModule
        ├── hub/
        │   └── hub_game_registry.dart  # Đăng ký Loạn Biển, Bài Thú, Mèo Nổ
        ├── games/loan_bien/
        │   ├── loan_bien_theme.dart
        │   ├── loan_bien_module.dart
        │   ├── loan_bien_table_screen.dart
        │   └── widgets/
        │       ├── lb_card_widget.dart
        │       ├── lb_role_reveal_dialog.dart
        │       └── lb_guide_sheet.dart
        ├── models/game_models.dart
        ├── services/game_socket_service.dart
        ├── screens/lobby_screen.dart   # (Bản tạm cũ — cần làm lại theo Sảnh Modern Retro-Clean)
        ├── screens/table_screen.dart   # (Bản cũ — đã thay bằng loan_bien_table_screen.dart)
        ├── theme/west_theme.dart       # (Bản cũ — sẽ dọn khi nâng cấp Lobby)
        └── widgets/playing_card_widget.dart
```

---

## 7. Trạng thái môi trường & Hạn chế hiện tại
- **Node.js:** `v24.19.0` ✅ — Server chạy và kiểm thử trực tiếp được ngay.
- **Git:** `2.55.0` ✅ — Đã `git init` và `git add .` tại `c:\Users\congk\bang`.
- **Chưa có `gh` CLI & chưa set `git config user.name/user.email`:** Chưa thể tự tạo remote GitHub và commit/push thay.
- **Chưa cài Flutter SDK trên `PATH`:** Chưa thể chạy `flutter analyze`, `flutter pub get`, hoặc `flutter run` ngay trên máy này.

---

## 8. Lộ trình kỹ thuật chi tiết & Checklist

### Pha 1 — Sảnh chung + **Loạn Biển (Bộ gốc)** hoàn chỉnh & mượt
- [ ] **Chi tiết đầy đủ Tech Stack, Network, Database bổ sung, Hệ thống Mic/Voice (Lọc ồn, Thử mic, Boost âm lượng) & toàn bộ tính năng phụ từ 12 ảnh mới:** xem [TECH_STACK_NETWORK_AUDIO_SPEC.md](file:///c:/Users/congk/bang/docs/TECH_STACK_NETWORK_AUDIO_SPEC.md).
- [ ] **Backend:** Nối PostgreSQL + Redis, Auth API (Guest + Login/Register + JWT), Avatar/Shop API, mã phòng 6 ký tự + link mời, cấp token **LiveKit SFU** cho Voice (phân quyền `canPublish` cho người chơi & `canSubscribe` cho người xem).
- [ ] **Database bổ sung:** Thêm `user_settings`, `room_settings`, `room_spectators`, `chat_groups`, `chat_group_members`, `chat_messages`, `daily_challenges`, `user_streaks`, `leaderboard_ratings`.
- [ ] **Engine:** Thêm **timer 12s** phía server khi bị *Khai Hỏa!*, **auto-play khi hết giờ**, **timeout lượt 30/45/60s**, **3 kỹ năng Đô Đốc**, **Đơn đấu cuối**, phát `seqNo` + `eventType` chuẩn qua WebSocket.
- [ ] **UI Sảnh:** Nâng cấp `lobby_screen.dart` sang `app/lib/hub/` theo chuẩn `Modern Retro-Clean` (5 tab: `Chơi | Daily | Hướng dẫn | Xếp hạng | Thêm`, nút `Đấu xếp hạng`, ô `Mã phòng`, `Phòng chờ | Đang diễn ra | Tất cả game`, nút cộng đồng).
- [ ] **Phòng chờ & Tính năng phụ:** Ghế `1/7` + chìa khóa vàng + `Mời` + `MÃ [6 KÝ TỰ] 🔗`, menu `...` (`Mời`, `Người chơi 👁`, `Hướng dẫn`, `Cài đặt`, `Rời phòng`), sheet `Người chơi | Người xem (0/30)` (checkbox `Cho phép người xem`, `Người xem nghe thoại`), sheet Chat (`Phòng | Kênh thế giới`), sheet `Bạn bè | Nhóm | Lời mời` (`+ Lập nhóm`, 🔥 streak, nút `Xem`).
- [ ] **Cài đặt Âm thanh & Thoại:** `Âm lượng tổng`, toggle `Tiếng game / UI / Nhạc nền / Rung`, chọn `Micro`, `Lọc ồn` (`Tắt / Nhẹ / Mạnh` — WebRTC + RNNoise/LiveKit), `Thử micro` (VU meter real-time), `Âm lượng thoại` (stepper + boost 150–200%).
- [ ] **UI Bàn chơi:** Sửa `drawPileWidget` hiển thị `deckCount` thật, gắn vòng đếm ngược 12s quanh mục tiêu, thêm hiệu ứng bay bài / bắn pháo / rung bàn.
- [ ] **Assets:** Tạo bộ sprite pixel (`48×48` / `64×64`) cho 4 vai trò, 16 thuyền trưởng gốc & các icon lá bài.

### Pha 2 — Bật sâu **9 bản mở rộng + Promo**
- [ ] `dodge_city` (Cảng Bạc): luật bài xanh lá kích hoạt lượt sau.
- [ ] `high_noon` + `a_fistful_of_cards` + `wild_west_show`: hiện thực hóa từng hiệu ứng sự kiện vòng.
- [ ] `gold_rush`: cửa hàng 24 trang bị vàng & Tàu Ma.
- [ ] `armed_and_dangerous`: token Thuốc Súng (`loads`) & 13 lá viền cam.
- [ ] `valley_of_shadows`: kịch bản hóa 16 lá phục kích/sinh tồn.
- [ ] `great_train_robbery`: cơ chế di chuyển đoàn thuyền & cướp tàu hàng.
- [ ] `legends`: theo dõi 16 Chiến Công (`feats`) & nâng cấp Huyền Thoại.

### Pha 3 — Mở rộng Sảnh Đa Game
- [ ] Hoàn thiện tài liệu onboarding cho dev phụ (*Bài Thú*, *Mèo Nổ*) gắn vào `hubGameRegistry`.

### Pha 4 — Đóng gói & Phát hành
- [ ] Deploy Node.js server + PostgreSQL + HTTPS/WSS.
- [ ] Cài Flutter SDK, chạy test Web + Android (Google Play) + iOS (App Store).

---

## 9. Câu hỏi / Quyết định còn mở cần chốt
1. Từ **"Lox"** ở đầu dự án: xác nhận là **Logs** (hệ thống ghi log trận đấu/audit để replay & kích hoạt hoạt ảnh) hay một công nghệ backend khác?
2. Bạn có gửi thêm ảnh **Sảnh chính** và **Phòng chờ** để bám sát bố cục thêm không, hay bắt tay dựng luôn `app/lib/hub/`?
3. Đồng ý chốt **Pha 1** (Sảnh + *Loạn Biển* bộ gốc thật mượt + timer 12s + animation + sprite pixel) rồi mới đi sâu từng gói mở rộng ở Pha 2?
