# Request: vẽ lại toàn bộ lá thuyền trưởng Loạn Biển

Ngày 24/12/2026. Câu lệnh tạo ảnh nằm ở [PROMPTS.md](PROMPTS.md), dữ liệu từng nhân vật ở [captains.json](captains.json).

## Cần làm gì

Ảnh gốc từ ChatGPT của hai phong cách sẽ được gửi kèm khi có. Có ảnh gốc thì dùng nó làm ảnh tham chiếu thay cho ba ảnh cắt ở đây, vì nét rõ hơn.

Vẽ 43 thuyền trưởng đang chơi được, mỗi người hai bản, chất lượng ngang ảnh mẫu.

| Ảnh mẫu | Dùng làm | Số lượng |
|---|---|---|
| [mau_1_mac_dinh.webp](mau_1_mac_dinh.webp): giấy da, sơn dầu cổ điển | Lá mặc định, ai cũng có | 43 |
| [mau_2_skin.webp](mau_2_skin.webp): sắt đen, bạc xước, đỏ máu | Skin trả phí, bán riêng cho từng thuyền trưởng | 43 |
| [mau_3_de_rieng.webp](mau_3_de_rieng.webp): xanh, trắng, anime | **Không làm.** Chỉ giữ ảnh để tham khảo sau | 0 |

Skin là một thiết kế mới của cùng một người: giữ khuôn mặt để người chơi còn nhận ra, đổi trang phục, đồ cầm tay và không khí. Không chỉ phủ màu tối lên bản mặc định.

## Quy tắc quan trọng nhất: tách rời từng phần

Không gửi lá bài đã ghép sẵn thành một ảnh. Mỗi phần là một file riêng nền trong suốt, để Studio đổi vị trí, cỡ, màu hoặc thay từng món mà không phải vẽ lại.

**Không vẽ chữ hay số vào bất kỳ ảnh nào.** Tên, máu và kỹ năng do game viết từ `games/loan-bien/data/characters.json`, sửa trong Studio là đổi ngay.

### Các phần của mỗi phong cách (vẽ một lần, dùng chung 43 lá)

Lá trong game có tỉ lệ **3:4** (thiết kế ở 1080×1440). Ảnh mẫu cao và hẹp hơn, nên cần sắp lại theo 3:4, không kéo dãn.

| File | Là gì | Cỡ vẽ | Ghi chú |
|---|---|---|---|
| `paper.webp` | Nền lá: giấy da / da đen | 1080×1440 | Không có viền, không có hoa văn |
| `border.webp` | Viền ngoài | 1080×1440 | Cắt 9 mảnh: cạnh phải thẳng và đều để kéo dài được |
| `corner_top.webp`, `corner_bottom.webp` | Hoa văn góc trên trái, góc dưới trái | 320×320 | Bên phải do game lật lại |
| `crest_top.webp`, `finial_bottom.webp` | Ngôi sao nhọn ở đỉnh và đáy | 320×320 | Chỉ phong cách 2 |
| `window.webp` | Khung quanh tranh, giữa rỗng | 900×760 | Cắt 9 mảnh |
| `hp_plate.webp` | Bảng máu trống | 560×130 | Không vẽ viên máu, không vẽ số |
| `hp_on.webp`, `hp_off.webp` | Một viên máu còn, một viên máu mất | 128×96 | Cùng hình, cùng cỡ |
| `ribbon.webp` | Dải lụa tên, để trống | 1080×280 | Vùng giữa phẳng, đủ cho tên dài |
| `divider.webp` | Hoa văn ngăn giữa tên và kỹ năng | 560×90 | |
| `textbox.webp` | Khung ô kỹ năng, để trống | 940×380 | Cắt 9 mảnh |
| `banner_red.webp` | Dải cờ đỏ rách phía sau nhân vật | 768×1024 | Chỉ phong cách 2 |
| `fx_mist.webp`, `fx_ash.webp` | Sương đỏ, tro bay cho hiệu ứng skin | 768×1024 | Chỉ phong cách 2, để riêng cho game làm chuyển động |

Phong cách 2 phải giữ **đủ mọi họa tiết trong ảnh mẫu 2**: viền sắt rèn có gai, ngọc đỏ ở góc, sao nhọn trên và dưới, bảng máu có gai hai bên, dải tên đen viền bạc, hoa văn ngăn có ngôi sao nhỏ, cờ đỏ và lâu đài đổ nát.

### Phông nền (dùng chung, 10 cảnh mỗi phong cách)

`backgrounds/<mã phông>.webp`, 768×1024, không có người. Danh sách cảnh ở [PROMPTS.md](PROMPTS.md). Mỗi thuyền trưởng đã được gán một cảnh trong `captains.json`, đổi được bất cứ lúc nào.

### Nhân vật (mỗi người một file cho mỗi phong cách)

`characters/<mã nhân vật>.webp`, 768×1024, **nền trong suốt**, chỉ có người và đồ cầm tay.

- Lấy từ thắt lưng trở lên, mép dưới cắt thẳng ở đáy ảnh.
- Đỉnh đầu hoặc mũ cách mép trên khoảng 8%. Mặt cao khoảng 22% ảnh. Người nằm giữa.
- Sáng ấm từ phía trên bên trái, giống nhau ở cả 43 người.
- Viền cắt sạch, không còn vệt màu nền ở tóc và lông.

## Nơi đặt file

```text
web-preview/assets/games/loan-bien/cards/kits/
  medieval/      parts/  backgrounds/  characters/
  dark_gothic/   parts/  backgrounds/  characters/
```

- Ảnh dùng trong game: `.webp`, mỗi file tối đa 250 KB, tên chữ thường không dấu, dùng gạch dưới.
- Ảnh gốc cỡ lớn (PNG hoặc PSD còn lớp) gửi riêng qua Drive, đừng đưa vào kho code.
- Xong thì chạy `node scripts/audit-assets.js`, mọi mục lỗi phải bằng 0.

## File mô tả bộ lá

Kèm theo `web-preview/games/loan-bien/card/design/captain-kits.json`. Studio và game sẽ đọc file này; mọi vị trí tính bằng phần trăm của lá, không ghi số trong code. Ví dụ một phần:

```json
{
  "version": 1,
  "kits": {
    "medieval": {
      "labelVi": "Cổ điển",
      "parts": [
        { "id": "paper", "file": "medieval/parts/paper.webp", "x": 0, "y": 0, "w": 100, "h": 100, "z": 0, "show": true },
        { "id": "ribbon", "file": "medieval/parts/ribbon.webp", "x": 4, "y": 60, "w": 92, "h": 14, "z": 50, "show": true, "tint": null, "opacity": 1 },
        { "id": "textbox", "file": "medieval/parts/textbox.webp", "x": 7, "y": 75, "w": 86, "h": 19, "z": 40, "show": true, "slice": [60, 60, 60, 60] }
      ],
      "captains": {
        "base_iron_bart": { "background": "fortress", "x": 0, "y": 0, "zoom": 100 }
      }
    }
  }
}
```

`slice` là bốn khoảng cắt 9 mảnh (trên, phải, dưới, trái), tính bằng pixel của ảnh. `captains` là phần chỉnh riêng cho từng người.

## Những lá có sẵn

- **Đã có tranh nhưng dính liền nền:** Át Chủ (Jack) và Mị Sương (Selene) ở phong cách 1; Quạ Đen (Sera) và Kẻ Móc Túi (Jesse) ở phong cách 2. Dùng làm mẫu chất lượng, nhưng cần tách người khỏi nền.
- **`frame_medieval_captain.webp`** là khung ghép liền ở tỉ lệ 2:3. Cần tách thành các phần ở trên và sắp lại theo 3:4.

## Cần tránh

- **Trùng mặt.** Nhiều lá mở rộng hiện chỉ là một bức đổi màu (ví dụ Bella, Vera, Stella và Lorelei). Lần này 43 người phải là 43 khuôn mặt, dáng người và đồ vật khác nhau.
- **Sai giới tính.** Tranh hiện tại của Coral, Pat, Petra, Daisy và Octavia đang là nam, trong khi năm nhân vật này là nữ. Lấy `gender` trong `characters.json` làm chuẩn.
- Mặt búp bê quá mịn, nét anime, đồ hiện đại, chữ ký, chữ giả trên cờ hoặc sổ sách.
- Giống nhân vật có bản quyền của phim, truyện hay game khác.

## Thứ tự làm

1. **Đợt mẫu:** đủ các phần của hai phong cách, 1 phông `fortress` và Vỏ Sắt (Bart) ở cả hai bản. Dừng lại chờ duyệt.
2. **Bộ cơ bản:** 15 người còn lại, cả hai phong cách, cùng các phông cần dùng.
3. **Mở rộng:** Cảng Bạc 15, Hải Đồ Bí Ẩn 6, Thủy Quái Trỗi Dậy 6.

Chưa đổi lá mặc định trong game cho tới khi đủ 43 bản phong cách 1, để không có trận nào lẫn hai kiểu tranh.

## Thế nào là xong

- [ ] Ghép các phần lại cho ra lá Bart giống ảnh mẫu 1 và 2, ở tỉ lệ 3:4.
- [ ] Tắt, dời hoặc thay một phần bất kỳ thì các phần khác không bị hỏng.
- [ ] Không có chữ hoặc số trong ảnh nào.
- [ ] Có một ảnh tổng xếp 43 người cạnh nhau cho mỗi phong cách: cùng cỡ đầu, cùng hướng sáng, không ai trùng mặt.
- [ ] Thu lá xuống rộng 120 pixel vẫn nhận ra từng người.
- [ ] `node scripts/audit-assets.js` không báo lỗi.

## Phần code, không nằm trong request này

Game hiện còn ghi cứng danh sách nhân vật có tranh mới trong `web-preview/assets-registry.js` (`packPortraits`), và Studio mới chỉnh được vị trí khung tranh, tên, kỹ năng, thanh máu. Phần đọc `captain-kits.json`, thêm chỗ chỉnh từng lớp trong Studio và bán skin theo từng thuyền trưởng trong cửa hàng sẽ làm riêng, để hai bên không sửa chung file. Người vẽ chỉ cần giao ảnh và `captain-kits.json`.
