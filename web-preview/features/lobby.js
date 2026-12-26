/**
 * Sảnh chung của mọi trò.
 *
 * Băng rôn chính (sân khấu của trò mở gần nhất và các sự kiện, xem hero.js), tủ trò chơi hai tầng, rồi bàn đang mở và việc hôm nay.
 * Nút trên từng thẻ bàn phân biệt rõ: Chơi tiếp / Vào lại (bàn có ghế của bạn), Vào bàn (còn chỗ), và Xem (đang đấu, chỉ xem).
 */
import { createHero } from './hero.js?v=20270131w';
import { button, cabinet, delegate, esc, facts, icon, panel, pill, row, tabs, tile } from './page-kit.js?v=20270131w';

const KIND_ICON = { hidden_role: 'eye', card: 'scroll', board: 'coin', party: 'smile', classic: 'swords' };

export function createLobby({ state, render, games, missions, friends, guide, isGuest, openAuth, notify, follow, codeValue, install, findRooms, openNewTable }) {
  const following = () => state.account?.settings?.followGames || [];

  delegate('hb', {
    guide: (el) => guide.open(el.dataset.id),
    login: () => openAuth(),
    only: (el) => { only = el.dataset.id; seek(); },
    privacy: (el) => { privacy = el.dataset.id; seek(); },
    more: () => load(true),
    'all-games': () => { openNewTable(); },
    'enter-code': () => {
      const mobile = document.getElementById('join-code-input-m');
      const desktop = document.getElementById('join-code-input');
      const target = (mobile && mobile.offsetParent !== null) ? mobile : (desktop || mobile);
      if (!target) return notify('Nhập mã phòng 6 ký tự từ chủ phòng để vào.');
      target.scrollIntoView({ behavior: 'smooth', block: 'center' });
      target.focus();
      target.classList.remove('is-code-pulse');
      void target.offsetWidth;
      target.classList.add('is-code-pulse');
      setTimeout(() => target.classList.remove('is-code-pulse'), 1400);
      notify('Phòng riêng tư: hãy nhập mã 6 ký tự do chủ phòng gửi.');
    },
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
    if (g.isPlayable) return button('Chơi ngay', { kind: 'main', on: { id: 'btn-quick-play' } }) + button('Tạo phòng', { on: { 'data-launch-game': g.id } }) + (g.solo ? button('Đấu với máy', { on: { 'data-solo': 'open', 'data-id': g.id } }) : '') + rules;
    const on = following().includes(g.id);
    return button(on ? 'Đã hẹn báo' : 'Báo tôi khi ra mắt', { kind: on ? '' : 'main', on: { 'data-hb': 'follow', 'data-id': g.id, 'aria-pressed': String(on) } }) + rules;
  }

  function stage(g) {
    const art = games.spotlight(g.id);
    return `
      <section class="hb-stage" aria-label="${esc(g.name)}">
        ${art?.bgImage ? `<picture><source media="(max-width: 760px)" srcset="${esc(art.bgImageMobile || art.bgImage)}" /><img class="hb-scene" src="${esc(art.bgImage)}" alt="" /></picture>` : ''}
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
  let privacy = 'all'; // 'all' | 'public' | 'private'
  const gameOf = (r) => r.gameId || 'loan_bien';
  const seatOf = (r) => {
    if (r.code && state.room && state.room.roomCode === r.code && !state.room.isSpectator) return 'active';
    if (r.viewerSeat === 'active') return 'elsewhere'; // ghế của mình nhưng đang mở ở máy khác, phải vào bàn thật chứ không chỉ mở lại màn đang thu nhỏ
    if (r.viewerSeat === 'rejoin') return 'rejoin';
    if (r.isPrivate) return 'locked';
    if (r.viewerSeat === 'join' || r.viewerSeat === 'spectate') return r.viewerSeat;
    return r.status === 'playing' || r.playerCount >= r.maxPlayers ? 'spectate' : 'join';
  };
  const joinRow = () => `<div class="hb-code"><input id="join-code-input-m" class="pg-input" placeholder="Mã phòng 6 ký tự" maxlength="6" value="${esc(codeValue())}" autocomplete="off" aria-label="Mã phòng" />${button('Vào', { on: { id: 'btn-join-code-m' } })}</div>`;
  const seats = (r) => `<span class="ht-seats" role="img" aria-label="${r.playerCount} trên ${r.maxPlayers} người">${Array.from({ length: r.maxPlayers }, (_, i) => `<i class="${i < r.playerCount ? 'is-taken' : ''}"></i>`).join('')}<em>${r.playerCount}/${r.maxPlayers}</em></span>`;

  const roomBadge = (r, seat) => {
    if (seat === 'active') return '<span class="ht-tag is-mine">Đang giữ ghế</span>';
    if (seat === 'elsewhere') return '<span class="ht-tag is-mine">Đang mở ở máy khác</span>';
    if (seat === 'rejoin') return '<span class="ht-tag is-mine">Ghế của bạn</span>';
    if (r.friend) return '<span class="ht-tag is-mine">Có bạn bè</span>';
    if (r.isPrivate) return `<span class="ht-tag is-private" title="Phòng riêng tư — cần mã phòng hoặc lời mời">${icon('lock', 12)}Riêng tư</span>`;
    return `<span class="ht-tag is-public" title="Phòng công khai — ai cũng có thể vào">${icon('globe', 12)}Công khai</span>`;
  };

  function table(r) {
    const seat = seatOf(r);
    const isMine = ['active', 'rejoin', 'elsewhere'].includes(seat);
    const isLocked = seat === 'locked' || (r.isPrivate && !isMine);
    const btnText = seat === 'active' ? 'Chơi tiếp' : seat === 'rejoin' ? 'Vào lại' : seat === 'elsewhere' ? 'Chơi ở đây' : isLocked ? 'Nhập mã' : seat === 'join' ? 'Vào bàn' : 'Xem';
    const btnKind = isMine ? 'main' : 'chip';
    const btnAttrs = isLocked
      ? { 'data-hb': 'enter-code', 'aria-label': `Nhập mã để vào phòng riêng tư của ${r.hostName}` }
      : (seat === 'active'
          ? { id: `btn-rejoin-${r.code}`, 'data-return-room': r.code }
          : { 'data-join': r.code, 'data-seat-state': seat });
    const stateLabel = isMine
      ? (r.status === 'playing' ? 'Trận đang diễn ra' : 'Phòng chờ')
      : isLocked
        ? (r.status === 'playing' ? 'Đang đấu · Cần mã' : 'Cần mã mời')
        : seat === 'join'
          ? 'Còn chỗ'
          : (r.status === 'playing' ? 'Đang đấu · Chỉ xem' : 'Đã đầy · Chỉ xem');
    const codeHtml = !r.isPrivate && r.code ? ` · mã <strong>${esc(r.code)}</strong>` : '';
    return `
      <li class="is-${seat} ${r.isPrivate ? 'is-private' : 'is-public'}" style="${games.tint(games.get(gameOf(r)))}">
        <img src="${esc(games.flatBox(gameOf(r)))}" alt="" />
        <div class="ht-main">
          <div class="ht-head-row"><b>Bàn của ${esc(r.hostName)}</b>${roomBadge(r, seat)}</div>
          <small>${esc(games.nameOf(gameOf(r)))} · ${esc(stateLabel)}${codeHtml}</small>
          ${seats(r)}
        </div>
        <div class="ht-act">${button(btnText, { kind: btnKind, on: btnAttrs })}</div>
      </li>`;
  }

  /** Nút mở bàn cho từng trò chơi được. Có thêm trò là có thêm nút, không phải sửa ở đây. */
  const openers = (list, main) => list.map((g) => button(list.length > 1 ? g.name : 'Mở bàn', { kind: main && list.length === 1 ? 'main' : '', on: { 'data-launch-game': g.id } })).join('');
  /** Vài trò bày trên mặt bàn: trò chơi được đứng giữa, hai bên là một hộp và một bảng gỗ. */
  function props() {
    const [first, ...rest] = games.list();
    if (!first) return '';
    return [rest[0], first, rest.at(-1)].filter(Boolean).map((g) => `
      <button type="button" data-open-game="${esc(g.id)}" title="${esc(g.name)}" aria-label="Mở trang ${esc(g.name)}" style="${games.tint(g)}">${games.glowArt(games.flatBox(g.id))}</button>`).join('');
  }

  /* Bàn ít thì lọc ngay trên máy. Bàn nhiều hơn một trang thì hỏi máy chủ: `page` giữ kết quả đang xem, rỗng là đang xem trang đầu do máy chủ gửi sẵn. */
  let page = null; // { rooms, found, busy }
  let word = ''; let typing = 0; let asked = 0;
  const stats = () => state.roomStats || { total: (state.liveRooms || []).length, kinds: {}, locked: 0, open: 0 };
  const crowded = () => stats().total > (state.liveRooms || []).length;
  async function load(more = false) {
    const mine = (asked += 1); const had = more ? (page?.rooms || state.liveRooms || []) : [];
    page = { rooms: more ? had : page?.rooms || state.liveRooms || [], found: page?.found ?? stats().total, busy: true }; render();
    const res = await findRooms({ game: only, kind: privacy === 'all' ? '' : privacy, q: word, offset: had.length, limit: 20 }).catch(() => null);
    if (mine !== asked) return; // vừa đổi bộ lọc: bỏ câu trả lời cũ
    if (!res) { page = null; notify('Chưa tải được danh sách bàn, bạn thử lại nhé.'); return render(); }
    const seen = new Set(had.map((r) => r.publicId));
    page = { rooms: [...had, ...res.rooms.filter((r) => !seen.has(r.publicId))], found: res.found, busy: false }; render();
  }
  function seek() { if (!only && privacy === 'all' && !word) { page = null; asked += 1; return render(); } if (crowded() || word) load(); else { page = null; render(); } }
  document.addEventListener('input', (e) => { if (e.target.id !== 'room-search') return; word = e.target.value.trim(); clearTimeout(typing); typing = setTimeout(seek, 260); });

  function tables() {
    const { total, kinds: count, locked, open: free } = stats();
    const live = (state.liveRooms || []).filter((r) => r.status === 'waiting' || r.status === 'playing' || ['rejoin', 'active'].includes(r.viewerSeat));
    const playable = games.list().filter((g) => g.isPlayable);
    const kinds = Object.keys(count).length ? Object.keys(count) : [...new Set(live.map(gameOf))];
    if (only && !kinds.includes(only)) only = '';
    if (!locked && privacy === 'private') privacy = 'all';
    const plain = !only && privacy === 'all' && !word;
    const local = live.filter((r) => (!only || gameOf(r) === only) && (privacy === 'all' || (privacy === 'open' ? seatOf(r) === 'join' : privacy === 'private' ? r.isPrivate : !r.isPrivate)));
    const shown = page ? page.rooms : local; const left = page ? page.found - page.rooms.length : plain ? total - live.length : 0;
    const onlineTotal = Number(state.liveOnline?.total ?? state.liveOnline?.users ?? 0);
    const big = total > 8; const few = playable.slice(0, playable.length > 3 ? 2 : 3);
    return `
      <section class="ht ${total ? 'has-tables' : ''}" aria-label="Bàn đang mở">
        <header>
          <div class="ht-title-group">
            <h3 class="pg-carve">Bàn đang mở</h3>
            ${total ? pill(total, 'bàn') : ''}
          </div>
          <span class="ht-live-plate" data-live-online-pill title="Tổng số người đang sử dụng nền tảng thời gian thực"><i class="ht-gem" aria-hidden="true"></i><span data-live-online-label>${onlineTotal} đang online</span></span>
          ${total && free ? `<small class="ht-breakdown">${free} bàn còn chỗ</small>` : ''}
        </header>
        ${total ? '' : `<div class="ht-props">${props()}</div>`}
        <div class="ht-foot">
          ${joinRow()}
          ${big ? `<input id="room-search" class="pg-input ht-search" type="search" placeholder="Tìm theo tên chủ bàn" maxlength="24" value="${esc(word)}" autocomplete="off" aria-label="Tìm bàn theo tên chủ bàn" />` : ''}
          ${locked > 0 || kinds.length > 1 || big ? `
          <div class="ht-filters">
            ${tabs([['all', 'Tất cả'], ['open', 'Còn chỗ'], ...(locked ? [['private', 'Cần mã']] : [])], privacy, (id) => ({ 'data-hb': 'privacy', 'data-id': id }), { cls: 'is-privacy', label: 'Lọc theo chỗ ngồi' })}
            ${kinds.length > 1 ? tabs([['', 'Mọi trò'], ...kinds.map((id) => [id, `${games.nameOf(id)}${count[id] ? ` ${count[id]}` : ''}`])], only, (id) => ({ 'data-hb': 'only', 'data-id': id }), { label: 'Lọc theo trò' }) : ''}
          </div>` : ''}
          ${total ? (shown.length ? `<ul class="ht-list ${page?.busy ? 'is-busy' : ''}">${shown.map(table).join('')}${left > 0 ? `<li class="ht-more" data-key="more">${button(page?.busy ? 'Đang tải' : `Xem thêm ${left} bàn`, { kind: 'chip', on: { 'data-hb': 'more', disabled: Boolean(page?.busy) } })}</li>` : ''}</ul>` : `<p class="pg-hint ht-empty-filter">${page?.busy ? 'Đang tìm bàn' : 'Không có bàn nào khớp. Bạn thử bỏ bớt bộ lọc hoặc mở bàn mới.'}</p>`) : ''}
          <div class="ht-new">
            <p>${total ? '<b>Muốn bàn riêng?</b>' : '<b>Chưa có bàn nào đang mở</b>'}<span>${playable.length > 1 ? 'Chọn trò để mở bàn, rồi gửi mã phòng cho bạn bè.' : 'Mở một bàn rồi gửi mã phòng cho bạn bè.'}</span></p>
            <div>${openers(few, !total)}${playable.length > 3 ? button('Trò khác', { kind: 'chip', on: { 'data-hb': 'all-games' } }) : ''}</div>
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
        ${install.renderCard()}
        ${cabinet([hero.render(g)], { cls: 'hb-main' })}
        ${games.cupboard()}
        <div class="hb-cols">${cabinet([tables()])}${cabinet([missions.todayPanel(), around()])}</div>
        ${install.renderLine()}
      </div>`;
  }
  return { renderPage };
}
