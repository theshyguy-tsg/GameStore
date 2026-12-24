/**
 * Loạn Biển — Danh mục thông số bố cục lá bài (Single Source of Truth)
 *
 * Cùng một danh mục này được dùng ở 3 nơi:
 *   - Card Studio (:8081/card-studio/) dựng thanh chỉnh từ `fields`
 *   - studio/server.js kiểm tra giá trị rồi sinh card.tokens.css
 *   - card.css đọc lại qua biến --lbk-<kind>-<tier>-<field>
 *
 * Đơn vị: `%` theo chiều cao/rộng của lá, `cqw` = 1% chiều rộng lá.
 * Vì mọi thứ tỉ lệ theo chiều rộng nên lá trông y hệt nhau ở mọi cỡ.
 */

export const CARD_LAYOUT_VERSION = 1;

/** Lá hẹp hơn mức này dùng bố cục "nhỏ". Phải khớp @container trong card.css. */
export const SMALL_TIER_MAX_PX = 170;

const FONT_OPTIONS = [
  { value: 'playfair', labelVi: 'Playfair', css: "'Playfair Display', Georgia, serif" },
  { value: 'philosopher', labelVi: 'Philosopher', css: "'Philosopher', Georgia, serif" },
  { value: 'bevietnam', labelVi: 'Be Vietnam', css: "'Be Vietnam Pro', system-ui, sans-serif" },
];

const num = (key, labelVi, min, max, step, unit, def) => ({ type: 'number', key, labelVi, min, max, step, unit, def });
const toggle = (key, labelVi, on, off, def) => ({ type: 'toggle', key, labelVi, on, off, def });
const choice = (key, labelVi, options, def) => ({ type: 'choice', key, labelVi, options, def });

/** `def` là { small, large } với lá có 2 cỡ. Thiếu cỡ nào thì cỡ đó không có thông số này. */
export const CARD_LAYOUT = {
  play: {
    labelVi: 'Lá thường',
    tiers: { small: 'Trên tay (nhỏ)', large: 'Khi soi (lớn)' },
    groups: [
      {
        id: 'name',
        labelVi: 'Tên lá bài',
        fields: [
          num('nameTop', 'Vị trí dọc', 60, 90, 0.1, '%', { small: 74.8, large: 77.6 }),
          num('nameTopLenh', 'Vị trí dọc, khung LỆNH', 60, 90, 0.1, '%', { small: 73, large: 74.9 }),
          num('nameHeight', 'Chiều cao ô chữ', 5, 20, 0.1, '%', { small: 13.8, large: 8.6 }),
          num('nameInset', 'Lề hai bên', 5, 35, 0.5, '%', { small: 13, large: 20 }),
          num('nameSize', 'Cỡ chữ', 3, 13, 0.1, 'cqw', { small: 9, large: 6 }),
          num('nameTrack', 'Giãn chữ', -0.05, 0.15, 0.005, 'em', { small: -0.01, large: 0.03 }),
          choice('nameFont', 'Phông chữ', FONT_OPTIONS, { small: 'bevietnam', large: 'playfair' }),
          toggle('namePlate', 'Nền sáng sau chữ', '1', '0', { small: true, large: false }),
        ],
      },
      {
        id: 'rank',
        labelVi: 'Số và chất bài',
        fields: [
          num('rankTop', 'Vị trí dọc', 2, 25, 0.1, '%', { small: 8.2, large: 9.2 }),
          num('rankLeft', 'Vị trí ngang', 2, 30, 0.1, '%', { small: 10.4, large: 12.2 }),
          num('rankSize', 'Cỡ số', 4, 20, 0.1, 'cqw', { small: 12.4, large: 7.6 }),
          num('suitSize', 'Cỡ chất', 3, 18, 0.1, 'cqw', { small: 9.6, large: 5.6 }),
        ],
      },
      {
        id: 'art',
        labelVi: 'Tranh minh họa',
        fields: [
          num('artTop', 'Mép trên', 5, 40, 0.1, '%', { small: 17.6, large: 17.6 }),
          num('artBottom', 'Mép dưới', 10, 50, 0.1, '%', { small: 26.6, large: 26.6 }),
          num('artInset', 'Lề hai bên', 5, 40, 0.1, '%', { small: 23, large: 23 }),
          num('artZoom', 'Phóng tranh', 80, 180, 1, '%', { small: 100, large: 100 }),
          toggle('artMultiply', 'Thấm mực vào giấy', 'multiply', 'normal', { small: true, large: true }),
        ],
      },
      {
        id: 'stamp',
        labelVi: 'Dấu nhóm và tầm bắn',
        fields: [
          toggle('stampShow', 'Hiện chữ LỆNH / PHÁO / MƯU', 'inline', 'none', { large: true }),
          choice('stampStyle', 'Kiểu dấu', [
            { value: 'notched', labelVi: 'Cắt góc', css: 'notched' },
            { value: 'double', labelVi: 'Viền đôi', css: 'double' },
            { value: 'minimal', labelVi: 'Chỉ chữ', css: 'minimal' },
          ], { large: 'notched' }),
          num('stampTop', 'Vị trí dọc', 3, 20, 0.1, '%', { small: 7.6, large: 8.4 }),
          num('stampSize', 'Cỡ chữ', 2, 14, 0.1, 'cqw', { small: 8.4, large: 3.7 }),
        ],
      },
    ],
  },
  captain: {
    labelVi: 'Thuyền trưởng',
    tiers: { large: 'Mọi cỡ' },
    groups: [
      {
        id: 'portrait',
        labelVi: 'Chân dung',
        fields: [
          num('portraitTop', 'Mép trên', 5, 40, 0.1, '%', { large: 17.4 }),
          num('portraitHeight', 'Chiều cao', 20, 60, 0.1, '%', { large: 44 }),
          num('portraitInset', 'Lề hai bên', 5, 40, 0.1, '%', { large: 22.4 }),
        ],
      },
      {
        id: 'name',
        labelVi: 'Tên thuyền trưởng',
        fields: [
          num('nameTop', 'Vị trí dọc', 45, 80, 0.1, '%', { large: 62.6 }),
          num('nameHeight', 'Chiều cao ô chữ', 5, 15, 0.1, '%', { large: 7.8 }),
          num('nameSize', 'Cỡ chữ', 3, 10, 0.1, 'cqw', { large: 5.6 }),
          choice('nameFont', 'Phông chữ', FONT_OPTIONS, { large: 'philosopher' }),
        ],
      },
      {
        id: 'text',
        labelVi: 'Ô kỹ năng',
        fields: [
          num('textTop', 'Mép trên', 60, 88, 0.1, '%', { large: 76.6 }),
          num('textBottom', 'Mép dưới', 5, 25, 0.1, '%', { large: 9.6 }),
          num('textInset', 'Lề hai bên', 8, 30, 0.1, '%', { large: 16 }),
          num('textSize', 'Cỡ chữ', 2.5, 7, 0.05, 'cqw', { large: 4.35 }),
        ],
      },
      {
        id: 'tag',
        labelVi: 'Thanh máu',
        fields: [
          num('tagTop', 'Vị trí dọc', 3, 20, 0.1, '%', { large: 7.4 }),
          num('tagSize', 'Cỡ', 2.5, 8, 0.1, 'cqw', { large: 4.2 }),
        ],
      },
    ],
  },
  role: {
    labelVi: 'Vai trò',
    tiers: { large: 'Mọi cỡ' },
    groups: [
      {
        id: 'portrait',
        labelVi: 'Chân dung',
        fields: [
          num('portraitTop', 'Mép trên', 5, 40, 0.1, '%', { large: 14.5 }),
          num('portraitHeight', 'Chiều cao', 20, 60, 0.1, '%', { large: 45.4 }),
          num('portraitInset', 'Lề hai bên', 5, 40, 0.1, '%', { large: 22.8 }),
        ],
      },
      {
        id: 'name',
        labelVi: 'Tên vai trò',
        fields: [
          num('nameTop', 'Vị trí dọc', 45, 80, 0.1, '%', { large: 65 }),
          num('nameHeight', 'Chiều cao ô chữ', 5, 15, 0.1, '%', { large: 7.8 }),
          num('nameSize', 'Cỡ chữ', 3, 10, 0.1, 'cqw', { large: 6 }),
          choice('nameFont', 'Phông chữ', FONT_OPTIONS, { large: 'philosopher' }),
        ],
      },
      {
        id: 'text',
        labelVi: 'Ô mục tiêu',
        fields: [
          num('textTop', 'Mép trên', 60, 88, 0.1, '%', { large: 78.4 }),
          num('textBottom', 'Mép dưới', 5, 25, 0.1, '%', { large: 9.8 }),
          num('textInset', 'Lề hai bên', 8, 30, 0.1, '%', { large: 17 }),
          num('textSize', 'Cỡ chữ', 2.5, 7, 0.05, 'cqw', { large: 3.75 }),
        ],
      },
      {
        id: 'tag',
        labelVi: 'Nhãn phe',
        fields: [
          num('tagTop', 'Vị trí dọc', 3, 20, 0.1, '%', { large: 6.4 }),
          num('tagSize', 'Cỡ chữ', 2, 7, 0.1, 'cqw', { large: 3.5 }),
        ],
      },
    ],
  },
};

const kebab = (s) => s.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`);
export const layoutVar = (kind, tier, key) => `--lbk-${kind}-${tier}-${kebab(key)}`;

function eachField(fn) {
  for (const [kind, spec] of Object.entries(CARD_LAYOUT)) {
    for (const tier of Object.keys(spec.tiers)) {
      for (const group of spec.groups) {
        for (const field of group.fields) {
          if (tier in field.def) fn(kind, tier, field);
        }
      }
    }
  }
}

function cleanValue(field, raw, fallback) {
  if (field.type === 'toggle') return typeof raw === 'boolean' ? raw : fallback;
  if (field.type === 'choice') return field.options.some((o) => o.value === raw) ? raw : fallback;
  if (typeof raw !== 'number' || !Number.isFinite(raw)) return fallback;
  const decimals = (String(field.step).split('.')[1] || '').length;
  return Number(Math.min(field.max, Math.max(field.min, raw)).toFixed(decimals));
}

/** Trả về bố cục đầy đủ và hợp lệ: bỏ khóa lạ, kẹp số vào min/max, thiếu thì lấy mặc định. */
export function normalizeLayout(raw) {
  const out = {};
  eachField((kind, tier, field) => {
    out[kind] ??= {};
    out[kind][tier] ??= {};
    out[kind][tier][field.key] = cleanValue(field, raw?.[kind]?.[tier]?.[field.key], field.def[tier]);
  });
  return out;
}

function cssValue(field, value) {
  if (field.type === 'toggle') return value ? field.on : field.off;
  if (field.type === 'choice') return field.options.find((o) => o.value === value).css;
  return `${value}${field.unit}`;
}

/** Sinh nội dung card.tokens.css. Kiểu dấu mộc là 2 biến ẩn/hiện vì SVG không đổi hình bằng 1 biến được. */
export function layoutToCss(layout) {
  const safe = normalizeLayout(layout);
  const lines = [];
  eachField((kind, tier, field) => {
    const value = safe[kind][tier][field.key];
    if (field.key === 'stampStyle') {
      for (const o of field.options.filter((x) => x.value !== 'minimal')) {
        lines.push(`  ${layoutVar(kind, tier, `stamp-${o.value}`)}: ${safe[kind][tier].stampShow && o.value === value ? 'block' : 'none'};`);
      }
      return;
    }
    lines.push(`  ${layoutVar(kind, tier, field.key)}: ${cssValue(field, value)};`);
  });
  return `:root {\n${lines.join('\n')}\n}\n`;
}
