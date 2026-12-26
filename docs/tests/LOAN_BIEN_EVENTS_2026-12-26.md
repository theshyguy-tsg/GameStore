# Loạn Biển · Kiểm thử Biển Trưa và Biển Động

**26/12/2026** · [Triển khai](../code/LOAN_BIEN_EVENTS.md) · [Chạy local](../../test-local/README.md)

**300/300 ván hoàn thành trong 9.873 lượt.** Không có ván bị crash, vượt giới hạn bước hoặc vi phạm các điều kiện trạng thái mà simulator kiểm tra. Có hai cảnh báo chiến thuật cần xem xét.

## Thiết lập và kết quả

Mỗi cấu hình chạy 100 ván với 5 bot, bộ cơ bản và tối đa 1.500 bước mỗi ván. Khi trộn hai bộ, mỗi ván dùng 12 lá thường và 1 lá kết ngẫu nhiên. Số lá đã lật được tính theo ID duy nhất trong cả 100 ván.

| Cấu hình | Hoàn thành | Lượt | Vòng TB | Lá đã lật | Đô Đốc và Sĩ Quan thắng | Hải Tặc thắng | Lính Đánh Thuê thắng |
|---|---:|---:|---:|---:|---:|---:|---:|
| Biển Trưa | 100/100 | 3.332 | 9,12 | 13/13 | 46% | 42% | 12% |
| Biển Động | 100/100 | 3.184 | 8,97 | 15/15 | 35% | 52% | 13% |
| Trộn hai bộ | 100/100 | 3.357 | 9,38 | 28/28 | 47% | 36% | 17% |

## Các tình huống đã kiểm tra

- **Đội Đổ Bộ** xuất hiện 105 lần. Trong 340 lá bị bỏ, 142 lá được xử lý tự động vì chỉ có một lựa chọn. Cả 198 lần bot phải chọn giữa nhiều lá đều chọn đúng một lá hợp lệ và server đã bỏ lá đó.
- **Hạm Đội Ma** từng gây 19 cảnh báo `LIVING_ZERO_HP` trong 4 ván của đợt 20 ván trước khi sửa simulator. Sau khi sửa, ghi nhận tàu ma có 0 máu trong 62/300 ván và không còn cảnh báo sai. Đợt 20 ván không tính vào bảng trên.
- **Trạng thái** không ghi nhận thất thoát bài, Đô Đốc bị giam, trùng trang bị xanh dương ngoài vũ khí hoặc tàu sống có máu không hợp lệ.
- **Chiến thuật** — Lính Đánh Thuê bắn Đô Đốc ở ván 6 vòng 6 của Biển Động và ván 17 vòng 5 khi trộn hai bộ. Cả hai vòng đều có Luật Hải Tặc. Nhật ký không lưu đủ mục tiêu hợp lệ tại thời điểm bắn để kết luận bot bị buộc phải nhắm Đô Đốc.

## Kiểm tra bộ chạy local

Sau khi chuyển vào `test-local/`, launcher Node.js đã khởi động và dừng thành công trên cổng 8080. Các đường dẫn `/`, `/health`, `/api/catalog`, `/app.js` và `/games/loan-bien/arena.js` đều trả về HTTP 200. Catalog có đủ 13 và 15 lá. Chưa kiểm tra thao tác nhấp đúp file `.cmd` từ Windows Explorer.

## Chạy lại

Đoạn sau dùng [runSimulation](../../server/src/simulator.js) để chạy lại ba cấu hình từ thư mục gốc repo trong PowerShell. Lệnh mặc định trong [simulation/run.js](../../server/src/simulation/run.js) chỉ nhận số ván và số người. Phần thống kê riêng về số lần lật và lựa chọn lá ở trên đến từ nhật ký bổ sung của đợt chạy ngày 26/12.

```powershell
@'
import { loadCatalog, loadCardContent } from './server/src/dataLoader.js';
import { runSimulation } from './server/src/simulator.js';
const catalog = loadCatalog();
loadCardContent(catalog);
const t = 'high_noon', d = 'a_fistful_of_cards';
for (const expansions of [[t], [d], [t, d]]) {
  const report = runSimulation(catalog, { matches: 100, playerCount: 5, maxSteps: 1500, expansions });
  console.log(JSON.stringify({ expansions, report }));
}
'@ | .\test-local\node.exe --input-type=module -
```

## Phạm vi còn lại

Các ván ngẫu nhiên đã lật đủ 28 lá nhưng chưa bao phủ mọi tổ hợp kỹ năng. Tỷ lệ thắng chỉ mô tả mẫu này. Mô phỏng bot không kiểm tra thao tác trên trình duyệt.

- [ ] Khi người thật có ít nhất hai lá xanh dương, kiểm tra bảng chọn của Đội Đổ Bộ hiện đúng lượt, nhận lựa chọn và chuyển sang tàu kế tiếp.
- [ ] Kiểm tra thông báo hiện tại và kế tiếp trên màn hình nhỏ. Mở giải thích rồi xác nhận bảng tự đóng khi người chơi phải phản hồi.
- [ ] Khi Luật Hải Tặc buộc bot đánh Khai Hỏa!, ghi lại lá bắt buộc và danh sách mục tiêu hợp lệ để đối chiếu hai cảnh báo.
