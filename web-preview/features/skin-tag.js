/**
 * Đồ đang mặc của mọi người chơi: khung ảnh và biển tên, để chat, tin riêng, danh sách bạn đều hiện đúng như ở phòng chờ.
 * Máy chủ gửi bảng này cùng bảng VIP (`/api/vip/roster`), ai đổi đồ thì báo `look_updated`. Người dùng đồ mặc định không có trong bảng.
 */
import { SQUARE_AVATAR_FRAMES } from '../components/avatar-frame.js?v=20270131w';
import { plateStyle, resolveNameplate } from '../components/nameplate-catalog.js?v=20270131w';

const PLAIN = new Set(['frame_default', 'fr_teal_wave', 'fr_brass_helm', 'np_default']); // đồ phát sẵn lúc tạo tài khoản
let looks = {}; // mã người -> { frame, plate }
export const setLooks = (next) => { looks = next || {}; };
export const setLookOf = (id, look) => { if (look) looks[id] = look; else delete looks[id]; };

export const frameOf = (id) => { const f = looks[id]?.frame; return f && !PLAIN.has(f) ? SQUARE_AVATAR_FRAMES[f] || null : null; };
export const plateOf = (id) => { const p = looks[id]?.plate; const np = p && !PLAIN.has(p) ? resolveNameplate(p) : null; return np && np.id === p ? np : null; };
/** Khung chồng lên ảnh. Đặt cạnh thẻ <img> của ảnh, trong một hộp có `has-frame`. */
export const frameArt = (id) => { const f = frameOf(id); return f ? `<img class="sk-frame ${/is-out/.test(f.cls) ? 'is-out' : ''} ${/is-round/.test(f.cls) ? 'is-round' : ''}" src="${f.imgUrl}" alt="" aria-hidden="true" />` : ''; };
/** Biến màu và hình của biển tên, rỗng nếu người đó không đeo. */
export const plateVars = (id) => { const np = plateOf(id); return np ? plateStyle(np) : ''; };
