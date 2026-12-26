# Góp ý cho Gemini sau trò Bắn Tàu (26/12/2026)

Bản ở `gamestore-viec/ban-tau-game` đã được thay bằng bản đang chạy thật. **Đừng `ship` từ thư mục đó nữa.** Muốn sửa tiếp thì `node scripts/workflow.mjs new <tên> --mang ban-tau`.

## Phần làm tốt, giữ nguyên cách này

- Luật và máy chủ tách sạch theo khuôn `server/src/games/<slug>/{rules,engine,ai,index}.js`.
- Không gửi vị trí tàu chưa chìm cho đối thủ, có bài thử canh.
- Nghiên cứu bản quyền kỹ, đội tàu và sáu thuyền trưởng là của riêng mình. Chân dung đẹp, dùng nguyên.

## Lỗi thật đã sửa

| Lỗi | Vì sao lọt | Cách tránh |
|---|---|---|
| Nhật ký hiện `[object Object]` | Máy chủ gửi `{ n, text }`, máy khách in thẳng | Mở từng nút trong bàn một lần trước khi nói xong |
| Thắng mà không có lý do | Máy chủ gửi `fleet`, máy khách chờ `sunk` | Mỗi mã trạng thái chỉ khai một nơi, bài thử so hai bên |
| Bị xoáy nước nuốt đạn mà không báo | `swirl` và `absorbed` là hai tên cho một việc | Như trên |
| Đối thủ thấy bạn chọn thuyền trưởng nào ngay lúc dàn trận | Gửi `captainId` cho cả bàn | Tự hỏi với từng trường: người kia biết điều này thì có lợi không |
| Đối thủ biết Linh Đăng soi ở đâu | `lastEvent` gửi giống nhau cho hai bên | `_eventFor(viewer)` trong engine.js |
| Máy mức Khó thua mức Vừa (41%) | Tính cả ô của tàu đã chìm là ô đang cháy, nên cứ bắn quanh xác tàu | Cho hai mức đánh nhau vài trăm trận rồi mới gọi là khó |
| Hải Ấn thắng 3%, Linh Đăng 80% | Chưa đo | `banTauTest.js` nay chặn khi một thuyền trưởng ra ngoài khoảng 28% đến 72% |
| Dàn trận chỉ có 30 giây | Dùng chung giờ một lượt | `turnScale` trong engine |
| Hai phát của máy nổ dồn, chưa kịp thấy | `fx` để trống | Mỗi việc cần diễn phải có `ms`, máy chủ sẽ chờ |
| Hướng dẫn sai luật (chìm tàu +2 Khí, 6 lượt mới tính hạng) | Viết theo ý định, không theo mã | Đối chiếu từng con số với engine |
| Chưa khai `ban_tau` trong `DUEL_GAMES` | Chưa tìm hết chỗ của `co_caro` | `grep -rn co_caro` khi thêm trò đấu tay đôi |

## Giao diện: chỗ chưa ổn và đã đổi

| Trước | Sau | Lý do |
|---|---|---|
| Tàu là ô vuông tô màu | Tàu dựng 3D nhìn từ trên, gỗ, buồm nâu nan tre, mũi có mắt thuyền | Nhìn là biết tàu nào. Màu phẳng làm trò nào cũng giống trò nào |
| Biển là lưới ô tối | Mặt nước thật, biển đối thủ phủ sương, bắn tới đâu tan tới đó | Tên trò là Hải Đồ Sương Mù mà trước không thấy sương |
| Điện thoại phải lật qua lại hai thẻ, tự lật sau 1,4 giây | Hai biển luôn cùng thấy, chạm khung nhỏ để phóng to | Tự lật làm người chơi bấm nhầm |
| Xếp tàu bằng cách chọn tên rồi chạm ô | Kéo thẳng con tàu, chạm để xoay | |
| Bắn xong ô đổi màu | Đạn bay, nổ hoặc bắn cột nước, rồi vết mới hiện | |
| Thủy lôi kiểu phương Tây | Chum sành bịt vải đỏ trên bè tre | Chất liệu Việt |
| Chữ 11 đến 12 px, viết HOA, nhiều dấu gạch dài và chấm giữa | Từ 12,5 px, câu ngắn, chữ thường | Quy tắc chữ của dự án |
| Chữ viết thẳng trong mã, kiểu dáng viết thẳng trong `style=""` | `text/vi.js`, `text/en.js`; kiểu ở theme.css | Dịch và đổi theme được |
| Dùng phòng chờ chung | Phòng chờ riêng, cho xem trước vùng biển | Mỗi trò một dáng |

## Cấu trúc nên theo cho trò sau

```
server/src/games/<slug>/   rules.js  engine.js  ai.js  index.js
server/src/<slug>Test.js   luật, không lộ thông tin, vài trăm ván máy đấu máy, cân bằng
web-preview/games/<slug>/  table.js (thao tác)  board.js (vẽ)  geo.js (hình học)  fx.js  room.js  art.js (đường dẫn hình)  figures.js  text/
web-preview/themes/games/<slug>/theme.css
tools/render3d/<slug>.mjs, tools/fx/<slug>.py   dựng lại được toàn bộ hình
```

Một file quá 500 dòng thì tách. Khai mảng mới trong `areas.json` ngay từ đầu, đừng nhét vào `tro-khac`.

## Còn để lại

- Tiếng riêng: `bt_fire`, `bt_boom`, `bt_splash`, `bt_place`, `bt_skill` đang mượn tiếng của trò khác.
- Tiếng Anh cần người bản xứ đọc lại.
- Chưa thử trên điện thoại thật.
