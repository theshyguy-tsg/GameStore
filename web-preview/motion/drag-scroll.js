/**
 * Dải ngang (thanh tab, kệ hộp) lướt được bằng mọi cách: vuốt tay, kéo chuột, lăn chuột, phím mũi tên khi đang chọn nút.
 *
 * Vuốt tay do trình duyệt lo sẵn. File này thêm phần cho chuột: nhấn giữ rồi kéo, thả tay thì trượt thêm một đoạn rồi dừng.
 * Kéo quá 5 điểm thì cú thả không tính là bấm, nên không lỡ đổi tab. Dải nào chưa hết thì mép bên đó mờ dần (`data-more`)
 * để thấy còn nút phía sau. Đổi tab thì nút đang chọn tự trượt vào giữa.
 * Thêm một dải mới: thêm lớp của nó vào STRIPS, kiểu dáng mép mờ ở themes/pages.css.
 */
import { isCalm } from './level.js?v=20270131w';

const STRIPS = '.pg-tabs, .sp-tabs, .tk-tabs, .lt-tabs, .gd-parts, .gd-nav, .gd-exp-strip, .gd-book-exps, .gm-shelf, .gc-row, .pf-unplayed';
const CHOSEN = "[aria-pressed='true'], [aria-selected='true'], [aria-current='true'], .is-on";
const stripAt = (e) => { const el = e.target.closest?.(STRIPS); return el && el.scrollWidth > el.clientWidth + 1 ? el : null; };

/** Mép nào còn nút phía sau: '', 'left', 'right' hoặc 'both'. */
function mark(el) {
  const room = el.scrollWidth - el.clientWidth;
  const more = room <= 1 ? '' : el.scrollLeft < 2 ? 'right' : el.scrollLeft > room - 2 ? 'left' : 'both';
  if (el.dataset.more !== more) el.dataset.more = more;
}

export function setupDragScroll() {
  let drag = null;
  let glide = 0;
  let swallow = false; // vừa kéo xong: bỏ qua đúng một cú bấm do thả chuột sinh ra

  document.addEventListener('pointerdown', (e) => {
    swallow = false;
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    cancelAnimationFrame(glide);
    const el = stripAt(e);
    drag = el && { el, x: e.clientX, left: el.scrollLeft, moved: false, v: 0, at: performance.now(), last: e.clientX };
  }, true);
  document.addEventListener('pointermove', (e) => {
    if (!drag) return;
    if (!(e.buttons & 1)) { drag = null; return; }
    if (!drag.moved && Math.abs(e.clientX - drag.x) < 6) return;
    if (!drag.moved) { drag.moved = true; drag.el.classList.add('is-dragging'); }
    const now = performance.now();
    drag.v = 0.7 * drag.v + 0.3 * ((drag.last - e.clientX) / Math.max(1, now - drag.at));
    Object.assign(drag, { at: now, last: e.clientX });
    drag.el.scrollLeft = drag.left - (e.clientX - drag.x);
  }, true);
  const drop = () => {
    if (!drag) return;
    const { el, moved, at } = drag;
    let { v } = drag;
    drag = null;
    if (!moved) return;
    el.classList.remove('is-dragging');
    swallow = true;
    setTimeout(() => { swallow = false; }, 60);
    if (isCalm() || performance.now() - at > 90) return; // dừng tay rồi mới thả thì không trượt
    let last = performance.now();
    const step = (now) => {
      const dt = now - last;
      last = now;
      el.scrollLeft += v * dt;
      v *= 0.995 ** dt;
      if (Math.abs(v) > 0.02) glide = requestAnimationFrame(step);
    };
    glide = requestAnimationFrame(step);
  };
  document.addEventListener('pointerup', drop, true);
  document.addEventListener('pointercancel', drop, true);
  document.addEventListener('click', (e) => { if (swallow) { swallow = false; e.stopPropagation(); e.preventDefault(); } }, true);
  document.addEventListener('dragstart', (e) => { if (e.target.closest?.(STRIPS)) e.preventDefault(); });

  // Chuột chỉ có bánh lăn dọc: lăn trên dải thì dải đi ngang. Tới hết dải thì trả lại cho trang cuộn tiếp
  document.addEventListener('wheel', (e) => {
    const el = !e.ctrlKey && Math.abs(e.deltaY) > Math.abs(e.deltaX) && stripAt(e);
    if (!el) return;
    const room = el.scrollWidth - el.clientWidth;
    if (e.deltaY < 0 ? el.scrollLeft <= 0 : el.scrollLeft >= room - 1) return;
    e.preventDefault();
    el.scrollLeft += e.deltaMode ? e.deltaY * 30 : e.deltaY;
  }, { passive: false });

  document.addEventListener('scroll', (e) => { if (e.target.matches?.(STRIPS)) mark(e.target); }, { capture: true, passive: true });
  addEventListener('resize', () => document.querySelectorAll(STRIPS).forEach(mark));

  const seen = new WeakMap(); // dải -> nút đang chọn lần trước
  /** Gọi sau mỗi lần vẽ. */
  return function follow() {
    for (const el of document.querySelectorAll(STRIPS)) {
      mark(el);
      const on = el.querySelector(CHOSEN);
      if (!on || seen.get(el) === on) continue;
      const first = !seen.has(el);
      seen.set(el, on);
      if (!el.dataset.more) continue;
      const left = on.offsetLeft - el.offsetLeft * (on.offsetParent === el ? 0 : 1) - (el.clientWidth - on.offsetWidth) / 2;
      el.scrollTo({ left, behavior: first || isCalm() ? 'auto' : 'smooth' });
    }
  };
}
