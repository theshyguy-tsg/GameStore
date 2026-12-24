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
