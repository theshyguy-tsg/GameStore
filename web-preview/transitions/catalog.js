/**
 * Trò nào dùng cảnh chuyển nào. Mỗi trò một file trong `scenes/`, tên file là slug của trò.
 *
 * Mỗi file xuất ra các lúc chuyển cảnh của trò đó:
 *   open   bấm vào hộp game để mở trang của trò
 *   room   vào phòng của trò (lập bàn, vào bàn). Không có thì vào thẳng như thường.
 * Một cảnh: { nameVi, cover, hold, reveal (mili giây), textures, glsl, box }, xem glsl.js.
 *
 * Thêm cảnh cho trò mới: chép `scenes/mac-dinh.js` thành `scenes/<slug>.js`, sửa phần vẽ, thêm một dòng dưới đây.
 * Xem thử: mở /transitions/xem-thu.html trên máy chủ thử, chọn cảnh, kéo thanh thời gian.
 */
export const SCENE_FILES = {
  'loan-bien': () => import('./scenes/loan-bien.js?v=20270131w'),
  'ma-soi': () => import('./scenes/ma-soi.js?v=20270131w'),
  'bai-thu': () => import('./scenes/bai-thu.js?v=20270131w'),
  'ban-tau': () => import('./scenes/ban-tau.js?v=20270131w'),
  'co-ty-phu': () => import('./scenes/co-ty-phu.js?v=20270131w'),
  'dao-chinh': () => import('./scenes/dao-chinh.js?v=20270131w'),
  'meo-no': () => import('./scenes/meo-no.js?v=20270131w'),
  'tac-ke': () => import('./scenes/tac-ke.js?v=20270131w'),
  'co-caro': () => import('./scenes/co-caro.js?v=20270131w'),
  'hoa-thanh': () => import('./scenes/hoa-thanh.js?v=20270131w'),
  'noi-tu': () => import('./scenes/noi-tu.js?v=20270131w'),
  'mac-dinh': () => import('./scenes/mac-dinh.js?v=20270131w'),
};

/** Lấy cảnh của một trò. Trò chưa có file riêng thì dùng cảnh mặc định (chỉ cho `open`). */
export async function sceneOf(slug, moment = 'open') {
  const own = SCENE_FILES[slug] && (await SCENE_FILES[slug]())[moment];
  if (own || moment !== 'open') return own || null;
  return (await SCENE_FILES['mac-dinh']()).open;
}
