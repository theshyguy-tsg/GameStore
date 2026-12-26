/**
 * Màn Xếp hạng: mỗi trò một bảng, chọn trò bằng kệ hộp chung với sảnh (features/games.js).
 * Tên bậc, mốc điểm, màu lấy từ máy chủ (shared/data/hub/ranks.json). Hình huy hiệu và khung hạng 1, 2, 3 riêng từng trò: Assets.rank().
 */
import { vipTag } from './vip-tag.js?v=20270131w';
import { levelIn, playTime, toNext } from './play-level.js?v=20270131w';
import { Assets } from '../assets-registry.js?v=20270131w';
import { avatar, button, cabinet, delegate, attrs, empty, esc, icon, num, panel, progress, row, sheet, tabs } from './page-kit.js?v=20270131w';

const SCOPES = [['all', 'Tất cả'], ['friends', 'Bạn bè']];

export function createRanking({ state, api, render, games, avatarSrc, isGuest, openAuth }) {
  const ui = { scope: 'all', data: {}, last: null, tier: null }; // tier: bậc đang mở bảng giải thích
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
    tier: (el) => { ui.tier = el.dataset.id; render(); },
    shut: () => { ui.tier = null; render(); },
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
  /** Huy hiệu bậc: trò có bộ riêng (Assets.rank) thì dùng ảnh, chưa có thì dùng biểu tượng chung. */
  const emblem = (tier, size = 40, gameId = games.current()?.id) => {
    const art = Assets.rank(gameId, tier.id);
    return art ? `<img class="rk-badge" style="--em:${size}px" src="${esc(art)}" alt="" />` : `<span class="rk-emblem" style="--tier:${esc(tier.color)};--em:${size}px">${icon(tier.icon, Math.round(size * 0.56))}</span>`;
  };
  const record = (e) => `${num(e.wins)} thắng / ${num(e.gamesPlayed)} trận`;

  function podiumStep(e, place) {
    const frame = Assets.rank(games.current()?.id, `top${place}`);
    const face = (inner) => `<span class="rk-top">${inner}${frame ? `<img src="${esc(frame)}" alt="" />` : ''}</span>`;
    if (!e) return `<li class="is-${place} is-empty"><span class="rk-who">${face('<i class="rk-none"></i>')}<small>Còn trống</small></span><span class="rk-block"><b>${place}</b></span></li>`;
    const tier = tierOf(e.tier);
    return `
      <li class="is-${place}" style="--tier:${esc(tier.color)}">
        <span class="rk-who">${face(avatar(avatarSrc(e.avatarId), { size: 104 }))}<b>${esc(e.displayName)}${vipTag(e.userId)}</b><span class="rk-tier">${esc(tier.nameVi)}, cấp ${e.level}</span></span>
        <span class="rk-block"><b>${place}</b><em>${num(e.elo)} điểm</em></span>
      </li>`;
  }

  const line = (e, meId) => `
    <li class="${e.userId === meId ? 'is-me' : ''}">
      <b class="rk-no">${e.rank}</b>${avatar(avatarSrc(e.avatarId), { size: 44, id: e.userId })}${emblem(tierOf(e.tier), 40)}
      <span class="pg-row-text"><b>${esc(e.displayName)}${vipTag(e.userId)}</b><small>${esc(tierOf(e.tier).nameVi)}, cấp ${e.level}</small></span>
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
      panel({ ...head, body: `<div class="rk-podium"><ol class="rk-steps">${podiumStep(second, 2)}${podiumStep(first, 1)}${podiumStep(third, 3)}</ol></div>` }),
      rest.length ? panel({ body: `<ol class="rk-list">${rest.map((e) => line(e, d.me?.userId)).join('')}</ol>` }) : '',
    ];
  }

  const tiersPanel = (mine) => panel({
    title: Assets.rank(games.current()?.id, 'gold') ? `Bậc hạng ${games.current().name}` : 'Bậc hạng dùng chung',
    body: `<ol class="rk-tiers">${ui.last.tiers.map((t) => `<li class="${mine === t.id ? 'is-mine' : ''}"><button type="button" data-rk="tier" data-id="${esc(t.id)}" aria-label="Xem bậc ${esc(t.nameVi)}">${emblem(t, 76)}<span><b>${esc(t.nameVi)}</b><small>từ ${num(t.minElo)}</small></span></button></li>`).join('')}</ol><p class="pg-hint rk-tip">Chạm vào một bậc để xem cần bao nhiêu điểm và ai đang ở đó.</p>`,
  });

  /** Bảng nói rõ một bậc: khoảng điểm, bạn đang cách bao xa, ai đang ở đó, điểm được cộng trừ thế nào. Hàng huy hiệu trên cùng để chuyển bậc. */
  function renderSheet() {
    if (state.nav !== 'rank') ui.tier = null;
    if (!ui.tier || !ui.last) return '';
    const g = games.current(); const d = ui.data[key()] || ui.last; const { tiers } = d; const at = tiers.findIndex((t) => t.id === ui.tier); const t = tiers[at]; const next = tiers[at + 1];
    const me = d.me?.gamesPlayed ? d.me : null; const mineAt = me ? tiers.findIndex((x) => x.id === me.tier) : -1; const p = d.points || {};
    const far = me ? t.minElo - me.elo : 0; const wins = p.win ? Math.ceil(far / p.win) : 0;
    const you = isGuest() ? 'Đăng nhập Google để có điểm hạng.'
      : !me ? `Bạn chưa có trận tính hạng nào ở ${g.name}. Ai cũng bắt đầu từ 1.000 điểm.`
        : mineAt === at ? (next ? `Bạn đang ở bậc này với ${num(me.elo)} điểm. Thêm ${num(next.minElo - me.elo)} điểm nữa là lên ${next.nameVi}.` : `Bạn đang ở bậc cao nhất với ${num(me.elo)} điểm.`)
          : far > 0 ? `Bạn có ${num(me.elo)} điểm, còn ${num(far)} điểm nữa${wins && !p.duel ? `, khoảng ${num(wins)} trận thắng` : ''}.` : `Bạn đã qua bậc này, hiện có ${num(me.elo)} điểm.`;
    const bar = me && (mineAt === at ? next : far > 0) ? progress(Math.round(100 * Math.max(0, Math.min(1, mineAt === at ? (me.elo - t.minElo) / (next.minElo - t.minElo) : me.elo / t.minElo))), 100, { label: 'Điểm của bạn' }) : '';
    const here = ui.scope === 'all' ? d.entries.filter((e) => e.tier === t.id).slice(0, 6) : [];
    const rules = p.duel ? [`Thắng người mạnh hơn được nhiều điểm, thắng người yếu hơn được ít, mỗi trận nhiều nhất ${p.duel} điểm.`, 'Người thắng được bao nhiêu thì người thua mất bấy nhiêu.'] : [`Thắng một trận được cộng ${p.win} điểm, thua bị trừ ${p.loss} điểm.`];
    rules.push(`Chỉ tính trận có từ ${d.minRanked} người đăng nhập Google trở lên, chơi một mình với máy thì không đổi điểm.`, `Điểm không bao giờ xuống dưới ${num(p.floor)}.`);
    return sheet({
      title: `Bậc hạng ${g.name}`, close: { 'data-rk': 'shut' }, cls: 'rk-sheet',
      body: `
        <div class="rk-pick" role="group" aria-label="Chọn bậc">${tiers.map((x) => `<button type="button" ${attrs({ 'data-rk': 'tier', 'data-id': x.id, 'aria-pressed': String(x === t), 'aria-label': x.nameVi })}>${emblem(x, 44)}${x.id === me?.tier ? '<i>Bạn</i>' : ''}</button>`).join('')}</div>
        <div class="rk-big" style="--tier:${esc(t.color)}" data-key="big-${esc(t.id)}">${emblem(t, 148)}<h4>${esc(t.nameVi)}</h4><p>${next ? `Từ ${num(t.minElo)} đến ${num(next.minElo - 1)} điểm` : `Từ ${num(t.minElo)} điểm trở lên`}</p></div>
        <div class="rk-you"><p>${esc(you)}</p>${bar}</div>
        <div class="rk-here"><b>${t.people ? `${num(t.people)} người đang ở bậc này` : 'Chưa có ai ở bậc này'}</b>${here.length ? `<div>${here.map((e) => `<button type="button" ${attrs({ 'data-peek': e.userId, 'data-name': e.displayName, 'data-avatar': e.avatarId })}>${avatar(avatarSrc(e.avatarId), { size: 48, id: e.userId })}<span>${esc(e.displayName)}</span></button>`).join('')}</div>` : ''}</div>
        <div class="rk-rules"><b>Điểm tính thế nào</b><ul>${rules.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div>`,
    });
  }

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
      actions: played ? `<button type="button" class="rk-tier" data-rk="tier" data-id="${esc(me.tier)}" style="--tier:${esc(tierOf(me.tier).color)}">${esc(tierOf(me.tier).nameVi)}</button>` : '',
    });
    const next = played && me.next
      ? `<div class="rk-climb">${emblem(tierOf(me.tier), 84)}<div>${progress(Math.round(me.next.progress * 100), 100, { label: 'Tới bậc kế tiếp' })}<p class="pg-hint">Còn ${num(me.next.need)} điểm nữa lên ${esc(tierOf(me.next.id).nameVi)}</p></div>${emblem(tierOf(me.next.id), 60)}</div>`
      : played ? `<div class="rk-climb">${emblem(tierOf(me.tier), 84)}<p class="pg-hint">Bạn đang ở bậc cao nhất.</p></div>` : '';
    return panel({
      title: 'Hạng của bạn',
      cls: 'rk-mine',
      body: `${levelRow(g)}<div class="pg-list">${now}${next}${others.map((r) => row({ lead: thumb(r.gameId), title: games.nameOf(r.gameId), sub: `${num(r.elo)} điểm, ${record(r)}`, actions: `<button type="button" class="rk-tier" data-rk="tier" data-id="${esc(r.tier)}" style="--tier:${esc(tierOf(r.tier).color)}">${esc(tierOf(r.tier).nameVi)}</button>` })).join('')}</div>`,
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

  return { load, renderPage, renderSheet };
}
