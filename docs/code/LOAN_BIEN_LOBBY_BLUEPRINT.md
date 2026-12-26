# Bản Thiết Kế Sảnh Game — **LOẠN BIỂN** (Hải quân vs Hải tặc)

> Tổng hợp mô hình UX tham khảo từ **dautri.com** & **Loạn Triều** (chỉ tham khảo cấu trúc sản phẩm, 100% thiết kế gốc & IP-safe) cho sảnh game đa trò chơi **Loạn Biển**.

---

## 1. Những điểm hay nhất học từ `dautri.com`
- **Vào chơi siêu nhanh:** Hỗ trợ **Chơi khách (Guest)** ngay không bắt ép đăng ký + nút **Đăng nhập riêng** (Google / Apple / Email) để lưu avatar, bạn bè, xếp hạng, ví vàng.
- **3 luồng ghép trận chuẩn trên sảnh:**
  1. **Chơi nhanh (Quick Play):** Tự ghép bàn công khai hoặc lấp Bot AI nếu thiếu người.
  2. **Phòng riêng (Private Room):** Mã phòng **6 ký tự / link mời** gửi nhanh qua Zalo/Messenger/Discord.
  3. **Phòng công khai (Public Rooms):** Danh sách bàn đang chờ, hiện rõ tên game, số người (`3/7`), các bản mở rộng đang bật.
- **Tính năng xã hội trong sảnh:**
  - **Avatar cá nhân tùy biến** (mũ đô đốc, bịt mắt, vẹt, khung bánh lái, emote tương tác *cụng ly rum / pháo hiệu / vẫy tay*).
  - **Chat chữ & Chat thoại (In-Room Voice)** — cực quan trọng cho game ẩn vai như **Loạn Biển** & Ma Sói.
  - **Bạn bè, Bảng xếp hạng, Nhiệm vụ Daily** (giữ chuỗi đăng nhập & thưởng vàng mua ngoại trang).

## 2. Điểm hay từ *Loạn Triều* để nâng cấp cho *Loạn Biển*
- **Đồng hồ đếm ngược 12 giây** khi bị bắn (*Khai Hỏa!*), tránh AFK làm treo cả bàn.
- **Cơ chế Đơn Đấu cuối ván** (tùy chọn chế độ nhanh) khi chỉ còn 2 người cuối để kết thúc gay cấn hơn.
- **Năng lực riêng cho Đô Đốc (Admiral)** (chọn 1 trong 3 năng lực đầu trận hoặc dùng bản chuẩn +1 máu).
- **Nhật ký trận đấu (Logs) phát hoạt ảnh** đồng bộ trên toàn bàn (bắn đại bác, né, hồi rượu rum, mìn biển nổ, tàu hàng về bến).

## 3. Cấu trúc màn hình **Sảnh Loạn Biển** (làm trước tiên)

1. **Splash / Đăng nhập nhanh:** Logo *Loạn Biển*, nút *Chơi ngay (Khách)* / *Đăng nhập* / *Đăng ký*.
2. **Sảnh chính (Hub Home):**
   - **Header:** Avatar + khung viền + cấp độ + vàng/ngọc + nút Cài đặt/Âm thanh.
   - **Trung tâm:** Lưới chọn game (*Loạn Biển* là game nổi bật đầu tiên, kèm các ô sắp ra mắt).
   - **Bottom Nav (5 tab trên mobile / sidebar trên web):** `Sảnh` | `Phòng` | `Avatar & Shop` | `Bạn Bè` | `Hồ Sơ`.
3. **Trang chi tiết game *Loạn Biển*:**
   - Chọn **Chơi nhanh** / **Tạo phòng** / **Nhập mã 6 ký tự**.
   - Chọn **gói nội dung / mở rộng** (Mặc định + 9 bản mở rộng hải chiến).
4. **Phòng chờ (Waiting Room):**
   - Các ghế **Avatar** quanh bàn boong tàu, nút **Tương tác / Emote**, **Thêm Bot AI**, **Chat thoại**, nút **Sẵn sàng / Bắt đầu**.
5. **Tủ đồ & Avatar (Locker):**
   - Lắp ghép layer (nền tàu, nhân vật, mũ, mắt, phụ kiện, khung viền, emote).

## 4. Lộ trình đề xuất
- **Bước 1 (Hiện tại):** Chốt phong cách hình ảnh (**Hybrid Pixel 48–64px + UI 2D nét** hay **2D Stylized/Chibi**).
- **Bước 2:** Chuyển đổi toàn bộ dữ liệu `shared/data/` & `database/seed.sql` sang bối cảnh **Loạn Biển (Hải quân vs Hải tặc)**.
- **Bước 3:** Dựng hoàn chỉnh UI **Sảnh Loạn Biển** (đăng nhập khách/riêng, chọn game, avatar, phòng chờ 6 mã, danh sách phòng công khai).
- **Bước 4:** Hoàn thiện bàn chơi **Loạn Biển (bản mặc định + hoạt ảnh đại bác/timer 12s)** rồi bật dần 9 bản mở rộng.
