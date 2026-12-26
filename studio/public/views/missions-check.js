/** Kiểm tra nhiệm vụ phía máy chủ: lượt nhận thưởng, sổ xu và số dư có khớp nhau không. Tự chạy lại khi game ghi dữ liệu. */
import { BASE, api, esc } from '../lib/core.js';

export const name = 'missions-check';
const num = (n) => Number(n || 0).toLocaleString('vi-VN');
const table = (head, rows) => `<table><thead><tr>${head.map((h) => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
const dayText = (d) => d.split('-').reverse().slice(0, 2).join('/');

export function mount(el) {
  let gone = false;
  async function run() {
    let r;
    try { r = await api('/api/admin/missions-check'); } catch (e) { el.innerHTML = `<p class="empty">Không kiểm tra được: ${esc(e.message)}</p>`; return; }
    if (gone) return;
    if (r.empty) { el.innerHTML = '<p class="empty">Game chưa có dữ liệu. Hãy chạy game một lần.</p>'; return; }
    const { today, checks, quests, achievements, accounts, week, recent } = r.report;
    const bad = checks.filter((c) => c.errors.length && !c.soft).length;
    el.innerHTML = `
      <div class="bar"><p>${bad ? `<span class="fix">${bad} mục chưa khớp.</span> Xem chi tiết bên dưới.` : 'Mọi phần thưởng đều khớp sổ xu.'}</p></div>
      <ul class="mc-checks">${checks.map((c) => `
        <li class="${c.errors.length ? (c.soft ? 'is-soft' : 'is-bad') : ''}"><i>${c.errors.length ? '!' : '✓'}</i><b>${esc(c.label)}</b><span>${c.errors.length ? `${c.errors.length} chỗ` : `đã xem ${num(c.total)}`}</span>
        ${c.errors.length ? `<ul>${c.errors.slice(0, 20).map((e) => `<li-text>${esc(e)}</li-text>`).join('').replace(/li-text/g, 'div')}</ul>` : ''}</li>`).join('')}</ul>
      <h2>Hôm nay, ${dayText(today.day)}</h2>
      <dl class="stats">${[['Đã điểm danh', today.checkins], ['Người có đánh trận', today.players], ['Xu đã trả', today.coins]].map(([k, v]) => `<div><dt>${k}</dt><dd>${num(v)}</dd></div>`).join('')}</dl>
      <div class="columns even">
        <section><h2>Nhiệm vụ ngày</h2>${table(['Nhiệm vụ', 'Thưởng', 'Nhận hôm nay', 'Tổng'], quests.map((q) => [esc(q.title), num(q.rewardCoins), num(q.today), num(q.all)]))}</section>
        <section><h2>Thành tựu</h2>${table(['Thành tựu', 'Thưởng', 'Người đã mở'], achievements.map((a) => [esc(a.title), num(a.rewardCoins), `${num(a.unlocked)} / ${num(accounts)}`]))}</section>
      </div>
      <div class="columns even">
        <section><h2>7 ngày gần đây</h2>${table(['Ngày', 'Điểm danh', 'Nhiệm vụ', 'Xu đã trả'], [...week].reverse().map((d) => [dayText(d.day), num(d.checkins), num(d.quests), num(d.coins)]))}</section>
        <section><h2>Vừa nhận thưởng</h2>${recent.length ? table(['Người chơi', 'Phần thưởng', 'Xu', 'Lúc'], recent.map((x) => [esc(x.who), esc(x.what), num(x.coins), new Date(x.at).toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' })])) : '<p class="empty">Chưa ai nhận thưởng.</p>'}</section>
      </div>`;
  }
  const source = new EventSource(`${BASE}/api/admin/live`);
  source.onmessage = run;
  return { destroy: () => { gone = true; source.close(); } };
}
