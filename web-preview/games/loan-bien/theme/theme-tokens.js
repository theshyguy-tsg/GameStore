/**
 * Loạn Biển — Màu và ảnh của bàn chơi mà Studio đổi được.
 *
 * Màu: mỗi mã màu trong CSS của Loạn Biển được viết `var(--c-f3c86b, #f3c86b)`
 * (hoặc `rgba(var(--r-f3c86b, 243, 200, 107), .4)`) bằng scripts/tokenize-colors.mjs.
 * Studio đổi màu chính của một nhóm, các sắc độ khác trong nhóm dịch theo và được ghi vào theme.tokens.css.
 * Không có bản duyệt thì trình duyệt dùng đúng mã màu gốc.
 *
 * Ảnh: đổi ảnh thì giữ nguyên đường dẫn, chỉ thêm `?r=<mã>` để máy người chơi tải lại.
 *
 * Dùng chung cho game, server Studio và giao diện Studio. Import KHÔNG kèm `?v=`.
 */

export const COLOR_FAMILIES = [
  { id: 'wood', labelVi: 'Gỗ', noteVi: 'Khung bàn, khay, hộp thoại', base: '#331f12' },
  { id: 'gold', labelVi: 'Đồng thau', noteVi: 'Viền, nút, điểm nhấn', base: '#f3c86b' },
  { id: 'cream', labelVi: 'Chữ giấy', noteVi: 'Chữ sáng trên nền gỗ', base: '#f6e7c1' },
  { id: 'felt', labelVi: 'Nỉ xanh', noteVi: 'Lớp phủ mặt nỉ', base: '#1e4232' },
  { id: 'sea', labelVi: 'Xanh biển', noteVi: 'Nền ngoài bàn, nhãn thông tin', base: '#194d63' },
  { id: 'red', labelVi: 'Đỏ cảnh báo', noteVi: 'Mất máu, nút nguy hiểm', base: '#ef4444' },
  { id: 'green', labelVi: 'Xanh hồi máu', noteVi: 'Hồi máu, trạng thái tốt', base: '#5ce6ae' },
];

/**
 * `scene` là cảnh trong khung xem trước của Studio có ảnh đó.
 * `from`: ảnh đang mượn của sảnh. Thay ở đây thì bàn chơi có file riêng, sảnh giữ nguyên.
 */
const img = (path, labelVi, cssVar, extra = {}) => ({ path, labelVi, cssVar, ...extra });
const HUB = '/assets/platform/hub';
export const IMAGE_GROUPS = [
  { id: 'table', labelVi: 'Mặt bàn', scene: 'turn', images: [
    img('table/table_arena_master.webp', 'Mặt bàn', '--img-lb-table-arena'),
    img('fx/fx_hurt_edge.webp', 'Mép màn khi trúng đòn', '--img-lb-hurt-edge'),
    img('hud/turn_hand.webp', 'Kim chỉ lượt', '--img-lb-turn-hand'),
    img('table/inlaid_mascot_emblem.webp', 'Hình khảm giữa bàn', '--img-lb-mascot'),
    img('table/discard_tray_base.webp', 'Khay đặt chồng bài', '--img-lb-discard-tray'),
    img('table/deck_counter_medallion.webp', 'Huy hiệu số lá', '--img-lb-deck-medallion'),
    img('hud/hp_plank_on.png', 'Ván máu còn'),
    img('hud/hp_plank_off.png', 'Ván máu mất'),
  ] },
  { id: 'sign', labelVi: 'Biển và bảng kéo', scene: 'board', images: [
    img('hud/wordmark_loan_bien_vi.webp', 'Chữ Loạn Biển'),
    img('hud/sign_beam.webp', 'Tấm biển gỗ', '--img-lb-sign-beam', { from: `${HUB}/ui_cabinet_shelf_beam.webp` }),
    img('hud/board_frame.webp', 'Khung bảng kéo xuống', '--img-lb-board-frame', { from: `${HUB}/ui_cabinet_frame_9s.webp` }),
  ] },
  { id: 'tray', labelVi: 'Khay bài và nút', scene: 'turn', images: [
    img('hud/lb_hand_footer_wood.webp', 'Gờ đồng chạm trên khay', '--img-lb-hand-footer'),
    img('hud/tray_wood.webp', 'Gỗ nền khay', '--img-lb-tray-wood', { from: `${HUB}/hub_walnut_grain_h.webp` }),
    img('hud/prompt_frame.webp', 'Khung đồng hồ và lời nhắc', '--img-lb-prompt-frame', { from: `${HUB}/buttons/ui_quick_card_primary.webp` }),
    img('hud/lb_btn_combat_gold.webp', 'Nút vàng', '--img-lb-btn-gold'),
    img('hud/lb_btn_combat_crimson.webp', 'Nút đỏ', '--img-lb-btn-crimson', { scene: 'response' }),
    img('hud/lb_btn_combat_steel.webp', 'Nút thép', '--img-lb-btn-steel', { noteVi: 'Hiện ở nút phụ, ví dụ khi chọn mục tiêu' }),
  ] },
  { id: 'room', labelVi: 'Phòng chờ', scene: 'waiting', images: [
    img('hud/room_beam.webp', 'Thanh gỗ trên và dưới', '--img-lb-room-beam', { from: `${HUB}/buttons/ui_bar_wood_beam.webp` }),
    img('hud/room_panel.webp', 'Nền bảng người chơi', '--img-lb-room-panel', { from: `${HUB}/materials/surface_slate_brass.webp` }),
    img('hud/room_felt.webp', 'Nền bảng mở rộng', '--img-lb-room-felt', { from: `${HUB}/materials/surface_parlor_felt.webp` }),
  ] },
  { id: 'frames', labelVi: 'Khung lá', scene: 'opening', images: [
    img('cards/frames/card_frame_lenh.webp', 'Khung Lệnh', '--img-lb-card-lenh'),
    img('cards/frames/card_frame_phao.webp', 'Khung Pháo', '--img-lb-card-phao'),
    img('cards/frames/card_frame_trangbi.webp', 'Khung Trang bị', '--img-lb-card-trangbi'),
    img('cards/frames/card_frame_muu.webp', 'Khung Mưu', '--img-lb-card-muu'),
    img('cards/frames/card_frame_captain.webp', 'Khung thuyền trưởng', '--img-lb-card-captain'),
    img('cards/frames/card_frame_role.webp', 'Khung vai trò', '--img-lb-card-role'),
  ] },
  { id: 'boxes', labelVi: 'Hộp mở rộng', images: [
    ['dodge_city', 'Cảng Bạc'], ['high_noon', 'Thời Tiết Biển'], ['a_fistful_of_cards', 'Sương Mù Định Mệnh'], ['wild_west_show', 'Hội Chợ Cảng Đen'],
    ['gold_rush', 'Đảo Kho Báu'], ['valley_of_shadows', 'Vực Sâu Đen'], ['armed_and_dangerous', 'Nạp Pháo Sẵn Sàng'],
    ['great_train_robbery', 'Cướp Đoàn Thuyền Bạc'], ['legends', 'Huyền Thoại Đại Dương'], ['promo', 'Thuyền Trưởng Đặc Biệt'],
  ].map(([id, label]) => img(`expansions/box_${id}.webp`, label)) },
];
const IMAGES = new Map(IMAGE_GROUPS.flatMap((g) => g.images).map((i) => [i.path, i]));
export const imageSlot = (path) => IMAGES.get(path) || null;
export const isFamily = (id) => COLOR_FAMILIES.some((f) => f.id === id);
const HEX = /^#[0-9a-f]{6}$/;

export function normalizeTheme(raw) {
  const out = { version: 1, updatedAt: raw?.updatedAt || null, colors: {}, images: {} };
  for (const f of COLOR_FAMILIES) {
    const hex = String(raw?.colors?.[f.id] || '').toLowerCase();
    if (HEX.test(hex) && hex !== f.base) out.colors[f.id] = hex;
  }
  for (const [path, rev] of Object.entries(raw?.images || {})) if (IMAGES.has(path) && /^[a-f0-9]{10}$/.test(rev)) out.images[path] = rev;
  return out;
}

/* ---------- Màu ---------- */
const toRgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
function toHsl(hex) {
  const [r, g, b] = toRgb(hex).map((v) => v / 255);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  const d = max - min;
  if (!d) return [0, 0, l];
  const s = d / (1 - Math.abs(2 * l - 1));
  const h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [(h * 60 + 360) % 360, s, l];
}
function toHex(h, s, l) {
  const a = s * Math.min(l, 1 - l);
  const channel = (n) => {
    const k = (n + h / 30) % 12;
    return Math.round((l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))) * 255).toString(16).padStart(2, '0');
  };
  return `#${channel(0)}${channel(8)}${channel(4)}`;
}

/** Nhóm màu của một mã màu. Đen, trắng, xám và tím không thuộc nhóm nào. */
export function familyOf(hex) {
  const [h, s, l] = toHsl(hex);
  if (l < 0.03 || l > 0.985 || s < 0.12) return null;
  if (h < 12 || h >= 340) return 'red';
  if (h < 62) return l < 0.34 ? 'wood' : l > 0.8 ? 'cream' : 'gold';
  if (h < 175) return l < 0.35 ? 'felt' : 'green';
  return h < 262 ? 'sea' : null;
}

const clamp01 = (v) => Math.min(1, Math.max(0, v));
/** Dịch một sắc độ theo đúng mức mà màu chính của nhóm được đổi, giữ khoảng cách sáng tối. */
export function shiftColor(hex, from, to) {
  const [h, s, l] = toHsl(hex);
  const [h0, s0, l0] = toHsl(from);
  const [h1, s1, l1] = toHsl(to);
  const hue = s1 < 0.02 ? h : (h + h1 - h0 + 360) % 360;
  const light = l <= l0 ? l * (l1 / l0) : 1 - (1 - l) * ((1 - l1) / (1 - l0));
  return toHex(hue, clamp01(s * (s1 / s0)), clamp01(light));
}

/** Các mã màu đang được dùng trong một đoạn CSS đã qua tokenize. */
export function tokensInCss(css) {
  return [...new Set([...css.matchAll(/var\((--[cr]-[0-9a-f]{6})/g)].map((m) => m[1]))].sort();
}

/** CSS chỉ chứa phần khác bản gốc. `tokens` lấy từ tokensInCss, `urlOf(path, rev)` cho đường dẫn ảnh. */
export function themeToCss(theme, tokens, urlOf = (path, rev) => `/assets/games/loan-bien/${path}?r=${rev}`) {
  const lines = [];
  for (const token of tokens) {
    const hex = `#${token.slice(4)}`;
    const family = COLOR_FAMILIES.find((f) => f.id === familyOf(hex));
    const to = family && theme.colors[family.id];
    if (!to) continue;
    const next = shiftColor(hex, family.base, to);
    lines.push(`  ${token}: ${token.startsWith('--r-') ? toRgb(next).join(', ') : next};`);
  }
  for (const [path, rev] of Object.entries(theme.images)) {
    const { cssVar } = IMAGES.get(path);
    if (cssVar) lines.push(`  ${cssVar}: url('${urlOf(path, rev)}');`);
  }
  return lines.length ? `:root:root {\n${lines.join('\n')}\n}\n` : '';
}

/* ---------- Bản đang dùng trên trang ---------- */
let current = normalizeTheme(null);
export function setTheme(theme) { current = theme; }
/** Đường dẫn một ảnh bàn chơi, kèm mã phiên bản nếu Studio đã đổi. */
export const themeImage = (path) => `/assets/games/loan-bien/${path}${current.images[path] ? `?r=${current.images[path]}` : ''}`;

export async function fetchTheme(base = '') {
  const res = await fetch(`${base}/games/loan-bien/design/theme.json`, { cache: 'no-store' });
  if (!res.ok) throw new Error(`Không tải được màu và ảnh bàn chơi (${res.status})`);
  return normalizeTheme(await res.json());
}
