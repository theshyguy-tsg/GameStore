/** Nét bút của Cờ Caro: hình vẽ tay cho nút bấm, và hình thế cờ trên giấy ô ly cho trang hướng dẫn. */
import { ink } from './ink.js?v=20270131w';

const LINE = {
  back: '<path d="M14 5 7 12l7 7" />',
  help: '<path d="M8.5 9a3.5 3.5 0 1 1 5.2 3c-1.2.7-1.7 1.3-1.7 2.6M12 18.2v.1" />',
  key: '<circle cx="8" cy="15.500" r="4" /><path d="m11 12.500 8-8M16 7.500l2.800 2.800M13.5 10l2 2" />',
  tick: '<path pathLength="1" d="M4.500 13.5c1.7 1.3 3.200 3 4.300 5.2C11 13 14.500 8 20 4.500" />',
  lock: '<path d="M6 11h12v8.500H6zM8.500 11V8a3.5 3.5 0 0 1 7 0v3" />',
  open: '<path d="M6 11h12v8.500H6zM8.500 11V8a3.5 3.5 0 0 1 6.600-1.600" />',
  menu: '<path d="M5 7h14M5 12h14M5 17h14" />',
  copy: '<path d="M9 9h10v11H9zM15 6V4H5v11h2" />',
  eye: '<path d="M2.500 12.200C5 8 8.300 6 12 6s7 2 9.500 6.200C19 16.200 15.700 18 12 18s-7-1.800-9.500-5.800Z" /><circle cx="12" cy="12" r="2.800" />',
  gear: '<circle cx="12" cy="12" r="3.100" /><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.700 5.600l2.200 2.200M16.200 16.200l2.100 2.100M18.300 5.700l-2.200 2.100M7.800 16.100l-2.200 2.200" /><circle cx="12" cy="12" r="6.300" />',
  chat: '<path d="M4 5.500h16v10.300h-8.600L7 19.800v-4H4zM8 9.300h8M8 12.300h5" />',
  hp_on: '<path d="M5 14.300v-2.100a7 7 0 0 1 14 0v2.100M4.400 13.600h1.500a1.500 1.500 0 0 1 1.500 1.500v3.800a1.500 1.500 0 0 1-1.500 1.500H5.200a1.900 1.900 0 0 1-1.900-1.900v-3.800a1.100 1.100 0 0 1 1.100-1.100zM19.600 13.600h-1.500a1.500 1.500 0 0 0-1.500 1.500v3.800a1.500 1.500 0 0 0 1.500 1.500h.7a1.900 1.900 0 0 0 1.900-1.900v-3.800a1.100 1.100 0 0 0-1.100-1.100z" />',
  mic_on: '<path d="M9 5.800a3 3 0 0 1 6 0v5.400a3 3 0 0 1-6 0zM5.800 11.300a6.200 6.200 0 0 0 12.400 0M12 17.600V21M8.800 21h6.400" />',
};
for (const n of ['hp', 'mic']) LINE[`${n}_off`] = `${LINE[`${n}_on`]}<path class="cw-off" d="M4 4l16 16.500" />`;

export const pen = (name, cls = '') => `<svg viewBox="0 0 24 24" class="cw-pen ${cls}" aria-hidden="true">${LINE[name]}</svg>`;
/** Hàng nút dùng chung mang biểu tượng đồng của sảnh. Trên vở thì đổi sang nét bút, giữ nguyên nút và lớp bật tắt. */
export const penned = (html) => html.replace(/<img [^>]*\/icons\/([a-z_]+)\.png[^>]*>/g, (img, name) => (LINE[name] ? pen(name, 'pg-ico') : img));

/* ---------- Hình thế cờ ----------
   Mỗi hàng là một chuỗi: x o là quân, X O là quân vừa đánh (tô dạ quang), * là ô nên đánh, ! là ô phải chặn, dấu chấm là ô trống. `win` là hai ô đầu cuối của nét gạch. */
const BOARDS = {
  dat_quan: { rows: ['.......', '...o...', '..ox...', '...xX..', '.......'] },
  nam_quan: { rows: ['x....o.', '.x..o..', '..xo...', '..ox...', '.o..X..'], win: [0, 0, 4, 4] },
  chan_hai_dau: { rows: ['.......', 'xoooOox', '.......'] },
  tu_do: { rows: ['.......', 'xoooOox', '.......'], win: [1, 1, 5, 1] },
  mep_ban: { rows: ['.......', 'ooooOx.', '.......'], win: [0, 1, 4, 1] },
  mo_dau: { rows: ['.......', '..*.*..', '...x...', '..*.*..', '.......'] },
  ba_ho: { rows: ['.......', '.!xxX!.', '.......'] },
  ba_cach: { rows: ['.......', '!xx!X!.', '.......'] },
  bon: { rows: ['.......', 'oxxxX!.', '.......'] },
  bon_ho: { rows: ['.......', '*xxxX*.', '.......'] },
  nuoc_doi: { rows: ['.......', '..x....', '..x....', '..Xxx..', '.......'] },
  chan_ba: { rows: ['.......', '.Oxxx..', '..o....', '...o...', '.......'] },
};
export function boardArt(id) {
  if (id === 'dong_ho') return `<svg viewBox="-2 -2 284 204" class="cw-sketch" aria-hidden="true"><path class="cw-grid" d="${lines(7, 5)}" /><g class="cw-ink"><path d="M141 34C99 32 72 62 73 101c1 38 31 67 69 66 39-1 67-31 66-68-1-38-29-65-73-63" /><path d="M140 100V58M140 100l28 17M140 44v7M140 151v7M83 101h7M191 101h7" /></g></svg>`;
  const b = BOARDS[id];
  if (!b) return '';
  const w = b.rows[0].length; const h = b.rows.length;
  const cells = b.rows.flatMap((row, y) => [...row].map((c, x) => {
    if (c === '.') return '';
    const at = `translate(${x * 40} ${y * 40})`;
    if (c === '*' || c === '!') return `<rect class="${c === '*' ? 'cw-good' : 'cw-must'}" x="${x * 40 + 2}" y="${y * 40 + 2}" width="36" height="36" rx="3" />`;
    const side = c.toLowerCase();
    return `${c !== side ? `<rect class="cw-last" x="${x * 40 + 1}" y="${y * 40 + 1}" width="38" height="38" />` : ''}<g transform="${at}">${ink(side, x + y).replace(/^<svg[^>]*>|<\/svg>$/g, '').replace(/<path /g, `<path class="is-${side}" `)}</g>`;
  })).join('');
  const [x1, y1, x2, y2] = (b.win || []).map((n) => n * 40 + 20);
  const who = b.win ? b.rows[b.win[1]][b.win[0]].toLowerCase() : '';
  return `<svg viewBox="-2 -2 ${w * 40 + 4} ${h * 40 + 4}" class="cw-sketch" aria-hidden="true"><path class="cw-grid" d="${lines(w, h)}" />${cells}${b.win ? `<path class="cw-win is-${who}" d="M${x1} ${y1}Q${(x1 + x2) / 2 + 3} ${(y1 + y2) / 2 - 4} ${x2} ${y2}" />` : ''}</svg>`;
}
const lines = (w, h) => [...Array.from({ length: w + 1 }, (_, i) => `M${i * 40} 0V${h * 40}`), ...Array.from({ length: h + 1 }, (_, i) => `M0 ${i * 40}H${w * 40}`)].join('');

/** Hình vẽ nguệch ngoạc bên lề: máy bay giấy, thuyền giấy và ván cờ ba ô. */
export const DOODLE = '<svg viewBox="0 0 300 120" aria-hidden="true"><path d="M12 66 84 30 60 92 46 72zM84 30 46 72M46 72l-2 20 10-11" /><path class="is-dash" d="M6 108c14-2 20-8 24-18" /><path d="M118 78h72l-14 22h-44zM154 34v44M154 34l28 44M154 34l-26 44M108 106c8-5 14-5 21 0s14 5 21 0 14-5 21 0 14 5 21 0" /><path d="M232 34v72M256 32v74M210 57h70M209 82h72" /><path class="is-x" d="m214 38 12 13M226 38l-12 14M238 63l12 13M250 63l-12 14M262 88l12 13M274 87l-13 15" /><path class="is-o" d="M268 38c-8 0-9 14 0 14s9-14 0-14M219 63c-8 0-9 14 0 14s9-14 0-14" /></svg>';
