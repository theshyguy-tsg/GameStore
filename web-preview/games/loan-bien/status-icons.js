/**
 * Hình nhận diện của các lá đặt trước tàu: hầm giam, mìn, pháo, khiên...
 * Mỗi lá một ảnh WebP cùng tên ở assets/games/loan-bien/status/. Nền nói loại lá: thoi da đỏ là bẫy, tròn gỗ là vũ khí,
 * khiên da xanh là trang bị luôn có tác dụng, vuông nỉ rêu là lá dùng một lần. Bộ hình dựng 3D bằng tools/render3d/build.mjs icons.
 */
import { Assets } from '../../assets-registry.js?v=20270119m';
import { cardShortName } from './card/card-content.js?v=20270119m';

const HAS = new Set(('stockade powder_keg sm_bait vos_bounty vos_rattlesnake frontier_six twin_iron long_repeater cavalry_carbine buffalo_rifle vos_lemat vos_shotgun hc_hunter_gun '
  + 'iron_plate brass_spyglass saddle_horse dc_hideout dc_silver_plate hc_compass sm_black_pearl vos_ghost dc_bible dc_canteen dc_derringer dc_howitzer dc_knife dc_pepperbox dc_pony_express '
  + 'dc_sombrero dc_iron_shield dc_buffalo_bill dc_conestoga dc_can_can dc_ten_gallon hc_map_piece hc_tomb_trap sm_diving_bell').split(' '));

/** Lá mới chưa có hình thì dùng tạm tranh của lá. */
export const statusIcon = (id) => (HAS.has(id) ? Assets.url(`games/loan-bien/status/${id}.webp`) : Assets.lb.cardArt(id));

/** Bẫy đứng đầu để thấy ngay, rồi vũ khí, trang bị, lá dùng một lần. */
const ORDER = (c) => (c.category === 'delay' ? 0 : c.category === 'weapon' ? 1 : c.border === 'green' ? 3 : 2);
export const byWeight = (cards) => [...cards].sort((a, b) => ORDER(a) - ORDER(b));

/** Tìm lá có hình riêng được nhắc tên trong một câu, ưu tiên tên dài nhất. */
export function gearNamed(text) {
  let best = null;
  for (const id of HAS) { const name = cardShortName(id); if (text.includes(name) && name.length > (best?.name.length || 0)) best = { id, name }; }
  return best && statusIcon(best.id);
}
