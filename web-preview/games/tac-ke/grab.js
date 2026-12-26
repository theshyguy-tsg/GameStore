/**
 * Cầm bài Tắc Kè: lướt xem, giữ để biết lá đó làm gì, kéo lên mẹt để đánh, kéo ngang để đổi chỗ. Cùng một thói quen tay với Loạn Biển.
 *
 *   Lướt ngón tay ngang    lá dưới ngón tay nhô lên, bảng nghĩa đổi theo
 *   Giữ một lá             hiện bảng nghĩa; từ đó kéo đi đâu cũng được
 *   Kéo lên mẹt, thả       đánh. Lá cần chọn người thì thả thẳng lên ghế người đó
 *   Kéo lên nửa chừng      chỉ xem, thả ra lá về tay
 *   Vuốt nhanh lên         đánh luôn
 *
 * Không chứa luật và không chứa chữ, hỏi lại table.js qua `h`:
 *   info(uid) → { src, name, mean, no: lý do chưa đánh được, seats: [mã ghế thả lên được] }   words → chữ trên bảng
 *   can() → được cầm lá đi không   tap(uid)   drop(uid, mã ghế) → true nếu đã đánh   sort(uid, vị trí)
 */
import { isCalm } from '../../motion/level.js?v=20270131w';

const HOLD = 230; // giữ chừng này thì tính là cầm lá
const MOVE = 8;
const FLICK = 46;
const cardOf = (uid) => document.querySelector(`[data-tac-card="${CSS.escape(uid)}"]`);
const boxOf = (sel) => document.querySelector(sel)?.getBoundingClientRect() || null;
const inside = (r, x, y) => Boolean(r) && x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;

export function createGrab(h) {
  let press = null; let drag = null; let tip = null; let tipUid = ''; let timer = 0; let hover = 0;

  /* ---------- Bảng nghĩa ---------- */
  function show(uid, note = '', high = false) {
    const x = h.info(uid);
    if (!x) return hide();
    if (!tip) { tip = document.createElement('div'); tip.className = 'tac-tip'; tip.setAttribute('role', 'status'); tip.innerHTML = '<img alt="" /><p><b></b><span></span><em></em></p>'; document.body.append(tip); }
    if (tipUid !== uid) { tipUid = uid; tip.querySelector('img').src = x.src; tip.querySelector('b').textContent = x.name; tip.querySelector('span').textContent = x.mean; }
    const em = tip.querySelector('em'); const word = note || x.no || h.words().drag;
    if (em.textContent !== word) em.textContent = word;
    em.className = x.no ? 'is-no' : '';
    const hand = boxOf('.tac-hand'); const ring = boxOf('.tac-ring');
    if (!hand) return;
    // Xếp chồng (điện thoại dọc, máy tính): lúc kéo lá lên thì bảng lên đầu bàn cho khỏi vướng tay. Màn ngang: bàn nằm bên trái nên bảng đứng yên trên tay bài
    const up = high && ring && ring.bottom <= hand.top + 20;
    tip.style.left = `${Math.max(tip.offsetWidth / 2 + 8, Math.min(innerWidth - tip.offsetWidth / 2 - 8, hand.left + hand.width / 2))}px`;
    tip.style.top = up ? `${ring.top + 4}px` : `${Math.max(6, hand.top - tip.offsetHeight - 6)}px`;
  }
  function hide() { clearTimeout(hover); tip?.remove(); tip = null; tipUid = ''; }
  function peek(uid) { document.querySelectorAll('.tac-card.is-peek').forEach((n) => n.dataset.tacCard !== uid && n.classList.remove('is-peek')); if (uid) cardOf(uid)?.classList.add('is-peek'); }

  /* ---------- Kéo ---------- */
  function begin(e) {
    const el = cardOf(press.uid); const { uid, touch, at, held } = press;
    clearTimeout(timer);
    if (!el || !h.can()) { press = null; return; }
    const r = el.getBoundingClientRect(); const w = el.offsetWidth;
    const ghost = document.createElement('img');
    Object.assign(ghost, { src: h.info(uid).src, className: 'tac-ghost', alt: '' }); ghost.style.width = `${w}px`;
    document.body.append(ghost); el.classList.add('is-held'); peek('');
    const slots = [...document.querySelectorAll('[data-tac-card]')].map((n) => { const b = n.getBoundingClientRect(); return [n.dataset.tacCard, b.left, b.top + b.height / 2]; });
    drag = { uid, touch, at, held, ghost, w, h: el.offsetHeight, x: r.left + r.width / 2, y: r.top + r.height / 2, tx: e.clientX, ty: e.clientY, y0: press.y, grab: press.x - r.left, rot: 0, scale: 1, last: performance.now(), slots, zone: '', seat: '', near: -1 };
    press = null;
    document.documentElement.classList.add('is-tac-drag');
    drag.frame = requestAnimationFrame(step);
  }
  function where(d) {
    const seats = h.info(d.uid)?.seats || [];
    const seat = seats.length ? document.elementsFromPoint(d.tx, d.ty).map((n) => n.closest?.('[data-tac-seat]')).find((n) => n && seats.includes(n.dataset.tacSeat)) : null;
    if (seat) return ['seat', seat.dataset.tacSeat];
    if (inside(boxOf('.tac-ring'), d.tx, d.ty)) return ['play', ''];
    const hand = boxOf('.tac-hand');
    return [hand && d.ty > hand.top - 12 && d.tx > hand.left - 30 ? 'hand' : 'look', ''];
  }
  function nearest(d) { let best = [1e9, 0]; d.slots.forEach(([, x, y], i) => { const far = Math.hypot(d.tx - d.grab - x, (d.ty - y) * 1.6); if (far < best[0]) best = [far, i]; }); return best[1]; }
  function step(now) {
    const d = drag; if (!d) return;
    const x = h.info(d.uid); if (!x) return finish(false); // lá đang cầm vừa bị lấy mất
    const dt = Math.min(0.05, (now - d.last) / 1000); d.last = now;
    const [zone, seat] = where(d);
    const near = zone === 'hand' ? nearest(d) : -1;
    if (zone !== d.zone || seat !== d.seat) {
      const w = h.words();
      if ((zone === 'play' || zone === 'seat') && d.zone !== 'play' && d.zone !== 'seat' && !x.no) navigator.vibrate?.(12);
      Object.assign(d, { zone, seat });
      show(d.uid, x.no ? '' : zone === 'seat' ? w.seat(seat) : zone === 'play' ? (x.seats?.length ? w.aim : w.drop) : '', zone === 'play' || zone === 'seat');
    }
    // Bàn có thể vừa vẽ lại nên đặt lại dấu mỗi khung, chỉ chạm vào khi khác
    const ring = document.querySelector('.tac-ring'); const hot = !x.no && (zone === 'play' || zone === 'seat');
    if (ring && ring.classList.contains('is-drop') !== hot) ring.classList.toggle('is-drop', hot);
    for (const n of document.querySelectorAll('.tac-seat')) { const on = zone === 'seat' && n.dataset.tacSeat === seat; if (n.classList.contains('is-aim') !== on) n.classList.toggle('is-aim', on); }
    if (near !== d.near) { d.near = near; const from = d.slots.findIndex(([u]) => u === d.uid); d.slots.forEach(([u], i) => cardOf(u)?.classList.toggle('is-gap', near >= 0 && i !== from && i === near + (near > from ? 1 : 0))); }
    const el = cardOf(d.uid); if (el && !el.classList.contains('is-held')) el.classList.add('is-held');
    const k = 1 - Math.exp(-dt * 26); const px = d.x;
    d.x += (d.tx - d.x) * k; d.y += (d.ty - (d.touch ? d.h * 0.44 : d.h * 0.08) - d.y) * k;
    d.rot += (Math.max(-15, Math.min(15, ((d.x - px) / Math.max(dt, 0.004)) * 0.013)) - d.rot) * (1 - Math.exp(-dt * 14));
    d.scale += ((zone === 'hand' ? 1.06 : zone === 'look' ? 1.3 : 1.12) - d.scale) * k;
    d.ghost.style.transform = `translate3d(${d.x - d.w / 2}px,${d.y - d.h / 2}px,0) rotate(${d.rot.toFixed(2)}deg) scale(${d.scale.toFixed(3)})`;
    d.ghost.classList.toggle('is-ready', hot);
    d.frame = requestAnimationFrame(step);
  }
  function clean() {
    document.documentElement.classList.remove('is-tac-drag');
    document.querySelector('.tac-ring')?.classList.remove('is-drop');
    document.querySelectorAll('.tac-seat.is-aim').forEach((n) => n.classList.remove('is-aim'));
    document.querySelectorAll('.tac-card.is-gap').forEach((n) => n.classList.remove('is-gap'));
    hide();
  }
  /** Thả tay. `played`: lá đã gửi đi, bay vào chồng; không thì về lại tay. */
  function finish(played) {
    const d = drag; drag = null; cancelAnimationFrame(d.frame); clean();
    if (played) return land(d.ghost, d.w, d.h);
    const el = cardOf(d.uid); const r = el?.getBoundingClientRect();
    const done = () => { d.ghost.remove(); cardOf(d.uid)?.classList.remove('is-held'); };
    if (!r || isCalm()) return done();
    d.ghost.animate([{ transform: d.ghost.style.transform }, { transform: `translate3d(${r.left + r.width / 2 - d.w / 2}px,${r.top + r.height / 2 - d.h / 2}px,0) scale(1)` }], { duration: 230, easing: 'cubic-bezier(0.25, 1.1, 0.4, 1)', fill: 'forwards' }).onfinish = done;
  }
  function land(ghost, w, ht) {
    const to = boxOf('.tac-pile');
    if (!to || isCalm()) return ghost.remove();
    const at = `translate3d(${to.left + to.width / 2 - w / 2}px,${to.top + to.height / 2 - ht / 2}px,0) scale(${(to.width / w).toFixed(3)})`;
    ghost.classList.remove('is-ready');
    ghost.animate([{ transform: ghost.style.transform, opacity: 1 }, { transform: at, opacity: 1, offset: 0.9 }, { transform: at, opacity: 0 }], { duration: 340, easing: 'cubic-bezier(0.3, 0.75, 0.3, 1)', fill: 'forwards' }).onfinish = () => ghost.remove();
  }
  /** Đánh bằng chạm hoặc bàn phím: lá cũng rời tay bay vào mẹt. */
  function launch(uid) {
    const el = cardOf(uid); const r = el?.getBoundingClientRect(); if (!r) return;
    const ghost = document.createElement('img'); Object.assign(ghost, { src: h.info(uid).src, className: 'tac-ghost', alt: '' }); ghost.style.width = `${el.offsetWidth}px`;
    ghost.style.transform = `translate3d(${r.left + r.width / 2 - el.offsetWidth / 2}px,${r.top + r.height / 2 - el.offsetHeight / 2}px,0) scale(1)`;
    document.body.append(ghost); land(ghost, el.offsetWidth, el.offsetHeight);
  }

  /* ---------- Chuột và ngón tay ---------- */
  document.addEventListener('pointerdown', (e) => {
    const el = e.target.closest?.('[data-tac-card]');
    if (!el) { if (!drag) hide(); return; }
    if (e.button || drag || press) return;
    const uid = el.dataset.tacCard; clearTimeout(hover);
    press = { uid, first: uid, id: e.pointerId, x: e.clientX, y: e.clientY, at: Date.now(), touch: e.pointerType !== 'mouse', held: false, slid: false };
    if (press.touch) { try { el.releasePointerCapture(e.pointerId); } catch { /* máy không tự giữ ngón tay */ } peek(uid); }
    timer = setTimeout(() => { if (!press) return; press.held = true; if (press.touch) navigator.vibrate?.(8); show(press.uid); }, HOLD);
  });
  document.addEventListener('pointermove', (e) => {
    if (drag) { if (e.pointerId === drag.id || drag.id === undefined) { drag.tx = e.clientX; drag.ty = e.clientY; } return; }
    if (!press || press.id !== e.pointerId) return;
    const [dx, dy] = [e.clientX - press.x, e.clientY - press.y];
    if (Math.hypot(dx, dy) < MOVE) return;
    if (press.touch && !press.held && !(dy < -10 && -dy > Math.abs(dx) * 0.7)) { // lướt ngang: chỉ xem
      clearTimeout(timer); press.slid = true;
      const uid = document.elementFromPoint(e.clientX, e.clientY)?.closest?.('[data-tac-card]')?.dataset.tacCard;
      if (uid) { if (uid !== press.uid) Object.assign(press, { uid, x: e.clientX, y: e.clientY }); peek(uid); show(uid); }
      return;
    }
    const id = press.id; begin(e); if (drag) drag.id = id;
  });
  function up(e) {
    clearTimeout(timer);
    if (press && press.id === e.pointerId) {
      const p = press; press = null;
      if (p.touch) setTimeout(() => !press && peek(''), 60);
      if (e.type !== 'pointerup') return hide();
      if (p.touch && (p.slid || p.held)) return hide(); // chỉ xem
      return h.tap(p.first, p.touch);
    }
    if (!drag || drag.id !== e.pointerId) return;
    const d = drag; Object.assign(d, { tx: e.clientX || d.tx, ty: e.clientY || d.ty });
    if (e.type !== 'pointerup') return finish(false);
    const [zone, seat] = where(d); const flick = d.touch && !d.held && !seat && Date.now() - d.at < 600 && d.y0 - d.ty > FLICK;
    if (zone === 'hand' && !flick) { const to = nearest(d); const from = d.slots.findIndex(([u]) => u === d.uid); finish(false); if (to !== from) h.sort(d.uid, to); return; }
    finish(zone === 'look' && !flick ? false : h.drop(d.uid, seat));
  }
  document.addEventListener('pointerup', up);
  document.addEventListener('pointercancel', up);
  document.addEventListener('contextmenu', (e) => { if (e.target.closest?.('[data-tac-card]')) e.preventDefault(); }); // giữ lâu trên điện thoại không bật bảng lưu ảnh
  document.addEventListener('dragstart', (e) => { if (e.target.closest?.('[data-tac-card]')) e.preventDefault(); });
  // Chuột dừng trên một lá thì hiện nghĩa
  document.addEventListener('pointerover', (e) => {
    if (e.pointerType !== 'mouse' || drag || press) return;
    const uid = e.target.closest?.('[data-tac-card]')?.dataset.tacCard; clearTimeout(hover);
    if (!uid) { if (tip) hide(); return; }
    if (tip) show(uid, h.words().click); else hover = setTimeout(() => cardOf(uid) && show(uid, h.words().click), 420);
  });

  return {
    launch, hide,
    /** Lá vừa chạm một lần: bảng nghĩa đứng đó tới khi chạm chỗ khác. */
    show: (uid) => show(uid, h.info(uid)?.no ? '' : h.words().again),
    held: () => drag?.uid || '',
    /** Rời bàn hay hết ván giữa lúc đang kéo. */
    stop() { press = null; clearTimeout(timer); if (drag) { const d = drag; drag = null; cancelAnimationFrame(d.frame); d.ghost.remove(); } clean(); },
  };
}
