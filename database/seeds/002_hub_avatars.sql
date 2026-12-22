-- =====================================================================
-- Seed 002: Shared Hub Avatars, Hats, Frames & Emotes
-- =====================================================================

INSERT INTO avatar_items (id, category, name, icon, color, rarity, price_coins, is_default)
VALUES
  ('av_navy_01',      'base_avatar', 'Thủy Thủ Hải Quân',  'navy',       '#1B4965', 'common', 0,    TRUE),
  ('av_pirate_01',    'base_avatar', 'Hải Tặc Tự Do',      'pirate',     '#6E2525', 'common', 0,    TRUE),
  ('av_navigator_01', 'base_avatar', 'Hoa Tiêu Biển',      'compass',    '#1B5E52', 'common', 0,    TRUE),
  ('av_admiral_01',   'base_avatar', 'Đô Đốc Vàng',        'admiral',    '#7D5A18', 'rare',   0,    TRUE),
  ('hat_tricorn',     'hat',         'Mũ Ba Sừng Đen',     'hat_pirate', '#243044', 'rare',   450,  FALSE),
  ('hat_admiral',     'hat',         'Mũ Đô Đốc Vàng',     'hat_navy',   '#C99732', 'rare',   500,  FALSE),
  ('fr_teal_wave',    'frame',       'Khung Sóng Ngọc',    'frame_teal', '#2A9D8F', 'rare',   600,  FALSE),
  ('fr_brass_helm',   'frame',       'Khung Bánh Lái Vàng','frame_gold', '#E4B44B', 'epic',   1200, FALSE),
  ('em_rum_cheers',   'emote',       'Cụng Ly Rum',        'emote_rum',  '#E09F3E', 'common', 0,    TRUE),
  ('em_broadside',    'emote',       'Bắn Pháo Hiệu',      'emote_boom', '#D64545', 'rare',   300,  FALSE)
ON CONFLICT (id) DO NOTHING;
