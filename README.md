# Dust & Lead — Wild West Card Game (Web / iOS / Android)

Dự án game bài cao bồi ẩn vai đa nền tảng (IP-safe để phát hành **Web, App Store và Google Play**), giữ nguyên chiều sâu cơ chế của bộ gốc và **toàn bộ 9 bản mở rộng + Promo**.

## Cấu trúc dự án

- `shared/data/` — Toàn bộ dữ liệu JSON (bộ gốc + 9 mở rộng + Promo):
  - `expansions.json` (11 gói nội dung)
  - `roles.json` (4 vai trò ẩn: Marshal, Deputy, Bandit, Drifter)
  - `characters.json` (76 nhân vật)
  - `cards.json` (63 định nghĩa lá bài chơi & trang bị)
  - `events.json` (38 lá sự kiện: Solar Zenith, Pocket of Fate, Frontier Circus)
  - `train.json` (Đầu tàu, 16 toa tàu, 13 ga tàu)
  - `legends.json` (16 nhân vật Huyền thoại + 16 Feat)
- `server/` — Game server **Node.js thuần (0 dependency)** có REST catalog API, WebSocket real-time, quản lý phòng & Bot AI.
- `app/` — Ứng dụng **Flutter** chạy chung 1 codebase cho Web, iOS và Android.

## 1. Chạy Game Server (chạy được ngay)

```powershell
cd c:\Users\congk\bang\server
node src/selfTest.js   # Chạy thử 1 ván 6 Bot AI bật toàn bộ mở rộng
node src/index.js      # Mở server ở http://localhost:8080 và ws://localhost:8080/ws
```

## 2. Chạy Flutter Client (Web / iOS / Android)

Máy hiện tại chưa có `flutter` trên `PATH`. Sau khi cài [Flutter SDK](https://docs.flutter.dev/get-started/install):

```powershell
cd c:\Users\congk\bang\app
flutter create . --platforms=web,android,ios
flutter pub get
flutter run -d chrome      # Chạy bản Web
# hoặc: flutter build apk  # Android
# hoặc (trên macOS): flutter build ios
```
