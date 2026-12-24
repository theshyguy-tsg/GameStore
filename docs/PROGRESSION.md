# Cấp, hạng và phần thưởng

Có ba thước đo, mỗi thứ trả lời một câu hỏi. Đừng trộn chúng với nhau.

| Thước đo | Trả lời câu hỏi | Lưu ở đâu | Ai có | Đọc bằng |
|---|---|---|---|---|
| Cấp của từng trò | Đã chơi bao lâu | `user.play[gameId]`, số giây | Khách và Google | `playLevel()` |
| Điểm hạng của từng trò | Chơi giỏi tới đâu | `user.ranks[gameId] = { elo, wins, gamesPlayed }` | Chỉ Google | `rankOf()` |
| Kinh nghiệm chung và xu | Thưởng và nhiệm vụ | `user.xp`, `user.coins`, sổ xu | Khách và Google | `progression.js` |

## Cấp theo giờ chơi

- Cứ 1 giờ được 1 cấp. Từ cấp 20, mỗi cấp cần 2 giờ. Mọi trò dùng chung một thang.
- Ba con số nằm ở `shared/data/hub/levels.json`, sửa được trong Studio, mục "Cấp theo giờ chơi".
- Lưu số giây, không lưu cấp. Đổi thang thì cấp tính lại ngay, không phải chuyển dữ liệu.
- Đồng hồ ở `server/src/playClock.js`. Không tính lúc xem bài đầu trận và lúc mất mạng.

## Điểm hạng

- Chỉ tính trận có đủ người đăng nhập Google (`minRanked` trong `ranks.json`, đang là 2), nên không cày hạng bằng máy được.
- Khách không có điểm hạng và không hiện trên bảng.
- Khách đăng nhập Google thì giữ nguyên giờ chơi, bạn bè, xu và lịch sử trận.

## Số liệu người chơi

`server/src/traffic.js` gom số người và giờ chơi theo ngày và theo trò. Studio xem ở mục "Người dùng".

## Thêm phần thưởng mới

- **Thành tựu:** thêm một mục trong `missions.json` (hoặc trong Studio), chọn "Đếm theo". Đã có sẵn: số trận, số thắng, tổng giờ chơi, cấp cao nhất ở một trò, số bạn bè và vài loại khác.
- **Cách đếm mới:** thêm một dòng vào `LIFE_STATS` (`progression.js`) và một dòng cùng khóa vào `ACHIEVEMENT_KINDS` (`content/hubSchema.js`).
- **Điểm quà:** đi qua cùng hàm trả thưởng với xu, để sổ đối chiếu trong Studio luôn khớp. Không cộng thẳng vào tài khoản.

## Kiểm tra

```
node server/src/missionsTest.js
node server/src/accountsTest.js
node server/src/liveTest.js
```
