# Tắc Kè

Trò đánh cho hết bài theo màu hoặc theo hình, 2 đến 8 người. Tên, lá bài và hình đều là của Tụ Bàn. Không dùng tên Uno, không dùng hình bầu dục nghiêng, chữ hay bố cục lá của Mattel, kể cả trong quảng cáo.

## Ở đâu

| Việc | File |
|---|---|
| Bộ bài, lá nào đánh được | `server/src/games/tac-ke/rules.js` |
| Ván đấu, phạt, nghi ngờ, hô, điểm | `server/src/games/tac-ke/engine.js` |
| Máy chơi ba mức | `server/src/games/tac-ke/ai.js` |
| Lựa chọn của phòng, thưởng, tin nhận vào | `server/src/games/tac-ke/index.js` |
| Bàn, phòng chờ, xếp bài, chuyển động | `web-preview/games/tac-ke/{table,room,hand,fx}.js` |
| Mọi chữ | `web-preview/games/tac-ke/text/{vi,en}.js` |
| Mọi đường dẫn hình | `web-preview/games/tac-ke/art.js` |
| Kiểu dáng | `web-preview/themes/games/tac-ke/theme.css` (`tac-` bàn, `tw-` phòng chờ) |
| Cẩm nang | `shared/data/hub/guide.tac-ke.json`, hình ở `figures.js` |

## Luật đã chốt

- 108 lá. Mở đầu 7 lá. Rút một lá, đánh được thì đánh ngay lá đó hoặc giữ.
- Cộng Bốn chỉ đúng luật khi không còn lá cùng màu. Người bị phạt được nghi ngờ: đúng thì người đánh rút 4, sai thì người nghi rút 6.
- Còn một lá phải hô, bị bắt thì rút 2. Hết cơ hội bắt khi người kế tiếp ra tay.
- Lá cuối là lá cộng thì người kế vẫn rút rồi mới tính điểm.
- Điểm: số tính theo số, lá phép có màu 20, lá không màu 50.
- Bão Nhiệt Đới thêm 13 lá: Mưa Màu 4, Quà Tặng 4, Khiên Lá 3, Bão Lớn 2. Khi bật, Cộng Hai không rút ngay mà chờ một lượt để đỡ.
- Bốn luật thêm: cộng dồn, đổi tay 7 và 0, chen ngang, rút tới khi có.
- Điểm hạng: so từng cặp người thật theo thứ tự về đích (`placeShift` trong `progression.js`), tổng cả bàn xấp xỉ 0.

## Điều dễ làm hỏng

- Không gửi `bluff` (người đánh Cộng Bốn có gian hay không) hay bài người khác ra máy khách. `tacKeTest.js` canh việc này.
- `fx` có `ms`: máy chủ chờ hết chừng đó rồi mới tính giờ và cho máy đánh. Thêm hiệu ứng dài hơn thì sửa `ms`.
- Máy thắng thua phần lớn do bài. Mức Khó hơn mức Vừa chừng 4 đến 7 điểm phần trăm, đã dò trọng số bằng hàng trăm nghìn ván. Đã thử cho máy đánh thử nhiều ván trước khi đi, tốn 8 ms một nước mà không hơn, nên bỏ.
- Bảng chọn màu mở ngay dưới ngón tay nên bỏ qua cú chạm trong 260 ms đầu.
- Thứ tự tự xếp cất ở `localStorage` theo phòng và ván.

## Vẽ lại hình

```
OUT=<thư mục tạm> SIZE=640 SPP=20 node tools/render3d/build.mjs tacke
python tools/fx/tacke_cards.py <thư mục tạm>     65 lá và các hình rời
python tools/fx/tacke_table.py                    mẹt tre, nền lá, nút tre, khung tre
python tools/fx/tacke_box.py <ảnh chữ Tắc Kè>     hộp trên kệ
```

Lá thêm: khai ở `KINDS` (rules.js), thêm hình ở `tacke.mjs`, tên ở `text/*.js`, thứ tự xếp ở `hand.js`.

## Bàn chơi: chỗ ngồi và cầm bài (26/12/2026)

- **Vòng ngồi:** mình luôn ở dưới cùng, người đánh kế tiếp ngồi bên trái, cứ thế theo chiều kim đồng hồ. Mũi tên giữa hai ghế chỉ chiều đang đi, mũi trước mặt người đang đánh sáng lên. Đánh Quay Đầu thì cả vòng mũi tên quay ngược. Vị trí tính ở `ring()` trong `table.js`, cỡ ghế là `--sw`, `--sh` trong `theme.css`.
- **Cầm bài** (`grab.js`, thói quen tay giống Loạn Biển): giữ một lá thì hiện lá đó làm gì; kéo lên mẹt là đánh; kéo nửa chừng rồi thả là về tay; giữ rồi kéo ngang là đổi chỗ; lướt ngang là xem từng lá; vuốt nhanh lên hoặc chạm hai lần là đánh. Quà Tặng và số 7 (khi bật đổi bài) thả thẳng lên ghế người nhận.
- **Chữ nghĩa từng lá** nằm ở `text/`, khóa `mean.*`. Đổi luật thì sửa cả chỗ này và cẩm nang.
