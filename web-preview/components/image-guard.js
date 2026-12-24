/**
 * Hình rớt giữa đường (mạng chập chờn, máy chủ vừa khởi động lại) thì tự tải lại, không để ô trống tới khi người chơi tải lại trang.
 *
 *  - Thẻ <img>: bắt lỗi ở document cho mọi màn, thử lại giãn dần. Trong lúc chờ thì ẩn dấu hình vỡ (lớp `img-lost`).
 *  - Hình trong CSS (khung gỗ, nền): trình duyệt không báo lỗi, nên soi lại danh sách đã tải rồi thay địa chỉ trong biến `--img-*`.
 *  - Hình hiệu ứng ngoài trang: gọi `sure(url)`.
 * Nối lại được máy chủ thì gọi `recover()` để thử lại hết những hình còn thiếu.
 */
const WAITS = [500, 1500, 4000, 9000, 20000];
const plain = (url) => String(url || '').replace(/([?&])r=\d+$/, '');
const again = (url, n) => `${plain(url)}${plain(url).includes('?') ? '&' : '?'}r=${n}`;
let round = 0; // mỗi lần thử một địa chỉ khác để không nhận lại câu trả lời hỏng đã nhớ

const state = new WeakMap(); // <img> -> { base, n }
function failed(el) {
  const base = plain(el.getAttribute('src'));
  if (!base || base.startsWith('data:') || base.startsWith('blob:')) return;
  let s = state.get(el);
  if (s?.base !== base) state.set(el, (s = { base, n: 0 }));
  el.classList.add('img-lost');
  if (s.n >= WAITS.length) return;
  const wait = WAITS[s.n];
  s.n += 1;
  setTimeout(() => { if (plain(el.getAttribute('src')) === base && el.classList.contains('img-lost')) el.src = again(base, ++round); }, wait);
}

/** Tải một hình không nằm trên trang, thử lại tới khi được. Trả về <img>. */
export function sure(url) {
  const img = new Image();
  let n = 0;
  img.onerror = () => { if (n < WAITS.length) setTimeout(() => { img.src = again(url, ++round); }, WAITS[n++]); else lost.add(retry); };
  const retry = () => { n = 0; img.src = again(url, ++round); };
  img.src = url;
  return img;
}
const lost = new Set();

/* ---------- Hình trong CSS ---------- */
const checked = new Set();
function swap(url) {
  const path = new URL(url, location.href).pathname;
  const now = getComputedStyle(document.documentElement);
  for (const sheet of document.styleSheets) {
    let rules;
    try { rules = sheet.cssRules; } catch { continue; }
    for (const r of rules) {
      if (!r.style || !/:root|html/.test(r.selectorText || '')) continue;
      for (const name of r.style) {
        if (name.startsWith('--') && now.getPropertyValue(name).includes(path)) document.documentElement.style.setProperty(name, now.getPropertyValue(name).replace(/url\((['"]?)[^)]*\1\)/, `url("${url}")`));
      }
    }
  }
}
function sweep() {
  for (const e of performance.getEntriesByType('resource')) {
    if (e.initiatorType !== 'css' || !/\.(webp|png|gif|jpg)(\?|$)/.test(e.name) || checked.has(e.name)) continue;
    checked.add(e.name);
    const img = new Image(); // hình đã tải tốt thì lấy ngay trong bộ nhớ đệm, không tốn thêm lượt tải
    img.onerror = () => { const fix = sure(again(e.name, ++round)); fix.onload = () => swap(fix.src); };
    img.src = e.name;
  }
}

/** Nối lại được máy chủ: thử lại mọi hình còn thiếu. */
export function recover() {
  for (const el of document.querySelectorAll('img.img-lost')) { state.delete(el); el.src = again(el.getAttribute('src'), ++round); }
  for (const fn of [...lost]) { lost.delete(fn); fn(); }
  setTimeout(sweep, 1500);
}

export function guardImages() {
  performance.setResourceTimingBufferSize?.(1500);
  document.addEventListener('error', (e) => { if (e.target instanceof HTMLImageElement) failed(e.target); }, true);
  document.addEventListener('load', (e) => { if (e.target instanceof HTMLImageElement) e.target.classList.remove('img-lost'); }, true);
  addEventListener('load', () => setTimeout(sweep, 2500));
  // Hình hỏng trước khi script này kịp chạy
  for (const el of document.images) if (el.complete && !el.naturalWidth && el.getAttribute('src')) failed(el);
}
