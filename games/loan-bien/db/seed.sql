-- =====================================================================
-- Loạn Biển — Game-Specific Database Seed (11 Expansions)
-- Owned by: games/loan-bien/
-- =====================================================================

INSERT INTO game_expansions (id, game_id, name, description, is_required, is_enabled, release_order)
VALUES
  ('base',                'loan_bien', 'Loạn Biển (Bộ gốc)',          '4 vai trò ẩn (Đô Đốc, Sĩ Quan, Hải Tặc, Lính Đánh Thuê), 16 thuyền trưởng & 80 lá bài.', TRUE,  TRUE, 0),
  ('high_noon',           'loan_bien', 'Thời Tiết Biển',              '13 lá thời tiết & sự kiện biển thay đổi luật mỗi vòng.', FALSE, TRUE, 1),
  ('dodge_city',          'loan_bien', 'Cảng Bạc',                    'Mở rộng 8 tàu, 15 thuyền trưởng & bài viền xanh lá.', FALSE, TRUE, 2),
  ('a_fistful_of_cards',  'loan_bien', 'Sương Mù Định Mệnh',          '15 lá sự kiện biển mở rộng.', FALSE, TRUE, 3),
  ('wild_west_show',      'loan_bien', 'Hội Chợ Cảng Đen',            '10 sự kiện hỗn loạn & 8 thuyền trưởng.', FALSE, TRUE, 4),
  ('gold_rush',           'loan_bien', 'Đảo Kho Báu',                 'Đồng vàng biển, kho 24 trang bị tàu & Tàu Ma.', FALSE, TRUE, 5),
  ('valley_of_shadows',   'loan_bien', 'Vực Sâu Đen',                 '16 lá phục kích/sinh tồn & 8 thuyền trưởng.', FALSE, TRUE, 6),
  ('armed_and_dangerous', 'loan_bien', 'Nạp Pháo Sẵn Sàng',           'Token thuốc súng (Load), bài nguy hiểm viền cam & 8 thuyền trưởng.', FALSE, TRUE, 7),
  ('great_train_robbery', 'loan_bien', 'Cướp Đoàn Thuyền Bạc',        'Đoàn thuyền vận tải, 16 tàu hàng, 13 quân cảng & 8 thuyền trưởng.', FALSE, TRUE, 8),
  ('legends',             'loan_bien', 'Huyền Thoại Đại Dương',       '16 thuyền trưởng Huyền thoại, 16 Chiến Công & Danh Vọng.', FALSE, TRUE, 9),
  ('promo',               'loan_bien', 'Thuyền Trưởng Truy Nã',       '5 thuyền trưởng đặc biệt từ bản sưu tập.', FALSE, TRUE, 10)
ON CONFLICT (id) DO NOTHING;
