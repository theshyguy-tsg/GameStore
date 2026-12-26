# Bàn giao: làm đẹp cửa hàng

Dành cho Gemini hoặc bất kỳ ai nhận phần này. Đọc [AGENTS.md](../../AGENTS.md) và [README.md](README.md) trước.

**Việc cần làm:** cửa hàng đẹp hơn, vui hơn, dễ mua hơn. **Phải giữ:** cách nó hoạt động và cách nó tự đồng bộ.

```
node scripts/workflow.mjs new cua-hang-dep --mang cua-hang
```

## Cửa hàng đang chạy thế nào

```
shared/data/shop/*.json ──► máy chủ kiểm và gửi ──► features/shop.js vẽ ──► người chơi bấm mua
   (món, giá, gói)            /api/shop/catalog        (chỉ hiển thị)              │
        ▲                                                                          ▼
     Studio sửa ──► máy chủ báo shop_updated ──► trang tự tải lại      máy chủ tính giá, trừ ví, ghi sổ
```

Trang chỉ **hiện** giá, máy chủ mới là nơi **tính** giá. Vì vậy vẽ lại bao nhiêu cũng không sai tiền, miễn là không đụng vào phần gửi lệnh.

| File | Việc | Mảng |
|---|---|---|
| `web-preview/features/shop.js` | Vẽ bốn thẻ: Sự kiện, Quay quà, Dùng chung, Theo trò; khung xem một món | `cua-hang`, được sửa |
| `web-preview/themes/shop.css`, `shop-packs.css` | Kiểu dáng, bộ màu `--sf-*` | `cua-hang`, được sửa |
| `web-preview/features/gacha.js`, `web-preview/gacha/` | Màn quay quà và hoạt cảnh | `cua-hang`, được sửa |
| `web-preview/features/season.js` | Quà mùa lễ | `cua-hang`, được sửa |
| `web-preview/themes/hub/sao/style.css` | Dòng đặt lại `--sf-*` cho theme Đêm Sao | `sanh`, phải mượn |
| `shared/data/shop/`, `server/src/shop/` | Món, giá, ví, tỉ lệ | `tien-gia`, **không đụng** |
| `web-preview/features/vip.js`, `vip-tag.js`, `qr.js` | VIP và nạp tiền | `tien-gia`, **không đụng** |
| `features/skin-tag.js`, `components/avatar-frame.js`, `themes/skin-pop.css` | Món đồ hiện trên người chơi | `do-trang-tri`, dùng lại, không chép ra |

## Phải giữ nguyên

1. **Dữ liệu là nguồn.** Tên, giá, độ hiếm, kệ, nhóm đọc từ danh mục máy chủ gửi. Không viết cứng tên món, giá, số lượng hay danh sách gói trong JS và CSS. Thêm một món trong Studio thì cửa hàng phải tự có, không sửa mã.
2. **Hình xem thử là đồ thật.** `preview(item)` gọi cùng mã với chỗ mặc thật. Đừng thay bằng ảnh chụp, vì sẽ lệch khi món đổi.
3. **Các hàm mà `app.js` gọi.** `createShop()` trả về `load`, `renderPage`, `renderItem`, `renderShelf`, `seatLook`, `dressTable`, `choices`, `equip`, `openLook`, `viewKey`, `vipChanged`... Đổi tên hay kiểu trả về là hỏng sảnh, phòng chờ và bàn chơi. Muốn vẽ lại thì thay phần ruột.
4. **Đường mua.** `payRow` hiện từng loại tiền, bấm một lần mới hiện nút xác nhận. Khi đang gửi thì khóa nút (`ui.busy`). Sau khi mua thì ví và tủ đồ lấy từ câu trả lời của máy chủ (`onWallet`), không tự cộng trừ trên trang.
5. **Đủ các trạng thái.** Đang dùng, đã có, miễn phí, quà VIP, sắp bán, hết mùa, không đủ tiền, khách chưa đăng nhập. `stateTag()` đang lo việc này.
6. **Bắt nút bằng `data-sp`.** Nút mới thì thêm một hàm vào bảng `delegate('sp', …)`. Lớp CSS mới bắt đầu bằng `.sp-`.
7. **Nhẹ máy.** Chỉ món đang chọn mới động. Kệ dài vẽ sau (`later()`), ảnh dùng `loading="lazy"`. Trang để yên thì không được vẽ lại liên tục.

## Được thoải mái làm

- Bố cục từng thẻ, cỡ và dáng thẻ món, khung xem món, cách bày gói, đầu trang, chuyển cảnh.
- Bộ màu `--sf-*`. Đổi ở `shop.css`, rồi xem cả hai theme: Đêm Sao đang đặt lại bộ này ở `themes/hub/sao/style.css`.
- Hoạt cảnh khi mở món, khi mua xong, khi quay quà.
- Hình trang trí mới vào `web-preview/assets/platform/hub/shop/`: tên chữ thường không dấu, webp dưới 250 KB, png dưới 30 KB. Hình do AI tạo thì báo cho chủ dự án biết.

Hướng nên theo: xem mục 4 của [README.md](README.md). Vào cửa hàng là thấy sự kiện trước. Không dùng gỗ, vì cửa hàng là của mọi trò. Không chép cách vẽ hay nhân vật của Discord.

## Cách biết là xong

- [ ] `node scripts/workflow.mjs check` ra "Đạt".
- [ ] Mở đủ bốn thẻ; mở, thử, mua, mặc, tháo một món mỗi loại.
- [ ] Mua khi không đủ xu, mua khi chưa đăng nhập, bấm mua hai lần liên tiếp.
- [ ] Mua xong thì khung hoặc biển tên hiện đúng ở sảnh, chat, phòng chờ.
- [ ] Sửa tên một món trong JSON của chỗ làm riêng, cửa hàng tự đổi theo mà không sửa mã. Sau đó `revert` file đó.
- [ ] Đúng ở 1366x820, 390x844, 844x390, theme Đêm Sao và Quán Gỗ.
- [ ] Đã gửi ảnh cho chủ dự án xem trước khi đưa lên, vì đây là thiết kế lại lớn.

## Lời nhắn để dán cho Gemini

> Đọc `AGENTS.md`, rồi `docs/workflow/README.md` và `docs/workflow/CUA_HANG.md`. Việc của bạn là làm cửa hàng của Tụ Bàn đẹp hơn. Tạo chỗ làm riêng bằng `node scripts/workflow.mjs new cua-hang-dep --mang cua-hang` và chỉ sửa trong thư mục đó, không sửa thư mục gốc vì đó là game đang chạy thật. Giữ nguyên cách hoạt động: mọi món, giá, gói đọc từ dữ liệu, không viết cứng; không đụng giá, ví, VIP và mã máy chủ. Trước khi code, nói lại cho tôi bằng tiếng Việt bạn định đổi gì ở từng thẻ. Làm xong thì chạy `node scripts/workflow.mjs check`, tự mở game xem ở máy tính và điện thoại, rồi gửi ảnh cho tôi duyệt. Tôi đồng ý thì mới chạy `ship --that`.
