# Backlog — Hệ thống nạp VIP (CH Play & Quét QR)

> **Trạng thái:** Đã có VIP sáu bậc và nạp Kim Cương Sapphire bằng mã VietQR, chủ game duyệt tay trong Studio (25/12/2026, xem mục VIP trong `DESIGN_AND_ANIMATION_MEMORY.md`). SePay tự đối soát đã nối (`docs/HUONG_DAN_SEPAY.md`). Việc còn lại: Google Play Billing.

## Mục tiêu
Xây dựng hệ thống nạp **Lam Ngọc (`sapphire`)** và gói **VIP** cho nền tảng **Tụ Bàn**, hỗ trợ 2 kênh thanh toán chính:
1. **Google Play Billing (CH Play):** dành cho bản app Android (TWA / Capacitor / Flutter).
2. **Quét mã QR ngân hàng (VietQR / SePay / PayOS / Casso webhook):** dành cho người chơi Web & Mobile browser.

## Nền tảng DB đã chuẩn bị sẵn
- Đã có cột `sapphire` (Lam Ngọc) trong bảng `users` (`hubStore.getSapphire`, `hubStore.adjustSapphire`).
- Đã có `currency` (`'coins' | 'sapphire'`) và chống cộng trùng `refId` (idempotency) trong `wallet_ledger`.

## Các hạng mục sẽ thiết kế ở giai đoạn triển khai
- Bảng `payment_orders` (`orderId`, `userId`, `channel: 'google_play' | 'vietqr'`, `sku`, `amountVnd`, `sapphireAmount`, `status: 'pending' | 'paid' | 'failed' | 'refunded'`, `providerRef`, `rawPayload`, `createdAt`, `paidAt`).
- Bảng `vip_subscriptions` (`userId`, `tier`, `startedAt`, `expiresAt`, `sourceOrderId`).
- Webhook xác thực chữ ký HMAC (VietQR) và xác thực `purchaseToken` qua Google Play Developer API.
- Bất biến kinh tế: chỉ cộng `sapphire`/VIP đúng 1 lần theo `refId = orderId` khi server xác nhận giao dịch thành công (server-authoritative).
- Giao diện Cửa hàng gói nạp + màn hình quét QR + trạng thái đối soát realtime qua WebSocket.
