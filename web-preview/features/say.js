/**
 * Lời vừa nói, hiện cạnh ghế người nói ở phòng chờ và trong trận của mọi trò.
 *
 * Khung chữ nằm ở một lớp riêng trên cùng, không nằm trong ghế, nên không bị khung nào cắt hay che. Chỗ đặt được tính lại mỗi lần bàn đổi:
 * thử bốn phía quanh ghế với vài bề rộng, chọn chỗ ít đè lên mặt người, tên, máu, bài, nút nhất và luôn nằm trọn trong màn hình.
 * Ghế nào có `data-voice-id` là có lời nói, nên trò mới tự có theo. Kiểu dáng: themes/social.css (.say).
 */
const GAP = 11; const EDGE = 8;
/** Ghế bám vào đâu, theo thứ tự ưu tiên. */
const ANCHOR = '.cap-plate, .wr-sq-av, .cr-face';
/** Thứ không nên bị che, kèm mức quan trọng. */
const AVOID = [['.cap-plate, .wr-sq-av, .cr-face, .cr-label p, .pirate-seat-name > *, .cap-player, .cap-status', 5], ['.cap-stats, .hp-pips, .gear-badge, .pirate-seat-sub, .pirate-seat-actions button, .pirate-host-key', 3], ['.piles, .showcase, .market, .hand-tray, .cr-score, .cr-board, .mt-dock-bar, .mt-gear, .mt-info, .mt-side, .mt-size, #btn-start-game, .lobby-px-btn', 4]];

export function createSay({ getRoom }) {
  const layer = Object.assign(document.createElement('div'), { id: 'say-layer' });
  layer.setAttribute('aria-hidden', 'true'); // nội dung đã có trong khung chat cho trình đọc màn hình
  document.body.append(layer);
  const live = new Map(); // mã ghế -> { el, key, timer }
  const seen = new Map(); // mã ghế -> câu đã hiện, để hết giờ rồi thì không hiện lại
  let frame = 0;

  function drop(id) { const s = live.get(id); if (!s) return; live.delete(id); clearTimeout(s.timer); s.el.classList.add('is-out'); setTimeout(() => s.el.remove(), 220); }

  /** Gọi sau mỗi lần vẽ. */
  function sync() {
    const room = getRoom(); const says = room?.chatBubbles || {};
    for (const [id, b] of Object.entries(says)) {
      const key = `${b.at}|${b.text}`; const old = live.get(id);
      if (seen.get(id) === key) continue;
      seen.set(id, key);
      if (old) { clearTimeout(old.timer); old.el.remove(); }
      const el = document.createElement('div'); el.className = 'say'; const p = document.createElement('p'); p.textContent = b.text; el.append(p, document.createElement('i')); layer.append(el);
      const hold = Math.min(11_000, 4_500 + String(b.text).length * 60);
      live.set(id, { el, key, timer: setTimeout(() => drop(id), hold) });
    }
    if (!room) for (const id of [...live.keys()]) drop(id);
    if (live.size) place();
  }

  const over = (a, b) => Math.max(0, Math.min(a.r, b.r) - Math.max(a.l, b.l)) * Math.max(0, Math.min(a.b, b.b) - Math.max(a.t, b.t));
  const box = (el) => { const r = el.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom, w: r.width, h: r.height }; };
  const shown = (r) => r.w > 1 && r.h > 1 && r.r > 0 && r.b > 0 && r.l < innerWidth && r.t < innerHeight;

  function place() {
    frame = 0; if (!live.size) return;
    const rocks = AVOID.flatMap(([q, w]) => [...document.querySelectorAll(q)].map((el) => ({ el, w, ...box(el), weight: w }))).filter((r) => r.r - r.l > 1 && r.b - r.t > 1);
    const wide = innerWidth <= 680 ? [Math.min(236, innerWidth * 0.64), 180, 132] : [300, 220, 160];
    const taken = [];
    for (const [id, s] of [...live].sort((p, q) => q[1].key.length - p[1].key.length)) { // câu dài chọn chỗ trước, câu ngắn len vào chỗ còn lại
      const seat = document.querySelector(`#app [data-voice-id="${CSS.escape(id)}"]`); const at = seat?.querySelector(ANCHOR) || seat; const a = at && box(at);
      s.el.hidden = !a || !shown(a); if (s.el.hidden) continue;
      let best = null; const cx = (a.l + a.r) / 2; const cy = (a.t + a.b) / 2;
      for (const max of wide) {
        s.el.style.setProperty('--say-w', `${Math.round(max)}px`); const w = s.el.offsetWidth; const h = s.el.offsetHeight;
        const row = seat.offsetWidth > seat.offsetHeight * 3; // hàng ghế ở phòng chờ: chỗ trống nằm bên phải tên, ngay trong hàng
        const name = row && seat.querySelector('.pirate-seat-name > :last-child, .cr-label p'); const nr = name ? box(name).r : a.r;
        const spots = [['r', Math.max(a.r, nr) + GAP, cy - h / 2], ['r', a.r + GAP, a.t - 2], ['r', a.r + GAP, a.b - h + 2], ['l', a.l - GAP - w, cy - h / 2], ['l', a.l - GAP - w, a.t - 2], ['l', a.l - GAP - w, a.b - h + 2],
          ['t', cx - w / 2, a.t - GAP - h], ['t', a.l, a.t - GAP - h], ['t', a.r - w, a.t - GAP - h], ['b', cx - w / 2, a.b + GAP], ['b', a.l, a.b + GAP], ['b', a.r - w, a.b + GAP]];
        for (const [side, x0, y0] of spots) {
          const x = Math.max(EDGE, Math.min(innerWidth - EDGE - w, x0)); const y = Math.max(EDGE, Math.min(innerHeight - EDGE - h, y0)); const me = { l: x, t: y, r: x + w, b: y + h };
          let cost = (Math.abs(x - x0) + Math.abs(y - y0)) * 12 + over(me, a) * 14 + (wide[0] - max) * 1.2;
          for (const r of rocks) if (r.el !== at) cost += over(me, r) * r.weight;
          for (const r of taken) cost += over(me, r) * 60;
          if (!best || cost < best.cost - 1) best = { cost, side, x, y, w, h, max };
        }
      }
      const { side, x, y, w, h, max } = best; s.el.style.setProperty('--say-w', `${Math.round(max)}px`);
      s.el.dataset.side = side; s.el.style.translate = `${Math.round(x)}px ${Math.round(y)}px`;
      const tail = side === 'l' || side === 'r' ? Math.max(14, Math.min(h - 14, cy - y)) : Math.max(16, Math.min(w - 16, cx - x)); s.el.style.setProperty('--tail', `${Math.round(tail)}px`);
      s.el.classList.add('is-in'); taken.push({ l: x, t: y, r: x + w, b: y + h });
    }
  }
  const soon = () => { if (live.size && !frame) frame = requestAnimationFrame(place); };
  addEventListener('scroll', soon, { passive: true, capture: true }); addEventListener('resize', soon);
  return { sync, soon };
}
