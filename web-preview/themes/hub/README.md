# Theme của sảnh

Mỗi theme là **một thư mục** ở đây, cộng một thư mục hình ở `assets/platform/themes/<mã>/`. Sảnh, hồ sơ, cửa hàng, chat, cài đặt đều đổi theo. Phòng chờ và bàn chơi giữ chất liệu riêng của từng trò, không theo theme.

| Theme | Mã | Có gì |
|---|---|---|
| Đêm Sao | `sao` | Trời đêm nhiều sao, khung bo mềm, bộ icon vẽ mới |
| Quán Gỗ | `go` | Gỗ óc chó và đồng khắc, là bản gốc |

## Trong một thư mục theme

| File | Việc |
|---|---|
| `intro.css` | Màn mở đầu: nền hai cánh cửa, cách logo ghép lại và xoay, cách logo tách ra lúc vào sảnh, thanh tải. `.bt-spin` là cả ngôi sao, `.bt-sway` là đung đưa lúc chờ, `.p1` tới `.p4` là bốn mảnh, `.bt-k u` là ba nét chữ K, `b` là bề dày. Chỉ đổi `transform` và `opacity`, mỗi phần tử một chuyển động. Đặt `--parts`, `--side-img` (hình do `tools/themes/brand_parts.py` cắt), `--ring` (vòng sáng), `--door` (cửa mở trễ bao lâu); `--out` do `motion/boot.js` đặt, là lúc bốn mảnh tách ra. Chỉ dùng lớp `#boot .bt-*`. Nạp trước lần vẽ đầu nên phải nhẹ |
| `theme.js` | Tên, lời giới thiệu, ảnh nhỏ, thư mục icon, chữ hiệu. Phần để trống thì dùng bản gốc |
| `tokens.css` | Màu, phông chữ, đường dẫn hình, chất liệu nút và khung. **Đổi màu cả sảnh chỉ sửa ở đây** |
| `style.css` | Dáng riêng của từng mảng, chỉ ghi chỗ khác bản gốc |
| `recolor.css` | Tự sinh, đổi màu nâu và đồng viết cứng trong CSS chung sang tông của theme. Đừng sửa tay |

`go` không có `style.css` và `recolor.css`, vì kiểu dáng của nó chính là CSS chung.

## Thêm một theme

1. Chép thư mục `sao` thành `<mã>`, thay `[data-hub='sao']` bằng `[data-hub='<mã>']`, sửa `theme.js`.
2. Đặt hình vào `assets/platform/themes/<mã>/`: `scene/`, `ui/`, `icons/` (tên file trùng với `assets/platform/icons`), `word/`, `preview.webp` 480x300.
3. Thêm tông vào `TONES` trong `tools/themes/recolor.py`, chạy `python tools/themes/recolor.py <mã>`.
4. Thêm một dòng import và một mục vào `LOOKS` ở `index.js`, ba dòng `<link>` vào `web-preview/index.html`, và mã theme vào ô "Theme mặc định của sảnh" trong `server/src/content/hubSchema.js`.
5. Viết `intro.css` cho màn mở đầu và khai `brand: { logo, small }` trong `theme.js`. Hình logo vẽ bằng `tools/themes/brand.py`: bốn mảnh cắt chung một bộ số nên logo phải giữ đúng khung 187 đơn vị. Không sửa `index.html`. `looksTest` báo lỗi khi thiếu file.

## Theme nào được dùng

Người chơi chọn trong Cài đặt, mục Giao diện. Chưa chọn thì theo mặc định của chủ game (Studio, "Bộ khung giao diện"). Chưa đặt nữa thì là `DEFAULT` trong `index.js`, từ 26/12/2026 là Đêm Sao. Máy chủ luôn gửi lựa chọn đầu tiên của ô đó trong `hubSchema.js`, nên đổi mặc định phải đổi cả hai chỗ. Phần chọn nằm ở `look.js`.

Sửa CSS chung có thêm màu nâu hay vàng đồng thì chạy lại `recolor.py`. Hình của Đêm Sao vẽ bằng `tools/themes/sao/` (cảnh: `scene.py`, icon và nút: `art.mjs` rồi `pack.py`).
