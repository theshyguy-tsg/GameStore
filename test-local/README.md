# Chạy thử Tụ Bàn trên máy

## Windows

1. Khi mới clone, đặt `node.exe` của Node.js 22.13 trở lên trong `test-local/`, cạnh `Start-TuBan.cmd`. Nếu đã có file này, bỏ qua bước đầu.
2. Nhấp đúp **Start-TuBan.cmd**. Giữ cửa sổ lệnh mở và đợi thông báo sẵn sàng.
3. Vào [http://127.0.0.1:8080/](http://127.0.0.1:8080/). Chọn **Loạn Biển**, tạo bàn, bật **Biển Trưa**, **Biển Động** hoặc cả hai và thêm bot.
4. Nhấp đúp **Stop-TuBan.cmd** hoặc nhấn `Ctrl+C` trong cửa sổ server để dừng.

Nếu cổng 8080 bận, mở PowerShell trong thư mục này, chạy `.\Start-TuBan.cmd 8090` rồi vào [cổng 8090](http://127.0.0.1:8090/). Dừng bằng `.\Stop-TuBan.cmd 8090` hoặc `Ctrl+C`.

## Dùng Node.js có sẵn

Từ thư mục gốc repo, chạy `node test-local/run-local.mjs`. Dừng bằng `Ctrl+C` hoặc `node test-local/run-local.mjs --stop`. Có thể thêm số cổng ở cuối cả hai lệnh.

## Khi sửa code

- **Backend và dữ liệu luật** — Dừng rồi mở lại server. Mỗi lần khởi động, launcher sao chép mã từ `server/src/` vào `test-local/runtime/<cổng>/server/src/`. Sửa mã gốc để thay đổi được giữ lại.
- **Giao diện** — Launcher đọc trực tiếp `web-preview/`. Nhấn `Ctrl+F5` để tải lại.
- **Dữ liệu thử** — Mỗi cổng dùng SQLite, log, bản sao lưu và ảnh tải lên riêng trong `runtime/<cổng>/`. Server chỉ lắng nghe ở `127.0.0.1` và bỏ qua `server/.env`. Git bỏ qua `node.exe` và `runtime/`.

[Luật hai bộ](../docs/rules/Biển%20Trưa%20và%20Biển%20Động.md) · [Kiểm thử 300 ván](../docs/tests/LOAN_BIEN_EVENTS_2026-12-26.md)
