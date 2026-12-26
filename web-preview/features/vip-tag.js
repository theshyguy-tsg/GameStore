/** Huy hiệu VIP cạnh tên, dùng ở mọi chỗ hiện tên người chơi. Bảng ai có VIP do máy chủ gửi (`/api/vip/roster`), nên màn nào có mã người là gắn được. */
import { ASSET_VERSION } from '../assets-registry.js?v=20270131w';

let roster = {};
let seats = {}; // mã ghế trong bàn -> mã người
export const setRoster = (next) => { roster = next || {}; };
export const setSeats = (players) => { seats = Object.fromEntries((players || []).filter((p) => p.userId).map((p) => [p.id, p.userId])); };
export const vipOf = (id) => roster[id] || roster[seats[id]] || 0;
export const vipArt = (level) => `/assets/platform/hub/packs/vip_${level}.webp?v=${ASSET_VERSION}`;
/** `small`: chỉ hiện huy hiệu, bỏ chữ, cho chỗ chật như ghế trong trận. */
export function vipTag(id, { small = false } = {}) { const n = vipOf(id); return n ? `<i class="vip-tag ${small ? 'is-small' : ''}" data-v="${n}" title="VIP ${n}" aria-label="VIP ${n}"><img src="${vipArt(n)}" alt="" />${small ? '' : `<span>VIP ${n}</span>`}</i>` : ''; }
