/**
 * Màn tải game: hai cánh cửa đang đóng, khe cửa và khe chữ K trên logo sáng dần theo tiến độ tải thật. Xong thì logo xoay, cửa mở, bốn mảnh logo tách ra và sảnh hiện trong lỗ hình ngôi sao.
 * Logo ghép và xoay thế nào là việc của từng theme, xem themes/hub/<mã>/intro.css. Ở đây chỉ đưa logo về giữa cửa và đặt --out, lúc bốn mảnh tách ra.
 *
 * Khung và kiểu dáng nằm ngay trong index.html (#boot) để hiện trước khi file nào khác tải xong. Ở đây chỉ lo tiến độ và lúc mở cửa.
 *   bootLoads([lời hứa...])  mỗi việc tải xong thì khe cửa sáng thêm một nấc
 *   bootDone()               chờ ảnh trong khung nhìn, rồi mở cửa. Gọi mấy lần cũng chỉ mở một lần
 *   bootFail()               tải hỏng: giữ cửa đóng, hiện nút thử lại
 *
 * Lần đầu vào trang thì diễn đủ (FIRST), tải lại trong cùng một thẻ trình duyệt thì mở ngay khi xong (AGAIN).
 * Chạm vào màn hình thì cửa mở nhanh hơn. Máy bật giảm chuyển động thì chỉ mờ dần.
 */
import { isCalm } from './level.js?v=20270131w';

const FIRST = 2150; // thời gian tối thiểu cửa còn đóng, đủ để logo ghép xong và xoay trọn một vòng
const AGAIN = 420;
const BURST = 1200; // logo xoay xong thì tách mảnh và sảnh bùng ra
const HOLE = 0.06; // lỗ hình sao lúc chưa phóng to, tính theo cạnh ngắn màn hình, khớp với .is-burst trong index.html
const IMAGES = 1600; // ảnh chậm hơn mức này thì mở cửa luôn
const el = document.getElementById('boot');
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let at = 0;
let opened = !el;
let hurry = false;

function light(to) {
  if (opened || to <= at) return;
  at = to;
  el.style.setProperty('--on', at.toFixed(3));
  el.querySelector('[role=progressbar]').setAttribute('aria-valuenow', String(Math.round(at * 100)));
}
light(0.3); // app.js và mọi file nó cần đã về

export function bootLoads(list, from = 0.3, to = 0.8) {
  let n = 0;
  for (const p of list) Promise.resolve(p).catch(() => {}).then(() => { n += 1; light(from + ((to - from) * n) / list.length); });
  return list;
}

function imagesReady() {
  const seen = [...document.images].filter((i) => !i.complete && !el.contains(i) && i.getBoundingClientRect().top < innerHeight && i.offsetWidth > 60);
  return Promise.race([Promise.all(seen.map((i) => i.decode().catch(() => {}))), wait(IMAGES)]);
}

export async function bootDone() {
  if (opened) return;
  opened = 'soon';
  document.fonts?.ready.catch(() => {});
  await imagesReady();
  await el.ready;
  opened = false; light(1); opened = true;
  const first = el.classList.contains('is-first');
  const calm = isCalm();
  const left = (first && !calm ? FIRST : AGAIN) - performance.now() + Number(el.dataset.at || 0);
  if (left > 0) await Promise.race([wait(left), new Promise((r) => el.addEventListener('pointerdown', r, { once: true }))]);
  const speed = first ? 1 : 1.35;
  el.style.setProperty('--out', `${BURST}ms`);
  if (!calm) el.classList.add('is-open'); // các nhịp của logo trong intro.css bắt đầu từ đây
  try { sessionStorage.setItem('tb_boot', '1'); } catch { /* chế độ riêng tư: lần nào cũng diễn đủ */ }
  if (calm) { await el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, fill: 'forwards' }).finished; return el.remove(); }
  const run = (q, frames, o) => el.querySelector(q).animate(frames, { fill: 'both', ...o, duration: o.duration / speed, delay: (o.delay || 0) / speed });
  const door = parseFloat(getComputedStyle(el).getPropertyValue('--door')) || 220; // theme nào vặn khóa trước thì cửa mở trễ hơn
  const swing = 'cubic-bezier(0.45, 0.05, 0.4, 1)';
  const pet = el.querySelector('.bt-pet');
  const box = pet.getBoundingClientRect();
  const dx = innerWidth / 2 - (box.left + box.width / 2);
  const dy = innerHeight * 0.46 - (box.top + box.height / 2);
  const bit = (n) => Array.from({ length: n }, (_, i) => {
    const e = document.createElement('i'); e.className = 'bt-bit'; el.append(e);
    const a = (i / n) * Math.PI * 2 + 0.3; const far = Math.max(innerWidth, innerHeight) * (i % 2 ? 0.42 : 0.62);
    const size = i % 3 ? 0.6 : 1.1;
    return e.animate([{ opacity: 1, transform: `scale(0.2)` }, { opacity: 1, transform: `translate(${Math.cos(a) * far * 0.6}px, ${Math.sin(a) * far * 0.6}px) scale(${size}) rotate(120deg)`, offset: 0.55 }, { opacity: 0, transform: `translate(${Math.cos(a) * far}px, ${Math.sin(a) * far}px) scale(0) rotate(220deg)` }], { duration: 760 / speed, delay: BURST / speed, easing: 'cubic-bezier(0.1, 0.7, 0.3, 1)', fill: 'both' });
  });
  setTimeout(() => el.querySelector('.bt-dark')?.classList.add('is-burst'), BURST / speed - 200);
  const wide = (Math.hypot(innerWidth, innerHeight) * 1.16) / Math.min(innerWidth, innerHeight); // theo cạnh ngắn màn hình; khe lõm của ngôi sao cũng phải ra khỏi góc màn hình
  const burst = 'cubic-bezier(0.5, 0, 0.75, 0.75)';
  const parts = [
    run('.bt-pet', [{ transform: 'none' }, { transform: `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px)` }], { duration: BURST * 0.7, easing: 'cubic-bezier(0.5, 0, 0.3, 1)' }),
    run('.bt-name', [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(1.1)' }], { duration: 300, delay: 170 }),
    run('.bt-foot', [{ opacity: 1 }, { opacity: 0 }], { duration: 180 }),
    run('.bt-seam', [{ opacity: 1, transform: 'scaleX(1)' }, { opacity: 1, transform: 'scaleX(7)', offset: 0.45 }, { opacity: 0, transform: 'scaleX(30)' }], { duration: 900, delay: door }),
    run('.bt-door.is-l', [{ transform: 'none' }, { transform: 'rotateY(1.5deg)', offset: 0.1 }, { transform: 'rotateY(-97deg)' }], { duration: 1180, delay: door, easing: swing }),
    run('.bt-door.is-r', [{ transform: 'none' }, { transform: 'rotateY(-1.5deg)', offset: 0.1 }, { transform: 'rotateY(97deg)' }], { duration: 1180, delay: door, easing: swing }),
    // Bùng: chớp sáng, tấm nền có lỗ hình sao phóng to cho tới khi lỗ rộng hơn màn hình, sảnh hiện từ trong lỗ
    run('.bt-dark', [{ transform: 'none' }, { transform: `scale(${(wide / HOLE).toFixed(2)})` }], { duration: 560, delay: BURST, easing: burst }),
    run('.bt-dark', [{ opacity: 1 }, { opacity: 0 }], { duration: 300, delay: BURST + 130 }),
    run('.bt-ring', [{ opacity: 1, transform: `scale(${HOLE / 0.2})` }, { opacity: 1, offset: 0.7 }, { opacity: 0, transform: `scale(${wide / 0.2})` }], { duration: 560, delay: BURST, easing: burst }),
    run('.bt-flash', [{ opacity: 0, transform: 'scale(0.1)' }, { opacity: 1, transform: 'scale(0.9)', offset: 0.4 }, { opacity: 0, transform: 'scale(3)' }], { duration: 640, delay: BURST - 150, easing: 'ease-out' }),
    ...bit(12),
  ];
  const theme = el.getAnimations({ subtree: true }).filter((a) => a instanceof CSSAnimation);
  for (const a of theme) a.updatePlaybackRate(speed);
  const faster = () => { if (hurry) return; hurry = true; for (const a of [...parts, ...theme]) a.updatePlaybackRate(2.6); };
  el.addEventListener('pointerdown', faster);
  await Promise.all(parts.map((a) => a.finished.catch(() => {})));
  return el.remove();
}

export function bootFail() {
  if (opened === true) return;
  el.classList.add('is-slow');
}
