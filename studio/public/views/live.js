/** Đang diễn ra: bàn, trận, đơn mua và người chơi, tự cập nhật khi game ghi dữ liệu mới. Chỉ xem. */
import { BASE, api, esc } from '../lib/core.js';
import { icon } from '../lib/icons.js';

export const name = 'live';
const STATUS = { waiting: 'Đang chờ', playing: 'Đang đánh', finished: 'Vừa xong' };
const num = (n) => Number(n || 0).toLocaleString('vi-VN');
const when = (iso) => {
  if (!iso) return '';
  const min = Math.round((Date.now() - new Date(iso)) / 60000);
  if (min < 1) return 'vừa xong';
  if (min < 60) return `${min} phút trước`;
  if (min < 1440) return `${Math.round(min / 60)} giờ trước`;
  return new Date(iso).toLocaleDateString('vi-VN');
};
/** Danh sách đọc như tin nhắn: dòng đậm là việc, dòng nhỏ là chi tiết, bên phải là lúc nào. Quá năm dòng thì gấp lại. */
const row = (title, sub, side) => `<li><b>${title}</b>${side}${sub ? `<small>${sub}</small>` : ''}</li>`;
const list = (rows, empty) => (!rows.length ? `<p class="day-none">${empty}</p>`
  : `<ul class="day-list">${rows.slice(0, 5).join('')}</ul>${rows.length > 5 ? `<details class="day-more"><summary>Xem thêm ${rows.length - 5}</summary><ul class="day-list">${rows.slice(5).join('')}</ul></details>` : ''}`);
const hello = () => { const h = new Date().getHours(); return h < 11 ? 'Chào buổi sáng' : h < 14 ? 'Chào buổi trưa' : h < 18 ? 'Chào buổi chiều' : 'Chào buổi tối'; };
const GO = [['tin', 'mail', 'Gửi tin'], ['don-nap', 'receipt', 'Xem đơn nạp'], ['cua-hang-sanh', 'bag', 'Sửa cửa hàng'], ['nguoi-dung', 'chart', 'Xem số liệu']];

export function mount(el, _params, ctx) {
  const gameName = (id) => ctx.games().find((g) => g.slug === String(id).replace(/_/g, '-'))?.name || id;
  let last = null; let orders = null; // số đơn nạp chờ đối chiếu, null là chưa biết
  const askOrders = () => api('/api/admin/vip').then((r) => { orders = r.stats.sent; if (last) render(last); }, () => {});
  function todo() {
    if (orders === null) return '';
    return orders ? `<a class="day-todo is-wait" href="#/quan-tri/don-nap">${icon('receipt', 26)}<span><b>${num(orders)} đơn nạp chờ bạn đối chiếu</b><small>Xem tiền đã về chưa rồi duyệt</small></span></a>`
      : `<div class="day-todo">${icon('check', 26)}<span><b>Không có việc nào đang chờ bạn</b><small>Đơn nạp mới cần duyệt sẽ hiện ở đây</small></span></div>`;
  }
  function render(d) {
    const opened = [...el.querySelectorAll('.day-more')].map((x) => x.open); // số mới về thì chỗ đang mở vẫn mở
    const t = d.totals; const people = d.rooms.reduce((n, r) => n + r.people.filter((p) => p.online).length, 0);
    el.innerHTML = `
      <header class="day-hello"><h2>${hello()}</h2><p>${d.rooms.length ? `${num(people)} người đang ngồi ở ${num(d.rooms.length)} bàn.` : 'Lúc này chưa có bàn nào mở.'}</p></header>
      <dl class="day-nums">${[['Trận hôm nay', t.matchesToday], ['Tổng số trận', t.matches], ['Tài khoản', t.accounts], ['Món đã bán', t.sold]].map(([k, v]) => `<div><dt>${k}</dt><dd>${num(v)}</dd></div>`).join('')}</dl>
      ${todo()}
      <nav class="day-go" aria-label="Việc hay làm">${GO.map(([id, ico, label]) => `<a href="#/quan-tri/${id}">${icon(ico)}${label}</a>`).join('')}</nav>
      <h2 class="day-h">Bàn đang mở</h2>
      ${list(d.rooms.map((r) => row(`${esc(gameName(r.gameId))}, bàn ${esc(r.code)}`, [r.people.map((p) => (p.online ? esc(p.name) : `${esc(p.name)} (mất kết nối)`)).join(', '), r.bots && `${r.bots} máy`, r.isPrivate && 'phòng riêng'].filter(Boolean).join('. '), `<i class="${r.status === 'playing' ? 'is-play' : ''}">${STATUS[r.status] || esc(r.status)}${r.status === 'playing' && r.round ? `, vòng ${r.round}` : ''}</i>`)), 'Chưa có bàn nào đang mở.')}
      <div class="columns even">
        <section><h2 class="day-h">Trận gần đây</h2>${list(d.matches.map((m) => row(esc(m.result), `${esc(gameName(m.gameId))}, ${m.rounds} vòng`, `<time>${when(m.endedAt)}</time>`)), 'Chưa có trận nào.')}</section>
        <section><h2 class="day-h">Món mới bán</h2>${list(d.sales.map((s) => row(esc(s.item), `${esc(s.who)}, ${num(s.amount)} ${s.currency === 'gold' ? 'xu' : 'kim cương'}`, `<time>${when(s.at)}</time>`)), 'Chưa có đơn nào.')}</section>
      </div>
      <h2 class="day-h">Người vừa vào</h2>
      ${list(d.players.map((p) => row(esc(p.name), `@${esc(p.username)}${p.guest ? ', khách' : ''}. ${num(p.coins)} xu, thắng ${p.wins} trên ${p.games} trận`, `<time>${when(p.lastLoginAt)}</time>`)), 'Chưa có ai.')}`;
    if (opened.length) el.querySelectorAll('.day-more').forEach((x, i) => { x.open = Boolean(opened[i]); });
  }
  const source = new EventSource(`${BASE}/api/admin/live`);
  source.onmessage = (e) => {
    const d = JSON.parse(e.data);
    if (d.empty) { el.innerHTML = '<p class="empty">Game chưa có dữ liệu. Hãy chạy game một lần.</p>'; return; }
    last = d; render(d);
  };
  askOrders(); const beat = setInterval(() => { if (!document.hidden) askOrders(); }, 30000);
  return { destroy: () => { source.close(); clearInterval(beat); } };
}
