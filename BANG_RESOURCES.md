# BANG! Card Game & Expansions — Tổng Hợp Resource

> Tổng hợp tài nguyên chính thức, mã nguồn mở, danh sách bản gốc & toàn bộ bản mở rộng của **BANG!** (tác giả: Emiliano Sciarra, nhà phát hành: dV Games / dV Giochi).

---

## 1. Nguồn chính thức & Cộng đồng

| Loại | Tên | Đường dẫn | Ghi chú |
| :--- | :--- | :--- | :--- |
| Chính thức | dV Giochi — BANG! Download Area | https://bang.dvgiochi.com/ | Luật chơi PDF (EN/IT/DE), FAQ, danh sách lá bài bản gốc & mở rộng |
| Wiki | BANG! Cardgame Wiki (Fandom) | https://bangcardgame.fandom.com/ | Chi tiết từng lá bài, luật tương tác (rulings), nhân vật, mở rộng |
| Bách khoa | Wikipedia — Bang! (card game) | https://en.wikipedia.org/wiki/Bang!_(card_game) | Lịch sử phát hành & tổng quan hệ sinh thái |

## 2. Mã nguồn mở & Dataset (GitHub)

| Repository | Công nghệ | Nội dung |
| :--- | :--- | :--- |
| [bangsalvoserver/bang-server](https://github.com/bangsalvoserver/bang-server) | C++23, RapidJSON | Backend cài đặt đầy đủ luật chơi BANG! gốc + tất cả mở rộng chính |
| [bangsalvoserver/bangweb](https://github.com/bangsalvoserver/bangweb) | React, TypeScript | Frontend web chơi BANG! kết nối với `bang-server` |
| [JacobLinCool/Bang-C](https://github.com/JacobLinCool/Bang-C) | C, WebSocket, JSON | Cài đặt full-stack có bot AI, trao đổi state/card bằng JSON |
| [Pajdor/bang-card-generator](https://github.com/Pajdor/bang-card-generator) | Python, Tkinter | Công cụ tạo lá bài BANG! custom xuất 300 DPI chuẩn kích thước in |
| [jgarciamesa/Bang-card-game-rules](https://github.com/jgarciamesa/Bang-card-game-rules) | Markdown | Tổng hợp cấu trúc năng lực nhân vật, lượt chơi và tương tác mở rộng |

---

## 3. Bộ gốc — BANG! (Base Game)

- **Tổng số lá game:** 103 lá (ngoài ra có 7 thẻ tóm tắt luật, bảng người chơi & token đạn):
  - **7 lá Vai trò (Roles):** 1 Sheriff (Cảnh sát trưởng), 2 Deputies (Phó cảnh sát), 3 Outlaws (Tướng cướp), 1 Renegade (Kẻ phản bội)
  - **16 lá Nhân vật (Characters)**
  - **80 lá Bài chơi (Playing Cards)**

### Danh sách 16 Nhân vật (Base Game)

| # | Nhân vật | Máu | Kỹ năng |
| :-: | :--- | :-: | :--- |
| 1 | Bart Cassidy | 4 | Mỗi lần mất 1 máu, rút 1 lá từ chồng bài |
| 2 | Black Jack | 4 | Pha 1 lật lá rút thứ 2; nếu là Cơ hoặc Rô được rút thêm 1 lá |
| 3 | Calamity Janet | 4 | Dùng *BANG!* thay *Missed!* và ngược lại |
| 4 | El Gringo | 3 | Mỗi lần mất máu do lá bài của người khác, rút ngẫu nhiên 1 lá trên tay họ |
| 5 | Jesse Jones | 4 | Pha 1 có thể rút lá đầu tiên ngẫu nhiên từ tay người khác |
| 6 | Jourdonnais | 4 | Luôn có hiệu ứng *Barrel* (rút kiểm tra Cơ khi bị *BANG!*) |
| 7 | Kit Carlson | 4 | Pha 1 xem 3 lá đầu chồng bài, giữ 2 và trả lại 1 lên đỉnh |
| 8 | Lucky Duke | 4 | Mỗi khi phải *Draw!* (lật kiểm tra), lật 2 lá và chọn 1 |
| 9 | Paul Regret | 3 | Người khác luôn nhìn thấy ở khoảng cách +1 (*Mustang* vĩnh viễn) |
| 10 | Pedro Ramirez | 4 | Pha 1 có thể rút lá đầu tiên từ chồng bài bỏ |
| 11 | Rose Doolan | 4 | Luôn nhìn người khác ở khoảng cách -1 (*Scope* vĩnh viễn) |
| 12 | Sid Ketchum | 4 | Bất cứ lúc nào có thể bỏ 2 lá trên tay để hồi 1 máu |
| 13 | Slab the Killer | 4 | Mục tiêu cần 2 *Missed!* để né lá *BANG!* của Slab |
| 14 | Suzy Lafayette | 4 | Khi hết bài trên tay, lập tức rút 1 lá từ chồng bài |
| 15 | Vulture Sam | 4 | Khi có người bị loại, lấy toàn bộ bài trên tay và trước mặt họ |
| 16 | Willy the Kid | 4 | Được đánh không giới hạn lá *BANG!* trong lượt |

### Phân bổ 80 lá bài chơi (Base Game)

- **Tấn công & Phòng thủ:**
  - `25x` BANG!
  - `12x` Missed!
  - `6x` Beer
- **Bài Hành động (Viền nâu - dùng 1 lần):**
  - `4x` Cat Balou
  - `4x` Panic!
  - `3x` Duel
  - `2x` General Store
  - `2x` Indians!
  - `2x` Stagecoach
  - `1x` Gatling
  - `1x` Saloon
  - `1x` Wells Fargo
- **Bài Trang bị / Duy trì (Viền xanh):**
  - `3x` Jail
  - `3x` Schofield (tầm bắn 2)
  - `2x` Barrel
  - `2x` Volcanic (tầm bắn 1, bắn *BANG!* không giới hạn)
  - `1x` Scope / Appaloosa (giảm khoảng cách -1)
  - `1x` Dynamite
  - `1x` Mustang (tăng khoảng cách +1)
  - `1x` Remington (tầm bắn 3)
  - `1x` Rev. Carbine (tầm bắn 4)
  - `1x` Winchester (tầm bắn 5)

---

## 4. Các bản mở rộng chính thức (Expansions)

### 4.1 High Noon (2003)
- **Thành phần:** 13 lá sự kiện (12 lá xáo ngẫu nhiên, lá *High Noon* đặt dưới cùng).
- **Cơ chế:** Thay đổi luật toàn bàn mỗi vòng. Không thêm nhân vật.

### 4.2 Dodge City (2004)
- **Thành phần:** 60 lá (40 lá chơi mới có cả viền xanh lá, 15 nhân vật, 1 vai trò mở rộng lên 8 người chơi, thẻ tóm tắt).
- **Nhân vật (15):** Apache Kid, Belle Star, Bill Noface, Chuck Wengam, Doc Holyday, Elena Fuente, Greg Digger, Herb Hunter, José Delgado, Molly Stark, Pat Brennan, Pixie Pete, Sean Mallory, Tequila Joe, Vera Custer.

### 4.3 A Fistful of Cards (2005)
- **Thành phần:** 15 lá sự kiện (14 lá xáo ngẫu nhiên, lá *A Fistful of Cards* đặt dưới cùng).
- **Cơ chế:** Sự kiện tương tự *High Noon*, thường gộp chung trong *Expansion Pack*.

### 4.4 Wild West Show (2010)
- **Thành phần:** 10 lá sự kiện + 8 nhân vật (nhại lại diễn viên/đạo diễn phim cao bồi).
- **Nhân vật (8):** Big Spencer, Flint Westwood, Gary Looter, Greygory Deck, John Pain, Lee Van Kliff, Teren Kill, Youl Grinner.

### 4.5 Gold Rush (2011)
- **Thành phần:** 24 lá trang bị + 8 nhân vật + token cục vàng (Gold Nuggets).
- **Cơ chế:** Tiền tệ vàng để mua trang bị, và luật *Shadow* cho phép người đã bị loại vẫn tham gia hỗ trợ.
- **Nhân vật (8):** Don Bell, Dutch Will, Jacky Murieta, Josh McCloud, Madam Yto, Pretty Luzena, Raddie Snake, Simeon Picos.

### 4.6 The Valley of Shadows (2014)
- **Thành phần:** 16 lá bài chơi (viền nâu & xanh) + 8 nhân vật.
- **Cơ chế:** Phục kích, sinh tồn, tấn công/phòng thủ vượt khoảng cách chuẩn.
- **Nhân vật (8):** Black Flower, Colorado Bill, Der Spot-Burst Ringer, Evelyn Sheebang, Henry Block, Lemonade Jim, Mick Defender, Tuco Franziskaner.

### 4.7 Armed & Dangerous (2017)
- **Thành phần:** 28 lá bài chơi (13 lá Dangerous viền cam, các lá viền nâu mới & bổ sung) + 8 nhân vật + 32 token đạn nạp (*Load*).
- **Cơ chế:** Tích lũy token *Load* trên bài viền cam/nhân vật để kích hoạt hiệu ứng mạnh.
- **Nhân vật (8):** Al Preacher, Bass Greeves, Bloody Mary, Frankie Canton, Julie Cutter, Mexicali Kid, Ms. Abigail, Red Ringo.

### 4.8 The Great Train Robbery (2021)
- **Thành phần:** 16 lá bài chơi + 8 nhân vật + 1 đầu tàu 2 mặt + 16 toa tàu (Railcars) + 13 ga tàu (Station tiles).
- **Cơ chế:** Di chuyển đoàn tàu qua các ga, cướp đồ trên toa tàu.
- **Nhân vật (8):** Benny Brawler, Evan Babbit, Jimmy Texas, Manuelita, Sancho, Sgt. Blaze, Shade O, Zippy Roy.

### 4.9 Legends (2024)
- **Thành phần:** 16 nhân vật phiên bản Legendary (bản nâng cấp của 16 nhân vật gốc) + 16 lá Feat (thử thách/chiến công) + 35 token Fame bằng gỗ.
- **Cơ chế:** Hoàn thành *Feat* để biến nhân vật thành Huyền thoại với kỹ năng nâng cấp.

### 4.10 Nhân vật Promo / Đặc biệt
- Annie Versary
- Claus "The Saint"
- Emiliano
- Johnny Kisch
- Uncle Will

---

## 5. Phiên bản Sưu tập & Spin-off

- **Hộp sưu tập:**
  - *BANG! The Bullet!* (hộp hình viên đạn: gốc + *High Noon* + *A Fistful of Cards* + promo)
  - *BANG! Dynamite Box* (kỷ niệm 20 năm: gốc + 8 mở rộng từ *Dodge City* đến *The Great Train Robbery* + phụ kiện gỗ + promo)
  - *BANG! Most Wanted*
- **Spin-off:**
  - *BANG! The Dice Game* (bản xúc xắc; mở rộng: *Old Saloon*, *Undead or Alive*)
  - *BANG! The Duel* (bản đối kháng 2 người; mở rộng: *Renegades*)
  - *Samurai Sword* (hệ thống tương tự lấy bối cảnh Nhật Bản phong kiến; mở rộng: *Rising Sun*)
