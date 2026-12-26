/** Màn Nhiệm vụ: điểm danh, việc trong ngày, thành tựu, mã quà. Dữ liệu là `state.missions`, máy chủ tự đẩy khi đổi. */
import { markUrl } from '../themes/hub/look.js?v=20270131w';
import { button, cabinet, coins, delegate, esc, icon, num, page, panel, progress, until } from './page-kit.js?v=20270131w';

const KIND_ICON = { play: 'swords', win: 'rank', daily: 'daily', captains: 'profile', streak: 'fire', coins: 'chest', level: 'crown', friends: 'friends', google: 'check' };
const BADGES_FIRST = 6; // số thành tựu hiện trước khi bấm xem thêm
const medal = (kind, on) => `<span class="ms-medal ${on ? 'is-on' : ''}">${icon(KIND_ICON[kind] || 'anchor', 32)}</span>`;
const coinImg = () => markUrl('gold', '/assets/platform/hub/currencies/currency_gold_coin.webp');
const stamp = (text) => `<span class="ms-stamp">${text}</span>`;
const prize = (n) => `<span class="ms-prize">${coins(n)}</span>`;
/** Việc đếm được trên đầu ngón tay thì mỗi lần là một nấc, nhiều hơn thì là một thanh. */
const steps = (x) => `
  <span class="ms-prog">${x.target <= 7
    ? `<span class="ms-steps" role="progressbar" aria-label="${esc(x.title)}" aria-valuemin="0" aria-valuemax="${x.target}" aria-valuenow="${x.progress}">${Array.from({ length: x.target }, (_, i) => `<i ${i < x.progress ? 'class="is-on"' : ''}></i>`).join('')}</span>`
    : progress(x.progress, x.target, { label: x.title })}<em>${num(x.progress)}/${num(x.target)}</em></span>`;

export function createMissions({ state, api, notify, render, sfx, isGuest, openAuth, setCoins }) {
  let busy = false;
  let allBadges = false;

  async function load() {
    const res = await api('/api/missions').catch(() => ({}));
    if (res.ok) state.missions = res.missions;
  }
  /** Số phần thưởng đang chờ nhận, để hiện chấm báo trên thanh điều hướng. */
  function waiting() {
    const m = state.missions;
    if (!m || isGuest()) return 0;
    return (m.daily.claimed ? 0 : 1) + m.quests.filter((q) => q.completed && !q.claimed).length;
  }

  const post = async (path, body, done) => {
    if (busy) return;
    if (isGuest()) return openAuth();
    busy = true;
    const res = await api(path, { method: 'POST', body: JSON.stringify(body || {}) }).catch(() => ({ error: 'Mất kết nối, thử lại nhé.' }));
    busy = false;
    if (!res.ok) return notify(res.error || 'Chưa nhận được, thử lại nhé.');
    setCoins(res.coins);
    sfx('ui_tap');
    notify(done(res));
    await load();
    render();
  };

  delegate('ms', {
    badges: () => { allBadges = !allBadges; render(); },
    daily: () => post('/api/daily/claim', null, (r) => `Đã nhận ${num(r.rewardCoins)} xu.`),
    quest: (el) => post('/api/quests/claim', { questId: el.dataset.id }, (r) => `Đã nhận ${num(r.rewardCoins)} xu.`),
    gift: (el) => {
      const input = el.querySelector('input');
      const code = input.value.trim();
      if (!code) return input.focus();
      return post('/api/gift/redeem', { code }, (r) => { input.value = ''; return `Mã ${r.code}: nhận ${num(r.rewardCoins)} xu.`; });
    },
  });

  const days = (daily, small = false) => `<ol class="ms-days ${small ? 'is-small' : ''}">${daily.days.map((d, i, all) => {
    const last = i === all.length - 1;
    const size = small ? 26 : last ? 62 : 46;
    return `
    <li class="is-${d.state} ${last ? 'is-last' : ''}" aria-label="Ngày ${d.day}: ${num(d.coins)} xu${d.state === 'done' ? ', đã nhận' : ''}">
      <small>${small ? d.day : `Ngày ${d.day}`}</small>
      ${last ? icon('chest', small ? 32 : size) : `<img src="${coinImg()}" width="${size}" height="${size}" alt="" />`}
      ${small ? '' : `<b>${num(d.coins)}</b>`}
      ${d.state === 'done' ? `<span class="ms-tick">${icon('check', small ? 24 : 40)}</span>` : ''}
    </li>`;
  }).join('')}</ol>`;
  const nextCoins = (daily) => coins(daily.days[daily.day % daily.days.length].coins);
  const checkIn = (daily) => button('', { kind: 'main', html: `Điểm danh, nhận ${coins(daily.rewardCoins)}`, on: { 'data-ms': 'daily' } });

  const questCard = (q) => `
    <li class="ms-card ${q.claimed ? 'is-claimed' : q.completed ? 'is-ready' : ''}">
      ${medal(q.kind, q.completed)}
      <div><h4>${esc(q.title)}</h4>${q.claimed ? '' : steps(q)}</div>
      ${q.claimed ? stamp('Đã nhận') : q.completed ? button('', { kind: 'main', html: `Nhận ${coins(q.rewardCoins)}`, on: { 'data-ms': 'quest', 'data-id': q.id } }) : prize(q.rewardCoins)}
    </li>`;

  const trophy = (a) => `
    <li class="ms-card ${a.unlocked ? 'is-ready' : 'is-locked'}">
      ${medal(a.kind, a.unlocked)}
      <div><h4>${esc(a.title)}</h4><p>${esc(a.desc)}</p></div>
      <div class="ms-foot">${a.unlocked ? `<span></span>${stamp('Đã mở')}` : `${steps(a)}${prize(a.rewardCoins)}`}</div>
    </li>`;

  function renderPage() {
    const m = state.missions;
    if (!m) return page({ name: 'Nhiệm vụ', art: 'missions', body: '<p class="pg-wait">Đang tải nhiệm vụ…</p>' });
    const { daily, quests, achievements } = m;
    const opened = achievements.filter((a) => a.unlocked);
    // Việc nhận được ngay đứng đầu, rồi việc đang làm dở, việc xong xuống cuối.
    const rank = (q) => (q.claimed ? 2 : q.completed ? 0 : 1);
    const todo = [...quests].sort((a, b) => rank(a) - rank(b));
    const left = quests.filter((q) => !q.claimed).length;
    // Thành tựu gần đạt nhất đứng đầu.
    const badges = [...achievements.filter((a) => !a.unlocked).sort((a, b) => b.progress / b.target - a.progress / a.target), ...opened];
    const long = badges.length > BADGES_FIRST + 2; // giấu một hai dòng thì bắt người ta bấm thêm vô ích
    const shown = allBadges || !long ? badges : badges.slice(0, BADGES_FIRST);
    const more = long ? button(allBadges ? 'Thu gọn' : `Xem cả ${badges.length} thành tựu`, { kind: 'chip', on: { 'data-ms': 'badges', 'aria-expanded': String(allBadges) } }) : '';
    return page({
      name: 'Nhiệm vụ',
      art: 'missions',
      lead: 'Điểm danh, chơi vài trận, nhận xu. Việc mới có mỗi ngày.',
      aside: `<span class="pg-stat"><small>Làm mới sau</small><b>${until(m.resetAt)}</b></span>`,
      body: `
        ${cabinet([
          panel({
            title: 'Điểm danh',
            count: `${daily.days.filter((d) => d.state === 'done').length}/${daily.days.length}`,
            unit: 'ngày',
            body: `${days(daily)}
              <div class="ms-claim">
                <p>${daily.claimed ? `Hôm nay đã nhận. Ngày mai có thêm ${nextCoins(daily)}` : daily.streak > 1 ? `Bạn đã điểm danh <b>${daily.streak} ngày liền</b>. Bỏ một ngày là về lại ngày 1.` : 'Điểm danh đủ 7 ngày liền để mở rương.'}</p>
                ${daily.claimed ? '' : checkIn(daily)}
              </div>`,
          }),
          panel({ title: 'Việc hôm nay', count: `${quests.length - left}/${quests.length}`, unit: 'đã nhận', body: `<ul class="ms-quests">${todo.map(questCard).join('')}</ul>` }),
        ])}
        ${cabinet([
          panel({ title: 'Thành tựu', count: `${opened.length}/${achievements.length}`, unit: 'đã mở', body: `<ul class="ms-trophies">${shown.map(trophy).join('')}</ul>${more}` }),
          panel({
            body: `<div class="ms-gift"><div><h3 class="pg-carve">Mã quà tặng</h3><p>Mỗi mã dùng một lần cho mỗi tài khoản.</p></div>
              <form class="pg-field" data-ms="gift"><input id="gift-code" class="pg-input" placeholder="Nhập mã" maxlength="24" autocomplete="off" autocapitalize="characters" aria-label="Mã quà tặng" /><button type="submit" class="pg-btn">Đổi quà</button></form></div>`,
          }),
        ])}`,
    });
  }

  /** Ô "Hôm nay" ở sảnh: bảy ngày điểm danh thu nhỏ và hai việc đáng làm nhất (nhận được ngay đứng trước). */
  function todayPanel() {
    const m = state.missions;
    if (!m) return '';
    const { daily } = m;
    const todo = m.quests.filter((q) => !q.claimed && !(q.kind === 'daily' && !q.completed))
      .sort((a, b) => Number(b.completed) - Number(a.completed) || b.progress / b.target - a.progress / a.target).slice(0, 2);
    return panel({
      title: 'Hôm nay',
      aside: button('Nhiệm vụ', { kind: 'chip', on: { 'data-nav': 'daily' } }),
      body: `${days(daily, true)}
        <div class="ms-claim">${daily.claimed ? `<p>Đã điểm danh. Ngày mai có thêm ${nextCoins(daily)}</p>` : checkIn(daily)}</div>
        ${todo.length ? `<ul class="ms-quests">${todo.map(questCard).join('')}</ul>` : `<p class="ms-over">Đã xong việc hôm nay. Việc mới sau ${until(m.resetAt)}.</p>`}`,
    });
  }

  return { load, waiting, todayPanel, renderPage };
}
