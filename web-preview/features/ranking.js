/**
 * Màn Xếp hạng: mỗi trò một bảng, chọn trò bằng kệ hộp chung với sảnh (features/games.js).
 * Bậc hạng dùng chung cho mọi trò; tên, mốc điểm, màu và biểu tượng lấy từ máy chủ (shared/data/hub/ranks.json).
 */
import { levelIn, playTime, toNext } from './play-level.js?v=20270128a';
import { avatar, button, cabinet, delegate, empty, esc, icon, num, panel, progress, row, tabs } from './page-kit.js?v=20270128a';

const SCOPES = [['all', 'Tất cả'], ['friends', 'Bạn bè']];

export function createRanking({ state, api, render, games, avatarSrc, isGuest, openAuth }) {
  const ui = { scope: 'all', data: {}, last: null };
  const key = () => `${games.current()?.id}:${ui.scope}`;

  async function load() {
    const at = key();
    const game = games.current()?.id;
    if (!game) return;
    const res = await api(`/api/leaderboard?game=${encodeURIComponent(game)}&scope=${ui.scope}`).catch(() => ({}));
    if (res.ok) ui.last = ui.data[at] = res;
  }
  const reload = async () => { await load(); render(); };
  games.onPick(() => { if (state.nav === 'rank') reload(); });
  delegate('rk', {
    login: () => openAuth(),
    scope: (el) => {
      if (el.dataset.id === 'friends' && isGuest()) return openAuth();
      ui.scope = el.dataset.id;
      render();
      return reload();
    },
  });

  // Bậc hạng giống nhau ở mọi trò, nên trong lúc chờ bảng mới vẫn dùng được bản vừa tải.
  const tierOf = (id) => ui.last.tiers.find((t) => t.id === id);
  const emblem = (tier, size = 40) => `<span class="rk-emblem" style="--tier:${esc(tier.color)};--em:${size}px">${icon(tier.icon, Math.round(size * 0.56))}</span>`;
  const record = (e) => `${num(e.wins)} thắng / ${num(e.gamesPlayed)} trận`;

  function podiumStep(e, place) {
    if (!e) return `<li class="is-${place} is-empty"><span class="rk-who"><small>Còn trống</small></span><span class="rk-block"><b>${place}</b></span></li>`;
    const tier = tierOf(e.tier);
    return `
      <li class="is-${place}" style="--tier:${esc(tier.color)}">
        <span class="rk-who">${place === 1 ? icon('crown', 30) : ''}${avatar(avatarSrc(e.avatarId), { size: place === 1 ? 82 : 62 })}<b>${esc(e.displayName)}</b><small>${esc(tier.nameVi)}</small><i class="rk-lv">Cấp ${e.level}</i></span>
        <span class="rk-block"><b>${place}</b><em>${num(e.elo)}</em></span>
      </li>`;
  }

  const line = (e, meId) => `
    <li class="${e.userId === meId ? 'is-me' : ''}">
      <b class="rk-no">${e.rank}</b>${avatar(avatarSrc(e.avatarId), { size: 40 })}
      <span class="pg-row-text"><b>${esc(e.displayName)}</b><small style="--tier:${esc(tierOf(e.tier).color)}"><i class="rk-dot"></i>${esc(tierOf(e.tier).nameVi)}, cấp ${e.level}</small></span>
      <span class="rk-record">${record(e)}<small>${playTime(e.seconds)}</small></span><b class="rk-elo">${num(e.elo)}</b>
    </li>`;

  function board(g, d) {
    const head = {
      title: `Cao thủ ${g.name}`,
      count: d?.ranked || '',
      unit: d?.ranked ? 'người' : '',
      aside: tabs(SCOPES, ui.scope, (id) => ({ 'data-rk': 'scope', 'data-id': id }), { label: 'Phạm vi' }),
      cls: 'rk-stage',
    };
    if (!d) return [panel({ ...head, body: '<p class="pg-wait">Đang tải bảng xếp hạng…</p>' })];
    if (!d.entries.length) {
      const text = !g.isPlayable ? 'Bảng này mở cùng ngày trò ra mắt.' : ui.scope === 'friends' ? 'Rủ bạn bè chơi một trận để cùng lên bảng.' : `Trận có từ ${d.minRanked} người đăng nhập Google trở lên mới tính hạng. Xong trận đầu tiên là có tên ở đây.`;
      const title = !g.isPlayable ? `${g.name} chưa ra mắt` : ui.scope === 'friends' ? 'Bạn bè chưa ai có hạng' : 'Chưa có ai trên bảng';
      return [panel({ ...head, body: empty({ ico: 'rank', title, text, actions: g.isPlayable ? button('Vào sảnh', { kind: 'main', on: { 'data-nav': 'play' } }) : '' }) })];
    }
    const [first, second, third, ...rest] = d.entries;
    return [
      panel({ ...head, body: `<ol class="rk-podium">${podiumStep(second, 2)}${podiumStep(first, 1)}${podiumStep(third, 3)}</ol>` }),
      rest.length ? panel({ body: `<ol class="rk-list">${rest.map((e) => line(e, d.me?.userId)).join('')}</ol>` }) : '',
    ];
  }

  const tiersPanel = (mine) => panel({
    title: 'Bậc hạng dùng chung',
    body: `<ol class="rk-tiers">${ui.last.tiers.map((t) => `<li class="${mine === t.id ? 'is-mine' : ''}">${emblem(t, 34)}<span><b>${esc(t.nameVi)}</b><small>từ ${num(t.minElo)}</small></span></li>`).join('')}</ol>`,
  });

  /** Cấp theo giờ chơi ở trò đang xem. Khách cũng có. */
  function levelRow(g) {
    if (!g.isPlayable) return '';
    const p = levelIn(state.account, g.id);
    return `<div class="rk-play"><b>Cấp ${p.level}</b><span>${playTime(p.seconds)} đã chơi</span>${progress(Math.round((p.into / p.need) * 100), 100, { label: 'Tới cấp kế tiếp' })}<small>${toNext(p)}</small></div>`;
  }

  /** Trò đang xem đứng đầu kèm đường lên bậc kế, rồi tới các trò khác đã chơi. */
  function mine(g, d) {
    if (isGuest()) return panel({ title: 'Hạng của bạn', body: `${levelRow(g)}${empty({ ico: 'rank', title: 'Khách không có hạng', text: 'Đăng nhập Google để có tên trên bảng. Cấp và giờ chơi vẫn được giữ.', actions: button('Đăng nhập Google', { kind: 'main', on: { 'data-rk': 'login' } }) })}` });
    const me = d?.me;
    const others = (ui.last?.mine || []).filter((r) => r.gameId !== g.id);
    const played = me?.gamesPlayed > 0;
    const thumb = (id) => `<img class="hb-thumb" src="${esc(games.flatBox(id))}" alt="" loading="lazy" decoding="async" />`;
    const now = row({
      lead: thumb(g.id),
      title: g.name,
      sub: played ? `Hạng ${me.rank} trong ${num(d.ranked)}, ${num(me.elo)} điểm` : `Chưa có trận tính hạng${d ? `, cần ${d.minRanked} người đăng nhập Google` : ''}`,
      actions: played ? `<b class="rk-tier" style="--tier:${esc(tierOf(me.tier).color)}">${esc(tierOf(me.tier).nameVi)}</b>` : '',
    });
    const next = played && me.next ? `${progress(Math.round(me.next.progress * 100), 100, { label: 'Tới bậc kế tiếp' })}<p class="pg-hint">Còn ${num(me.next.need)} điểm nữa lên ${esc(tierOf(me.next.id).nameVi)}</p>` : '';
    return panel({
      title: 'Hạng của bạn',
      cls: 'rk-mine',
      body: `${levelRow(g)}<div class="pg-list">${now}${next}${others.map((r) => row({ lead: thumb(r.gameId), title: games.nameOf(r.gameId), sub: `${num(r.elo)} điểm, ${record(r)}`, actions: `<b class="rk-tier" style="--tier:${esc(tierOf(r.tier).color)}">${esc(tierOf(r.tier).nameVi)}</b>` })).join('')}</div>`,
    });
  }

  function renderPage() {
    const g = games.current();
    if (!g) return '<p class="pg-wait">Đang tải bảng xếp hạng…</p>';
    const d = ui.data[key()];
    return `
      <div class="hub-page-shell pg hb rk" style="${games.tint(g)}">
        <h2 class="pg-sr">Xếp hạng ${esc(g.name)}</h2>
        ${cabinet([games.shelf()], { cls: 'hb-main' })}
        <div class="hb-cols">
          ${cabinet([...board(g, d), ui.last ? tiersPanel(d?.me?.gamesPlayed ? d.me.tier : null) : ''])}
          ${cabinet([mine(g, d)])}
        </div>
      </div>`;
  }

  return { load, renderPage };
}
