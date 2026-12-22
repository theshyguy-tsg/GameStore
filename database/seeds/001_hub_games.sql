-- =====================================================================
-- Seed 001: Multi-Game Hub Catalog (all registered games)
-- =====================================================================

INSERT INTO games (id, slug, name, description, min_players, max_players, is_active, version)
VALUES
  ('loan_bien', 'loan-bien', 'Loạn Biển',  'Game bài ẩn vai Hải Quân vs Hải Tặc (bộ gốc + 9 bản mở rộng + Promo).', 3, 8, TRUE,  '1.0.0'),
  ('bai_thu',   'bai-thu',   'Bài Thú',    'Đang phát triển — cắm vào Sảnh qua module games/bai-thu.',              2, 6, FALSE, '0.1.0'),
  ('ban_tau',   'ban-tau',   'Bắn Tàu',    'Đang phát triển — cắm vào Sảnh qua module games/ban-tau.',              2, 2, FALSE, '0.1.0'),
  ('co_ty_phu', 'co-ty-phu', 'Cờ Tỷ Phú',  'Đang phát triển — cắm vào Sảnh qua module games/co-ty-phu.',            2, 6, FALSE, '0.1.0'),
  ('dao_chinh', 'dao-chinh', 'Đảo Chính',  'Đang phát triển — cắm vào Sảnh qua module games/dao-chinh.',            2, 6, FALSE, '0.1.0'),
  ('hoa_thanh', 'hoa-thanh', 'Hóa Thánh',  'Đang phát triển — cắm vào Sảnh qua module games/hoa-thanh.',            3, 8, FALSE, '0.1.0'),
  ('ma_soi',    'ma-soi',    'Ma Sói',     'Đang phát triển — cắm vào Sảnh qua module games/ma-soi.',               5, 16, FALSE, '0.1.0'),
  ('meo_no',    'meo-no',    'Mèo Nổ',     'Đang phát triển — cắm vào Sảnh qua module games/meo-no.',               2, 5, FALSE, '0.1.0'),
  ('noi_tu',    'noi-tu',    'Nối Từ',     'Đang phát triển — cắm vào Sảnh qua module games/noi-tu.',               2, 8, FALSE, '0.1.0')
ON CONFLICT (id) DO NOTHING;
