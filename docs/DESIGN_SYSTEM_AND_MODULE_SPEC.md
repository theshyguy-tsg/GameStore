# Quy Chuẩn Chung Sảnh Game & Module Contract (Multi-Game Hub)

> Tài liệu thống nhất cho **toàn bộ team dev** (bạn làm Sảnh + *Loạn Biển*, các thành viên khác làm *Bài Thú*, *Mèo Nổ*, v.v.) để mọi game cắm vào Sảnh đều **đồng bộ 100% về giao diện, trải nghiệm và kiến trúc**.

---

## 1. Thống nhất phong cách giao diện (Modern Retro-Clean Pixel)

Vì các dev khác đang làm **Pixel Art**, trong khi sảnh cần **thoáng, sạch, dễ đọc chữ tiếng Việt** như bản v2, toàn bộ sảnh thống nhất dùng chuẩn **Modern Retro-Clean**:

| Hạng mục | Quy chuẩn chung bắt buộc |
| :--- | :--- |
| **Bố cục (Layout)** | Theo cấu trúc **v2**: thoáng, dark-slate, header gọn, sidebar phòng mở, ít viền thừa |
| **Sprite & Avatar** | **Pixel Art 48×48 hoặc 64×64** (lưới chẵn, export PNG không làm mờ / `FilterQuality.none`), ghép layer: `nền` → `thân` → `áo` → `mũ` → `phụ kiện` → `khung` |
| **Icon hệ thống** | Icon Pixel 16×16 / 24×24 phóng theo bội số nguyên (`2x`, `3x`) |
| **Chữ (Typography)** | **Font tiếng Việt sắc nét** (`Inter` / `Be Vietnam Pro` hoặc font pixel hỗ trợ đầy đủ dấu tiếng Việt cho tiêu đề lớn — KHÔNG dùng font pixel vỡ dấu cho mô tả bài!) |
| **Bảng màu gốc (Hub Palette)** | Nền tối: `#0E1726` · Thẻ/Panel: `#182438` · Viền mảnh: `#2C3E58` · Chữ sáng: `#F1E7D0` · Nhấn vàng: `#D9A441` · Nhấn xanh: `#2A9D8F` · Nguy hiểm: `#D14949` |
| **Chủ đề riêng từng game** | Mỗi game được phép khai báo **1 màu nhấn riêng (`accentColor`)** + **ảnh nền mờ** nhưng **bắt buộc dùng chung** `HubShell`, `HubDesignTokens`, `Header`, `RoomLobby`, `EmoteBar`, `Chat` |

---

## 2. Kiến trúc Module trừu tượng (`HubGameModule`)

Mỗi game trong sảnh là **1 class kế thừa từ `HubGameModule`** (`app/lib/core/game_module.dart`), độc lập hoàn toàn:

```text
app/lib/
├── core/
│   ├── hub_design_tokens.dart   # Token màu, font, spacing, pixel border dùng chung
│   └── game_module.dart         # Abstract class HubGameModule (hợp đồng chung)
├── hub/                         # Sảnh chính (bạn phụ trách)
│   ├── auth/
│   ├── avatar/
│   ├── lobby/
│   └── room_shell/
└── games/                       # Mỗi game 1 thư mục riêng (nhiều dev làm song song)
    ├── loan_bien/               # Bạn làm đầu tiên
    ├── bai_thu/                 # Dev khác cắm vào sau
    └── meo_no/                  # Dev khác cắm vào sau
```

### Quy trình thêm 1 game mới (3 bước)
1. Tạo thư mục `app/lib/games/<ten_game>/`.
2. Tạo class `MyGameModule extends HubGameModule` khai báo `id`, `name`, `minPlayers`, `maxPlayers`, `accentColor`, `expansions`, `buildTableScreen(...)`.
3. Đăng ký 1 dòng vào `hubGameRegistry` ở sảnh chính — tự động hiện thẻ game, tạo phòng, mã 6 ký tự, Bot AI, chat, emote, avatar và lịch sử Logs!

---

## 3. Quy ước Backend / WebSocket dùng chung
Mọi game dùng chung khung gói tin WebSocket từ Sảnh:
- `envelope`: `{ roomId, gameId, seqNo, roundNo, eventType, actorSeat, targetSeat, payload }`
- Nhờ thống nhất `envelope`, **Sảnh tự xử lý**: lưu `match_logs` vào PostgreSQL, replay ván đấu, thống kê thắng/thua, thưởng vàng/XP, và hiển thị hoạt ảnh cơ bản.
