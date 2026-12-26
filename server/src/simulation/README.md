# Báo cáo mô phỏng bot Loạn Biển

## Chạy từ thư mục gốc TuBan

Lệnh sau chạy 50 ván, mỗi ván 5 bot. Đây cũng là mặc định của lệnh khi bỏ cả hai tham số.

```powershell
node server/src/simulation/run.js 50 5
```

Để lưu kết quả của một lượt chạy, dùng lệnh dưới đây thay cho lệnh trên. Chọn tên tệp mới nếu cần giữ báo cáo cũ.

```powershell
node server/src/simulation/run.js 50 5 | Set-Content -Encoding utf8 -Path ../loan-bien-50-van.json
```

Tham số thứ nhất nhận 1–200 ván, tham số thứ hai nhận 3–8 người. Bộ cơ bản được bật mặc định. Bàn 8 người có thêm Dodge City theo cấu hình của [simulator.js](../simulator.js). Mỗi ván có giới hạn 1.500 bước. Kết quả có thể thay đổi giữa các lần chạy do chia bài, chia vai và lựa chọn ngẫu nhiên.

Lệnh in JSON ra đầu ra chuẩn. Mã thoát khác 0 khi tham số sai, có ván bị lỗi hoặc quá giới hạn, có vi phạm trạng thái trò chơi hoặc có bất thường về chiến thuật được ghi nhận.

## API Admin

Gửi `GET /api/simulate?matches=50&players=5` bằng phiên đã đăng nhập có quyền Admin. Mặc định của API khi bỏ tham số vẫn là 20 ván và 6 người. Giới hạn vẫn là 2 yêu cầu mỗi 60 giây. API và lệnh trên đều trả về đối tượng chứa `report`. Khi gọi trực tiếp `runSimulation()`, giá trị trả về chính là nội dung của `report`.

## Đọc kết quả

Các trường cũ như `report.winners`, `completed`, `timedOut`, `crashed`, `invariantsPassed` và `issues` vẫn giữ nguyên. [botReport.js](botReport.js) chỉ tổng hợp các ván hoàn thành vào `report.bot`.

| Trường trong `report.bot` | Ý nghĩa |
|---|---|
| `winRatePct` | Phần trăm thắng trên số ván hoàn thành. `law` là Hải Quân, `bandit` là Hải Tặc, `drifter` là Lính Đánh Thuê. Nếu chưa có ván hoàn thành thì tỷ lệ là `null`. |
| `minRounds`, `maxRounds` | Số vòng ít nhất và nhiều nhất. |
| `vsMarshal` | Số hành động nhắm hoặc ảnh hưởng tới Đô Đốc, theo phe và loại hành động. `drifterFinal` tách riêng lúc chỉ còn hai người. Loại hành động không xuất hiện có số lần bằng 0. |
| `eligible`, `probeGames`, `firstRoundProbes` | Số ván bot đã xét xác suất bắn thăm dò, số ván thực sự bắn và số ván bắn ngay vòng đầu. Dùng `probeGames / eligible` khi `eligible > 0` để tính tỷ lệ thực hiện. |
| `banditFollowGames` | Số ván Hải Tặc tấn công trực tiếp Đô Đốc sau phát thăm dò. Thứ tự này chưa chứng minh quan hệ nhân quả. |
| `probeWinners`, `noProbeEligibleWinners` | Số ván thắng của từng phe trong hai nhóm có bắn và có cơ hội nhưng không bắn. |
| `attackedDeputyGames`, `killedDeputyGames` | Số ván Lính Đánh Thuê tấn công trực tiếp Sĩ Quan và số ván trực tiếp loại Sĩ Quan. |
| `deputyOpportunities`, `deputySelected` | Trong các lần Lính Đánh Thuê tấn công trực tiếp người khác ngoài Đô Đốc, đếm số lần có thể nhắm Sĩ Quan còn sống có điểm thù địch âm và số lần thực sự chọn một người như vậy. |
| `attacksAfterDeputy`, `gamesAfterDeputy` | Số đòn trực tiếp của Lính Đánh Thuê nhắm Hải Tặc sau khi Sĩ Quan cuối cùng bị loại và số ván có các đòn đó. |
| `finalDuelGames` | Số ván Lính Đánh Thuê chủ động tấn công Đô Đốc khi chỉ còn hai người. |
| `anomalyCount`, `anomalies` | Tổng số hành động trái với chiến thuật bảo vệ Đô Đốc và tối đa 12 ví dụ kèm số ván, vòng, vai trò và hành động. |

[simulationEngine.js](simulationEngine.js) chỉ quan sát các ván của trình mô phỏng. Lớp này dùng vai trò thật để đối chiếu kết quả sau quyết định của bot. Nó không chuyển thông tin vai trò ẩn cho [botAI.js](../botAI.js).

Thống kê đòn trực tiếp gồm bắn, tấn công đơn mục tiêu và thách đấu. Đòn toàn bàn chỉ tính khi Đô Đốc chịu hiệu ứng theo luật. Báo cáo đo hành động đã được engine chấp nhận, kể cả khi mục tiêu né thành công. Việc mất máu do phản đòn hoặc sự kiện tự động nằm ngoài chỉ số này. Cảnh báo chiến thuật được tách khỏi lỗi luật trong `report.issues`.
