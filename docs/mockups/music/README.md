# Nhạc nền Loạn Biển: bản phác

**Đã chốt: "Quán ven biển".** Đã gắn vào bản thử.
- `web-preview/assets/platform/audio/quan_ven_bien_sanh.m4a`: lớp sảnh, luôn phát.
- `web-preview/assets/platform/audio/quan_ven_bien_tran.m4a`: lớp thêm khi vào trận, cùng nhịp cùng độ dài.
- `nghe_thu_sanh_vao_tran.mp3`: nghe thử, 30 giây đầu là sảnh, sau đó vào trận.
- Bộ phát: `web-preview/features/music.js`. Thay nhạc: xuất hai file 61 giây (nửa giây cuối vòng + 60 giây + nửa giây đầu vòng) rồi chép đè, tăng `?v=`.

**Bản 3, dễ nghe, không theo Caribe:** dựng bằng `python tools/music/nhac_de_nghe.py <thư mục ra> <tên bản>`.
- `quan_ven_bien`: Sol trưởng, 96 phách mỗi phút. Đàn gỗ, ukulele, kalimba, sáo, lục lạc khẽ. Vui, ấm.
- `valse_ben_cang`: nhịp 3/4, Fa trưởng, 108 phách mỗi phút. Đàn gỗ đệm valse, hộp nhạc, sáo. Đung đưa, mơ màng. Đang chờ người dùng nghe.
- `gio_ben_cang`: ngũ cung Đô, 80 phách mỗi phút. Đàn tranh, sáo trúc, đàn gỗ. Thư thả, có chất Việt.

Mỗi bản có file nốt `.mid` cùng tên, mở được bằng MuseScore.

**Bản 2, êm nhưng vẫn kiểu cướp biển:** thư mục `ban-2-em-kieu-cuop-bien/`. `loan_bien_du_duong.mp3`, file nốt `loan_bien_du_duong.mid`.
0:00 đàn đệm, 0:06 sáo hát, 0:18 vĩ cầm và dàn dây vào, 0:30 dàn hòa tấu, 0:54 đàn đệm kết. 6/8, 80 phách mỗi phút, Rê thứ.
Hai lớp riêng: `rieng_dan_dem_va_giai_dieu.mp3`, `rieng_dan_hoa_tau.mp3`. Dựng lại: `python tools/music/loan_bien_du_duong.py <thư mục ra>`.

**Bản 1, dồn dập (người dùng thấy cao trào quá):** thư mục `ban-1-don-dap/`, dựng bằng `tools/music/loan_bien_theme.py`.

Giai điệu cả hai bản viết mới cho game. Tiếng nhạc cụ do code tính, chỉ để nghe ý tưởng, chưa dùng trong game.

## Prompt cho công cụ tạo nhạc

Nhạc sảnh:

> Instrumental only, no vocals. Warm, gentle pirate harbor theme for a board game lobby. 6/8 lilting sway, 80 BPM dotted quarter, D minor brightening to F major. Fingerpicked nylon guitar arpeggios lead the accompaniment, soft tin whistle and expressive solo violin carry a long, singable, cheerful original melody, light accordion doubling, plucked bass. Small warm string section far behind. Cozy tavern by the sea at sunset, lyrical, happy, relaxed. No drums, no brass hits, no epic build. Steady volume, loops seamlessly.

Nhạc trận:

> Instrumental only, no vocals. Same gentle pirate theme, slightly more adventurous for a card game match. 6/8, 80 BPM dotted quarter, D minor to F major. Keep the fingerpicked guitar and solo violin melody in front, add a warm orchestra behind: legato strings, cello countermelody, soft French horns, light pizzicato, very quiet timpani and hand drum. A small lift in energy, playful and curious, never frantic. No fast string ostinato, no loud brass, no war drums, no cinematic trailer climax. Even dynamics, loops seamlessly.
