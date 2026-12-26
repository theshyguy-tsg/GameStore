# Việc đang chờ người nhận

Dành cho Gemini hoặc model khác. Đọc [AGENTS.md](../../AGENTS.md) trước, mỗi mục làm trong một chỗ riêng (`node scripts/workflow.mjs new <tên> --mang <mảng>`). Xong mục nào thì xóa mục đó khỏi đây và ghi một dòng vào `NHAT_KY.md`.

## 1. Nút mic và loa theo chất liệu của từng trò

**Muốn:** nhìn nút là biết đang ở trò nào. Giữ nguyên vị trí, cỡ và cách hoạt động.

| Trò | Chất liệu | Đang có |
|---|---|---|
| Loạn Biển | Đồng và da | `assets/platform/icons/{hp_on,hp_off,mic_on,mic_off}.png` |
| Cờ Caro | Nét bút xanh đỏ trên giấy | nét trong `games/co-caro/pen.js`, cần vẽ lại cho cùng cỡ nét với chữ X, O |
| Tắc Kè | Tre, dây lá buộc, nét mực dày | chưa có, đang mượn bộ đồng |
| Bắn Tàu | Gỗ thuyền, đồng, dây thừng | chưa có, đang mượn bộ đồng |
| Sảnh Đêm Sao | Trắng tím, xanh ngọc | `assets/platform/themes/sao/icons` |

**Bốn trạng thái, thiếu một là chưa xong:** nghe bật, nghe tắt, mic bật, mic tắt. Trạng thái tắt phải nhận ra được khi nhìn đen trắng (có gạch chéo), không chỉ đổi màu. Đang nói và chỉ nghe là dấu cạnh tên, lấy màu từ biến `--ear` của theme trò, không phải hình riêng.

**Làm:** thêm bộ hình vào `tools/packs/speaker.mjs`, xuất PNG 96 x 96 dưới 30 KB vào `assets/games/<slug>/icons/`, rồi để bàn của trò đổi hình khi vẽ hàng nút (Cờ Caro làm mẫu bằng `penned()` trong `pen.js`). **Không đụng** `features/voice*.js`, `voiceButtons` trong `app.js` và lớp bật tắt.

**Thử:** 390 x 844 và 1366 x 768, đủ bốn trạng thái, ở phòng chờ và trong ván; hai máy nghe được nhau.

## 2. Hộp game Bắn Tàu và chỗ còn dùng Vua Xúc Xắc

- **Hộp Bắn Tàu** (`assets/platform/hub/boxes/ban-tau/`) còn vẽ tàu chiến thép, trong khi bàn chơi nay là thuyền gỗ buồm nâu, chum sành, đèn biển đá. Vẽ lại bìa theo đúng hình trong bàn, lấy tàu từ `tools/render3d/bantau.mjs`.
- **Mở gói quà** (`gacha/stage.js`, hằng `PET`) còn dùng mặt Vua Xúc Xắc. Thay bằng logo sao khế lấy qua `Assets.brandMark(size)`.
- Logo và màn mở đầu theo theme **đã xong**: mỗi theme khai `brand` trong `theme.js` và có `intro.css` cạnh đó, xem [README của theme](../../web-preview/themes/hub/README.md). Không viết đường dẫn logo ở chỗ khác.

## 3. Chữ của sảnh, Cờ Caro và Loạn Biển

Tách theo [CHU_VA_NGON_NGU.md](CHU_VA_NGON_NGU.md), mỗi lần một mảng. Tắc Kè là mẫu.
