# Backlog: vận hành khi ra bản chính thức

> **Trạng thái:** để sau. Người dùng quyết định ngày 2026-12-24: game đang là bản beta, chưa làm phần này.
> **Khi nào làm:** khi Loạn Biển đủ tính năng và các game khác trong Tụ Bàn đã xong. Lúc đó nhắc lại người dùng.

## Việc đã hoãn: bản sao dữ liệu ở ngoài máy
- **Vì sao cần:** máy chủ, dữ liệu và mọi bản sao lưu đang nằm trên cùng một ổ cứng (C và D cũng chung ổ). Hỏng ổ là mất hết.
- **Đã có sẵn:** máy chủ tự sao lưu trong máy khi bản gần nhất quá 6 giờ (`server/src/db/backup.js`). Phần chép ra ngoài cũng viết xong, đang tắt.
- **Khi làm:** chọn nơi chép (OneDrive, USB, máy chủ thuê), chạy `node scripts/backup.mjs copy-to <thư mục>`, rồi thử phục hồi từ bản đó một lần.
- **Lưu ý:** bản sao có email và tin nhắn của người chơi. Ứng dụng OneDrive trên máy đang tắt, bật lên thì nó đồng bộ cả thư mục.
- **Nên làm sớm hơn nếu:** bắt đầu bán vật phẩm hoặc nhận tiền thật.

## Đề xuất liên quan, chưa quyết
- Chuyển máy chủ khỏi máy tính ở nhà, có cảnh báo khi tên miền ngừng chạy.
- Gộp file code và giao diện, giữ sẵn trên điện thoại để mở nhanh hơn, để phông chữ trên máy chủ của mình.
- Lệnh cấm tài khoản hiện chỉ đăng xuất, chưa chặn đăng nhập lại.

Nạp tiền và VIP nằm ở `BACKLOG_VIP_PAYMENT.md`.

## Bộ hạng riêng cho các trò khác (ghi 2026-12-25)

Loạn Biển đã có bộ huy hiệu và khung hạng 1, 2, 3 riêng. Các trò còn lại (Ma Sói, Bài Thú, Bắn Tàu, Cờ Tỷ Phú, Đảo Chính, Mèo Nổ...) vẫn dùng biểu tượng chung, để làm sau.
Thêm một trò: vẽ sáu bậc `rookie, bronze, silver, gold, platinum, diamond` và `top1, top2, top3` theo mẫu `tools/render3d/ranks.mjs`, cất vào `web-preview/assets/games/<trò>/ranks/`, rồi thêm một dòng vào `RANK_ART` trong `web-preview/assets-registry.js`. Màn xếp hạng tự nhận.
Việc còn nghĩ thêm: mỗi trò có cần tên bậc và mốc điểm riêng không (hiện dùng chung `shared/data/hub/ranks.json`), và có tính lại hạng theo mùa không.
