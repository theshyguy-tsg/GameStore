/**
 * Nút lối tắt nổi trên điện thoại: một nút tròn, chạm là mở, kéo đi đâu cũng được, bỏ tay thì nó tự nép về bên gần hơn.
 * Cố ý đứng cách mép một quãng và KHÔNG mở bằng cách vuốt: hai mép màn hình là chỗ của cử chỉ Quay lại trên Android và iPhone.
 * Trong bảng: tin nhắn riêng, ba người nhắn gần nhất, nhóm, bạn bè, hòm thư, cài đặt, và lối về bàn khi đang ra sảnh.
 * Nằm ngoài khung vẽ của app nên có mặt ở sảnh, phòng chờ và trong trận; mỗi nơi nhớ một chỗ đứng riêng. Kiểu dáng: themes/messenger.css
 */
import { esc, icon } from './page-kit.js?v=20270131w';
import { isCalm } from '../motion/level.js?v=20270131w';
import { isSaving } from '../motion/saver.js?v=20270131w';

const SPOT = 'tb_bubble';
const SLOP = 8; // xê dịch dưới chừng này vẫn là chạm
const small = matchMedia('(max-width: 760px), (max-height: 500px) and (pointer: coarse)');
/** Chỗ đứng ban đầu, chọn nơi ít nút nhất: bên nào, và tâm nút ở bao nhiêu phần trăm chiều cao. */
const HOME = { hub: ['r', 76], wait: ['l', 52], paper: ['r', 17], match: ['l', 0] };
const read = () => { try { return JSON.parse(localStorage.getItem(SPOT)) || {}; } catch { return {}; } };

/** `items()`: danh sách { id, icon | img, label, badge, quiet, dot, run }. `on()`: có hiện nút hay không. `face`: hình trên nút. `where()`: 'hub' | 'wait' | 'match'. */
export function createEdgeBar({ items, on, where, sfx, face }) {
  const el = Object.assign(document.createElement('div'), { id: 'edge-bar', hidden: true });
  document.body.append(el);
  localStorage.removeItem('tb_edge_y'); // chỗ của thanh mép cũ
  const spots = read();
  let open = false;
  let drawn = '';
  let at = '';

  /** Đặt nút theo chỗ đã nhớ. Trong trận mà chưa kéo lần nào thì đứng cùng hàng với cụm tai nghe, mic, chat, ở phía bên kia. */
  function place() {
    const [side, y] = spots[at] || HOME[at] || HOME.hub;
    const dock = at === 'match' && !spots.match ? document.querySelector('.mt-dock-bar, .tac-dock')?.getBoundingClientRect() : null;
    const mid = dock?.height ? ((dock.top + dock.height / 2) / innerHeight) * 100 : Math.max(y || 70, at === 'paper' && !spots.paper ? (142 / innerHeight) * 100 : 0); // phòng chờ của trò: đứng dưới hàng mã phòng, kể cả khi màn thấp
    el.dataset.side = side;
    el.style.setProperty('--eb-y', `${Math.max(12, Math.min(dock?.height ? 95 : 88, mid))}%`);
  }

  function paint() {
    const list = on() && small.matches ? items().filter(Boolean) : [];
    el.hidden = !list.length;
    if (!list.length) { open = false; return; }
    const total = list.reduce((n, x) => n + (x.quiet ? 0 : x.badge || 0), 0); // nút chỉ báo tin nhắn, thư từ thì mở ra mới thấy
    const num = (n) => (n ? `<i>${n > 99 ? '99+' : n}</i>` : '');
    const html = `
      <button type="button" class="eb-x" aria-label="Đóng lối tắt" ${open ? '' : 'tabindex="-1"'}></button>
      <nav class="eb-list" aria-label="Lối tắt" ${open ? '' : 'inert'}>${list.map((x) => (x.line ? '<hr />' : `<button type="button" data-eb="${esc(x.id)}">${x.img ? `<span class="eb-face"><img src="${esc(x.img)}" alt="" />${x.dot ? `<em class="is-${esc(x.dot)}"></em>` : ''}</span>` : `<span class="eb-ico">${icon(x.icon, 28)}</span>`}<small>${esc(x.label)}</small>${num(x.badge)}</button>`)).join('')}</nav>
      <button type="button" class="eb-ball ${total ? 'has-new' : ''}" aria-expanded="${open}" aria-label="Lối tắt${total ? `, ${total} tin mới` : ''}"><span class="eb-gem"><img src="${esc(typeof face === 'function' ? face() : face)}" alt="" /><u></u></span><s></s><s></s><s></s>${open ? '' : num(total)}</button>`;
    if (html !== drawn && !drag) { drawn = html; el.innerHTML = html; }
    el.classList.toggle('is-open', open);
    if (open) document.documentElement.style.setProperty('--eb-h', `${el.querySelector('.eb-list').offsetHeight}px`); // thanh thoại đứng ngay trên bảng, xem themes/social.css
    const now = where();
    if (now !== at || (now === 'match' && !spots.match)) { at = now; el.dataset.at = at; if (!drag) place(); }
  }
  const set = (v) => { if (open === v) return; open = v; if (v) sfx?.('ui_tap'); paint(); };

  /** Lấp lánh từng đợt hơn một giây rồi nghỉ, không chạy mãi: hình nào chạy mãi cũng bắt màn hình thức, tốn pin. Trong trận chỉ lấp lánh khi có tin mới. */
  function twinkle() {
    if (el.hidden || open || drag || document.hidden || isSaving() || isCalm()) return;
    if (at === 'match' && !el.querySelector('.has-new')) return;
    el.classList.remove('is-twinkle'); void el.offsetWidth; el.classList.add('is-twinkle');
    setTimeout(() => el.classList.remove('is-twinkle'), 1900);
  }
  setInterval(twinkle, 8000);
  setTimeout(twinkle, 2500);

  let drag = null;
  let movedAt = 0;
  el.addEventListener('pointerdown', (e) => {
    const ball = e.target.closest('.eb-ball');
    if (!ball || e.button || open) return;
    const r = ball.getBoundingClientRect();
    drag = { x: e.clientX, y: e.clientY, dx: r.left + r.width / 2 - e.clientX, dy: r.top + r.height / 2 - e.clientY, ball, moved: false };
    try { ball.setPointerCapture(e.pointerId); } catch { /* máy cũ */ }
  });
  el.addEventListener('pointermove', (e) => {
    if (!drag) return;
    if (!drag.moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < SLOP) return;
    drag.moved = true;
    drag.cx = Math.max(30, Math.min(innerWidth - 30, e.clientX + drag.dx));
    drag.cy = Math.max(innerHeight * 0.1, Math.min(innerHeight * 0.9, e.clientY + drag.dy));
    el.classList.add('is-drag');
    Object.assign(drag.ball.style, { left: `${drag.cx}px`, right: 'auto', top: `${drag.cy}px` });
  });
  const drop = () => {
    if (!drag) return;
    const d = drag;
    drag = null;
    el.classList.remove('is-drag');
    d.ball.removeAttribute('style');
    if (d.moved) {
      spots[at] = [d.cx < innerWidth / 2 ? 'l' : 'r', Math.round((d.cy / innerHeight) * 100)];
      localStorage.setItem(SPOT, JSON.stringify(spots));
      place();
      movedAt = Date.now();
    }
  };
  el.addEventListener('pointerup', drop);
  el.addEventListener('pointercancel', drop);
  el.addEventListener('click', (e) => {
    if (e.target.closest('.eb-x')) return set(false);
    const id = e.target.closest('[data-eb]')?.dataset.eb;
    if (id) { const it = items().filter(Boolean).find((x) => x.id === id); set(false); it?.run(); return undefined; }
    // Mở ở cú click chứ không ở lúc nhấc tay: mở sớm thì chính cú click đó rơi vào nền và đóng lại ngay
    if (e.target.closest('.eb-ball') && Date.now() - movedAt > 350) set(!open);
    return undefined;
  });
  small.addEventListener('change', paint);
  addEventListener('resize', () => { if (!el.hidden) place(); });
  return { paint, close: () => set(false) };
}
