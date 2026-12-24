/**
 * Sảnh chung của mọi trò.
 *
 * Băng rôn chính (sân khấu của trò mở gần nhất và các sự kiện, xem hero.js), tủ trò chơi hai tầng, rồi bàn đang mở và việc hôm nay. Chỉ sân khấu mang tranh và màu của trò,
 * phần còn lại trung tính. Các nút tạo bàn, vào bàn, chơi nhanh dùng lại phần xử lý chung trong app.js.
 */
import { createHero } from './hero.js?v=20270119m';
import { button, cabinet, delegate, esc, facts, icon, panel, pill, row, tabs, tile } from './page-kit.js?v=20270119m';

const KIND_ICON = { hidden_role: 'eye', card: 'scroll', board: 'coin', party: 'smile', classic: 'swords' };

export function createLobby({ state, render, games, missions, friends, guide, isGuest, openAuth, notify, follow, codeValue }) {
  const following = () => state.account?.settings?.followGames || [];

  delegate('hb', {
    guide: (el) => guide.open(el.dataset.id),
    login: () => openAuth(),
    only: (el) => { only = el.dataset.id; render(); },
    follow: (el) => {
      if (isGuest()) return openAuth();
      const { id } = el.dataset;
      const on = !following().includes(id);
      follow(on ? [...following(), id] : following().filter((x) => x !== id));
      notify(on ? `Khi ${games.nameOf(id)} ra mắt, bạn sẽ nhận thư trong Hòm thư.` : `Đã bỏ hẹn ${games.nameOf(id)}.`);
    },
  });

  function actions(g) {
    const slug = g.slug || g.id.replaceAll('_', '-');
    const rules = state.guides?.includes(slug) ? button('Luật chơi', { kind: 'chip', on: { 'data-hb': 'guide', 'data-id': g.id } }) : '';
    if (g.isPlayable) return button('Chơi ngay', { kind: 'main', on: { id: 'btn-quick-play' } }) + button('Tạo phòng', { on: { 'data-launch-game': g.id } }) + rules;
    const on = following().includes(g.id);
    return button(on ? 'Đã hẹn báo' : 'Báo tôi khi ra mắt', { kind: on ? '' : 'main', on: { 'data-hb': 'follow', 'data-id': g.id, 'aria-pressed': String(on) } }) + rules;
  }

  function stage(g) {
    const art = games.spotlight(g.id);
    return `
      <section class="hb-stage" aria-label="${esc(g.name)}">
        ${art?.bgImage ? `<picture><source media="(min-width: 761px)" srcset="${esc(art.bgImageDesktop || art.bgImage)}" /><img class="hb-scene" src="${esc(art.bgImage)}" alt="" /></picture>` : ''}
        <div class="hb-copy">
          <h1 class="pg-carve">${esc(g.name)}</h1>
          <p>${esc(g.tagline || '')}</p>
          ${facts([[KIND_ICON[g.category] || 'play', g.categoryVi], ['people', games.size(g)]])}
          <div class="hb-acts">${actions(g)}</div>
        </div>
        <button type="button" class="hb-box" data-open-game="${esc(g.id)}" aria-label="Mở trang ${esc(g.name)}"><img src="${esc(games.box(g.id))}" alt="" /></button>
      </section>`;
  }

  const hero = createHero({ state, games, stage });

  /* ---------- Bàn đang mở ---------- */
  let only = ''; // đang lọc theo trò nào, rỗng là mọi trò
  const gameOf = (r) => r.gameId || 'loan_bien';
  const joinRow = () => `<div class="hb-code"><input id="join-code-input-m" class="pg-input" placeholder="Mã phòng 6 ký tự" maxlength="6" value="${esc(codeValue())}" autocomplete="off" aria-label="Mã phòng" />${button('Vào', { on: { id: 'btn-join-code-m' } })}</div>`;
  const seats = (r) => `<span class="ht-seats" role="img" aria-label="${r.playerCount} trên ${r.maxPlayers} người">${Array.from({ length: r.maxPlayers }, (_, i) => `<i class="${i < r.playerCount ? 'is-taken' : ''}"></i>`).join('')}<em>${r.playerCount}/${r.maxPlayers}</em></span>`;
  const table = (r) => `
    <li style="${games.tint(games.get(gameOf(r)))}">
      <img src="${esc(games.flatBox(gameOf(r)))}" alt="" />
      <div><b>Bàn của ${esc(r.hostName)}</b><small>${esc(games.nameOf(gameOf(r)))}${r.status === 'playing' ? ', đang đấu' : ', đang chờ người'}</small>${seats(r)}</div>
      ${button(r.status === 'playing' ? 'Xem' : 'Vào bàn', { kind: 'chip', on: { 'data-join': r.code } })}
    </li>`;
  /** Nút mở bàn cho từng trò chơi được. Có thêm trò là có thêm nút, không phải sửa ở đây. */
  const openers = (list, main) => list.map((g) => button(list.length > 1 ? g.name : 'Mở bàn', { kind: main && list.length === 1 ? 'main' : '', on: { 'data-launch-game': g.id } })).join('');
  /** Vài trò bày trên mặt bàn: trò chơi được đứng giữa, hai bên là một hộp và một bảng gỗ. */
  function props() {
    const [first, ...rest] = games.list();
    if (!first) return '';
    return [rest[0], first, rest.at(-1)].filter(Boolean).map((g) => `
      <button type="button" data-open-game="${esc(g.id)}" title="${esc(g.name)}" aria-label="Mở trang ${esc(g.name)}" style="${games.tint(g)}">${games.glowArt(games.flatBox(g.id))}</button>`).join('');
  }

  function tables() {
    const at = { waiting: 0, playing: 1 }; // bàn còn vào được đứng trước
    const open = (state.liveRooms || []).filter((r) => !r.isPrivate && r.status in at).sort((a, b) => at[a.status] - at[b.status]);
    const playable = games.list().filter((g) => g.isPlayable);
    const kinds = [...new Set(open.map(gameOf))];
    if (!kinds.includes(only)) only = '';
    const shown = open.filter((r) => !only || gameOf(r) === only);
    return `
      <section class="ht ${open.length ? 'has-tables' : ''}" aria-label="Bàn đang mở">
        <header><h3 class="pg-carve">Bàn đang mở</h3>${open.length ? pill(open.length, 'bàn') : ''}</header>
        ${open.length ? '' : `<div class="ht-props">${props()}</div>`}
        <div class="ht-foot">
          ${joinRow()}
          ${kinds.length > 1 ? tabs([['', 'Mọi trò'], ...kinds.map((id) => [id, games.nameOf(id)])], only, (id) => ({ 'data-hb': 'only', 'data-id': id }), { label: 'Lọc theo trò' }) : ''}
          ${open.length ? `<ul class="ht-list">${shown.map(table).join('')}</ul>` : ''}
          <div class="ht-new">
            <p>${open.length ? '<b>Muốn bàn riêng?</b>' : '<b>Chưa có bàn nào đang mở</b>'}<span>${playable.length > 1 ? 'Chọn trò để mở bàn, rồi gửi mã phòng cho bạn bè.' : 'Mở một bàn rồi gửi mã phòng cho bạn bè, hoặc chơi với máy.'}</span></p>
            <div>${openers(playable, !open.length)}</div>
          </div>
        </div>
      </section>`;
  }

  /** Người và tin tức quanh sảnh: mỗi thứ một tấm bảng bấm được. */
  function around() {
    const online = friends.onlineCount();
    const last = (state.worldChat || []).at(-1);
    const events = (state.hubBanners || []).filter((s) => s.type !== 'game_spotlight' && s.placement !== 'hero');
    return panel({
      cls: 'hb-around',
      body: `
        ${events.map((s) => row({ lead: icon('fire', 34), title: s.title, sub: s.kicker || '', actions: s.primaryCta ? button(s.primaryCta.label, { kind: 'chip', on: { 'data-banner-action': s.primaryCta.action } }) : '' })).join('')}
        <div class="pg-tiles">
          ${tile({ ico: 'friends', title: 'Bạn bè', sub: isGuest() ? 'Đăng nhập để rủ bạn' : online ? `${online} người có mặt` : 'Chưa ai có mặt', on: isGuest() ? { 'data-hb': 'login' } : { 'data-dock': 'friends' } })}
          ${tile({ ico: 'world_chat', title: 'Kênh thế giới', sub: last ? `${last.displayName || 'Khách'}: ${last.text}` : 'Chưa có tin nhắn', on: { 'data-dock': 'chat' } })}
        </div>`,
    });
  }

  function renderPage() {
    const g = games.current();
    if (!g) return '<p class="pg-wait">Đang mở sảnh…</p>';
    return `
      <div class="hb pg" style="${games.tint(g)}">
        ${cabinet([hero.render(g)], { cls: 'hb-main' })}
        ${games.cupboard()}
        <div class="hb-cols">${cabinet([tables()])}${cabinet([missions.todayPanel(), around()])}</div>
      </div>`;
  }
  return { renderPage };
}
