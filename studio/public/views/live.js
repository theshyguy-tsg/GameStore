/** Đang diễn ra: bàn, trận, đơn mua và người chơi, tự cập nhật khi game ghi dữ liệu mới. Chỉ xem. */
import { api, esc } from '../lib/core.js';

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
const tableOf = (head, rows, empty) => (rows.length ? `<table><thead><tr>${head.map((h) => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table>` : `<p class="empty">${empty}</p>`);

export function mount(el, _params, ctx) {
  const gameName = (id) => ctx.games().find((g) => g.slug === String(id).replace(/_/g, '-'))?.name || id;
  const source = new EventSource('/api/admin/live');
  source.onmessage = (e) => {
    const d = JSON.parse(e.data);
    if (d.empty) { el.innerHTML = '<p class="empty">Game chưa có dữ liệu. Hãy chạy game một lần.</p>'; return; }
    const t = d.totals;
    el.innerHTML = `
      <dl class="stats">${[['Tài khoản', t.accounts], ['Cặp bạn bè', t.friends], ['Trận hôm nay', t.matchesToday], ['Tổng số trận', t.matches], ['Skin đã bán', t.sold]].map(([k, v]) => `<div><dt>${k}</dt><dd>${num(v)}</dd></div>`).join('')}</dl>
      <h2>Bàn đang mở</h2>
      ${tableOf(['Bàn', 'Trạng thái', 'Người chơi', 'Bot', 'Mở rộng'], d.rooms.map((r) => [
        `<strong>${esc(r.code)}</strong> <small>${esc(gameName(r.gameId))}${r.isPrivate ? ', riêng tư' : ''}</small>`,
        `${STATUS[r.status] || esc(r.status)}${r.status === 'playing' && r.round ? `, vòng ${r.round}` : ''}`,
        r.people.map((p) => (p.online ? esc(p.name) : `<span class="dim">${esc(p.name)} (mất kết nối)</span>`)).join(', '),
        r.bots, r.expansions,
      ]), 'Chưa có bàn nào đang mở.')}
      <div class="columns even">
        <section><h2>Trận gần đây</h2>${tableOf(['Kết quả', 'Vòng', 'Lúc'], d.matches.map((m) => [`${esc(m.result)}<br><small class="meta">${esc(gameName(m.gameId))}, bàn ${esc(m.code)}</small>`, m.rounds, when(m.endedAt)]), 'Chưa có trận nào.')}</section>
        <section><h2>Đơn mua skin</h2>${tableOf(['Người mua', 'Món', 'Giá', 'Lúc'], d.sales.map((s) => [esc(s.who), esc(s.item), `${num(s.amount)} ${s.currency === 'gold' ? 'xu' : 'kim cương'}`, when(s.at)]), 'Chưa có đơn nào.')}</section>
      </div>
      <h2>Người chơi mới vào gần đây</h2>
      ${tableOf(['Tên', 'Cấp', 'Xu', 'Thắng / trận', 'Lần vào cuối'], d.players.map((p) => [`${esc(p.name)} <small class="meta">@${esc(p.username)}${p.guest ? ', khách' : ''}</small>`, p.level, num(p.coins), `${p.wins} / ${p.games}`, when(p.lastLoginAt)]), 'Chưa có ai.')}`;
  };
  return { destroy: () => source.close() };
}
