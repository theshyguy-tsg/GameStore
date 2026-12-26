# Đọc file này trước khi sửa bất cứ thứ gì

Dự án **Tụ Bàn** (kho board game tiếng Việt) và trò chính **Loạn Biển**. Có nhiều người và nhiều model cùng làm. Trả lời chủ dự án bằng **tiếng Việt**, câu ngắn, nói thẳng việc đã xong tới đâu và chỗ nào chưa thử.

## Bốn điều không được quên

1. **Thư mục gốc là game đang chạy thật.** Sửa một file ở đây là người chơi thấy ngay. Luôn làm trong chỗ riêng.
2. **Mỗi việc chỉ đụng mảng của nó.** Làm thoại trong bàn thì không sửa gọi bạn bè. Lệnh `check` sẽ báo khi sửa lấn.
3. **Chưa thử thì chưa nói là xong.** Phải mở game lên, bấm thật, ở máy tính và điện thoại.
4. **Làm xong thì ghi lại.** Lỗi đã gặp và cách làm hiệu quả vào [docs/workflow/KINH_NGHIEM.md](docs/workflow/KINH_NGHIEM.md), để người sau không phải mò lại.

## Bốn bước cho mọi việc

```
node scripts/workflow.mjs map                                  xem các mảng
node scripts/workflow.mjs new <tên-việc> --mang <mảng>         tạo chỗ làm riêng, rồi mở thư mục đó
node scripts/workflow.mjs run                                  mở game thử ở http://localhost:8097
node scripts/workflow.mjs check                                tự kiểm, phải ra "Đạt"
node scripts/workflow.mjs ship                                 xem trước; thêm --that mới đưa lên thật
```

## Tự đưa lên, hay phải hỏi

| Tự làm rồi báo | Phải hỏi chủ dự án trước |
|---|---|
| Sửa lỗi, chỉnh giao diện họ vừa nhờ, dễ lùi lại | Thiết kế lại lớn (gửi ảnh cho họ duyệt) |
| | Luật chơi, chỉ số lá bài |
| | Giá, tỉ lệ quay thưởng, quà, ví, VIP |
| | Dữ liệu người chơi, xóa bất cứ thứ gì |
| | Khởi động lại máy chủ khi đang có trận |
| | Commit, đẩy lên GitHub |

Không bao giờ: ghi mã bí mật hay số tài khoản vào file, vẽ hoặc thay nhân vật thuyền trưởng, chép hình của Discord hay phim ảnh, sửa file khóa (danh sách ở `docs/workflow/areas.json`).

## Đọc tiếp

- [docs/workflow/README.md](docs/workflow/README.md): quy trình đầy đủ, cách mọi thứ tự đồng bộ.
- [docs/workflow/KINH_NGHIEM.md](docs/workflow/KINH_NGHIEM.md): lỗi đã gặp và cách làm hiệu quả. Đọc trước, ghi thêm sau.
- [docs/workflow/CUA_HANG.md](docs/workflow/CUA_HANG.md): bàn giao phần cửa hàng.
- [docs/DESIGN_AND_ANIMATION_MEMORY.md](docs/DESIGN_AND_ANIMATION_MEMORY.md): cách làm hình, chất liệu, hiệu ứng.
- [web-preview/themes/hub/README.md](web-preview/themes/hub/README.md): theme của sảnh.
- `docs/workflow/NHAT_KY.md`: ai vừa đưa gì lên.

Tài liệu cũ nói khác thì theo `docs/workflow/`. Riêng câu "mọi màn dùng gỗ và đồng" nay chỉ đúng cho theme Quán Gỗ và phòng chơi.
