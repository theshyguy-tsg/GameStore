# Nối SePay để tiền về là tự cộng kim cương

1. **Đăng ký SePay** ở sepay.vn, liên kết tài khoản ngân hàng nhận tiền.
2. **Mở Studio** (`node studio/server.js`, vào `http://localhost:8081`), mục **Tài khoản nhận tiền**:
   - Nhập tên ngân hàng, mã BIN, số tài khoản, tên chủ tài khoản.
   - Bấm **Tạo mã**, bấm **Lưu và cập nhật game**, rồi bấm **Chép**.
3. **Bên SePay**, vào **Webhooks**, bấm **Thêm webhook**:
   - Sự kiện: **Có tiền vào**.
   - Địa chỉ: `https://loanbien.k3mdenz.site/api/pay/sepay`
   - Định dạng dữ liệu: JSON.
   - Bảo mật: **API Key**, dán mã vừa chép.
   - Bật **Tự động gửi lại khi server trả lỗi**.
4. Bấm **Gửi thử** bên SePay. Trong Studio, mục **Đơn nạp và VIP** phải hiện "Tin gần nhất" với giờ vừa gửi.
5. **Nên có thêm API Token** để game tự hỏi bù khi máy tắt lúc tiền về: SePay, **Cấu hình Công ty**, **API Access**, **Thêm API**, rồi dán token vào ô "SePay: API Token" trong Studio. Token này có mọi quyền API của tài khoản SePay nên đừng gửi cho ai.
6. Đổi **Cổng nạp** sang **Mở cho người chơi**, tự nạp gói 20.000đ để thử.

## Cách game xử lý

| Tình huống | Kết quả |
|---|---|
| Đúng mã đơn, đủ hoặc thừa tiền | Tự cộng một lần |
| Trả trễ, đơn đã hết hạn hay đã hủy | Vẫn cộng, vì tiền đã về thật |
| Chuyển thiếu, gõ sai mã, chuyển hai lần | Không cộng, hiện ở "Tiền về chưa cộng được" để bạn xử lý |
| Chuyển khoản riêng, không có mã đơn | Bỏ qua, không lưu lại |
| Máy chạy game đang tắt | SePay gửi lại trong khoảng 33 phút. Quá đó thì cần API Token để game tự hỏi bù khi bật lại |

Vài ngân hàng chỉ báo qua **tài khoản ảo (VA)**: khi đó nhập số tài khoản ảo SePay cấp vào ô Số tài khoản.

Mã nguồn: `server/src/shop/sepay.js`, kiểm bằng `node server/src/sepayTest.js`.
