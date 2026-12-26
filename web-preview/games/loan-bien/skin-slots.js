/**
 * Loạn Biển — Mỗi loại skin thay những gì trên bàn. Studio dựng ô nhập từ bảng này.
 *   images: ảnh cần tải lên. `css` ghi vào cssVars, `asset` ghi vào assetOverrides ({captain} là mã thuyền trưởng).
 *   colors: màu ghi vào cssVars.
 */
export const SKIN_SLOTS = {
  table: { images: [{ css: '--img-lb-table-arena', labelVi: 'Mặt bàn (dọc)', size: [756, 1344] }] },
  character: { needsCaptain: true, images: [{ asset: 'character_skin:{captain}', labelVi: 'Chân dung, nền trong suốt', size: [320, 320], alpha: true }] },
  card_back: { images: [{ asset: 'card_back', labelVi: 'Mặt lưng', size: [540, 720], alpha: true }] },
  card_frame: {
    images: [['lenh', 'Lệnh'], ['phao', 'Hải Pháo'], ['trangbi', 'Trang Bị'], ['muu', 'Mưu Mẹo'], ['captain', 'Thuyền trưởng'], ['role', 'Vai trò']]
      .map(([id, label]) => ({ css: `--img-lb-card-${id}`, labelVi: `Khung ${label}`, size: [540, 720], alpha: true })),
  },
  hp_icon: { images: [{ asset: 'hp_plank_on', labelVi: 'Ván máu', size: [96, 72], alpha: true }] },
  fx: { images: [{ asset: 'fx_bit', labelVi: 'Hình văng tung khi trúng đích, nền trong suốt', size: [96, 96], alpha: true }] },
  seat_frame: {
    colors: [
      { css: '--seat-line', labelVi: 'Viền', value: '#a9bccd' },
      { css: '--seat-top', labelVi: 'Nền trên', value: '#2c3b4d' },
      { css: '--seat-bottom', labelVi: 'Nền dưới', value: '#141c28' },
      { css: '--seat-glow', labelVi: 'Quầng sáng', value: '#a9bccd', opacity: 0.3 },
    ],
    previewImage: '/assets/games/loan-bien/characters/base_hawk_rose.webp',
  },
};
