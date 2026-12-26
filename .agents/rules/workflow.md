---
trigger: always_on
---

# Quy trình bắt buộc

Đọc `AGENTS.md` ở thư mục gốc trước khi sửa. Tóm tắt:

- Thư mục gốc là game đang chạy thật. Không sửa trực tiếp ở đó: `node scripts/workflow.mjs new <tên-việc> --mang <mảng>` rồi làm trong thư mục vừa tạo.
- Chỉ sửa file thuộc mảng đã khai báo. Cần file dùng chung thì `borrow` và nói rõ lý do.
- Trước khi báo xong: `node scripts/workflow.mjs check` phải ra "Đạt", và đã tự mở game xem ở máy tính lẫn điện thoại.
- Đọc `docs/workflow/KINH_NGHIEM.md` trước khi làm; làm xong thì ghi thêm lỗi đã gặp và cách làm hiệu quả vào đó.
- Không đổi giá, tỉ lệ, luật chơi, dữ liệu người chơi khi chủ dự án chưa đồng ý.
- Chỗ nào `studio-pipeline.md` nói khác `docs/workflow/` thì theo `docs/workflow/`.
