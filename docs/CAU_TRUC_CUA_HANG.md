# Cấu trúc cửa hàng: đề xuất

Ngày 25/12/2026. **Đã dựng phần dùng cho mọi trò** (mục 0), các phần còn lại chờ duyệt. Hình mẫu: `docs/mockups/shop-structure/`.

## 0. Đã dựng: cửa hàng chung

Hàng nằm ở `shared/data/shop/catalog.tu-ban.json`, tên kệ và loại món ở `currencies.json`. Đồ riêng của Loạn Biển vẫn ở `catalog.loan-bien.json`.

| Kệ | Loại món | Ghi chú |
|---|---|---|
| Hồ sơ | `avatar_frame`, `nameplate`, `mini_profile` | Hồ sơ > Sửa hồ sơ dùng chung danh sách này. Khung và biển tên ghi trong hồ sơ người chơi |
| Sảnh chính | `hall_scene` | `fx.kind`; kiểu `sprite` thả hình tải lên từ Studio nên thêm cảnh không phải sửa mã. Mở món ra là chạy thử cả màn |
| Giọng nói | `voice_wave` | `fx.kind` sea, ribbon, bars; màu `--vw-1`, `--vw-2`. Chỗ nào có `data-voice-id` là có sóng, nên phòng chờ trò mới tự có |

- `free: true`: ai cũng có sẵn. Đổi sang bán thì người đang dùng khung hoặc biển tên đó vẫn giữ được.
- Studio: Quản trị > Cửa hàng chung. Kiểm: `node server/src/looksTest.js`.
- Thêm loại món mới: một dòng ở `slots` và `categories` của `currencies.json`, ô nhập ở `HALL_SLOTS` (studio/adminStore.js), hình xem thử ở `mini.preview` (features/mini-profile.js).

## 1. Ý chính

Mọi thứ đổi được về hình và tiếng nằm trong **5 nhánh**. Cửa hàng, tủ đồ của người chơi và menu Studio dùng chung đúng 5 nhánh này, lấy từ một file. Thêm một loại đồ mới thì chỉ khai báo một lần, cả ba nơi cùng có.

| Nhánh | Gồm gì | Ai thấy |
|---|---|---|
| **1. Sảnh** | Nơi người chơi đứng trước khi vào bàn | Chỉ mình |
| **2. Hồ sơ** | Người khác nhìn mình thế nào | Mọi người |
| **3. Giao tiếp** | Cách mình trêu, chào, nói chuyện | Cả bàn |
| **4. Âm thanh** | Nhạc và tiếng | Chỉ mình |
| **5. Trò chơi** | Đồ riêng của từng game | Tùy món |

**Sự kiện không phải nhánh thứ sáu.** Sự kiện là một kệ nằm trên cùng, gom đồ từ cả 5 nhánh trong một khoảng thời gian. Hết hạn thì kệ tự gỡ, đồ vẫn nằm đúng nhánh của nó.

## 2. Danh sách những thứ thiết kế được

Cột "Hiện nay": **Bán** là đang bán. **Có** là game đã có nhiều mẫu nhưng chưa bán. **Một mẫu** là đang chạy với đúng một mẫu, làm thêm là bán được. **Mới** là phải viết thêm phần hiển thị. Số đếm tính cả mẫu mặc định miễn phí.

### Nhánh 1: Sảnh

| Món | Hiện nay | Ghi chú |
|---|---|---|
| Nền sảnh | Một mẫu | Có bản máy tính và điện thoại |
| Nền sống (tuyết, bong bóng, đom đóm) | Có 3 | Đang chọn miễn phí trong Cài đặt |
| Bộ gỗ và khung (khung tủ, thanh kệ, nút, thanh bên) | Một mẫu | Studio đổi được cho cả trang, chưa đổi riêng từng người |
| Màn tải game (cửa tủ) | Một mẫu | Mới làm hôm nay |
| Linh vật Tụ Bàn | Có 2 | Bản thường và bản Noel |
| Trang trí mùa (dây đèn, viền) | Có 1 | Đi cùng nền Noel |
| Cảnh mở hộp game | Có 11 | Mỗi trò một cảnh, chưa cho đổi |

### Nhánh 2: Hồ sơ

| Món | Hiện nay | Ghi chú |
|---|---|---|
| Khung ảnh đại diện | Có 6, trong đó 4 đang cho chọn | Đang miễn phí |
| Biển tên | Có 5 | Đang miễn phí |
| Nền thẻ hồ sơ | **Bán** | 4 mẫu và 1 nháp |
| Bộ ảnh đại diện có sẵn | Có | 4 ảnh và toàn bộ thuyền trưởng |
| Tranh đầu trang hồ sơ | Một mẫu | |
| Màu và kiểu chữ tên | Mới | Phải giữ đọc được |
| Hiệu ứng quanh khung ảnh | Mới | Lửa, sóng, tuyết |
| Danh hiệu trưng dưới tên | Mới | Nên **kiếm được**, không bán |
| Kệ trưng bày (3 thành tựu hoặc món yêu thích) | Mới | |
| Thẻ tên của mình trong trận | Một mẫu | |

### Nhánh 3: Giao tiếp

| Món | Hiện nay | Ghi chú |
|---|---|---|
| Món trêu nhau | Có 6 | Cà chua, trứng, pháo, rượu, hoa, cổ vũ |
| Bộ câu bật lên khi trúng đòn, né, đẩy lùi | Có 1 bộ, 11 tình huống | Bán theo bộ: giọng miền Tây, giọng ông đồ... |
| Hiệu ứng Sẵn sàng | Một mẫu | |
| Hiệu ứng mời ra khỏi bàn | Một mẫu | Chiếc ủng |
| Bong bóng chat | Một mẫu | |
| Nhãn dán chat | Mới | |
| Chào khi vào phòng | Mới | |

### Nhánh 4: Âm thanh

| Món | Hiện nay | Ghi chú |
|---|---|---|
| Nhạc sảnh | Một bài | "Quán ven biển" |
| Lớp nhạc trong trận | Một bài | Phải khớp nhịp với nhạc sảnh nên bán **theo cặp** |
| Bộ tiếng | Có 29 tình huống, 4 nhóm | Ván đấu, lá bài, giao chiến, nút. Bán theo bộ |
| Tiếng báo tới lượt, thắng, thua | Có chỗ, chưa có tiếng | |

### Nhánh 5: Trò chơi (mẫu Loạn Biển, trò khác dùng chung bộ nhóm)

| Nhóm | Món | Hiện nay |
|---|---|---|
| **Bàn** | Mặt bàn | **Bán** 4 |
| | Khay bài bỏ, huy hiệu chồng rút, bảng tới lượt | Một mẫu, nên đi kèm mặt bàn |
| **Lá bài** | Mặt lưng | **Bán** 4 |
| | Khung lá (6 khung một bộ) | **Bán** 3, 2 nháp |
| | Bộ lá thuyền trưởng cổ điển và hắc ám | Đang chờ tranh, xem `docs/requests/la-thuyen-truong/` |
| **Nhân vật** | Trang phục thuyền trưởng | **Bán** 8 |
| | Nhân vật chuyển động | Có khung kỹ thuật |
| **Chỗ ngồi** | Khung ghế, biểu tượng máu | **Bán** 4 và 3 |
| | Khung Đô Đốc, song sắt hầm giam | Một mẫu. **Không nên bán**: cả bàn phải nhận ra ngay |
| **Hiệu ứng** | Bắn, né, trúng đòn, hồi máu, chìm tàu, rút bài | Một mẫu, đã có ô nhưng chưa có hàng |
| **Mở và kết trận** | Cảnh vào phòng, bảng thắng thua | Một mẫu |

Trò khác dùng lại 6 nhóm này, trò nào không có thì bỏ trống. Ví dụ Cờ Tỷ Phú: Bàn, Quân cờ (thay Nhân vật), Xúc xắc (thay Lá bài). Hiện chỉ Loạn Biển chơi được nên chưa mở bán trò khác.

## 3. Những chỗ đang lệch, cần dọn trước

1. **Hai kho đồ.** Kho cũ có 4 món (2 mũ, 2 khung) có giá nhưng không màn nào bán, mũ cũng không hiện ở đâu. Kho mới là cửa hàng đang chạy.
2. **Ba loại đá quý.** "Kim Cương Sapphire" trong cửa hàng, "Lam Ngọc" để dành cho VIP, và một ô đá quý cũ có 690 viên không dùng được vào việc gì.
3. **Ô không có hàng.** Khung ảnh, biển tên và hiệu ứng đòn đánh đã khai báo nhưng không nằm trong mục nào nên không hiện.
4. **Mẫu viết cứng trong mã.** Khung ảnh, biển tên, nền sống, món trêu, câu bật: thêm mẫu mới phải sửa mã, Studio không thêm được.
5. **Món chỉ đổi được ảnh và màu.** Chưa có chỗ cho tiếng, câu chữ và hiệu ứng.
6. **Không có thời hạn.** Chưa đặt được ngày mở bán, giảm giá, đồ giới hạn hay trọn bộ.
7. **Studio để rải rác.** Nền thẻ hồ sơ ở mục Quản trị, skin ở từng game, âm thanh ở chỗ khác.

**Làm bây giờ là dễ nhất:** trên bản chạy mới có 2 người mua, tổng cộng 3 món, chưa ai có đá quý, và kho cũ trống.

## 4. Cách tổ chức

### Một file khai báo cho cả ba nơi

`shared/data/shop/branches.json` nói: có nhánh nào, nhóm nào, mỗi loại đồ gồm những ảnh, màu, tiếng, câu chữ nào, cỡ bao nhiêu, ai thấy. Từ đó:

- **Cửa hàng** tự có mục và thẻ xem trước.
- **Studio** tự có menu, ô tải ảnh, kiểm tra dữ liệu.
- **Máy chủ** tự biết món nào hợp lệ, mặc vào ô nào.

### Một món đồ có thêm

| Trường | Để làm gì |
|---|---|
| `parts` | Ảnh, màu, **tiếng, câu chữ, hiệu ứng** |
| `source` | Lấy từ đâu: cửa hàng, nhiệm vụ, lên cấp, sự kiện, quà |
| `sale` | Ngày mở, ngày đóng, giá giảm |
| `event` | Thuộc sự kiện nào |
| `set` | Thuộc trọn bộ nào. Mua cả bộ rẻ hơn, đã có món nào thì trừ món đó |

### Cửa hàng mới

1. **Kệ sự kiện** trên cùng, có đồng hồ đếm ngược. Không có sự kiện thì ẩn.
2. **Năm nhánh** làm mục chính: cột bên trái trên máy tính, dải kéo ngang trên điện thoại.
3. **Trọn bộ** đứng đầu mỗi nhánh.
4. **Tủ đồ của bạn**: những gì đang mặc, đổi nhanh, lưu được vài bộ phối sẵn.
5. **Thử trước khi mua**: xem ngay trên sảnh, hồ sơ hoặc bàn thật của mình.

### Studio mới

Một mục **Cửa hàng** thay cho các chỗ rải rác: Tổng quan (bán chạy, ai đang dùng), 5 nhánh, Trọn bộ, Sự kiện (lịch theo tháng). Thiết kế ở đâu thì vẫn ở đó; xong thì bấm "Đưa lên kệ".

## 5. Sự kiện

Một sự kiện là một dòng lịch: tên, ngày bắt đầu, ngày kết thúc, và những phần nó bật lên. Tới ngày tự bật, hết ngày tự tắt, không phải sửa mã.

| Phần | Ví dụ Noel |
|---|---|
| Sảnh | Nền tuyết, dây đèn, linh vật đội mũ, màn tải riêng |
| Bảng rộng đầu sảnh | Tranh sự kiện |
| Kệ cửa hàng | 4 đến 8 món giới hạn, 1 trọn bộ |
| Nhiệm vụ | 7 nhiệm vụ, quà cuối là một món **không bán** |
| Trong trận | Món trêu mới: ném cầu tuyết |
| Hòm thư | Thư mở đầu và thư nhắc trước khi hết hạn |

### Lịch gợi ý

| Dịp | Thời gian | Món chính |
|---|---|---|
| Noel và năm mới | Tới 6/1/2027 | Nền tuyết và linh vật đã có sẵn |
| **Tết Đinh Mùi** | 30/1 tới 14/2/2027 (mùng Một là 6/2) | Hoa mai, hoa đào, bao lì xì, câu chúc |
| Valentine | 12 tới 15/2/2027 | Tặng hoa, khung ảnh đôi |
| Hè | Tháng 6 tới 7/2027 | Bàn bãi biển, nhạc hè |
| Trung Thu | 8 tới 16/9/2027 (rằm là 15/9) | Đèn lồng, mặt lưng trăng |
| Halloween | 25/10 tới 1/11/2027 | Skin hắc ám của thuyền trưởng |
| Mở trò mới | Theo từng trò | Quà cho người chơi trong tuần đầu |

Tết là sự kiện nên làm đầu tiên: còn khoảng 5 tuần và hợp với người chơi Việt.

## 6. Nguyên tắc nên giữ

- **Chỉ đổi vẻ ngoài.** Không món nào làm mạnh hơn hay thấy nhiều hơn người khác.
- **Không che thông tin.** Vai, máu, Đô Đốc, bị giam và tên lá luôn nhận ra được dù ai mặc gì.
- **Hộp ngẫu nhiên phải công bằng.** Ghi rõ tỉ lệ, có mốc chắc chắn, và món nào trong hộp cũng mua lẻ được. Xem mục 9.
- **Đang miễn phí thì không thu lại.** Khung và biển tên mọi người đang chọn vẫn miễn phí, chỉ mẫu mới mới bán.
- **Ai không nạp vẫn có đồ đẹp**, từ xu, nhiệm vụ và sự kiện.

## 7. Thứ tự làm

1. **Dọn nền móng:** một kho đồ, gộp đá quý, file 5 nhánh, chuyển 3 món đã bán sang đúng chỗ.
2. **Cửa hàng và tủ đồ mới**, Studio theo 5 nhánh.
3. **Hồ sơ:** đưa khung ảnh, biển tên vào Studio, thêm mẫu.
4. **Sự kiện:** lịch tự bật tắt, chạy thử bằng Tết.
5. **Rương Bí Ẩn (gacha):** mở khi kệ có từ 40 món.
6. **Sảnh và âm thanh:** nền, màn tải, nhạc, bộ tiếng.
7. **Giao tiếp và hiệu ứng trong trận.**

Bước 1 tới 4 nên xong trước 30/1 để kịp Tết. Nạp tiền thật chưa nằm trong đề xuất này, xem `docs/BACKLOG_VIP_PAYMENT.md`.

## 8. Cần bạn quyết

1. **Đá quý:** gộp ba loại còn một, tên **Lam Ngọc**? Đề xuất: có. Người chơi chỉ phải nhớ xu và Lam Ngọc.
2. **Đồ sự kiện:** năm sau có bán lại không? Đề xuất: có, sau một năm; riêng quà nhiệm vụ thì không.
3. **Hai cái mũ cũ:** bỏ hẳn? Đề xuất: bỏ, vì không hiện ở đâu và chưa ai mua.
4. **Rương Bí Ẩn:** chỉ quay bằng xu kiếm được? Đề xuất: có, ít nhất cho tới khi có nạp tiền và đã hỏi kỹ quy định.

## 9. Rương Bí Ẩn (gacha)

Xem thử hiệu ứng: mở `/gacha/xem-thu.html` trên máy chủ thử. Mã ở `web-preview/gacha/`, chưa gắn vào cửa hàng.

### Người chơi thấy gì

1. Rương gỗ rơi xuống bàn. Chạm để mở.
2. Xúc xắc Tụ Bàn bay tới gõ vào rương.
3. Rương rung ba nhịp. Ánh sáng ở khe đổi từ xanh, sang tím, rồi vàng, **dừng ở đúng bậc cao nhất có trong rương**.
4. Nắp bật ra, các lá bay lên, còn úp.
5. Chạm từng lá để lật, hoặc bấm Lật hết. Món Truyền Thuyết có màn riêng: tối nền, tia vàng, lật chậm.

Chạm lúc đang diễn thì đi nhanh gấp ba. Máy bật giảm chuyển động thì hiện thẳng kết quả.

### Luật đề xuất

| | |
|---|---|
| Giá | **500 xu** một lượt, 10 lượt 5.000 xu. Mỗi tuần một lượt miễn phí |
| Hiếm | 80% |
| Sử Thi | 17%, và chắc chắn có ít nhất một món từ Sử Thi trở lên trong mỗi 10 lượt |
| Truyền Thuyết | 3%, và chắc chắn có ở lượt thứ 60 nếu chưa ra |
| Trùng món | Hoàn 150, 300 hoặc 1.000 xu theo bậc |
| Món mong muốn | Chọn trước một món Truyền Thuyết. Lần chắc chắn ở lượt 60 sẽ ra đúng món đó |

### Vì sao là các số này

Tính trên giá và phần thưởng đang chạy, giả lập 4.000 người chơi:

- Người chơi đều kiếm khoảng **640 xu mỗi ngày** từ điểm danh và nhiệm vụ, cộng khoảng 200 xu từ 3 trận. Vậy được gần **2 lượt mỗi ngày**.
- Truyền Thuyết đầu tiên ra trung bình sau **28 lượt**, một nửa số người ra trước lượt 23, chậm nhất là lượt 60. Khoảng 2 tới 5 tuần chơi.
- Giá 300 xu thì quá rẻ: khoảng một tháng là quay hết cả kệ, không còn ai mua lẻ.
- Khi đã đủ bộ, mỗi lượt vẫn chỉ hoàn trung bình khoảng 200 xu trên 500, nên không có cách quay để kiếm lời.

Kệ hiện có 24 món bán được: 14 Hiếm, 6 Sử Thi, 4 Truyền Thuyết. Nên có từ 40 món rồi mới mở, nếu không sẽ trùng rất nhanh.

### Bắt buộc phải có

- **Máy chủ quyết định kết quả**, trừ xu và trao đồ trong cùng một lần ghi. Màn hình chỉ diễn lại. Mất mạng giữa chừng thì đồ vẫn vào tủ.
- **Nút xem tỉ lệ** ngay cạnh nút mở, và lịch sử các lượt đã quay.
- **Bộ đếm** tới mốc chắc chắn, luôn hiện.
- **Studio** chỉnh được giá, tỉ lệ, món trong rương, ngày mở. Tổng tỉ lệ khác 100% thì không cho lưu.
- **Chưa dùng tiền thật.** Google Play bắt công bố tỉ lệ khi vật phẩm ngẫu nhiên mua bằng tiền. Trước khi bán bằng tiền cần hỏi người hiểu luật ở Việt Nam và giới hạn cho người chưa đủ tuổi.
## Bố cục trang (25/12/2026)

Ba thẻ: **Sự kiện** (tấm sự kiện, mới lên kệ, vừa túi xu, lối tới từng kệ), **Dùng chung** (Hồ sơ, Sảnh chính, Giọng nói), **Theo trò** (chọn trò rồi chọn loại). Rương quà sẽ là thẻ riêng khi làm tới. Sự kiện khai trong `shared/data/hub/shopfront.json`, chưa có chỗ sửa trong Studio.
