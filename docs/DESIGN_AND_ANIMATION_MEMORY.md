# Tụ Bàn & Loạn Biển — Bộ Nhớ Kỹ Thuật Design, Chất Liệu & Animation

> **Mục đích:** Tài liệu tham chiếu chuẩn cho mọi AI / Developer khi thiết kế mới, nâng cấp hoặc redesign giao diện, họa tiết, chất liệu và hiệu ứng animation của **`Tụ Bàn`** và **`Loạn Biển`**. Đọc file này trước khi sửa CSS, FX, hoặc tạo tài nguyên mới.

---

## 1. Bức tranh tổng thể: 5 lớp tạo chất liệu & chuyển động

Game **không dùng** Unity/Godot/React hay file nặng bên ngoài. Mọi hình ảnh sắc nét và chuyển động mượt (60/90/120 FPS) đến từ **5 lớp công nghệ phối hợp**:

| Lớp | Công nghệ | Dùng để làm gì | File gốc |
| :--- | :--- | :--- | :--- |
| **1. Dựng khối 3D bằng code** | **WebGL2 GLSL SDF + Monte-Carlo Path Tracer** (chạy trong Edge ẩn, Vulkan, `RGBA32F`) | Móc câu, lồng sắt, Kraken, mìn, bánh lái, tàu chìm, ván máu, icon trạng thái, icon nhật ký, banner nền | `tools/render3d/build.mjs`, `lib.glsl`, `mats.glsl`, `shade.glsl`, `fx.mjs`, `icons.mjs`, `marks.mjs`, `ui.mjs`, `banners.mjs` |
| **2. Vẽ hiệu ứng & sơn lại chất liệu** | **Python (`NumPy` + `Pillow`)** — 3D Gradient Noise, fBM 5 tầng, Color Ramp | Spritesheet lửa, khói, nước văng, sương, nhát chém, hào quang, viền máu; sơn lại (`grade`) ảnh 3D bỏ bóng nhựa | `tools/fx/sheets.py`, `card_art.py`, `icons.py` |
| **3. Tranh vẽ tay / AI art** | **`image-generator`** → tách nền `#FF00FF` (BFS flood-fill + soft matte + despill) → `.webp` | Chân dung thuyền trưởng, nền bàn, gỗ khay bài, khung 9-slice, nút gỗ/đồng/đỏ, banner tổng kết | `web-preview/assets/` |
| **4. Họa tiết UI trên web** | **CSS 9-Slice (`border-image`)**, **CSS Design Tokens**, **`cqw`**, **chữ khắc kim loại**, **chữ chất lỏng** | Khung gỗ đồng không vỡ góc ở mọi cỡ màn hình, thẻ thưởng, nút bấm, chữ nổi trong trận, lá bài | `web-preview/themes/platform.tokens.css`, `pages.css`, `games/loan-bien/*.css` |
| **5. Animation Engine thời gian thực** | **Canvas 2D Overlay + WAAPI (`el.animate`) + Smart DOM Diff (`patch.js`) + Sprite Sheet Player** | Đạn bay, nổ, tàu chìm, Kraken quất xúc tu, lá bài bay lật 3D, rung giật, giữ animation không giật khi có tin server mới | `web-preview/games/loan-bien/fx/*.js`, `combatFx.js`, `motion/patch.js`, `card/sprite-player.js` |

---

## 2. Lớp 1 — Pipeline 3D Path Tracing (`tools/render3d/`)

### Cách chạy
```bash
node tools/render3d/build.mjs icons [tên...]    # -> web-preview/assets/games/loan-bien/status/*.webp (256px)
node tools/render3d/build.mjs marks [tên...]    # -> web-preview/assets/games/loan-bien/log/*.webp (128px)
node tools/render3d/build.mjs fx [tên...]       # -> web-preview/assets/games/loan-bien/fx/fx_*.webp
OUT=<tmp> node tools/render3d/build.mjs items   # -> nguyên liệu 512px cho card_art.py
OUT=<tmp> node tools/render3d/build.mjs ui      # -> nguyên liệu 256px cho icons.py
node tools/render3d/build.mjs banners           # -> web-preview/assets/platform/hub/banners/*.webp (1600×600)
```
Biến môi trường hữu ích: `SPP=96` (mẫu/pixel), `BIG=2` (xuất cỡ gấp đôi cho `sheets.py`), `JOBS=4` (số tiến trình Edge ẩn song song), `OUT=<thư mục>` (xuất thử không đè ảnh thật).

### Bí quyết kỹ thuật để ảnh 3D "ra chất game vẽ tay" chứ không bị thô/nhựa
1. **Path tracing thật 3 lần nảy (`shade.glsl`):**
   - Mỗi pixel tích lũy `96–110` mẫu vào bộ đệm số thực **`RGBA32F`** (`gl.blendFunc(ONE, ONE)`), chia ô `256×256` (`SCISSOR_TEST`) để GPU không bị timeout.
   - **ACES Filmic tone mapping** + gamma `1/2.2` chống cháy sáng vùng kim loại/lửa.
   - **Hộp đèn phòng chụp (Virtual Studio):** key light ấm trên-trái `KEY = (-0.52, 0.70, 0.62)`, dải đèn cam ấm bên phải, viền xanh lạnh bên trái, sàn nâu hắt ngược lên đáy vật.
2. **Vật liệu thật dựa trên `cav` (khe sâu / AO) & `edge` (cạnh lồi mòn) (`mats.glsl`):**
   - Trong khe (`cav → 1`): màu xỉn, tối, dễ đọng gỉ sét (`IRON`), xỉn xanh đồng (`BRONZE`), bám bẩn (`WOOD`, `PAPER`, `BRASS`).
   - Ở cạnh lồi (`edge → 1`): sáng hơn, bóng hơn, lộ kim loại xước (`scratch()` 3 góc xoay) → **mọi vật tự có độ nổi cạnh rõ nét ngay cả ở kích thước nhỏ**.
   - **Ma trận `TWIST`:** xoay hệ tọa độ nhiễu 3D để vân da/vân gỗ không bao giờ xếp ô vuông lặp lại.
   - **20+ vật liệu có sẵn:** `BRASS`, `BRONZE`, `STEEL`, `SILVER`, `IRON`, `WOOD`, `OAK`, `LEATHER` (vân da Voronoi), `CLOTH`, `FELT`, `PAPER`, `BONE`, `ROPE`, `KRAK`, `SUCK`, `EYE`, `PEARL`, `GOLD`, `FOG`, `SEA`...
3. **Kuwahara-like painterly pass (`PAINT`):** dành cho `banners` — gom vùng có phương sai màu thấp thành nét cọ tranh sơn dầu.
4. **Downscale đa tầng:** giảm kích thước từng nửa (`while (s.width / 2 >= outW)`) với `imageSmoothingQuality = 'high'` trước khi xuất `.webp`.

---

## 3. Lớp 2 — Hậu kỳ & Spritesheet Hiệu ứng (`tools/fx/sheets.py`)

```bash
python tools/fx/sheets.py [tên...]    # ghi vào web-preview/assets/games/loan-bien/fx/
```
- **Nhiễu 3D Gradient + fBM 5 tầng** (`oct=5`) tạo hình khói, lửa, bọt nước, sương trôi tự nhiên, mép rách tan dần.
- **Dải màu đồng bộ (`Color Ramps`):** mọi FX trong game đều đi qua 5 bảng màu chuẩn để không lệch tông:
  - `FIRE` (lửa đạn, nổ pháo)
  - `TIDE` (nước biển, kiếm khí katana, khiên đẩy lùi)
  - `ABYSS` (Kraken, vực sâu, bão đêm)
  - `VERDANT` (hồi máu, vá tàu, lá tốt)
  - `FORGE` (kim loại, tia thép)
- **Tông năng lượng runtime (`fx-config.js` → `TONES`):** `hot`, `verdant`, `tide`.

---

## 4. Lớp 3 — Quy chuẩn Tài nguyên Ảnh (`web-preview/assets/`)

- **Một nguồn duy nhất:** toàn bộ ảnh production nằm tại `web-preview/assets/` (`platform/...` và `games/<slug>/...`).
- **Định dạng & dung lượng:**
  - Ảnh nền, khung, plate, banner (`> 128px`): **`.webp` ≤ 250 KB**.
  - Icon nhỏ, pixel art sắc nét (`≤ 64px`): **`.png` lossless**.
  - Tên file: **ASCII `snake_case`** (không dấu, không khoảng trắng).
- **Tách nền `#FF00FF` chuẩn:** dùng **BFS flood-fill từ 4 cạnh** + soft alpha feathering 1–2px + khử ám hồng (`despill`, bảo toàn tông đỏ ấm `r - b > 35` không bị xám). Luôn mở kiểm tra ảnh xuất trên nền tối.
- **Bắt buộc sau khi thêm/sửa/di chuyển asset:** chạy `node scripts/audit-assets.js` (đạt `0` oversized, `0` lỗi tên, `0` legacy refs, `0` 404).

---

## 5. Lớp 4 — Họa tiết & Chất liệu CSS (Cách dùng lại để Redesign đồng bộ)

### A. Kỹ thuật **9-Slice (`border-image`)** — khóa 4 góc đồng không vỡ
Tất cả khung gỗ, thanh ngăn, bảng nhỏ và nút bấm đều lấy từ biến trong `web-preview/themes/platform.tokens.css`:
- **Khung tủ / modal lớn:**
  ```css
  border: 20px solid transparent;
  border-image: var(--img-ui-cabinet-frame) 118 / 20px stretch;
  ```
  *(Hoặc dùng token có sẵn: `--mat-frame-walnut`, `--mat-frame-cabinet`, `--mat-frame-brass`.)*
- **Thanh gỗ ngăn cách giữa các vùng:**
  ```css
  height: 14px;
  border: 0 solid transparent;
  border-image: var(--mat-beam-wood);
  ```
- **Thẻ đếm / nhãn thưởng gỗ vát (thay cho pill phẳng bo tròn):**
  ```css
  border: 0 solid transparent;
  border-image: var(--mat-plate); /* hoặc --img-seat-host-plate 54 82 54 82 fill / 7px 10px stretch */
  ```
- **Nút bấm 9-slice (`pages.css`):** dùng class có sẵn `.pg-btn` (gỗ), `.pg-btn.is-main` (vàng đồng), `.pg-btn.is-danger` (đỏ crimson).

> **Lưu ý CSS Grid chống tràn mobile:** Mọi container cha dùng `display: grid; place-items: center;` (ví dụ overlay modal) **PHẢI** thêm `grid-template-columns: minmax(0, 1fr);`, và các khối con chứa text/nút/bảng phải có `min-width: 0;`.

### B. **Chữ khắc kim loại (`.pg-carve` / tiêu đề lớn)**
- Font: `'Alegreya SC'`, `'Philosopher'`, `'Playfair Display'`.
- Kỹ thuật: `background: linear-gradient(...)` + `-webkit-background-clip: text; color: transparent;` + `filter: drop-shadow(...)` tạo viền khắc gỗ tối & đổ bóng tách nền.

### C. **Chữ chất lỏng / nảy từng chữ (`.lb-float-pop.is-liquid` trong `combat.css`)**
- JS (`combatFx.js` → `letters()`) tách chuỗi thành từng `<i data-t="X" style="--i:0">X</i>`.
- CSS dùng **3 lớp chồng lên nhau** cho từng ký tự:
  1. Ký tự gốc: `-webkit-text-stroke: var(--edge) var(--rim); paint-order: stroke fill;` (viền dày không ăn mất ruột chữ).
  2. `::before`: `linear-gradient` 4 điểm (`--l1..--l4`) cắt bằng `background-clip: text`.
  3. `::after`: `radial-gradient` vệt bóng trắng (`opacity: 0.75`) tạo cảm giác chất lỏng/bóng men.
- Animation `lb-bob` lệch nhịp theo `calc(var(--i) * 55ms)`. Đổi tông màu chỉ cần đổi 5 biến (`--rim`, `--l1`, `--l2`, `--l3`, `--l4`).

### D. **Quy tắc màu 60–30–10 & Tách độ sáng (Greyscale Test)**
- **60% nền trầm:** `#0e1117`–`#141c28` (hub/modal) hoặc nỉ rêu `#1e4232` (mặt bàn Loạn Biển).
- **30% khung cấu trúc:** gỗ óc chó / sồi sẫm + viền đồng cổ (lưu ý không lặp cùng 1 vân gỗ dày đặc ở cả nền, khung và nút).
- **10% điểm nhấn tương tác:** vàng mật ong `#f3c86b`, đỏ son `#c81e2b`, xanh ngọc `#34d399`, xanh lam `#38bdf8`.

---

## 6. Lớp 5 — Kiến trúc Animation Thời gian thực (60 / 90 / 120 FPS)

### A. Canvas Overlay chung (`fx-stage.js`)
- **Một tấm `<canvas class="lb-fx-stage">` duy nhất** cho cả trận đấu, phòng chờ (`ready-fx.js`) và trêu nhau (`poke-fx.js`).
- **Tự ngủ để tiết kiệm pin:** chỉ chạy `requestAnimationFrame` khi `items.length > 0`; xong là dừng vòng lặp và `clearRect`.
- **Giới hạn độ nét:** `scale = Math.min(devicePixelRatio, isEco() ? 1.5 : 2)`.
- **Mượt 90/120 FPS nhờ `blend()`:** nội suy pha trộn alpha giữa 2 frame spritesheet liền kề (`i` và `i+1`) thay vì nhảy frame cứng.
- **Hit-stop (`freeze(ms)`):** đóng băng đồng hồ nội bộ `lag` (~`70ms`) đúng khoảnh khắc trúng đòn/đỡ khiên để tạo cảm giác có lực (tự tắt ở chế độ `eco`/`calm`).
- **Đếm thời gian kết thúc (`activeFxRemainingMs()` + `combatFxRemainingMs()`):** đo chính xác còn bao nhiêu ms đến khi đòn cuối, tàu chìm, khói/chữ bay tắt hẳn (bỏ qua vật treo dài hạn `ms >= 30000` như `stake`). Dùng để đồng bộ **bảng tổng kết** (tối thiểu `3000ms` + preload ảnh/font trong nền).

### B. Web Animations API & Diễn hoạt theo kịch bản (`combatFx.js`, `fx-sea.js`, `fx-props.js`)
- **Lá bài bay:** `el.animate(...)` GPU-only (`transform: translate3d(...) scale(...) rotate(...)`) + lật 3D `rotateY(180deg → 0deg)` giữa đường.
- **Móc câu / Xúc tu / Tàu chìm:**
  - Móc câu vẽ dây xích cong bậc 2 bằng các mắt xích ngửa/nghiêng xen kẽ.
  - Tàu chìm (`shipSink`, `2300ms`): cắt đôi ảnh `fx_wreck.webp` theo đường răng cưa (`clip`), 2 nửa ngóc đầu chúi mũi vào vũng nước xoáy (`pool`) có `clip` mặt nước gợn sóng (`above`), thả ván trôi (`splinter`, `plank`).
- **Giữ trạng thái máu/tàu cũ (`held`, `sinking`):** khi server báo kết quả ngay, UI vẫn giấu máu mới và giữ tàu chưa chìm cho tới **đúng khoảnh khắc đạn chạm mục tiêu**.

### C. Smart DOM Diff (`motion/patch.js`)
- Không dùng `innerHTML` đè toàn bộ bàn chơi mỗi khi có tin WebSocket mới.
- So khớp node theo `data-key`, `id`, `data-seat`, `data-card`, `data-eq-uid` và chỉ sửa đúng thuộc tính/chữ thay đổi → **animation đang chạy, focus ô nhập, vị trí cuộn, hiệu ứng hover đều không bị nháy hoặc reset**.

### D. Sprite Sheet Nhân vật trên lá bài (`card/sprite-player.js`)
- Phát `.webp` + `animation.json` trên `<canvas>` nhỏ ngay trong ô chân dung lá thuyền trưởng.
- Dùng `IntersectionObserver` + `visibilitychange` để tự tạm dừng khi khuất màn hình hoặc ẩn tab.

### Nền sống của sảnh (`features/hall-fx.js`)
- Ba cảnh `noel`, `bubble`, `firefly` vẽ trên `#snow-canvas`, chọn ở Cài đặt → Nền sảnh (số lượng, tốc độ, tắt). Thêm cảnh: một dòng ở `HALL_SCENES` và một hàm `{ size, draw }` trong `SCENES`.
- Hình hạt vẽ sẵn một lần (`bake`) rồi chỉ dán lại. Điện thoại chạy 30 hình một giây; vào trận hoặc ẩn tab thì dừng và trả canvas về 1×1.

### E. Quy tắc vàng về cache-bust ES Modules
- **Tất cả file cùng import một module có trạng thái singleton** (như `fx-stage.js`, `fx-props.js`, `arena.js`, `luck.js`) **BẮT BUỘC dùng cùng 1 chuỗi `?v=...`**. Nếu lệch version (vd `?v=20270119m` vs `?v=20270120c`), trình duyệt sẽ tải 2 bản module tách biệt làm sai state / nhân đôi canvas.

---

### F. Chuyển cảnh giữa các màn lớn (`web-preview/transitions/`)

| File | Việc |
|---|---|
| `catalog.js` | Trò nào dùng cảnh nào. Thêm trò mới: thêm một dòng |
| `scenes/<slug>.js` | Cảnh của từng trò: `open` (bấm hộp game), `room` (vào phòng). Mỗi cảnh ghi thời gian, ảnh dùng, cách hộp bay và phần vẽ GLSL |
| `glsl.js` | Bút vẽ chung: nhiễu, bọt sóng, đốm lửa, dán ảnh, chồng lớp |
| `stage.js` | Máy móc WebGL 2: biên dịch trước, tải ảnh, cỡ khung vẽ theo máy |
| `index.js` | Trình tự che, đổi màn, mở; hộp game bay và đáp xuống; chạm để đi nhanh; máy yếu thì mờ dần |
| `xem-thu.html` | Trang thợ: chọn cảnh, kéo thanh thời gian, chạy thử. Mở `/transitions/xem-thu.html` |

- Khi `uT = 1` và `uR = 0` cả màn hình phải đục, vì đó là lúc đổi màn ở phía sau.
- Đọc ảnh bằng `texture2D` của `glsl.js` (đã khóa mức 0). Đọc kiểu thường trong vòng lặp làm Windows biên dịch mất hơn một giây.
- Dùng lại chất liệu thật của game (gỗ sàn tàu, la bàn đồng, bánh lái, xu vàng) để cảnh ăn khớp với màn chơi.

### G. Màn tải game (`#boot` trong `index.html`, `motion/boot.js`)
- Cửa tủ gỗ đóng, khe cửa sáng dần theo tiến độ thật (`--on` từ 0 tới 1), xong thì hai cánh xoay mở ra sảnh. Khung và vân gỗ lấy từ `ui_cabinet_frame_9s.webp`, `hub_walnut_grain_h.webp`.
- CSS của màn này nằm thẳng trong `index.html`, và các file CSS khác đặt **sau** `#boot` trong `<body>`. Đưa chúng về `<head>` thì trình duyệt không vẽ gì cho tới khi tải đủ, màn tải sẽ hiện muộn.
- Lần đầu vào: tối thiểu 1,5 giây. Tải lại cùng thẻ: 0,42 giây. Quá 12 giây hoặc hỏng: hiện nút Tải lại. Chạm để mở nhanh.
- Việc tải mới lúc mở trang thì bỏ vào danh sách của `bootLoads([...])` trong `bootstrap()`.

## 6b. Bố cục: Grid trước, Flexbox chỉ cho một hàng nhỏ

| Dùng gì | Khi nào | Ví dụ trong mã |
|---|---|---|
| **CSS Grid** | Mọi mảng có từ hai phần trở lên | `.lt-wrap`, `.dm-shell` |
| **Subgrid** | Danh sách và thẻ đứng cạnh nhau, để ảnh, tên, giờ, nút thẳng hàng | `.lt-rows > .lt-item`, `.gp-people li` |
| **Container Queries** | Khối nằm trong bảng, cột bên: đổi cột theo hộp chứa, không theo màn hình | `@container desk (max-width: 560px)` |
| **Co giãn** `clamp()`, `minmax()`, `cqi` | Cỡ chữ, khoảng cách, bề ngang cột | `.lt-paper` |
| **Token** `--space-1..6`, `--radius-s/m/l`, `--tap` | Mọi khoảng cách, bo góc, nút bấm | `platform.tokens.css` |
| **Vùng an toàn** `--safe-t/b/l/r` | Thứ dính mép màn hình | `#call-bar`, `#call-ring` |

- Nút bấm tối thiểu `var(--tap)` (44px). Trên điện thoại việc chính nằm ở nửa dưới, dính đáy nếu nội dung dài (`.lt-acts`).
- Ẩn hiện phần tử theo khổ hẹp thì đặt `grid-column` cố định cho từng phần, để ẩn một nút không làm các cột khác trượt.
- `@media` chỉ còn dùng cho thứ thật sự phụ thuộc màn hình: thanh dính, lớp phủ toàn trang.

## 7. Checklist khi Redesign / Thêm màn hình mới

1. **Dùng lại token & 9-slice có sẵn** (`--mat-frame-*`, `--mat-beam-wood`, `--mat-plate`, `.pg-btn`, `.pg-carve`) trước khi viết CSS mới.
2. **Chỉ animate `transform` và `opacity`**, luôn thêm `@media (prefers-reduced-motion: reduce)`.
3. **Tránh `backdrop-filter: blur(...)` dày đặc trên nền chuyển động** (dễ tụt FPS trên điện thoại yếu).
4. **Kiểm tra mobile `390×844` và desktop `1280×800`** (cả trạng thái Thắng/Thua, dài/ngắn, không tràn ngang, safe-area inset).
5. **Tạo tài nguyên nặng/lớn:** ưu tiên `tools/render3d/` (đồ vật 3D đồng bộ ánh sáng) hoặc `image-generator` (tranh nền, chân dung, khung vẽ tay). Không tự vẽ texture hữu cơ bằng code phẳng thô.
6. Chạy **`node scripts/audit-assets.js`** + **`node --check`** sau mỗi đợt sửa.

## H. Nét sơn tay (duyệt hướng 2026-12-25)

Người dùng trả lại bộ huy hiệu dựng ánh sáng thật vì "màu nhìn thật quá", muốn "ra nét của game". Từ đó hình mới đi theo nét sơn tay:

- `tools/render3d/tones.glsl`: bảng màu, mỗi chất liệu đúng bốn màu (khe, bóng, thân, sáng), tông trầm theo gỗ và đồng cổ. Thêm chất liệu thì thêm một dòng `TONE`.
- `tools/render3d/paint.glsl`: vật nhỏ nền trong (huy hiệu, khung top, tranh hộp hỏi, linh vật). Sáng tối chia bậc, nét mực giữa các lớp và quanh hình.
- `tools/render3d/paintview.glsl`: cảnh rộng (băng rôn), thêm trời, biển, đèn, sương.
- Phóng to hay thu nhỏ cảnh bằng `o /= k` thì cuối cảnh phải `h.d *= k`, thiếu là hình bị thủng lỗ.
- Lệnh: `node tools/render3d/build.mjs ranks|choice|banners|mascot [tên...]`. `SPP=2` để xem nháp.
- Băng rôn: mỗi cảnh hai ảnh, `<tên>.webp` 1600x600 và `<tên>_m.webp` 1080x720 có máy quay riêng, chủ thể ở giữa. Khai báo ở `bgImage` và `bgImageMobile` trong `shared/data/hub/banners.json`.

## I. Ghi âm trong tin nhắn riêng

Nén ở máy người gửi (Opus một kênh 16 kbps, khoảng 2 KB mỗi giây), tối đa 60 giây. File nằm ở `server/data/voice_notes`, không vào cơ sở dữ liệu. Mức chặn ở `LIMITS` trong `server/src/storage/voiceNotes.js`: giữ 14 ngày, mỗi người 5 MB, cả máy chủ 200 MB. Phía máy khách: `web-preview/features/voice-note.js`.

## J. Thêm một trò mới, và bộ hình của Cờ Caro (2026-12-25)

- Máy chủ: mỗi trò là một file khai báo trong `server/src/games/` (xem đầu `index.js`). Phòng chờ, mời bạn, thoại, chat, giữ ghế, lưu ván, xu, xếp hạng dùng chung, không viết lại.
- Máy khách: thêm một bàn chơi vào `TABLES` trong `app.js`. Bàn có `renderTable()`, `receive()`, `reject()`, `settle()`. Đường vào từ sảnh, trang trò, phòng chờ, hướng dẫn, xếp hạng đều là màn chung, đừng làm sảnh riêng cho từng trò (người dùng đã trả lại cách đó).
- Cờ Caro mang hình cuốn vở ô ly: bìa vải xanh mực, giấy kem, lề đỏ, X mực đỏ, O mực xanh, nét bút tự chạy, thắng thì gạch ngang năm quân. Người dùng yêu cầu bố cục và họa tiết khác hẳn Loạn Biển, nên trong bàn không dùng gỗ, đồng, nỉ. Mỗi trò sau này cũng cần một chất liệu riêng như vậy.
- Ô cờ trên điện thoại nhỏ hơn đầu ngón tay: chạm hoặc kéo để ngắm, bấm Đặt quân mới đánh.

## K. Linh vật bạch tuộc (2026-12-25)

Người dùng chọn bạch tuộc trong ba phương án. Trang phục khai ở `LOOKS` trong `tools/render3d/mascot.mjs`: base, loan_bien, ma_soi, co_caro, xmas. Dựng 12 khung rồi ghép bằng `tools/fx/mascot.py`. Trong app gọi `Assets.mascot(slug)` cho cả thân và `Assets.mascotFace(slug)` cho chỗ dưới 60 px; bản chung tự đội mũ Noel từ tháng 12 tới 6 tháng 1.

### Phòng chờ mang dáng của trò

Trò cắm thêm có thể trả về `renderRoom()` cạnh `renderTable()` trong `TABLES` (app.js); không có thì dùng phòng chờ chung. Cờ Caro làm mẫu ở `web-preview/games/co-caro/room.js`: dùng đúng lưới của bàn chơi nên nhãn tên, tỉ số, hàng nút đứng yên khi vào ván, chỉ trang phải lật qua gáy (`cr-leaf`). Nút phải giữ id và `data-*` của phòng chờ chung, ghế phải có `data-voice-id` để có sóng giọng nói.

### Cài lên máy (PWA)

- `web-preview/app.webmanifest` hồ sơ ứng dụng; biểu tượng vẽ bằng `tools/fx/app_icons.py`; nút cài, hướng dẫn iPhone và nút Quay lại của Android ở `features/install.js`.
- `web-preview/sw.js` chỉ lo màn mất mạng (`offline.html`, hiện cả khi Cloudflare báo 502), giữ hình khung giao diện và thông báo Android. **Không** cho script, CSS, API đi qua đây: sửa file phải thấy ngay.
- Sửa `offline.html` hay `sw.js` thì phải tăng số phiên bản, vì bộ cũ chỉ được thay khi địa chỉ `/sw.js?v=` đổi.
- Màn mới có thanh dính trên cùng thì đặt `top: var(--safe-t)`, nếu không tai thỏ iPhone che mất nút.

### Thoại khi rời bàn

- Ra sảnh mà giữ ghế: thoại chạy tiếp, nút tai nghe và mic nằm ở thanh `#call-bar` (`tableBar` trong `features/calls.js`).
- Thoát ra ngoài trên điện thoại: `features/voice-keep.js` phát một đoạn gần như im lặng để máy không tạm dừng trang, kèm khung phát ở thanh thông báo và thông báo có nút (`sw.js` chuyển lời bằng `postMessage`).
- Ở nền thì **không** đóng micro khi tắt mic, chỉ tắt tiếng (`voice.softMic`), vì điện thoại không cho trang ở nền mở lại micro. Quay lại trang mới trả hẳn (`settleMic`).
- Thử trên máy tính: đặt `localStorage.tb_voice_keep = '1'`.

### Điện thoại: mấy chỗ dễ vỡ

- Bảng có hàng lúc có lúc không (dòng ghi chú ở bảng cuối trận) thì phải ghi rõ `grid-row` cho từng phần, nếu không thân bảng rơi vào hàng tự co và đẩy nút ra ngoài màn hình.
- Khung gỗ vẽ bằng `::after` có `z-index` cao: nơi chứa nó phải có `isolation: isolate`, nếu không viền sẽ vẽ đè lên bảng nổi.
- Nút Quay lại và vuốt mép: `guardBack` (features/install.js) gọi `stepBack` (app.js). Thêm hộp nổi mới thì nút đóng phải khớp một mục trong `SHUT`.
## Đợt 25/12/2026: bàn chơi, nhắn tin, cửa hàng (bản nháp ở nhánh `feat/card-studio`)

**Bàn Loạn Biển.** Biển chữ thay bằng mũi tên nhỏ (`.mt-sign`), bánh răng Cài đặt cạnh nút hướng dẫn (`.mt-gear`, mở `desk.open('settings')`). Hai lối ra nằm cuối bảng kéo: `data-leave="minimize"` (về sảnh, giữ ghế) và `data-leave="quit"` (hỏi một câu rồi thoát hẳn). Điện thoại bỏ dòng tin trên bàn vì khay bài đã ghi. `computeSeatLayout` ở điện thoại ưu tiên ghế to hơn chồng bài và thử thêm các dáng vòng (`tall`), nên ghế lớn hơn 10 tới 25%. Nút bắt đầu và nút xem bài xong tự mở toàn màn hình trên Android (mục `matchFull` ở Cài đặt).

**Nhạc.** Trong trận hai lớp cùng phát nên nhân thêm `IN_MATCH`; nếu bỏ hệ số này nhạc sẽ to gấp đôi ở sảnh.

**Nhắn tin.** `themes/messenger.css`: chat toàn màn hình là lớp `.is-full` trên bảng cá nhân (desk.js `full()`), không phải màn riêng, nên nút Quay lại vẫn lùi đúng. Dòng đang gõ và đã xem (`[data-dm-live]`) được sửa thẳng, không vẽ lại cả màn. Góc hẹn hò: server/src/social/pairs.js; mỗi khung cảnh là một bộ `--ms-*`. Phòng gọi `#call-room` và nút lối tắt nổi `#edge-bar` nằm ngoài khung app. Đừng đặt thứ gì phải vuốt sát hai mép màn hình: đó là chỗ của cử chỉ Quay lại trên Android và iPhone.

**Thông báo đẩy.** server/src/social/webPush.js (không thư viện, kiểm bằng mẫu RFC 8291 trong socialTest). Chỉ đẩy khi `rooms.isWatching(id)` sai. Đăng xuất phải gọi `push.forget()` trước khi bỏ phiên. Nhãn (`tag`) của bản trang tự báo và bản máy chủ đẩy phải giống nhau, nếu không điện thoại hiện hai lần. iPhone chỉ nhận khi đã cài lên màn hình chính.

**Cửa hàng.** `themes/shop.css`, bộ màu `--sf-*`, họa tiết `--sf-tile` (quả trám, quân cờ, xúc xắc, lá bài, vương miện). Cố ý không dùng gỗ. Ba thẻ trong `TABS` của features/shop.js; thêm rương quà là thêm một thẻ. Sự kiện: shared/data/hub/shopfront.json.

**Màn lớn (từ 1920).** Trước đây ghế khóa ở 1,35 lần và lá bài ở 122px nên màn 2560 trông lọt thỏm. Nay `screenScale(w, h)` (table-engine.js) đặt biến `--ui-k`: khay, nút, chat và bảng dùng `zoom: var(--ui-k)`, bài trên tay nhận qua `handLayout(…, k)`, ghế và chồng bài lớn theo chiều cao mặt nỉ. Thành phần mới trong trận có cỡ cố định thì thêm vào danh sách zoom ở cuối match.css. Phần nào tự tính tọa độ từ con trỏ phải chia cho `currentCSSZoom`.
**Dòng Chảy Ngược.** `.dial.is-reverse` lật bốn mũi tên và kim quay ngược, theo `g.turnDirection`.

**Phản hồi người chơi 25/12/2026.** Máy không biết vai kín; khi chưa có bằng chứng thì chọn theo "linh cảm" đổi mỗi lượt và mỗi ván (`hunch` ở botAI.js), nếu không cả bàn máy cùng dí người đứng đầu danh sách. Hết giờ: `forceResolvePendingTimeout` đỡ hộ bằng `bestGuard`. Vai của mình nằm úp, giữ mới lật (`role-peek.js`, `data-role-hold`, mục `hideRole`). Bảng tổng kết dùng flex cột vì Safari không co hàng `1fr` trong khung chỉ có `max-height`. Thoát giữa trận mà không còn ai thì giữ trận 5 phút (`LEFT_MS`), người khác không thấy. Ghế của mình đang mở ở máy khác là trạng thái `elsewhere` ở sảnh, phải gửi `join_room`; máy cũ nhận `left_room` kèm `moved`.

**Pin (25/12/2026).** Đo bằng số lần vẽ lại lúc ngồi yên chờ lượt: trước 119 lần/giây, sau 1,3. Nguyên nhân là hình có `animation: … infinite`; điện thoại giờ chỉ chạy vài nhịp (cuối eco-perf.css). Thêm hình lặp mãi trong trận thì phải thêm vào danh sách đó. Lớp hiệu ứng chặn ở 60 hình/giây, cảnh sảnh ngủ giữa hai hình. Chế độ Tiết kiệm pin và sổ ghi pin mỗi trận ở `motion/saver.js`.
**Thông báo.** sw.js gộp tin cùng `tag`, cắt tròn ảnh, nút Thích và Trả lời gửi thẳng `/api/push/act` bằng vé (webPush.js `ticketFor`), không mở app. `badge` phải là hình trắng nền trong suốt. iPhone không hỗ trợ nút trên thông báo web.

## Vua Xúc Xắc, nút ngọc và phòng Cờ Caro ô ly

- **Linh vật** `tools/render3d/king.mjs` (`build.mjs king [tư thế]`), nén bằng `tools/fx/king.py`. Đổi linh vật ở `PET` trong `assets-registry.js`; màn tải, biểu tượng tab, `sw.js`, `offline.html` để riêng.
- **Nút chọn nhanh** `quick_gem.webp`, lấp lánh từng đợt 8 giây bằng lớp `is-twinkle` (edge-bar.js), không chạy mãi để đỡ pin.
- **Cờ Caro**: nét bút ở `games/co-caro/pen.js` (`boardArt(id)` vẽ thế cờ, dùng chung cho phòng chờ và hướng dẫn). Trong `guide.co-caro.json`, trường `card` là mã hình.
- **Tên lớp `cr-` chỉ dành cho Cờ Caro.** Màn gọi thoại dùng `cv-`: trước đây trùng tên làm hỏng hàng nút phòng chờ Caro.
- **Màn mở cửa** `motion/boot.js`: linh vật lùi vào cửa, nhỏ dần, rồi `--hole` khoét lỗ tròn trên `.bt-dark` lộ ra sảnh. Không dùng lớp khổng lồ để phóng to vì iPhone tốn bộ nhớ.

## Gói họa tiết, máy quay thưởng, mùa lễ

- **Khung ảnh, khung thẻ, hình nhỏ**: `tools/render3d/packs.mjs` (`build.mjs packs`). **Năm bức cảnh ba khổ**: `packscenes.mjs`. **Hai máy và viên nang**: `machines.mjs`. Nén bằng `tools/fx/packs.py`, `tools/fx/machines.py`.
- Khung ảnh tràn viền: món có `cssVars['--av-out']`, ảnh rộng hơn khung 14% mỗi phía. Khung thẻ là `border-image` cắt 176 trên hình 512, nên họa tiết chỉ đặt ở bốn góc.
- Cảnh sảnh theo gói: `features/pack-scenes.js`, mỗi cảnh một dòng trong `THEMES`. Sóng giọng nói: `features/voice-packs.js`.
- Hiệu ứng khai hỏa: món loại `fx` của Loạn Biển, màu ở `--fx-tint`, hình văng ở `assetOverrides.fx_bit`; `withSkin()` và `scatter()` trong `fx-stage.js`.
- Gói bán ở `packs` trong `catalog.tu-ban.json`. Quay thưởng: `shared/data/shop/gacha.json`, máy chủ `server/src/shop/gacha.js`. Mùa lễ: `shared/data/hub/season.json`.
- Sảnh vẽ lại bất cứ lúc nào, nên hoạt cảnh dài phải chạy trên bản sao gắn vào `body` (xem `show()` trong `features/gacha.js`).
- Lỗi đã gặp: `hall-fx.js` lấy nhịp đầu là 16 ms, nhỏ hơn ngưỡng 31 ms của điện thoại, nên cảnh sảnh không bao giờ hiện trên điện thoại.

## VIP và nạp Kim Cương Sapphire

- Nạp 1.000đ được 1 điểm VIP, sáu bậc, không tụt. Bậc, quà và gói: `shared/data/hub/vip.json`, sửa ở Studio mục "Bậc VIP và gói nạp". VIP chỉ đổi diện mạo và xu, không thêm lợi thế trong trận.
- Máy chủ: `server/src/shop/vip.js` (đơn, bậc, quà ngày), `server/src/shop/vietqr.js` (nội dung mã VietQR), kiểm bằng `server/src/vipTest.js`. Duyệt đơn và cấp VIP là lệnh trong `moderation_db.json`, máy chủ làm đúng một lần cho mỗi lệnh.
- Tài khoản nhận tiền: `shared/data/hub/payment.json`, chỉ nằm trên máy chạy game, không đưa vào kho mã. Chủ game tự nhập ở Studio. Chưa nhập thì trang VIP hiện "sắp mở".
- SePay báo tiền về qua `POST /api/pay/sepay` (`server/src/shop/sepay.js`), cách nối: `docs/HUONG_DAN_SEPAY.md`. Có mã bí mật hoặc token thì tờ chuyển khoản tự đổi sang "Đã nhận".
- Mã QR tự vẽ trên máy người chơi bằng `web-preview/features/qr.js`, không gửi số tài khoản qua trang nào khác.
- Huy hiệu cạnh tên: gọi `vipTag(mã người)` trong `features/vip-tag.js`. Trong bàn dùng được cả mã ghế nhờ `setSeats()`.
- Món quà VIP là món có `vip: 1..6` trong `catalog.tu-ban.json`: không bán, không nằm trong máy quay, đủ bậc là mặc được. Hình "Rồng Vàng" dựng từ bộ `long` trong `packs.mjs` và `packscenes.mjs`, chất liệu vảy rồng là `DRAGO`.
- Kim cương mua thẳng đồ (20 xu bằng 1 kim cương), không đổi ra xu và không dùng để quay quà.
- Luật CSS bắt đầu bằng `.is-open` phải kèm lớp cha. Lịch quà từng viết trống nên viền xanh lan sang nút của thẻ hồ sơ.

## Rớt mạng và nối lại

- `features/link.js`: trong bàn hay đang gọi thì im lặng 7 giây là hỏi máy chủ, 3 giây chưa trả lời báo mạng yếu, 9 giây coi như đứt; thử lại cách nhau nhiều nhất 2,5 giây. Ở sảnh thì thưa hơn cho đỡ tốn pin.
- `features/resend.js`: nước đi bấm lúc mất mạng, hay gửi rồi mà chưa thấy trả lời, được gửi lại khi bàn vẫn đứng đúng chỗ đó. Máy chủ lọc theo `actionId` nên không đánh hai lần. Nước đi của trò mới thì thêm vào `RESEND` trong `app.js`.
- `features/net-bar.js`: dải báo nói rõ lỗi ở máy người chơi hay ở đường tới máy chủ (hỏi `/cdn-cgi/trace`, trang này Cloudflare tự trả lời).
- `api()`: chỉ việc đọc (GET) tự thử lại. Việc gửi không tự gửi lại, tránh mua hay nhắn hai lần.
- Tin qua WebSocket được nén khi địa chỉ có `?z=1`. Chặng nào không chịu tin nén thì máy khách tự về bản thường.
- `scripts/tunnel-watch.mjs` canh đường hầm: mạng đã thông mà cloudflared còn chần chừ thì bật lại ngay. Đo tại máy này: cả 12 lần đứt ngày 24 tới 26/12/2026 đều đi sau lúc WARP báo mất gói.
- Thử: `node server/src/netTest.js`. Thử bằng trình duyệt thì phải thử cả hai kiểu: cắt hẳn, và nghẽn mà không báo đóng.

## Theme của sảnh (26/12/2026)

- Sảnh đổi theme được: `web-preview/themes/hub/`, cách thêm theme ở `README.md` trong đó. Hai theme: `sao` (Đêm Sao, mặc định) và `go` (Quán Gỗ, bản gốc). Phòng chờ và bàn chơi luôn dùng `go` hoặc chất liệu riêng của trò.
- Hướng của Đêm Sao, theo góp ý người chơi: "vibe chill mà năng động, có nhiều ngôi sao trên bầu trời đêm". Nền trời có ngân hà và nhóm bạn quanh bàn cờ, khung chàm hơi trong bo 24px, nút có gờ dưới bấm là lún, chữ Baloo 2 viết thường, icon nhiều màu viền mực chàm ba mảng sáng tối.
- Màn mới: lấy màu từ `--pg-*`, icon từ `icon()` hay `Assets.icon()`, hình tiền từ `markUrl()`. Đừng viết cứng màu nâu, vàng đồng; lỡ có thì chạy lại `python tools/themes/recolor.py sao`.
- `recolor.css` viết bằng `:where()` để không nặng ký hơn bản gốc, nếu không trạng thái bật và chọn bị đè.

## Vẽ lại, thoại và cuộc gọi (26/12/2026)

- Sảnh nay vẽ bằng `patch()` như trong trận: chỉ sửa chỗ khác nhau. Nút gắn sự kiện phải dùng `{ signal }` hoặc bắt ở `document`; đổi màn thì `data-key` của `<main>` khác nên dựng mới. Đo trên máy chậm 6 lần: gạt một nút trong Cài đặt từ 554 ms còn 229 ms, cửa hàng để yên từ giật liên tục còn 0.
- Ô xem trước cảnh nền và sóng giọng: chỉ ô đang chọn mới động, còn lại vẽ một hình rồi đứng yên.
- Cài đặt (`themes/settings.css`) không còn mã màu viết cứng, mọi màu lấy từ `--pg-*`.
- Báo mic hỏng: im lặng không phải là hỏng. Điện thoại không xét; máy tính chỉ báo khi tiếng gốc là số 0 tròn trĩnh ba giây và có người đang nghe, mỗi mic một lần.
- Mic: `features/voice-polish.js` và `lb-voice` trong `voice-worklet.js` làm giọng to đều (tới +24 dB), cắt ù, thêm độ rõ, chặn đỉnh. Phần xử lý ngừng thì tự về tiếng gốc. Mic bị ngắt không phải do người chơi bấm thì tự mở lại khi quay về (`restore`, `checkFlow`).
- Chuông: `features/ringer.js`, âm thanh do `tools/audio/call_tones.py` tổng hợp. Hình phần gọi: `features/call-glyphs.js`.
- Thanh mua hàng: mỗi loại tiền một nút chỉ có hình và số, bấm xong mới hiện nút xác nhận (`payRow` trong `features/shop.js`).

## Gói đời hai, lời nói cạnh ghế, cỡ bàn (26/12/2026)
- **Mười gói đời hai** vẽ véc tơ bằng `tools/packs/` (`cast.mjs` nhân vật, `scenes.mjs` cảnh, `rings.mjs` khung): `node tools/packs/build.mjs <tạm>` rồi `python tools/packs/pack.py <tạm>`, sau đó `python tools/packs/catalog.py` ghi vào cửa hàng (giữ giá đã đặt). Bài học từ mẫu Discord: mỗi gói một nhân vật, khung tròn tràn viền, ít màu mà mạnh, một hình lớn nhảy ra trên thẻ (`profile_effect`, `themes/skin-pop.css`). Món có `"gacha": false` không nằm trong máy quay thưởng.
- **Lời nói cạnh ghế** ở `features/say.js`: một lớp riêng, thử bốn phía và ba bề rộng, chọn chỗ ít che nhất. Ghế nào có `data-voice-id` là tự có.
- **Cỡ bàn**: `setTableSize` trong `table-engine.js`, `handLayout(..., size)`; người chơi chỉnh ở Cài đặt, trang Bàn chơi, hoặc thanh `.mt-size` ngay trên bàn.
- **Tiếng từng người**: `personRow` trong `voice.js`, nhớ theo người ở `tb_voice_people`, chỉ có tác dụng trên máy người nghe.
- **Lá Phá Hoại**: sự kiện `toss` có `by` thì diễn `axeChop` (`fx-props.js`); rìu và thùng dựng khối ở `tools/render3d/fx.mjs`.

## Lọc ồn, tai nghe và người vắng mặt (26/12/2026)
- **Lọc ồn** chạy ngay trên máy người nói: lớp `Denoise` trong `features/voice-worklet.js` (đoán nền theo từng dải tần, giảm phần không giống giọng, cổng chỉ mở khi nghe ra độ cao giọng người). Người chơi chỉnh ở Cài đặt, trang Thoại: `noiseLevel` 0 tới 100, mặc định 70. Đổi mức gửi thẳng vào bộ xử lý (`retone`), không mở lại mic.
- Ngưỡng "giống giọng" là 0,55. Để 0,3 thì tiếng ồn lọt từng cụm làm mic tự mở 63% thời gian. Máy đuối thì bộ lọc tự tắt để tiếng khỏi rè (`slow`).
- **Thử mic** thu bản chưa lọc rồi chạy lại qua `polishClip`, nên đổi mức là nghe lại được ngay.
- **Tai nghe Bluetooth**: mỗi lần mở mic là tai nghe đổi chế độ và máy báo "vừa cắm rút". Vì vậy không mở lại mic theo từng lần báo, chuyển từ bàn sang cuộc gọi thì giữ mic nhưng khóa tiếng (`park`), và tự mở lại thì giãn dần 0,4 / 1,5 / 5 / 12 giây. Lệnh `pause` của máy khi trang đang mở là do tai nghe, không phải người chơi bấm (`voice-keep.js`). Bộ xử lý mic không gắn vào loa nào (`sinkId: none`).
- **Người vắng** (`roomManager.js`): điện thoại mở ứng dụng khác hoặc ra sảnh giữ ghế thì tới lượt bàn chờ 20 giây (`COVER_MS`) rồi máy đi hộ tới khi họ về. Máy tính đổi tab vẫn tính là ngồi ở bàn, giữ đủ giờ lượt. Trò hai người vẫn chờ 60 giây rồi đối thủ chọn.
- **Tai nghe cạnh tên** (`--ear-mark` ở `themes/features.css`, màu lấy từ `--ear`) là người chỉ nghe. Nút nghe là `hp_on`, `hp_off`, vẽ bằng `tools/packs/speaker.mjs`, mỗi theme một chất liệu đi cặp với micro. Mở mic thì chỉ có sóng giọng.
- **Mặt dây chuyền giấu vai** (`.lk` trong `deck.css`, hình ở `tools/packs/locket.mjs`): ba lớp thân, chân dung, nắp hai mặt; nắp xoay quanh bản lề trên 124 độ có đà nảy, sau lưng là quầng sáng, văng tám hạt. Chỉ chạy khi `html.is-role-peek`.
- **Tên thuyền trưởng** ghi kiểu "Bart Vỏ Sắt" ở `shared/data/characters.json`; ghế tách từ đầu tiên làm tên gọi (`captainPlate` trong `arena.js`), nên tên gọi luôn phải là một từ.
