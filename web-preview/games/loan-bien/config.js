/**
 * Loạn Biển — Data-Driven Game Plugin Config (Zero-Hardcode Art)
 * Hằng số hành động của game. Tên, mô tả và tranh lá nằm ở card/design/card-content.json.
 * Mọi đường dẫn hình ảnh đều đi qua Assets registry (không khóa cứng URL ảnh tại đây).
 */

export const LOAN_BIEN_ACTION_TYPES = new Set([
  'play_card',
  'use_in_play',
  'use_ability',
  'respond_attack',
  'barrel_check',
  'draw_luck',
  'use_sid_heal',
  'choose_draw',
  'event_action',
  'save_death',
  'end_turn',
]);

export function createActionId(type) {
  return `${type}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}
