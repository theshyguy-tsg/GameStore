# Tụ Bàn · Loạn Biển

Loạn Biển là trò chơi bài ẩn vai trên Tụ Bàn. Bản Web dùng server Node.js, hỗ trợ người chơi và bot cùng bàn. Hai bộ sự kiện **Biển Trưa** và **Biển Động** có thể chơi riêng hoặc trộn chung.

## Chơi thử và tài liệu

Trên Windows, mở thư mục `test-local`, chạy `Start-TuBan.cmd` rồi vào [Tụ Bàn local](http://127.0.0.1:8080/). Dùng `Stop-TuBan.cmd` để dừng. Xem [hướng dẫn cài đặt lần đầu](test-local/README.md).

[Mục lục](docs/README.md) · [Luật chơi](docs/rules/) · [Tài liệu kỹ thuật](docs/code/) · [Báo cáo kiểm thử](docs/tests/)

## Cấu trúc dự án

- [games/loan-bien/data](games/loan-bien/data/) — Dữ liệu Loạn Biển mà [server Node.js đọc](server/src/dataLoader.js). Cấu hình bộ mở rộng nằm trong `expansions.json`, tên và chú thích sự kiện nằm trong `events.json`.
- [server/src](server/src/) — API, WebSocket, quản lý phòng, luật chơi và bot. Xem [cách xử lý 28 sự kiện](docs/code/LOAN_BIEN_EVENTS.md).
- [web-preview](web-preview/) — Giao diện sảnh và bàn chơi trên trình duyệt.
- [shared/data](shared/data/) — Dữ liệu dùng chung, gồm nội dung sảnh và cửa hàng.
- [app](app/) — Ứng dụng Flutter cho Web, iOS và Android.

## 1. Chạy Game Server (chạy được ngay)

```powershell
cd server
node src/selfTest.js   # Chạy thử 1 ván 6 Bot AI bật toàn bộ mở rộng
node src/index.js      # Mở server ở http://localhost:8080 và ws://localhost:8080/ws
```

## 2. Chạy Flutter Client (Web / iOS / Android)

Sau khi cài [Flutter SDK](https://docs.flutter.dev/get-started/install), chạy các lệnh sau từ thư mục gốc repo.

```powershell
cd app
flutter create . --platforms=web,android,ios
flutter pub get
flutter run -d chrome      # Chạy bản Web
# hoặc: flutter build apk  # Android
# hoặc (trên macOS): flutter build ios
```
