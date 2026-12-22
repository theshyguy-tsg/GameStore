/**
 * Loạn Biển — Data-Driven Game Plugin Config (Zero-Hardcode Art)
 * Tập trung toàn bộ hằng số luật/vai trò/action để tách biệt hoàn toàn khỏi shell Tụ Bàn.
 * Mọi đường dẫn hình ảnh đều đi qua Assets registry (không khóa cứng URL ảnh tại đây).
 */

export const LOAN_BIEN_ACTION_TYPES = new Set([
  'play_card',
  'respond_attack',
  'barrel_check',
  'use_sid_heal',
  'choose_draw',
  'save_death',
  'end_turn',
]);

export const LOAN_BIEN_ROLE_META = {
  marshal: {
    labelVi: 'Đô Đốc',
    crest: '★ HOÀNG KIM HẢI QUÂN',
    ribbon: 'CÔNG KHAI · +1 MÁU TỐI ĐA',
    goalVi: 'Tiêu diệt toàn bộ Hải Tặc và Lính Đánh Thuê.',
  },
  deputy: {
    labelVi: 'Sĩ Quan',
    crest: '⚓ HỘ TỐNG CHIẾN HẠM',
    ribbon: 'ẨN VAI · ĐỒNG MINH ĐÔ ĐỐC',
    goalVi: 'Bảo vệ Đô Đốc sống sót và loại bỏ mọi kẻ thù.',
  },
  bandit: {
    labelVi: 'Hải Tặc',
    crest: '☠ TRUY NÃ HẢI TẶC',
    ribbon: 'ẨN VAI · TRUY SÁT ĐÔ ĐỐC',
    goalVi: 'Đánh chìm chiến hạm của Đô Đốc để giành chiến thắng.',
  },
  drifter: {
    labelVi: 'Lính Đánh Thuê',
    crest: '⚔ ĐỘC HÀNH ĐẠI DƯƠNG',
    ribbon: 'ẨN VAI · ĐỘC LẬP TÁC CHIẾN',
    goalVi: 'Là người cuối cùng sống sót — đấu tay đôi và hạ Đô Đốc sau cùng.',
  },
};

export function createActionId(type) {
  return `${type}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}
