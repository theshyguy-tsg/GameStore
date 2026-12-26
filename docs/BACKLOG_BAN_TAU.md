# Backlog & Hồ Sơ Thiết Kế Game: Bắn Tàu — Hải Đồ Sương Mù (`ban-tau`)

> [!IMPORTANT]
> Tài liệu này tổng hợp: **(1) Thẩm định bản quyền & pháp lý**, **(2) Nghiên cứu bản Steam *Battleship* (Marmalade Game Studio)**, **(3) Bảng phá vỡ & khác biệt giữa bản gốc và bản chế lại của Tụ Bàn**, **(4) Hệ thống 6 nhân vật độc bản**, **(5) Luật chơi & Cẩm nang hướng dẫn**, **(6) Bố cục tối ưu Web & Mobile**, và **(7) Lộ trình kỹ thuật (Backlog P0–P3)**.
> *Lưu ý: Phần pháp lý là nghiên cứu nội bộ để thiết kế sản phẩm an toàn, không thay thế tư vấn luật sư sở hữu trí tuệ chính thức.*

---

## 1. Nghiên Cứu Bản Quyền & Pháp Lý (*Battleship* — Hasbro & Steam)

### 1.1. Cái gì KHÔNG bị bản quyền (Được phép làm)
- **Cơ chế lõi (Public Domain):** Trò chơi ẩn hạm đội trên lưới tọa độ và luân phiên bắn đoán ô bắt nguồn từ trò giấy-bút dân gian **Salvo / Broadsides / Sea Battle** từ Thế chiến I (xuất bản giấy từ thập niên 1930, trước khi Milton Bradley/Hasbro ra hộp nhựa 1967). Theo luật bản quyền Mỹ và công ước quốc tế (Berne), **luật chơi, toán học lưới tọa độ và ý tưởng trò chơi không được bảo hộ bản quyền**.
- **Bằng sáng chế hộp nhựa (Patents):** Các bằng sáng chế hộp gập vật lý đời cũ của Milton Bradley đều đã hết hạn (sau 20 năm) và thuộc phạm vi công cộng.
- **Chế độ bắn theo lượt / bắn nhiều viên (Salvo) & có kỹ năng chỉ huy:** Khái niệm "nhân vật có năng lượng và kỹ năng đặc biệt trên bàn chiến thuật" là cơ chế phổ quát trong ngành game, không thuộc độc quyền của riêng hãng nào.

### 1.2. Cái gì BỊ BẢO HỘ NGHIÊM NGẶT (Tuyệt đối KHÔNG chạm vào)
| Yếu tố | Quyền bảo hộ | Rủi ro nếu bắt chước |
|---|---|---|
| Tên **`BATTLESHIP`** & câu khẩu hiệu *"You sunk my battleship!"* | Nhãn hiệu đã đăng ký (Trademark) của **Hasbro** | Bị gỡ app ngay lập tức trên Google Play / App Store / Steam hoặc kiện nhãn hiệu |
| **Vỏ hộp nhựa gập 2 nửa**, chốt cắm đỏ/trắng hình đinh nhựa, bảng xanh lá/xanh dương quân sự hiện đại | Kiểu dáng nhận diện thương mại (**Trade Dress**) | Bị tố gây nhầm lẫn thương hiệu dù đổi tên |
| **Đội hình tàu chiến Thế chiến II chuẩn xác 5-4-3-3-2** (Carrier 5, Battleship 4, Cruiser 3, Submarine 3, Destroyer 2) | Dễ bị soi là bản sao trực tiếp nếu đi kèm bối cảnh hải quân hiện đại | Giảm tính nguyên bản, tăng rủi ro bị khiếu nại tự động |
| **Chỉ huy & bản đồ của bản Steam (Marmalade Game Studio):** William Karslake (Airstrike), Astrid Stormur, Johannes Schmidt (Torpedo), Giuseppe Ferrara, Sir Philip Wade, Queen Euryleia; bản đồ Montevideo, Maunsell Forts, Gibraltar... | Bản quyền nhân vật, tranh, lời thoại và thiết kế riêng của Marmalade/Hasbro | Vi phạm bản quyền tác phẩm (Copyright infringement) |
| **Luật VN (Nghị định 147/2024):** Cấm yếu tố bài bạc / hình lá bài Tây | Pháp lý phát hành trong nước | Bắn Tàu dùng lưới hải đồ & tàu gỗ, **hoàn toàn không dùng lá bài Tây** → rất thuận lợi về mặt pháp lý VN |

### 1.3. Phân tích bản Steam (*Battleship* — Marmalade Game Studio)
- **Điểm hay đáng học:**
  - *Commanders Mode* giải quyết triệt để điểm chán nhất của Bắn Tàu cổ điển (đoán mù kéo dài, phụ thuộc may rủi) bằng **năng lượng + kỹ năng chủ động + biến thể hình dạng tàu & địa hình**.
  - Trận đấu nhanh, giàu kịch tính ở giữa và cuối ván, có lý do để người chơi mở khóa & sưu tầm nhân vật.
- **Điểm yếu bị người chơi Steam phàn nàn (Ta sửa luôn trong bản Tụ Bàn!):**
  - Bản Steam cộng năng lượng cho **người bị bắn trúng** (cơ chế *rubber-banding* quá mạnh) → người bắn giỏi, dẫn trước lại hay bị đối thủ thua thế xả liên tiếp kỹ năng lật kèo, gây cảm giác bị phạt vì chơi hay.
  - Nhiều kỹ năng quá dựa vào hên xui diện rộng (spam bom), thiếu chiều sâu đọc vị đối thủ.

---

## 2. Cách "Phá Vỡ" Để Tránh Bản Quyền Tuyệt Đối (Bản Gốc vs. Bản Tụ Bàn)

Thay vì làm một bản nhái hải quân hiện đại với radar xanh và chốt nhựa đỏ-trắng, Tụ Bàn định vị trò chơi là **`Bắn Tàu — Hải Đồ Sương Mù`** (slug `ban-tau`): **Hải chiến kỳ ảo trên bản đồ giấy cổ & đèn hải đăng vùng biển Đông Nam Á**, với cơ chế **Khí Gió + Đá Ngầm + Dịch Chuyển Tàu** độc quyền.

| Hạng mục | Bản gốc *Battleship* & Steam (Marmalade) | Bản chế lại Tụ Bàn (`Bắn Tàu — Hải Đồ Sương Mù`) | Mức độ khác biệt |
|---|---|---|---|
| **Tên & Thương hiệu** | *Battleship* / *Commanders Mode* | **Bắn Tàu** (phụ đề: *Hải Đồ Sương Mù*), không dùng chữ *Battleship* ở bất kỳ đâu | 100% sạch nhãn hiệu |
| **Chất liệu & Bối cảnh** | Hộp nhựa gập, chốt đinh đỏ-trắng, tàu chiến thép Thế chiến II, radar quân sự | **Bàn Hải Đồ Cổ** trên biển đêm mực chàm + la bàn đồng thau + mực vẽ sóng + khói pháo cổ & đèn hải đăng | Khác hoàn toàn Trade Dress |
| **Bàn chơi & Địa hình** | Lưới 10×10 trống (Classic) hoặc bản đồ lịch sử châu Âu (Steam) | Lưới **9×9** (nhanh, vừa khít điện thoại 390px!) có **3–4 ô Đá Ngầm cố định** đối xứng (không đặt tàu, đạn bắn trúng đá dội lại) + **2 ô Đèn Biển** (bắn trúng nhận ngay +2 Khí Gió) | Phá vỡ công thức xác suất cũ |
| **Đội hình & Hình khối tàu** | 5 tàu thẳng chuẩn 5-4-3-3-2 (Tàu sân bay, Thiết giáp hạm, Tuần dương, Tàu ngầm, Khu trục) | **5 Chiến Thuyền Á Đông hình khối độc bản (tổng 15 ô):**<br>• **Soái Hạm Lầu Thuyền** (4 ô hình chữ **L** hoặc chữ **T** tùy chế độ)<br>• **Thuyền Rồng** (3 ô thẳng)<br>• **Pháo Thuyền Bạch Đằng** (3 ô thẳng)<br>• **Thuyền Buồm Đôi** (3 ô chữ **L nhỏ**)<br>• **Thuyền Thúng Trinh Sát** (2 ô) | Không trùng đội hình Hasbro |
| **Hệ thống Năng lượng** | Steam: bị bắn trúng + bắn trúng đều cộng năng lượng (dễ gây ức chế) | **Khí Gió (tối đa 6 điểm):**<br>• Mỗi lượt tự cộng **+1 Khí**<br>• Bắn trúng tàu: **+1 Khí** (giới hạn 1 lần/lượt)<br>• Chiếm ô **Đèn Biển** trên hải đồ: **+2 Khí** một lần<br>• Khi bị chìm nguyên 1 tàu: chỉ cộng đúng **+1 Khí** hỗ trợ nhẹ (không phá cân bằng) | Công bằng, khuyến khích chủ động chiếm mục tiêu |
| **Cơ chế ĐỘC QUYỀN** | Tàu đặt chết tại chỗ suốt ván | Có **Giáp Gỗ Lim**, **Cọc Bạch Đằng**, **Xoáy Nước Hút Đạn**, và đặc biệt **Rẽ Sóng Dịch Chuyển Tàu** (tàu chưa trúng đạn có thể dịch 1 ô — phá tan bài nhớ tọa độ) | Luật chơi mới có bản sắc riêng |
| **Nhân vật / Chỉ huy** | Đô đốc Âu-Mỹ / Viking / Hy Lạp (Astrid, William, Johannes...) | **6 Thuyền Trưởng Hải Đồ** lấy cảm hứng dân gian biển Việt & Á Đông (1 Nội tại + 1 Tuyệt kỹ) | 100% nguyên bản, không trùng cả Loạn Biển |
| **Quy tắc Bắn Trúng** | Bắn trúng được bắn tiếp liên tục (dễ kéo dài lượt) | **Mặc định (Chế độ Thuyền Trưởng):** Bắn trúng **được bắn thêm tối đa +1 phát bồi** (tối đa 2 phát/lượt) để giữ nhịp đấu đôi căng thẳng mà không bị "chờ mỏi cổ" | Nhịp trận 4–7 phút cực mượt |

---

## 3. Hệ Thống 6 Nhân Vật Độc Bản (Thuyền Trưởng Hải Đồ)

Mỗi người chơi chọn **1 Thuyền Trưởng** ở bước chuẩn bị (45 giây). Các nhân vật khắc chế nhau theo tam giác chiến thuật: **Trinh Sát ↔ Hỏa Lực ↔ Phòng Thủ / Bẫy ↔ Cơ Động**.

> [!TIP]
> Toàn bộ 6 nhân vật sau này sẽ được render chân dung chất liệu sơn dầu / khắc gỗ hải đồ đồng nhất qua `image-generator` (tách biệt hẳn với 16 thuyền trưởng Loạn Biển).

| # | Nhân vật | Vai trò | Nội tại (Passive) | Tuyệt kỹ Chủ động (Active) | Mẹo khắc chế |
|---|---|---|---|---|---|
| 1 | **Linh Đăng** *(Bà Chúa Hải Đăng)* | Trinh sát / Soi sương | **Mắt Đèn Biển:** Khi bắn trúng ô **Đèn Biển**, tự động soi luôn 4 ô kề bên (báo có bao nhiêu ô chứa tàu, không hiện vị trí cụ thể). | **Rọi Đèn Hải Đăng (4 Khí):** Chọn 1 ô tâm, rọi sáng vùng **chữ thập 5 ô** — nếu có tàu địch sẽ hiện bóng mờ màu vàng trong 1 lượt (không gây sát thương). | Rất mạnh tìm **Thuyền Thúng 2 ô**; yếu trước **Vân Triều** (dịch chuyển tàu ngay sau khi bị soi). |
| 2 | **Hùng Lôi** *(Đô Đốc Pháo Đồng)* | Hỏa lực / Ép nhịp | **Nạp Đạn Nhanh:** Mỗi khi bắn trúng phát bồi thứ 2 trong cùng một lượt, nhận thêm **+1 Khí Gió**. | **Loạt Pháo Rồng (5 Khí):** Khai hỏa đồng thời **3 ô tạo thành hình chữ V / tam giác nhỏ** (xoay 4 hướng). | Ép máu cực nhanh khi đã tìm ra tàu chữ L; dễ bị **Lão Kình** gài mìn phản đòn. |
| 3 | **Lão Kình** *(Ngư Ông Bẫy Ngầm)* | Kiểm soát / Phục kích | **Thủy Lôi Sương Mù:** Đầu trận đặt **2 Thủy Lôi** vào ô nước trống trên biển mình. Địch bắn trúng Thủy Lôi bị **mất 1 Khí** và lộ ngẫu nhiên 1 ô tàu địch chưa hư hại! | **Lưới Ngầm Siết Gió (4 Khí):** Bắn 1 ô chính; nếu trúng tàu thì **khóa Tuyệt kỹ** đối thủ ở lượt kế tiếp, nếu hụt vẫn báo vùng 3×3 quanh đó có tàu hay không. | Khắc chế đội hình hỏa lực mạnh; cần đặt mìn khéo gần tàu lớn để dụ phát bồi. |
| 4 | **Mộc Sư** *(Thợ Đóng Thuyền Bạch Đằng)* | Phòng thủ / Bền bỉ | **Giáp Gỗ Lim:** **Soái Hạm Lầu Thuyền** (4 ô) có 1 lớp giáp chắn — phát đạn đầu tiên trúng vào Soái Hạm chỉ làm **vỡ giáp** (hiện tia gỗ văng), chưa tính thủng ô! | **Vá Tàu / Đóng Cọc (5 Khí):** Chọn 1 trong 2: **(A)** Hồi phục **1 ô hỏng** của tàu chưa chìm; hoặc **(B)** Đóng **2 Cọc Bạch Đằng** chắn trên ô trống biển mình (đạn diện rộng đi qua bị chặn lại). | Rất trâu ở giữa ván; nên ưu tiên đánh chìm sớm tàu nhỏ để cắt nguồn Khí của Mộc Sư. |
| 5 | **Vân Triều** *(Nữ Tướng Cưỡi Sóng)* | Cơ động / Tâm lý chiến | **Thuận Chiều Gió:** Lượt đầu tiên của trận khởi đầu với **+2 Khí Gió** sẵn có. | **Rẽ Sóng Dời Thuyền (5 Khí):** Chọn 1 con tàu của mình **chưa bị trúng đạn** và dịch chuyển sang 1 ô trống liền kề (lên/xuống/trái/phải), đồng thời bắn 1 phát thường! | Phá hoàn toàn bài soi của **Linh Đăng** và bẫy tọa độ; đòi hỏi chừa không gian trống khi xếp tàu. |
| 6 | **Hải Ấn** *(Pháp Sư Triều Cường)* | Khống chế / Bản đồ | **Mắt Xoáy Ngầm:** Đạn bắn trúng **Đá Ngầm** không bị lãng phí lượt — dội sóng sang 1 ô trống kề đá ngầm ngẫu nhiên. | **Triều Xoáy Hút Đạn (4 Khí):** Tạo vùng **Xoáy Nước 2×2** ẩn trên biển mình kéo dài **2 lượt**. Phát đạn thường đầu tiên địch bắn vào vùng này bị hút chệch (hiện hiệu ứng xoáy nước, không trúng tàu). | Cực mạnh bảo vệ tàu còn 1 máu cuối trận; cẩn thận tuyệt kỹ diện rộng vẫn xuyên được sau khi xoáy vỡ. |

---

## 4. Luật Chơi & Cẩm Nang Hướng Dẫn (Sẵn Sàng Cho `guide.ban-tau.json`)

### 4.1. Hai chế độ chơi trong phòng chờ
1. **Hải Đồ Thuyền Trưởng (Mặc định):** Lưới 9×9 có Đá Ngầm + 2 Ô Đèn Biển + 6 Thuyền Trưởng + Khí Gió + 5 Chiến Thuyền hình khối (gồm tàu chữ L).
2. **Cổ Điển Thuần Túy:** Lưới 10×10 trống, 5 tàu thẳng (5-4-3-3-2), không nhân vật, không Khí Gió — dành cho người chỉ muốn suy luận thuần túy như giấy ô ly.

### 4.2. Ba bước chơi siêu dễ hiểu (đọc 15 giây là chơi được ngay)
1. **Bước 1 — Chọn Thuyền Trưởng & Xếp Hạm Đội (45 giây):**
   - Chọn 1 trong 6 Thuyền Trưởng (có thẻ tóm tắt 1 dòng kỹ năng).
   - Kéo-thả hoặc chạm để đặt 5 thuyền lên Hải đồ của bạn; chạm vào thuyền đã đặt để **Xoay 90°**; bấm **Xếp Nhanh** nếu muốn máy gợi ý ngay đội hình đẹp; bấm **Sẵn Sàng**.
2. **Bước 2 — Khai Hỏa & Tích Khí Gió:**
   - Đến lượt bạn (25–45 giây): bấm ô trên **Biển Đối Thủ** để ngắm, xác nhận **Khai Hỏa**.
   - **Hụt (Vòng sóng trắng):** kết thúc lượt, nhận +1 Khí Gió.
   - **Trúng (Cột lửa & khói đỏ):** nhận +1 Khí Gió và được **bắn bồi thêm 1 phát** (tối đa 2 phát/lượt).
   - **Chìm tàu:** toàn bộ khung tàu địch hiện hình trên hải đồ kèm tiếng chuông báo và đánh dấu an toàn các ô trống nếu người chơi bật trợ giúp ghi chú.
3. **Bước 3 — Tung Tuyệt Kỹ & Kết Thúc Trận:**
   - Đủ 4–5 Khí Gió, bấm nút **Tuyệt Kỹ** ở khay dưới → vùng ảnh hưởng (chữ thập, chữ V, 2×2...) hiện phủ trực tiếp lên lưới để ngắm cực chuẩn → bấm **Kích Hoạt**.
   - Ai đánh chìm đủ **5 chiến thuyền** của đối thủ trước thì thắng!

### 4.3. Lưu đồ trạng thái ván đấu (`stateDiagram-v2`)

```mermaid
stateDiagram-v2
    [*] --> LobbyWaiting : "Tạo phòng / Vào mã"
    LobbyWaiting --> SetupPhase : "Đủ 2 người & Sẵn sàng"

    state SetupPhase {
        [*] --> PickCaptain : "Chọn 1/6 Thuyền Trưởng"
        PickCaptain --> PlaceFleet : "Xếp 5 thuyền (45s, có Xếp Nhanh)"
        PlaceFleet --> ReadyLock : "Xác nhận đội hình [hợp lệ]"
    }

    SetupPhase --> BattleTurn : "Cả 2 sẵn sàng (hoặc hết 45s -> tự xếp)"

    state BattleTurn {
        [*] --> AimAction : "Đầu lượt (+1 Khí Gió, đếm giờ)"
        AimAction --> FireShot : "Bắn thường [ô chưa bắn]"
        AimAction --> CastSkill : "Dùng Tuyệt kỹ [đủ Khí & chưa bị khóa]"
        FireShot --> BonusShot : "Trúng tàu [chưa dùng phát bồi]"
        BonusShot --> SwitchTurn : "Bắn bồi xong"
        FireShot --> SwitchTurn : "Bắn hụt / Hết giờ"
        CastSkill --> SwitchTurn : "Giải quyết hiệu ứng kỹ năng"
        SwitchTurn --> AimAction : "Cả 2 còn tàu sống"
    }

    BattleTurn --> MatchSummary : "1 bên chìm đủ 5 tàu / Đầu hàng / Mất mạng quá 60s"
    MatchSummary --> LobbyWaiting : "Hai bên bấm Đấu ván mới"
    MatchSummary --> [*] : "Rời phòng"
```

---

## 5. Thiết Kế Bố Cục Màn Hình (Tối Ưu Web & Mobile — Chuẩn 60–30–10)

### 5.1. Hệ màu & Tách lớp giá trị (Greyscale Test)
- **60% Nền Biển Đêm (Ground):** Xanh mực chàm sâu `#0a1728 → #10243d`, độ tương phản thấp, có vân sóng hải đồ mảnh (`opacity: 0.08`) giúp mắt tập trung tuyệt đối vào ô lưới.
- **30% Khung Hải Đồ & Khay Chiến Thuật (Surface):** Gỗ sậm/đá bảng mờ `#142236` viền đồng thau mỏng `rgba(226, 198, 141, 0.35)`, mỗi ô biển rõ ranh giới (không lẫn nền).
- **10% Tín hiệu & CTA (Figure):**
  - **Vàng hổ phách (`#ffc957`):** Nút Khai Hỏa, tâm ngắm, ô Đèn Biển, thanh Khí Gió đầy.
  - **Đỏ san hô (`#ff5a5f`) + Biểu tượng lửa:** Ô bắn trúng (kèm hình dấu `✕` / lửa để người mù màu vẫn phân biệt ngay!).
  - **Trắng băng (`#cbe4ff`) + Vòng sóng `○`:** Ô bắn hụt.
  - **Xám đá (`#4a5b73`) + Hình mỏm đá:** Ô Đá Ngầm không thể đặt tàu.

### 5.2. Bố cục Máy Tính Web (`1366×820` — Hải Đồ Đôi)
```text
┌─────────────────────────────────────────────────────────────────────────┐
│ [← Sảnh]  BẮN TÀU · Hải Đồ Sương Mù   [● Lượt Bạn · 24s]   [📖] [⚙] [🎙] │
├──────────────────────────────┬──────────────────────────────────────────┤
│  BIỂN CỦA BẠN (42% chiều ngang)  │   BIỂN ĐỐI THỦ — MỤC TIÊU (58%)       │
│  [Avatar + Linh Đăng] 4/5 tàu│   [Avatar + Hùng Lôi] 3/5 tàu            │
│  ┌────────────────────────┐  │   ┌───────────────────────────────────┐  │
│  │  Lưới 9×9 (nhỏ gọn)    │  │   │   Lưới 9×9 LỚN (mỗi ô ~48×48px)   │  │
│  │  Hiện tàu mình, giáp,  │  │   │   Hover hiện tâm ngắm / vùng AoE  │  │
│  │  thủy lôi, vết đạn địch│  │   │   Click 1 lần là Khai Hỏa ngay!   │  │
│  └────────────────────────┘  │   └───────────────────────────────────┘  │
│  [Đội tàu còn lại: 5 biểu tượng]  │   [Đội tàu địch còn lại: 5 biểu tượng]  │
├──────────────────────────────┴──────────────────────────────────────────┤
│ [Chân dung Thuyền Trưởng]  Khí Gió: ●●●●○○ (4/6)  │ [⚡ RỌI ĐÈN (4 Khí)] │
│  Nội tại: Mắt Đèn Biển                            │ [✕ Đánh dấu] [🏳]    │
└─────────────────────────────────────────────────────────────────────────┘
```

### 5.3. Bố cục Điện Thoại Dọc (`390×844` — Chuẩn 1 Tay / Vùng Ngón Cái)
> **Nguyên tắc sống còn trên Mobile:** TUYỆT ĐỐI KHÔNG nhồi 2 lưới 9×9 song song (mỗi ô chỉ còn 16px, không thể bấm nổi!). Thay vào đó hiển thị **1 Lưới Tiêu Điểm lớn (~356×356px → mỗi ô ~38×38px, chạm cực sướng!)** kèm chuyển đổi mượt:

```text
┌─────────────────────────────────────┐
│ [←]  ● Lượt bạn · 22s    [📖] [⚙]   │  ← Top Bar gọn (48px + safe-area)
├─────────────────────────────────────┤
│ [Biển Địch (3/5 tàu)] | [Biển Ta]   │  ← Tab gạt 2 biển + tự trượt khi địch bắn
├─────────────────────────────────────┤
│                                     │
│      LƯỚI HẢI ĐỒ 9×9 TIÊU ĐIỂM      │  ← Rộng 92vw (~358px), ô ~38×38px
│      (Chạm ô 1 lần: khóa tâm ngắm   │     Không bấm nhầm nhờ khóa tâm ngắm!
│       hiển thị tọa độ D5 & vùng AoE)│
│                                     │
│  Tàu địch còn: [L4] [3] [3] [L3] ✕  │  ← Thanh nhỏ theo dõi hạm đội
├─────────────────────────────────────┤
│ [Ảnh] Khí: ●●●●○○  [⚡ Tuyệt Kỹ]     │  ← Vùng ngón cái (Thumb Zone)
│ [       🔥 KHAI HỎA Ô D5       ]    │  ← Nút chính cao 54px, dễ bấm 1 tay
└─────────────────────────────────────┘
```
- **Chống bấm nhầm (Anti-misclick):** Chạm lần 1 vào ô → khóa vòng ngắm phát sáng + hiện tọa độ (`D5`). Bấm nút lớn **KHAI HỎA** ở đáy màn hình (hoặc chạm lại đúng ô đó lần 2) mới bắn!
- **Tự động chuyển góc nhìn thông minh:** Khi hết lượt bạn → màn hình trượt mượt sang **Biển Của Bạn** để bạn xem đường đạn địch bay tới và trúng/trượt trong ~1,4 giây → sau đó tự trượt lại **Biển Đối Thủ** ngay khi tới lượt bạn.
- **Điện thoại xoay ngang (`844×390`):** Tự động chuyển sang bố cục 2 cột nhỏ gọn (Trái: Lưới tiêu điểm cao 82dvh; Phải: Nút gạt 2 biển + Chân dung Thuyền Trưởng + Thanh Khí + Nút Khai Hỏa & Tuyệt Kỹ).

---

## 6. Lộ Trình Kỹ Thuật (Backlog Triển Khai Vào Tụ Bàn)

Tụ Bàn đã có sẵn khung đa trò (`server/src/games/index.js`) và cấu hình chờ sẵn ở `games/ban-tau/game.config.json`, nên khi triển khai sẽ tự động thừa hưởng **Phòng chờ, Mời bạn, Thoại, Chat, Giữ ghế, Điểm hạng, Xu thưởng và Cửa hàng skin**:

- **Phase 0 — Luật lõi & Máy chủ (`server/src/games/ban-tau/`):**
  - `rules.js` (validate lưới 9×9 & 10×10, hình thuyền chữ L/thẳng, Đá Ngầm, Đèn Biển, 6 Thuyền Trưởng).
  - `engine.js` (`BanTauEngine`: `setup` → `play` → `finished`, ẩn toàn bộ vị trí tàu địch trong `getPublicState(viewer)` chống gian lận đọc packet!, chống bắn 2 lần bằng `actionId`, timeout tự xếp tàu / tự bắn).
  - `ai.js` (Bot 3 cấp Dễ / Vừa / Khó — cấp Khó dùng thuật toán **Heatmap xác suất + chế độ Truy Sát (Hunt/Target)** và biết dùng kỹ năng nhân vật thông minh!).
  - `banTauTest.js` (kiểm thử toàn bộ bất biến: không lộ tọa độ tàu địch, không trùng ô đá ngầm, giáp/mìn/dịch chuyển tàu/xoáy nước hoạt động chuẩn).
- **Phase 1 — Giao diện & Hiệu ứng (`web-preview/games/ban-tau/` & `themes/games/ban-tau/`):**
  - `table.js`, `setup.js` (kéo-thả + xoay + Xếp Nhanh), `fx.js` (đường đạn pháo, cột nước bắn hụt, vụ nổ lửa khói, tia quét đèn hải đăng, xoáy nước), `room.js` (chọn chế độ Cổ Điển / Thuyền Trưởng, cấp độ máy).
  - Lớp CSS cách ly hoàn toàn bằng tiền tố `.bt-` (không đụng `.cr-` hay `.sp-`).
- **Phase 2 — Mỹ thuật & Hướng dẫn:**
  - Render 6 chân dung Thuyền Trưởng Hải Đồ + 5 mẫu chiến thuyền gỗ/đồng top-down + nền bàn Hải Đồ Cổ bằng `image-generator` (lưu WebP ≤ 250 KB dưới `web-preview/assets/games/ban-tau/`).
  - Tạo `shared/data/hub/guide.ban-tau.json` để mục **Hướng dẫn** trong sảnh có đủ 3 chương minh họa trực quan.
- **Phase 3 — Đăng ký & Mở bán Skin riêng:**
  - Bật `isPlayable: true` trong `games/ban-tau/game.config.json`, khai báo mảng `ban-tau` trong `docs/workflow/areas.json`, chạy `workflow.mjs check`, kiểm thử đủ 3 khổ màn hình + 2 người đấu thật trước khi `ship --that`.
  - Mở rộng sau này: Skin Hạm Đội (Thuyền Ma, Tàu Ngọc Trai, Hạm Đội Đồng Hồ Steampunk) & Hiệu ứng đạn pháo bán ngay trong thẻ **Theo trò** của Cửa hàng!
