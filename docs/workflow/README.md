# Quy trình làm việc

Viết ngày 26/12/2026, từ cách làm của hai ngày 25 và 26/12. Mục đích: ai vào làm, người hay model nào, cũng ra cùng một chất lượng và không giẫm lên việc của nhau.

## 1. Đi hết một việc

1. **Hiểu việc.** Nói lại bằng một câu: người chơi sẽ thấy gì khác. Lời nhờ thường đọc bằng giọng nói nên có chữ sai, hãy đoán theo ngữ cảnh. Chỉ hỏi khi hai cách hiểu dẫn tới hai kết quả khác hẳn nhau.
2. **Tìm nguyên nhân trước khi sửa.** Lỗi thì phải dựng lại được lỗi đó. Bài thử tốt là bài thử hỏng trên mã cũ và qua trên mã mới.
3. **Tạo chỗ làm riêng.** `node scripts/workflow.mjs new <tên> --mang <mảng>`. Lệnh chép nguyên bản đang chạy sang thư mục `gamestore-viec/<tên>` nằm cạnh dự án, không chép dữ liệu người chơi và mã bí mật. Đừng dùng `git worktree` hay `git checkout`: bản đang chạy có rất nhiều thay đổi chưa commit, git không có những thay đổi đó.
4. **Sửa, xem, sửa tiếp.** `run` mở game thử với hai tài khoản giả đã kết bạn, mỗi tài khoản 50.000 xu và 5.000 kim cương. Xem ở 1366x820, 390x844, 844x390, và cả hai theme nếu là màn ở sảnh.
5. **Tự kiểm.** `check` phải ra "Đạt". Nó in thêm những việc máy không thử hộ được, phải tự làm hết.
6. **Lấy thay đổi của người khác.** `sync`. Hai bên cùng sửa một file thì máy gộp, chỗ nào đụng nhau thì phải gộp tay.
7. **Đưa lên.** `ship` để xem trước, `ship --that` để làm thật. Lệnh tự sao lưu, tự đổi số phiên bản, tự ghi nhật ký, và từ chối nếu bản chạy vừa bị người khác sửa. Hỏng thì `undo`.
8. **Ghi lại kinh nghiệm** (mục 5), rồi **báo lại.** Đã xong gì, đã thử ở đâu, chỗ nào chưa thử. Gửi ảnh chụp nếu là giao diện.

Sửa file trong `server/` thì phải khởi động lại máy chủ. Chỉ làm khi `http://localhost:8080/api/rooms` báo `"activeGames":0`, bằng `node scripts/run-online.mjs restart`. Sửa file trong `web-preview/` thì không cần, người đang chơi không bị ngắt.

## 2. Mảng nào ra mảng đó

Bản đồ nằm ở [areas.json](areas.json). Mỗi file thuộc đúng một mảng, là file dùng chung, hoặc là file khóa. Xem bằng `node scripts/workflow.mjs map <file>`.

| Khi làm | Mảng | Dễ lấn nhầm sang |
|---|---|---|
| Mic, lọc ồn, thoại trong bàn | `thoai-ban` | `goi-ban-be`: cuộc gọi dùng chung đường thoại, phải thử lại, nhưng không sửa file của nó |
| Gọi riêng, chuông | `goi-ban-be` | `thoai-ban` |
| Sóng giọng, bong bóng lời nói | `song-giong` | `thoai-ban`: phần này chỉ vẽ, không đụng vào tiếng |
| Nhạc nền, tiếng bài | `am-thanh-game` | ba mảng trên |
| Cửa hàng đẹp hơn | `cua-hang` | `tien-gia`: giá và ví |
| Khung, biển tên, bìa hồ sơ | `do-trang-tri` | `cua-hang`: chỉ là nơi bày |

Cần sửa file ngoài mảng thì dừng lại nghĩ: có cách nào làm trong mảng mình không? Thật sự cần thì `borrow <file>` và nói lý do khi báo lại. Mượn file nào là phải thử cả mảng của file đó.

## 3. Vì sao sửa một chỗ mà mọi màn cùng đổi

Đây là phần quan trọng nhất để giữ. Đừng viết tay thứ đã có nguồn.

| Muốn đổi | Sửa ở | Tự lan ra |
|---|---|---|
| Màu, phông, bo góc của sảnh | `web-preview/themes/hub/<theme>/tokens.css`, các biến `--pg-*` | Mọi màn ở sảnh |
| Màu của cửa hàng | Bộ `--sf-*`: bản gốc ở đầu `themes/shop.css`, bản Đêm Sao ở `themes/hub/sao/style.css` | Mọi thẻ của cửa hàng |
| Nút, khung, bảng, công tắc | `web-preview/features/page-kit.js` và `themes/pages.css` | Hơn 35 file |
| Đường dẫn hình | `web-preview/assets-registry.js` | Mọi nơi gọi `Assets.*` |
| Món đồ, giá, gói | `shared/data/shop/*.json` | Cửa hàng, tủ đồ, quay thưởng, Studio |
| Một mục Cài đặt | Một dòng trong `GROUPS` ở `features/settings.js` | Trang Cài đặt ở sảnh, phòng chờ, trong trận |
| Skin của người chơi | `features/skin-tag.js` | Chat, bạn bè, phòng chờ, trận, xếp hạng |
| Nội dung sự kiện, hướng dẫn | Studio (8081, từ xa là `/studio/`), lưu vào `shared/data/hub/` | Máy chủ báo qua WebSocket, máy người chơi tự cập nhật, không cần tải lại |

Hai file tự sinh, đừng sửa tay: `themes/hub/*/recolor.css` (từ `tools/themes/recolor.py`) và `docs/API.md` (từ `scripts/api-docs.mjs`). `check` tự chạy hộ.

Màn vẽ lại bằng `patch()` (`motion/patch.js`): chỉ sửa chỗ khác nhau. Vì vậy nút bấm bắt sự kiện bằng `delegate()` ở `document`, không gắn vào từng nút. Hoạt cảnh dài phải chạy trên bản sao gắn vào `body`, nếu không lần vẽ sau sẽ cắt ngang.

## 4. Gu thiết kế của chủ dự án

- Vui, dễ thương, nét tròn, sơn tay, viền mực, hai tới ba mảng sáng tối. Theme mặc định của sảnh là Đêm Sao: nền chàm tím, chữ trắng tím nhạt. **Vàng chỉ dành cho nút chính, thứ đang chọn, và tiền.**
- Không thích: hộp phẳng viền neon, viên thuốc bo tròn hết cỡ khắp nơi, emoji, bảng tự bật giữa màn hình, và những thứ nhìn ra ngay là do máy tạo.
- Hiệu ứng phải kể đúng chuyện của nó (Phá Hoại thì có rìu bổ thùng), nhiều lớp, có chất liệu. Chuẩn để so là hiệu ứng bấm Sẵn sàng.
- Phòng chờ và bàn chơi mang chất liệu riêng của từng trò. Sảnh, hồ sơ, cửa hàng thì theo theme.
- Bố cục bằng Grid, Subgrid, Container Queries, `clamp()`. Flexbox chỉ cho một hàng nút nhỏ. Chừa `env(safe-area-inset-*)`. Nút bấm trên điện thoại tối thiểu 44x44.
- Chữ có dấu tiếng Việt không được cắt đầu: `line-height` từ 1.2 trở lên.
- Hình lặp mãi làm nóng máy. Điện thoại chỉ cho chạy vài nhịp, xem `themes/eco-perf.css`.
- Duyệt bằng mắt: chụp từng nấc thời gian, ghép thành một ảnh, xem rồi mới gửi.

## 5. Ghi lại kinh nghiệm, việc nào cũng vậy

Chủ dự án dặn ngày 26/12/2026: làm được việc gì tốt thì phải ghi lại vào quy trình. Vì vậy:

- **Trước khi làm:** đọc [KINH_NGHIEM.md](KINH_NGHIEM.md).
- **Trước khi đưa lên:** thêm lỗi vừa gặp và cách làm vừa thấy hiệu quả vào file đó. Lệnh `check` sẽ nhắc nếu chưa ghi. Việc quá nhỏ, không có gì mới thì được bỏ qua, nhưng phải nói ra.
- Chi tiết kỹ thuật dài (công cụ vẽ, cách dựng hiệu ứng) thì ghi vào `docs/DESIGN_AND_ANIMATION_MEMORY.md`, ở sổ kinh nghiệm chỉ để một dòng.

## 6. Quyền riêng tư của người chơi

- Email, địa chỉ mạng, mã phiên, mã Google không được có trong dữ liệu gửi cho người khác. Thêm đường API mới thì chỉ trả đúng những trường cần hiện.
- Mic tắt là không gửi tiếng nào. Đoạn thu ở nút Thử mic chỉ nằm trong bộ nhớ của trang.
- Tin riêng và ghi âm chỉ hai người trong cuộc trò chuyện đọc được, máy chủ kiểm chứ không dựa vào giao diện.
- Không chép `server/data/` ra ngoài, không in email hay mã người chơi vào báo cáo.
