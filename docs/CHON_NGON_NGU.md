# Máy chủ game: Node.js hay Rust

Chốt ngày 26/12/2026: chạy bằng **Node.js** (`server/`, viết bằng JavaScript). Bản Rust giữ lại, đang ngừng, không chạy cho người chơi. Dự án không có Java; JavaScript và Java là hai ngôn ngữ khác nhau.

## Số đo trên máy đang chạy

Đo bằng 18.720 nước đi, bàn 7 người, bật bản Dodge City:

| Việc trong một nước đi | Thời gian |
| :-- | :-- |
| Tính luật và cho máy nghĩ | 0,02 mili giây |
| Đóng gói thế cờ gửi cho 7 người | 0,41 mili giây, 108 KB trước khi nén |
| 99 trên 100 nước đi xong trong | 1 mili giây |

`node server/src/crowdTest.js do`: 1000 người ở sảnh, 150 bàn mở. Một người vào bàn tốn 20 mili giây vì phải báo cho cả nghìn người, khoảng 5 MB.

Phần luật chỉ chiếm 5% thời gian. Đổi sang Rust làm phần này nhanh hơn nhiều lần thì cả nước đi cũng chỉ bớt vài phần trăm. Chỗ nặng là gửi tin cho nhiều người, sửa bằng cách gửi phần thay đổi thay vì gửi cả thế cờ, và đổi ngôn ngữ không tự giải quyết được.

## So hai bản

| | Node.js đang chạy | Rust trong `backend-rust/` |
| :-- | :-- | :-- |
| Số dòng | Khoảng 17.400, có cả bài kiểm | Khoảng 3.250 |
| Trò | 4 trò, 4 bản mở rộng Loạn Biển | Loạn Biển rút gọn |
| Tài khoản, bạn bè, thoại, cửa hàng, VIP, Studio | Có | Chưa, hoặc mới có khung |
| Máy chơi | Ba mức cho cả bốn trò | Bắn tàu đầu tiên trong tầm, kể cả đồng minh |

## Khi nào nên mở lại Rust

Chỉ khi có một trong các dấu hiệu sau, đo được chứ không đoán:

1. Bộ xử lý của máy chủ thường xuyên trên 60% dù đã gửi gọn tin.
2. Cần dùng chung luật cho bản chơi không có mạng trên điện thoại.
3. Máy chơi cần nghĩ sâu hàng triệu thế cờ, như một trò cờ.

Lúc đó chỉ viết phần nặng bằng Rust rồi cho Node gọi vào, không viết lại cả máy chủ. Trước khi thay phải cho hai bản chạy cùng một ván và so từng bước.
