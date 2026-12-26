/** Người dùng: lưu lượng mỗi ngày, giờ đông, giờ chơi từng trò, tỷ lệ quay lại. Tự tải lại khi game ghi dữ liệu. */
import { BASE, api, esc, on } from '../lib/core.js';
import { bars, columns, num, table, tooltips } from '../lib/bars.js';

export const name = 'audience';
const BLUE = 'var(--viz-1)';
const OCHRE = 'var(--viz-2)';
const dayText = (d) => d.split('-').reverse().slice(0, 2).join('/');
/** 5400 giây -> "1 giờ 30 phút" */
const time = (s) => {
  const m = Math.round(s / 60);
  if (m < 60) return `${m} phút`;
  return `${num(Math.floor(m / 60))} giờ${m % 60 ? ` ${m % 60} phút` : ''}`;
};
const share = ({ of, back }) => (of ? `${Math.round((back / of) * 100)}%` : 'Chưa đủ');
const stats = (list) => `<dl class="stats">${list.map(([k, v, note]) => `<div><dt>${k}</dt><dd>${v}</dd>${note ? `<small>${note}</small>` : ''}</div>`).join('')}</dl>`;

export function mount(el) {
  let gone = false;
  let days = 30;
  let last = '';
  el.innerHTML = `
    <div class="bar"><p id="au-note"></p><div class="seg" role="group" aria-label="Khoảng thời gian">${[7, 30, 90].map((n) => `<button type="button" data-days="${n}" aria-pressed="${n === days}">${n} ngày</button>`).join('')}</div></div>
    <div id="au-body"></div>`;
  const body = el.querySelector('#au-body');
  const untip = tooltips(el);

  function draw(r) {
    const every = Math.ceil(r.series.length / (el.clientWidth < 600 ? 5 : 10));
    const people = r.accounts.google + r.accounts.guest;
    el.querySelector('#au-note').textContent = r.since ? `Bắt đầu đo từ ${dayText(r.since)}. Giờ Việt Nam.` : 'Chưa có ngày nào được đo. Số liệu bắt đầu ghi khi có người mở game.';
    body.innerHTML = `
      ${stats([
        ['Có mặt hôm nay', num(r.active.today)], ['7 ngày qua', num(r.active.week)], ['30 ngày qua', num(r.active.month)],
        ['Tài khoản Google', num(r.accounts.google), `${num(r.accounts.verified)} đã xác minh`],
        ['Tài khoản khách', num(r.accounts.guest), people ? `${Math.round((r.accounts.guest / people) * 100)}% tổng số` : ''],
      ])}
      <h2>Trong ${r.days} ngày</h2>
      ${stats([
        ['Tổng giờ chơi', time(r.totals.seconds)], ['Lượt người vào trận', num(r.totals.matches)], ['Tài khoản mới', num(r.totals.created)],
        ['Quay lại ngày hôm sau', share(r.retention.day1), `${num(r.retention.day1.back)} / ${num(r.retention.day1.of)} người mới`],
        ['Quay lại sau 7 ngày', share(r.retention.day7), `${num(r.retention.day7.back)} / ${num(r.retention.day7.of)} người mới`],
      ])}
      <div class="viz-grid">
        ${columns({
          title: 'Người vào mỗi ngày', series: [{ key: 'google', label: 'Google', color: BLUE }, { key: 'guest', label: 'Khách', color: OCHRE }],
          points: r.series.map((d, i) => ({ label: dayText(d.day), tick: i % every === 0 ? dayText(d.day) : '', values: d, more: [[num(d.created), 'tài khoản mới']] })),
          head: ['Ngày', 'Google', 'Khách', 'Tài khoản mới'], rows: [...r.series].reverse().map((d) => [dayText(d.day), num(d.google), num(d.guest), num(d.created)]),
        })}
        ${columns({
          title: 'Giờ chơi mỗi ngày', note: 'Đơn vị giờ', series: [{ key: 'h', label: 'giờ chơi', color: BLUE }],
          points: r.series.map((d, i) => ({ label: dayText(d.day), tick: i % every === 0 ? dayText(d.day) : '', values: { h: d.seconds / 3600 } })), unit: ' giờ',
          head: ['Ngày', 'Giờ chơi'], rows: [...r.series].reverse().map((d) => [dayText(d.day), time(d.seconds)]),
        })}
        ${columns({
          title: 'Giờ đông người', note: 'Số người có mặt trung bình mỗi ngày', series: [{ key: 'average', label: 'người, trung bình', color: BLUE }],
          points: r.hours.map((h) => ({ label: `${h.hour} giờ tới ${h.hour + 1} giờ`, tick: h.hour % 3 === 0 ? `${h.hour}h` : '', values: h, more: [[num(h.peak), 'người cùng lúc, cao nhất']] })),
          head: ['Giờ', 'Trung bình', 'Cao nhất cùng lúc'], rows: r.hours.map((h) => [`${h.hour}h`, num(h.average), num(h.peak)]),
        })}
        ${r.games.length ? bars({
          title: 'Giờ chơi theo trò', color: BLUE,
          items: r.games.map((g) => ({ label: g.name, value: g.seconds, text: time(g.seconds), more: [[num(g.players), 'người chơi'], [num(g.matches), 'lượt vào trận']] })),
          head: ['Trò', 'Giờ chơi', 'Người chơi', 'Lượt vào trận'], rows: r.games.map((g) => [esc(g.name), time(g.seconds), num(g.players), num(g.matches)]),
        }) : '<figure class="viz"><figcaption><b>Giờ chơi theo trò</b></figcaption><p class="empty">Chưa ai chơi trong khoảng này.</p></figure>'}
      </div>
      <h2>Chơi nhiều nhất</h2>
      ${r.top.length ? table(['Người chơi', 'Giờ chơi', 'Từ trước tới nay', 'Cấp từng trò', 'Số ngày vào', 'Trận'], r.top.map((p) => [
        `${esc(p.name)} <small class="meta">@${esc(p.username)}${p.guest ? ', khách' : ''}</small>`, time(p.seconds), time(p.total),
        p.levels.map((l) => `${esc(l.name)} cấp ${l.level}`).join(', ') || 'Chưa chơi', num(p.days), num(p.matches)])) : '<p class="empty">Chưa có ai vào trong khoảng này.</p>'}`;
  }

  async function run() {
    body.classList.add('is-loading');
    try {
      const r = await api(`/api/admin/audience/${days}`);
      if (gone) return;
      if (r.empty) body.innerHTML = '<p class="empty">Game chưa có dữ liệu. Hãy chạy game một lần.</p>';
      else if (JSON.stringify(r.report) !== last) { last = JSON.stringify(r.report); draw(r.report); }
    } catch (e) { if (!gone) body.innerHTML = `<p class="empty">Không đọc được số liệu: ${esc(e.message)}</p>`; }
    body.classList.remove('is-loading');
  }
  on(el, 'click', '[data-days]', (b) => {
    days = Number(b.dataset.days);
    el.querySelectorAll('[data-days]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    run();
  });
  const source = new EventSource(`${BASE}/api/admin/live`);
  source.onmessage = run;
  return { destroy: () => { gone = true; source.close(); untip(); } };
}
