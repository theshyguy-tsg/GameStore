-- Seed dữ liệu ban đầu cho Sảnh Game & Game LOẠN BIỂN (Hải quân vs Hải tặc)

INSERT INTO games (id, slug, name, description, min_players, max_players, is_active, version)
VALUES
  ('loan_bien', 'loan-bien', 'Loạn Biển', 'Game bài ẩn vai Hải Quân vs Hải Tặc (bộ gốc + 9 bản mở rộng + Promo).', 3, 8, TRUE, '1.0.0'),
  ('bai_thu',   'bai-thu',   'Bài Thú',   'Đang phát triển — cắm vào sảnh qua HubGameModule.', 2, 6, FALSE, '0.1.0'),
  ('meo_no',    'meo-no',    'Mèo Nổ',    'Đang phát triển — cắm vào sảnh qua HubGameModule.', 2, 5, FALSE, '0.1.0')
ON CONFLICT (id) DO NOTHING;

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

INSERT INTO avatar_items (id, category, name, rarity, price_coins, is_default)
VALUES
  ('av_navy_01',     'base_avatar', 'Thủy Thủ Hải Quân', 'common', 0, TRUE),
  ('av_pirate_01',   'base_avatar', 'Hải Tặc Tự Do',     'common', 0, TRUE),
  ('hat_admiral',    'hat',         'Mũ Đô Đốc Vàng',    'rare',   500, FALSE),
  ('hat_tricorn',    'hat',         'Mũ Ba Sừng Đen',    'rare',   450, FALSE),
  ('fr_gold_helm',   'frame',       'Khung Bánh Lái Vàng','epic',  1200, FALSE),
  ('em_rum_cheers',  'emote',       'Cụng Ly Rum',       'common', 0, TRUE),
  ('em_broadside',   'emote',       'Bắn Pháo Hiệu',     'rare',   300, FALSE)
ON CONFLICT (id) DO NOTHING;
