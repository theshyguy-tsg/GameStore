# Máy chơi (bot) của mọi trò

Chỉ có một nơi chứa luật và máy chơi: `server/src/` (JavaScript, chạy bằng Node.js). Dự án không có Java. Bản Rust ở `backend-rust/` đang ngừng, đừng chạy và đừng sửa.

## Ở đâu

| Trò | Luật | Máy nghĩ |
| :-- | :-- | :-- |
| Loạn Biển | `gameEngine.js`, `rules/` | `botAI.js` |
| Cờ Caro | `games/co-caro/engine.js` | `games/co-caro/ai.js` |
| Tắc Kè | `games/tac-ke/engine.js` | `games/tac-ke/ai.js` |
| Bắn Tàu | `games/ban-tau/engine.js` | `games/ban-tau/ai.js` |

- `bots/kit.js`: phần chung. Ba mức Dễ, Vừa, Khó; mục "Sức của máy" trong phòng chờ; và `stepBot`, lớp canh cho máy đi. `games/index.js` tự bọc lớp này quanh mọi trò.
- `roomManager.js` quyết định lúc nào tới lượt máy và máy nghĩ bao lâu. File của trò không tự hẹn giờ.

## Luật cho mọi máy chơi

1. **Đi như người chơi.** Máy gọi đúng những hàm người chơi gọi (`play`, `fire`, `playCard`). Không sửa thẳng ván đấu.
2. **Không nhìn trộm.** Chỉ dùng bài của mình và việc cả bàn đều thấy. Cách chắc nhất là chỉ đưa cho máy `getPublicState(id của máy)`.
3. **Đủ ba mức.** `de` có sai sót giống người mới, `vua` chơi đúng bài bản, `kho` tính trước. Mức cao phải thắng mức thấp, đo bằng số ván chứ không đoán.
4. **Nghĩ nhanh.** Một nước dưới 50 mili giây, vì cả máy chủ dùng chung một luồng.
5. **Không làm đứng bàn.** Máy lỗi hay lặp một nước vô ích thì `stepBot` bỏ lượt hộ và ghi `bot_failed` vào nhật ký.

## Thêm máy cho trò mới

1. Viết `games/<trò>/ai.js` với một hàm chọn nước: nhận thế cờ và mức, trả về nước đi. Không đổi gì trong đó.
2. Trong `games/<trò>/index.js`: thêm `levelOption()` vào `options`, viết `bot(engine)` gọi hàm trên rồi đi nước đó, trả `true` khi đã đi.
3. Thêm một dòng cỡ bàn vào `TABLES` ở `botsTest.js`. Trò có thứ phải giấu thì thêm một phép thử đổi thứ đang giấu.
4. Chạy `node server/src/botsTest.js`, phải ra dấu ✓.

## Số đo ngày 26/12/2026

| Trò | Vừa gặp Dễ | Khó gặp Vừa | Ngang sức là |
| :-- | :-- | :-- | :-- |
| Cờ Caro | 100% | 84% | 50% |
| Bắn Tàu | 90% | 85% | 50% |
| Tắc Kè, bàn 4 | 30% | 30% | 25% |
| Loạn Biển, Đô Đốc bàn 5 | 62% (Dễ 36%) | 67% | xem cột Vừa |

Tắc Kè nhiều may rủi nên chênh lệch nhỏ là đúng. Số ván: Cờ Caro 30 và 383, Bắn Tàu 80, Tắc Kè 1500, Loạn Biển 1200 mỗi mức. Hòa không tính là thắng.
