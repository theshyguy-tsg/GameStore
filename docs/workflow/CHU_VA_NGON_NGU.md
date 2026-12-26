# Chữ và ngôn ngữ

Mục tiêu: thêm một tiếng mới chỉ cần thêm một file dịch, không phải sửa mã và không vỡ khung.

## Khi viết mã

1. Trò mới không viết chữ thẳng trong mã. Chữ nằm ở `web-preview/games/<slug>/text/vi.js`, trong mã gọi `t('act.draw')`. Xem Tắc Kè làm mẫu.
2. Thêm một câu tiếng Việt thì dịch luôn câu đó vào mọi file tiếng khác đang có, trong cùng lần sửa. Lệnh `check` báo lỗi nếu thiếu.
3. Chỗ điền viết `{name}`, `{n}`. Không ghép câu bằng dấu cộng: thứ tự từ mỗi tiếng một khác.
4. Có số đếm thì truyền `n`. Tiếng Anh, Pháp, Ý thêm bản `khóa.one`; Việt, Nhật, Hàn không cần.
5. Lỗi máy chủ trả về là lưới an toàn cuối. Máy khách phải tự nói trước bằng chữ của mình.
6. Số, ngày, tiền: dùng `Intl` hoặc `toLocaleString` theo tiếng đang chọn, đừng nối tay.

## Khi dịch

- Dịch ý, không dịch từng chữ. Câu trong game phải ngắn và là câu người bản xứ nói ở bàn bài.
- Bảng từ chung ở cuối file này. Từ đã chốt thì mọi trò dùng giống nhau.
- Tên trò giữ nguyên. Tên riêng của người chơi không dịch.
- Tiếng Nhật và tiếng Hàn phải có người bản xứ đọc lại trước khi mở. Tiếng Pháp và Ý nên có. Chưa đọc lại thì không cho chọn trong Cài đặt.
- Xưng hô: Pháp dùng tu, Ý dùng tu, Nhật dùng thể です・ます ngắn, Hàn dùng thể 해요.

## Để chữ không vỡ khung

| Quy tắc | Vì sao |
|---|---|
| Không đặt `width` cứng cho nút có chữ. Dùng `min-height`, `padding`, và cho chữ xuống hai dòng | Pháp, Ý dài hơn tiếng Việt chừng một phần ba |
| `min-width: 0` cho ô lưới chứa chữ, `overflow-wrap: anywhere`, `text-wrap: balance` | Từ ghép dài không đẩy khung |
| Cắt bằng dấu ba chấm chỉ dành cho tên người chơi | Cắt nút là mất nghĩa |
| Chiều cao dòng từ 1.2 trở lên, chừa chỗ trên đầu chữ | Dấu tiếng Việt chồng hai tầng: Ế, Ộ |
| Không in chữ vào ảnh, trừ tên trò | Ảnh có chữ phải vẽ lại cho từng tiếng |
| Chữ in hoa toàn bộ chỉ dùng CSS, không gõ hoa sẵn | Nhật, Hàn không có chữ hoa |
| Phông tiếng Nhật, Hàn tải riêng khi chọn tiếng đó | Mỗi phông vài MB |

## Kiểm tra

```
node scripts/workflow/text.mjs           thiếu khóa, sai chỗ điền, chữ còn viết cứng, câu quá dài
localStorage.setItem('tb_locale','en')   rồi tải lại, xem ở 360x640 và 1366x768
```

## Bảng từ chung

| Việt | Anh | Pháp | Ý | Nhật | Hàn |
|---|---|---|---|---|---|
| Phòng chờ | Waiting room | Salle d'attente | Sala d'attesa | 待機ルーム | 대기실 |
| Chủ phòng | Host | Hôte | Host | ホスト | 방장 |
| Sẵn sàng | Ready | Prêt | Pronto | 準備OK | 준비 완료 |
| Máy | Bot | Bot | Bot | CPU | 봇 |
| Ván | Round | Manche | Round | ラウンド | 라운드 |
| Lượt | Turn | Tour | Turno | 番 | 차례 |
| Rút bài | Draw | Piocher | Pesca | 引く | 뽑기 |
| Đánh (một lá) | Play | Jouer | Gioca | 出す | 내기 |
| Điểm hạng | Rank points | Points de rang | Punti classifica | ランクポイント | 랭크 점수 |
| Xu | Coins | Pièces | Monete | コイン | 코인 |
| Người xem | Spectators | Spectateurs | Spettatori | 観戦者 | 관전자 |

Cột Pháp, Ý, Nhật, Hàn là bản nháp, chưa có người bản xứ đọc lại.

## Còn lại phải làm

Chữ của sảnh, cửa hàng, Loạn Biển và Cờ Caro vẫn viết thẳng trong mã. Tách từng mảng một, mảng nào sửa lớn thì tách luôn mảng đó. Thứ tự nên theo: sảnh, phòng chờ chung, Cài đặt, Cờ Caro, cửa hàng, Loạn Biển.
