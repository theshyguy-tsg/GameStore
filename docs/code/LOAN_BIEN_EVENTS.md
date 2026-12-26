# Loạn Biển · Triển khai Biển Trưa và Biển Động

**26/12/2026** · Node.js và Web · [Luật 28 sự kiện](../rules/Biển%20Trưa%20và%20Biển%20Động.md) · [Kết quả kiểm thử](../tests/LOAN_BIEN_EVENTS_2026-12-26.md)

## Tính năng

| Cấu hình | Chồng sự kiện |
|---|---|
| Biển Trưa (`high_noon`) | 12 lá thường và Biển Trưa Thiêu Đốt |
| Biển Động (`a_fistful_of_cards`) | 14 lá thường và Biển Động Thành Bão |
| Trộn hai bộ | Chủ bàn chọn 12–26 lá thường trước khi bắt đầu, mặc định 12. Server chọn ngẫu nhiên một trong hai lá kết. |

Vòng đầu chỉ hiện lá sắp tới. Từ vòng 2, đầu lượt thường của Đô Đốc, server lật sự kiện mới trước khi xử lý Mìn Biển, Hầm Giam và pha rút. Lượt thưởng giữ sự kiện hiện tại. Lá kết duy trì đến hết ván.

Trên bàn, người chơi thấy tên sự kiện hiện tại và kế tiếp. Nhấn vào để đọc mô tả. Khi cần phản hồi, giao diện đóng phần giải thích và đưa ra lựa chọn cho đúng người, kể cả ngoài lượt.

## Nơi sửa code

| Thành phần | Trách nhiệm |
|---|---|
| [expansions.json](../../games/loan-bien/data/expansions.json) và [events.json](../../games/loan-bien/data/events.json) | Khai báo hai bộ, ID, tên, chú thích ngắn `descriptionVi` và dấu `final` của lá kết. |
| [roomManager.js](../../server/src/roomManager.js) | Nhận `mixedEventCount` từ chủ bàn, chuyển cấu hình vào engine và điều phối phản hồi của người chơi hoặc bot. |
| [gameEngine.js](../../server/src/gameEngine.js) | Điều phối lượt, lưu trạng thái, xử lý sát thương và tiếp tục sau lựa chọn. |
| [rules/expansions/seaEvents.js](../../server/src/rules/expansions/seaEvents.js) | Tạo chồng sự kiện, áp dụng hiệu ứng liên tục, khi lật, đầu lượt, khi rút, trong giao tranh và cuối lượt. |
| [turnEvents.js](../../server/src/rules/turnEvents.js), [effects.js](../../server/src/rules/effects.js), [captains.js](../../server/src/rules/captains.js) | Xử lý Thủy Quái, dùng chung hàm xếp chồng và gây sát thương, áp dụng giới hạn lên lá bài và kỹ năng. |
| [botAI.js](../../server/src/botAI.js) | Chọn bài bỏ, chuyển máu, đổi bài và chọn mục tiêu cho hành động sự kiện. |
| [app.js](../../web-preview/app.js) và [arena.js](../../web-preview/games/loan-bien/arena.js) | Cấu hình bàn, thông báo sự kiện, bảng chọn bài và gửi lựa chọn. |

## Trạng thái và phản hồi

Server gửi `activeEvent`, `nextEvent` và `eventRemaining`. Giao diện đọc `pending.targetId` để xác định người cần phản hồi. Các loại tin được liệt kê trong [API và WebSocket](API.md).

- **Đội Đổ Bộ** — Server xét từng tàu theo chiều kim đồng hồ. Không có lá xanh dương thì bỏ qua, có một lá thì tự bỏ. Từ hai lá, server đặt `pending.type = event_choice`. Người chơi gửi `choose_draw` với `choice.eventId` và `choice.cardUid`. Sau khi kiểm tra chủ lá và viền bài, server chuyển sang tàu tiếp theo hoặc tiếp tục lượt. Hết giờ thì bỏ lá hợp lệ đầu tiên.
- **Đạn Lạc và Pháo Kép** — `options.event` cung cấp lá có thể dùng và mục tiêu. Tin `event_action` mang `eventId`, `uids`, `targetId` và thêm `cardUid` cho Đạn Lạc. Server kiểm tra lại trước khi trừ bài.
- **Hạm Đội Ma** — [Simulator](../../server/src/simulator.js) chấp nhận 0 máu khi tàu có cờ `ghost`, đang đi đúng lượt và sự kiện còn hiệu lực. Kiểm tra này chỉ áp dụng cho mô phỏng.

## Điểm cần lưu ý khi duyệt

Chú thích giao diện đã được rút gọn. Đạn Lạc ghi “tàu khác” nhưng server cho phép nhắm lá trước mặt mình. Xích Khóa Tàu vẫn cho dùng kỹ năng thuyền trưởng. Vượt Đá Ngầm và Pháo Kép cho phép các cách né hợp lệ khác ngoài Bẻ Lái!. Biển Trưa Thiêu Đốt chỉ trừ máu tàu đến lượt. Xem [luật chi tiết](../rules/Biển%20Trưa%20và%20Biển%20Động.md) khi đối chiếu.

Bản này dùng backend Node.js. Phần Rust không tham gia luồng chơi thử.
