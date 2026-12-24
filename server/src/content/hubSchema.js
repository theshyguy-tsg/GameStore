/**
 * Khuôn của mọi nội dung sảnh sửa được trong Studio (nhiệm vụ, bậc hạng, bộ khung giao diện, cẩm nang).
 *
 * Mỗi tài liệu là MỘT file trong shared/data/hub và MỘT bản mô tả trường ở đây. Từ bản mô tả đó:
 *   - Studio tự dựng ô nhập, - máy chủ và Studio cùng kiểm tra dữ liệu, - game đọc file đã kiểm tra.
 * Thêm một trường hay một loại nội dung chỉ cần thêm vào đây, không phải viết thêm màn hình hay hàm kiểm tra.
 */

/** Số liệu trong ngày mà nhiệm vụ đếm được. Cách tính nằm ở progression.js (DAY_STATS). */
export const QUEST_KINDS = [['play', 'Chơi trận'], ['win', 'Thắng trận'], ['daily', 'Điểm danh'], ['captains', 'Đổi thuyền trưởng khác nhau']];
/** Số liệu trọn đời mà thành tựu đếm được. Cách tính nằm ở progression.js (LIFE_STATS). */
export const ACHIEVEMENT_KINDS = [['play', 'Số trận đã chơi'], ['win', 'Số trận thắng'], ['streak', 'Ngày điểm danh liền'], ['coins', 'Xu đang có'], ['level', 'Cấp độ'], ['friends', 'Số bạn bè'], ['captains', 'Số thuyền trưởng đã dùng'], ['google', 'Liên kết Gmail'], ['hours', 'Tổng giờ chơi'], ['gameLevel', 'Cấp cao nhất ở một trò']];
const ICONS = [['anchor', 'Mỏ neo'], ['bell', 'Chuông'], ['chest', 'Rương'], ['coin', 'Đồng xu'], ['crown', 'Vương miện'], ['daily', 'Cuộn giấy'], ['eye', 'Con mắt'], ['fire', 'Lửa'], ['friends', 'Bạn bè'], ['gear', 'Bánh răng'], ['gem', 'Kim cương'], ['globe', 'Quả địa cầu'], ['guide', 'Quyển sách'], ['host_key', 'Chìa khóa'], ['moon', 'Mặt trăng'], ['play', 'Chơi'], ['profile', 'Chân dung'], ['rank', 'Cúp'], ['smile', 'Mặt cười'], ['swords', 'Hai thanh kiếm']];

const id = { key: 'id', type: 'id' };
const text = (key, label, max = 60, more = {}) => ({ key, type: 'text', label, max, ...more });
const area = (key, label, max = 400, more = {}) => ({ key, type: 'area', label, max, ...more });
const int = (key, label, min, max, more = {}) => ({ key, type: 'int', label, min, max, ...more });
const choice = (key, label, options, more = {}) => ({ key, type: 'choice', label, options, ...more });
const color = (key, label, css) => ({ key, type: 'color', label, css });
/** Chọn một chất liệu có sẵn (--mat-<kind>-* trong platform.tokens.css). */
const material = (key, label, css, kind, options) => choice(key, label, options, { css, tpl: `var(--mat-${kind}-{v})` });
const list = (key, label, item, more = {}) => ({ key, type: 'list', label, item, min: 0, max: 40, ...more });
const group = (key, label, fields, more = {}) => ({ key, type: 'group', label, fields, ...more });

/** Mã ứng dụng Google. Đây là mã công khai (trình duyệt nào cũng thấy), khác với Client secret là mã phải giấu. */
const clientId = (key, label) => text(key, label, 120, {
  optional: true, pattern: /^(\d+-[a-z0-9]+\.apps\.googleusercontent\.com)?$/,
  patternVi: 'dán Client ID, dạng 1234-abc.apps.googleusercontent.com. Không dán Client secret (GOCSPX-…).',
});
const reward = int('rewardCoins', 'Thưởng xu', 0, 10000);
const TOKENS_HINT = 'Viết {card:quickdraw}, {captain:base_wild_willy} hoặc {role:marshal} để tự hiện đúng tên lá, thuyền trưởng, vai đang dùng.';

export const DOCS = {
  missions: {
    file: 'missions.json',
    labelVi: 'Nhiệm vụ',
    noteVi: 'Lưu là người đang chơi thấy ngay. Xóa một nhiệm vụ không lấy lại xu đã trả.',
    fields: [
      list('daily', 'Điểm danh 7 ngày', int('', 'Xu', 0, 10000), { min: 7, max: 7, itemLabel: 'Ngày {n}', compact: true }),
      list('quests', 'Nhiệm vụ mỗi ngày', group('', '', [id, text('title', 'Tên nhiệm vụ'), choice('kind', 'Đếm theo', QUEST_KINDS), int('target', 'Cần đạt', 1, 50), reward]), { min: 1, max: 8, itemLabel: 'nhiệm vụ' }),
      list('achievements', 'Thành tựu', group('', '', [id, text('title', 'Tên thành tựu', 40), text('desc', 'Cách đạt', 90), choice('kind', 'Đếm theo', ACHIEVEMENT_KINDS), int('target', 'Cần đạt', 1, 1000000), reward]), { min: 1, max: 40, itemLabel: 'thành tựu' }),
      group('match', 'Thưởng sau trận', [
        int('winCoins', 'Thắng: xu', 0, 5000), int('winXp', 'Thắng: kinh nghiệm', 0, 5000), int('winElo', 'Thắng: điểm hạng', 0, 200),
        int('lossCoins', 'Thua: xu', 0, 5000), int('lossXp', 'Thua: kinh nghiệm', 0, 5000), int('lossElo', 'Thua: trừ điểm hạng', 0, 200),
        int('minElo', 'Điểm hạng thấp nhất', 0, 1000), int('xpPerLevel', 'Kinh nghiệm mỗi cấp', 50, 10000),
      ]),
    ],
  },
  ranks: {
    file: 'ranks.json',
    labelVi: 'Bậc hạng',
    noteVi: 'Người mới bắt đầu ở 1000 điểm. Bậc đầu tiên luôn từ 0 điểm.',
    fields: [
      int('minRanked', 'Trận tính điểm khi có ít nhất mấy tài khoản Google', 1, 7),
      list('tiers', 'Các bậc, từ thấp lên cao', group('', '', [id, text('nameVi', 'Tên bậc', 24), int('minElo', 'Từ điểm', 0, 5000), color('color', 'Màu'), choice('icon', 'Biểu tượng', ICONS)]), { min: 2, max: 12, itemLabel: 'bậc' }),
    ],
    check(data) {
      if (data.tiers[0].minElo !== 0) throw new Error('Bậc đầu tiên phải từ 0 điểm.');
      data.tiers.forEach((t, i) => { if (i && t.minElo <= data.tiers[i - 1].minElo) throw new Error(`Bậc "${t.nameVi}" phải có điểm cao hơn bậc trước.`); });
    },
  },
  levels: {
    file: 'levels.json',
    labelVi: 'Cấp theo giờ chơi',
    noteVi: 'Mỗi trò một cấp riêng, tính từ số giờ đã chơi trò đó. Đổi số ở đây là cấp của mọi người được tính lại, giờ chơi giữ nguyên.',
    fields: [
      int('minutesPerLevel', 'Số phút mỗi cấp', 1, 6000),
      int('slowFromLevel', 'Từ cấp này trở đi thì lên chậm lại', 1, 500),
      int('slowMinutesPerLevel', 'Số phút mỗi cấp sau mốc đó', 1, 6000),
    ],
  },
  login: {
    file: 'login.json',
    local: true, // mỗi máy chủ một bản, không đưa vào kho mã
    labelVi: 'Đăng nhập Google',
    noteVi: 'Dán Client ID lấy ở Google Cloud, mục Credentials. Lưu xong tải lại trang game là nút Google chạy. Client secret không cần và không dán vào đây.',
    fields: [clientId('web', 'Client ID cho web'), clientId('android', 'Client ID cho Android'), clientId('ios', 'Client ID cho iOS')],
  },
  ui: {
    file: 'ui.json',
    labelVi: 'Bộ khung giao diện',
    noteVi: 'Một chỗ sửa cho mọi màn: Nhiệm vụ, Xếp hạng, Bạn bè, Hướng dẫn, Cài đặt và Cửa hàng.',
    fields: [
      material('titleStyle', 'Chữ khắc tên màn và tên mảng', '--pg-carve', 'title', [['gold', 'Vàng khắc'], ['ivory', 'Ngà khắc'], ['silver', 'Bạc khắc']]),
      material('frame', 'Khung tủ', '--pg-frame', 'frame', [['cabinet', 'Gỗ chạm đồng'], ['walnut', 'Gỗ óc chó'], ['brass', 'Viền đồng'], ['none', 'Không khung']]),
      material('mainFrame', 'Khung đầu trang và hộp nổi', '--pg-frame-main', 'frame', [['cabinet', 'Gỗ chạm đồng'], ['walnut', 'Gỗ óc chó'], ['brass', 'Viền đồng'], ['none', 'Không khung']]),
      material('beam', 'Thanh kệ ngăn các mảng', '--pg-beam', 'beam', [['wood', 'Gỗ và đồng'], ['none', 'Để trống']]),
      material('head', 'Nền sau tên mảng', '--pg-head', 'head', [['none', 'Để trống'], ['walnut', 'Gỗ óc chó']]),
      material('btnMain', 'Nút chính', '--pg-btn-main', 'btn', [['gold', 'Vàng đúc'], ['teal', 'Ngọc lam'], ['crimson', 'Đỏ son']]),
      material('btn', 'Nút phụ', '--pg-btn', 'btn', [['wood', 'Gỗ'], ['steel', 'Thép']]),
      color('ground', 'Nền trang', '--pg-ground'), color('panel', 'Nền khung', '--pg-panel'), color('raise', 'Nền nổi', '--pg-raise'), color('line', 'Viền', '--pg-line'),
      color('ink', 'Chữ chính', '--pg-ink'), color('muted', 'Chữ phụ', '--pg-muted'), color('title', 'Tiêu đề', '--pg-title'),
      color('accent', 'Điểm nhấn', '--pg-accent'), color('accentInk', 'Chữ trên nút chính', '--pg-accent-ink'), color('good', 'Hoàn thành', '--pg-good'), color('danger', 'Cảnh báo', '--pg-danger'),
      int('radius', 'Bo góc', 0, 24, { css: '--pg-radius', unit: 'px' }), int('textSize', 'Cỡ chữ', 14, 18, { css: '--pg-text', unit: 'px' }),
    ],
  },
  guide: {
    labelVi: 'Hướng dẫn',
    perGame: true,
    noteVi: TOKENS_HINT,
    fields: [
      text('title', 'Tiêu đề', 40), area('summary', 'Giới thiệu', 240), text('players', 'Số người', 20), text('minutes', 'Thời gian', 20),
      list('chapters', 'Các chương', group('', '', [
        id, text('title', 'Tên chương', 28), area('lead', 'Mở đầu', 320, { optional: true }),
        list('blocks', 'Nội dung', group('', '', [
          choice('type', 'Dạng', [['facts', 'Danh sách ý'], ['steps', 'Các bước'], ['roles', 'Bốn vai và cách chia'], ['range', 'Thử tầm bắn'], ['cards', 'Tủ lá bài'], ['captains', 'Tủ thuyền trưởng'], ['expansions', 'Bản mở rộng']]),
          text('title', 'Tiêu đề', 60, { optional: true }),
          list('items', 'Ý', group('', '', [text('title', 'Tên ý', 60), area('text', 'Nội dung', 420), text('card', 'Mã lá minh họa', 40, { optional: true, pattern: /^[a-z0-9_]*$/ })]), { max: 12, itemLabel: 'ý', when: { type: ['facts', 'steps'] } }),
        ]), { min: 1, max: 8, itemLabel: 'khối' }),
      ]), { min: 1, max: 14, itemLabel: 'chương' }),
    ],
  },
};

/** "missions" hoặc "guide.loan-bien" -> bản mô tả kèm tên file. */
export function docOf(name) {
  const [kind, slug, rest] = String(name).split('.');
  const doc = Object.hasOwn(DOCS, kind) ? DOCS[kind] : null;
  if (!doc || rest !== undefined || Boolean(doc.perGame) !== Boolean(slug) || (slug && !/^[a-z0-9-]{2,40}$/.test(slug))) throw new Error('Không có nội dung này.');
  return { ...doc, name, file: doc.perGame ? `${kind}.${slug}.json` : doc.file };
}

const cleanString = (v, max) => String(v ?? '').replace(/[<>`\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').trim().normalize('NFC').slice(0, max);
const shown = (field, value) => !field.when || Object.entries(field.when).every(([k, allowed]) => allowed.includes(value[k]));

function cleanFields(fields, raw, where) {
  const out = {};
  for (const f of fields) if (shown(f, { ...raw, ...out })) out[f.key] = cleanField(f, raw?.[f.key], where);
  return out;
}

function cleanField(f, value, where) {
  const at = [where, f.label].filter(Boolean).join(', ');
  switch (f.type) {
    case 'id': {
      if (!/^[a-z0-9_-]{2,60}$/.test(value || '')) throw new Error(`${where}: mã không hợp lệ.`);
      return value;
    }
    case 'text': case 'area': {
      const s = cleanString(value, f.max);
      if (!s && !f.optional) throw new Error(`${at}: chưa có chữ.`);
      if (f.pattern && !f.pattern.test(s)) throw new Error(`${at}: ${f.patternVi || 'không hợp lệ.'}`);
      return s;
    }
    case 'int': {
      const n = Number(value);
      if (value === '' || value === null || !Number.isInteger(n) || n < f.min || n > f.max) throw new Error(`${at}: phải là số nguyên từ ${f.min} đến ${f.max}.`);
      return n;
    }
    case 'choice': {
      if (!f.options.some(([v]) => v === value)) throw new Error(`${at}: lựa chọn không hợp lệ.`);
      return value;
    }
    case 'color': {
      if (!/^#[0-9a-f]{6}$/i.test(value || '')) throw new Error(`${at}: màu phải có dạng #rrggbb.`);
      return value.toLowerCase();
    }
    case 'group': return cleanFields(f.fields, value || {}, at);
    case 'list': {
      const items = Array.isArray(value) ? value : [];
      if (items.length < f.min || items.length > f.max) throw new Error(`${at}: cần từ ${f.min} đến ${f.max} mục.`);
      const seen = new Set();
      return items.map((x, i) => {
        const clean = cleanField(f.item, x, `${at} ${i + 1}`);
        if (clean?.id && seen.has(clean.id)) throw new Error(`${at}: mã "${clean.id}" bị trùng.`);
        seen.add(clean?.id);
        return clean;
      });
    }
    default: throw new Error(`Kiểu trường lạ: ${f.type}`);
  }
}

/** Trả về bản sạch, chỉ gồm các trường đã khai báo. Sai ở đâu thì ném lỗi nói rõ chỗ đó. */
export function cleanDoc(name, raw) {
  const doc = docOf(name);
  const data = cleanFields(doc.fields, raw || {}, '');
  doc.check?.(data);
  return data;
}

/** Biến CSS của bộ khung giao diện, lấy từ trường nào có `css`. `{v}` trong `tpl` là giá trị đã chọn. */
const cssValue = (f, v) => (f.tpl ? f.tpl.replace('{v}', v) : `${v}${f.unit || ''}`);
export const cssVarsOf = (name, data) => Object.fromEntries(docOf(name).fields.filter((f) => f.css).map((f) => [f.css, cssValue(f, data[f.key])]));
