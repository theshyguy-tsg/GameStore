/**
 * Bạn bè, lời mời kết bạn và lời mời vào bàn.
 *
 * Dữ liệu là `state.friends` ({ friends, incoming, outgoing }), do máy chủ đẩy qua WebSocket mỗi khi đổi
 * (tin `sync`), nên thao tác xong không phải tải lại. Trang Bạn bè, mục Bạn bè của Bảng cá nhân và hộp mời trong
 * phòng chờ đều dựng từ cùng một hàng (`personRow`).
 */
import { vipTag } from './vip-tag.js?v=20270131w';
import { avatar, button, cabinet, empty, esc as escape, icon, page, panel, row, sheet } from './page-kit.js?v=20270131w';

const STATUS = {
  in_lobby: { rank: 0, label: 'Đang chờ ở bàn' },
  in_game: { rank: 1, label: 'Đang trong trận' },
  online: { rank: 2, label: 'Trực tuyến' },
  offline: { rank: 3, label: 'Ngoại tuyến' },
};
const INVITE_TTL_MS = 60_000;

export function createFriends({ state, api, esc, notify, render, joinRoom, avatarSrc, isGuest, openAuth, sfx, alertUser, onMessage = null, onPlayWith = null }) {
  const ui = { query: '', results: null, openId: null, confirm: null, invited: new Map(), seq: 0 };
  const isConfirm = (act, id) => ui.confirm?.act === act && ui.confirm?.id === id;
  const askConfirm = (act, id) => { ui.confirm = { act, id }; render(); };
  const clearConfirm = () => { ui.confirm = null; render(); };
  const data = () => state.friends || { friends: [], incoming: [], outgoing: [], recent: [], blocked: [] };
  const roomCode = () => (state.room && !state.room.game ? state.room.roomCode : null);
  const nameOf = (u) => u?.displayName || u?.username || 'Người chơi';

  const sorted = (filter = '') => {
    const q = filter.trim().toLowerCase();
    return [...(data().friends || [])]
      .filter((f) => !q || nameOf(f).toLowerCase().includes(q) || String(f.username).toLowerCase().includes(q))
      .sort((a, b) => (STATUS[a.presence?.status]?.rank ?? 3) - (STATUS[b.presence?.status]?.rank ?? 3) || nameOf(a).localeCompare(nameOf(b), 'vi'));
  };

  /** Dòng trạng thái: đang ở bàn nào, còn chỗ không. */
  function statusText(f) {
    const p = f.presence || { status: 'offline' };
    const base = (STATUS[p.status] || STATUS.offline).label;
    return p.status === 'in_lobby' && p.roomCode ? `${base} ${p.roomCode} (${p.playerCount}/${p.maxPlayers})` : base;
  }
  /** Đang mở loa nghe trong bàn. */
  function ears(f) {
    return f.presence?.voice ? `<i class="fr-ears" title="Đang ở kênh thoại" aria-label="Đang ở kênh thoại">${icon('hp_on', 18)}</i>` : '';
  }

  const btn = (act, id, label, kind = '') => button(label, { kind: { 'is-main': 'main', 'is-danger': 'danger', 'is-quiet': 'quiet' }[kind] ?? 'chip', on: { 'data-fr': act, 'data-id': id } });

  /** Nút chỉ có hình, cho việc phụ trong hàng bạn bè. */
  const iconBtn = (act, id, name, label, more = {}) => `<button type="button" class="fr-ico" data-fr="${act}" data-id="${escape(id)}" aria-label="${escape(label)}" title="${escape(label)}" ${more['aria-expanded'] ? `aria-expanded="${more['aria-expanded']}"` : ''}>${name === 'more' ? '<i aria-hidden="true"></i>' : icon(name, 24)}</button>`;
  /** Hàng một người bạn: bấm vào ảnh hay tên là nhắn tin, bên phải nhiều nhất một nút chữ, việc ít dùng nằm trong nút ba chấm. */
  const buddyRow = (f, { main = '', side = '', menu = '' }) => `
    <div class="fr-row is-${(f.presence?.status || 'offline')} ${menu ? 'is-open' : ''}">
      <button type="button" class="fr-who" ${onMessage ? `data-fr="dm" data-id="${escape(f.id)}"` : 'disabled'} aria-label="Nhắn cho ${escape(nameOf(f))}">${avatar(avatarSrc(f.avatarId), { id: f.id, status: f.presence?.status || 'offline', size: 46 })}<span><b>${escape(nameOf(f))}${vipTag(f.id, { small: true })}${ears(f)}</b><small>${escape(statusText(f))}</small></span></button>
      <span class="fr-acts">${main}${side}</span>
      ${menu ? `<div class="fr-menu">${menu}</div>` : ''}
    </div>`;

  const personRow = (u, { sub, status = null, actions = '' }) => row({ lead: avatar(avatarSrc(u.avatarId), { id: u.id, status }), title: nameOf(u), sub, actions });

  const more = (u) => iconBtn('more', u.id, 'more', `Tùy chọn với ${nameOf(u)}`, { 'aria-expanded': String(ui.openId === u.id) });

  function friendRow(f, { manage = false } = {}) {
    const p = f.presence || { status: 'offline' };
    const code = roomCode();
    const inMyRoom = (state.room?.players || []).some((x) => x.userId === f.id);
    const acts = [];
    if (inMyRoom) acts.push('<span class="pg-note">Cùng bàn</span>');
    else {
      const canJoin = p.status === 'in_lobby' && p.roomCode && p.playerCount < p.maxPlayers && !code;
      if (canJoin) acts.push(btn('join', p.roomCode, 'Vào bàn', 'is-main'));
      if (code) {
        const sentAt = ui.invited.get(`${code}:${f.id}`);
        acts.push(sentAt && Date.now() - sentAt < 15_000 ? '<span class="pg-note">Đã mời</span>' : btn('invite', f.id, 'Mời', p.status === 'offline' ? '' : 'is-main'));
      }
    }
    const side = `${onMessage ? iconBtn('dm', f.id, 'chat', `Nhắn cho ${nameOf(f)}`) : ''}${manage ? more(f) : ''}`;
    if (manage && ui.openId === f.id) {
      const extra = onPlayWith && !inMyRoom && !code ? btn('play-with', f.id, 'Rủ chơi') : '';
      const rmBtn = isConfirm('remove', f.id)
        ? btn('remove-yes', f.id, 'Chắc chắn xóa?', 'is-danger') + btn('confirm-no', f.id, 'Hủy')
        : btn('remove', f.id, 'Xóa bạn');
      const blkBtn = isConfirm('block', f.id)
        ? btn('block-yes', f.id, 'Xác nhận chặn', 'is-danger') + btn('confirm-no', f.id, 'Hủy')
        : btn('block', f.id, 'Chặn', 'is-danger');
      return buddyRow(f, { main: acts.join(''), side, menu: extra + rmBtn + blkBtn });
    }
    return buddyRow(f, { main: acts.join(''), side });
  }

  const levelOf = (u) => (u.top ? `, ${state.games.find((g) => g.id === u.top.gameId)?.name || 'trò chơi'} cấp ${u.top.level}` : '');
  const incomingRow = (req) => personRow(req.from, {
    sub: `@${req.from.username}${levelOf(req.from)}`,
    actions: btn('accept', req.id, 'Đồng ý', 'is-main') + btn('decline', req.id, 'Từ chối'),
  });
  const outgoingRow = (req) => personRow(req.to, {
    sub: `@${req.to.username}, chờ trả lời`,
    actions: isConfirm('withdraw', req.to.id)
      ? btn('withdraw-yes', req.to.id, 'Chắc chắn thu hồi?', 'is-danger') + btn('confirm-no', req.to.id, 'Giữ lại')
      : btn('withdraw', req.to.id, 'Thu hồi'),
  });

  const ago = (at) => {
    const min = Math.floor((Date.now() - Date.parse(at)) / 60_000);
    return min < 60 ? `${Math.max(1, min)} phút trước` : min < 1440 ? `${Math.floor(min / 60)} giờ trước` : `${Math.floor(min / 1440)} ngày trước`;
  };
  const recentRow = (u) => personRow(u, {
    sub: `Cùng bàn ${ago(u.playedAt)}`,
    actions: (ui.openId === u.id
      ? (isConfirm('block', u.id) ? btn('block-yes', u.id, 'Xác nhận chặn', 'is-danger') + btn('confirm-no', u.id, 'Hủy') : btn('block', u.id, 'Chặn', 'is-danger'))
      : btn('request', u.username, 'Kết bạn', 'is-main')) + more(u),
  });
  const blockedRow = (u) => personRow(u, { sub: `@${u.username}`, actions: btn('unblock', u.id, 'Bỏ chặn') });

  function resultRow(u) {
    const action = {
      friend: '<span class="pg-note">Đã là bạn</span>',
      pending_out: '<span class="pg-note">Đã gửi</span>',
      pending_in: '<span class="pg-note">Đang mời bạn</span>',
    }[u.relation] || btn('request', u.username, 'Kết bạn', 'is-main');
    return personRow(u, { sub: `@${u.username}${levelOf(u)}`, actions: action });
  }

  const group = (title, count, rows) => (rows ? panel({ title, count, unit: 'người', body: `<div class="pg-list">${rows}</div>` }) : '');

  function searchBox(id) {
    const list = ui.results;
    return `
      <form class="fr-search" data-fr-search>
        <input id="${id}" class="pg-input" type="search" placeholder="Tên hoặc @username" value="${esc(ui.query)}" maxlength="40" autocomplete="off" aria-label="Tìm người chơi" />
      </form>
      ${list ? `<div class="fr-results">${list.length ? list.map(resultRow).join('') : `<p class="pg-hint">Không có ai khớp với “${esc(ui.query)}”.</p>`}</div>` : ''}`;
  }

  const loginGate = () => empty({ ico: 'friends', title: 'Rủ bạn cùng chơi', text: 'Đăng nhập để kết bạn, xem bạn đang ở bàn nào và mời nhau vào trận.', actions: btn('login', '', 'Đăng nhập', 'is-main') });
  const noFriends = () => empty({ ico: 'friends', title: 'Chưa có bạn bè', text: 'Tìm theo tên hoặc @username rồi gửi lời mời.' });

  const isOn = (f) => f.presence?.status && f.presence.status !== 'offline';
  /** Người đang có mặt đứng trước, người vắng gom riêng. */
  function friendTiers(opts) {
    const friends = sorted();
    if (!friends.length) return [panel({ body: noFriends() })];
    const on = friends.filter(isOn);
    const off = friends.filter((f) => !isOn(f));
    return [group('Đang có mặt', on.length, on.map((f) => friendRow(f, opts)).join('')), group('Ngoại tuyến', off.length, off.map((f) => friendRow(f, opts)).join(''))];
  }
  const requests = () => {
    const { incoming = [] } = data();
    return group('Lời mời kết bạn', incoming.length, incoming.map(incomingRow).join(''));
  };

  function renderPage() {
    const { friends = [], outgoing = [], recent = [], blocked = [] } = data();
    const head = { name: 'Bạn bè', art: 'friends' };
    if (isGuest()) return page({ ...head, lead: 'Bạn bè, lời mời và ai đang ở bàn nào.', body: cabinet([panel({ body: loginGate() })]) });
    const me = state.account.user.username;
    return page({
      ...head,
      lead: friends.length ? `<b>${friends.filter(isOn).length}</b> trong ${friends.length} người bạn đang có mặt.` : 'Tìm bạn, rồi mời nhau vào cùng một bàn.',
      body: `
        <div class="pg-cols is-wide-left fr-cols">
          ${cabinet([requests(), ...friendTiers({ manage: true })])}
          ${cabinet([
            panel({ title: 'Thêm bạn', body: `${searchBox('fr-page-search')}
              <button type="button" class="fr-me" data-fr="copy-me" data-id="${escape(me)}"><span><small>Tên để bạn bè tìm bạn</small><b>@${escape(me)}</b></span>${icon('link', 22)}<em class="pg-chip">Sao chép</em></button>` }),
            group('Vừa chơi cùng', recent.length, recent.map(recentRow).join('')),
            group('Đã gửi, chờ trả lời', outgoing.length, outgoing.map(outgoingRow).join('')),
            group('Đã chặn', blocked.length, blocked.map(blockedRow).join('')),
          ], { cls: 'fr-side' })}
        </div>`,
    });
  }

  /** Mục Bạn bè của Bảng cá nhân (features/desk.js). */
  const renderBody = () => (isGuest() ? loginGate() : `
    ${searchBox('fr-desk-search')}${requests()}${friendTiers({ manage: true }).join('')}
    <button type="button" class="pg-btn is-chip dk-more" data-nav="friends">Mở trang Bạn bè</button>`);

  /** Hộp mời trong phòng chờ. */
  function renderInviteModal() {
    if (!state.inviteFriendsModalOpen) return '';
    const code = state.room?.roomCode;
    return sheet({
      title: 'Mời vào bàn',
      close: { 'data-fr': 'close-modal' },
      body: `
        ${code ? `<button type="button" class="fr-code" data-fr="copy" data-id="${esc(code)}"><small>Mã phòng</small><b>${esc(code)}</b><span>Sao chép</span></button>` : ''}
        ${isGuest() ? loginGate() : `${searchBox('fr-modal-search')}${requests()}${friendTiers().join('')}`}`,
    });
  }

  /** Thư mời vào bàn đang chờ trả lời. */
  function renderInviteCard() {
    const inv = state.incomingRoomInvite;
    if (!inv) return '';
    return `
      <div class="fr-invite" role="alertdialog" aria-label="Lời mời vào bàn">
        <img src="${esc(avatarSrc(inv.fromAvatarId))}" alt="" />
        <span><b>${esc(inv.fromName)} mời bạn vào bàn</b><small>Mã ${esc(inv.roomCode)}, ${inv.playerCount}/${inv.maxPlayers} người</small></span>
        <button type="button" class="pg-btn is-main" data-fr="invite-accept">Vào bàn</button>
        <button type="button" class="pg-btn" data-fr="invite-dismiss">Để sau</button>
      </div>`;
  }

  let inviteTimer = null;
  function receiveInvite(msg) {
    state.incomingRoomInvite = msg;
    sfx?.('invite', 'poke_rum');
    alertUser?.(`${msg.fromName} mời bạn vào bàn`, `Mã ${msg.roomCode}, đang có ${msg.playerCount}/${msg.maxPlayers} người.`);
    clearTimeout(inviteTimer);
    inviteTimer = setTimeout(() => { state.incomingRoomInvite = null; render(); }, INVITE_TTL_MS);
    render();
  }

  const post = (path, body) => api(path, { method: 'POST', body: JSON.stringify(body) });
  /** Gọi máy chủ; danh sách mới tự về qua `sync`. */
  async function act(path, body, okText) {
    const res = await post(path, body);
    if (res.error || res.ok === false) { notify(res.error || 'Chưa làm được, thử lại nhé.'); return null; }
    if (okText) notify(okText);
    return res;
  }

  async function search(value) {
    ui.query = value;
    const q = value.trim().replace(/^@/, '');
    const seq = ++ui.seq;
    if (q.length < 2) { ui.results = null; return render(); }
    await new Promise((r) => setTimeout(r, 220));
    if (seq !== ui.seq) return;
    const res = await api(`/api/friends/search?q=${encodeURIComponent(q)}`);
    if (seq !== ui.seq || !res.ok) return;
    ui.results = res.users || [];
    render();
  }

  const actions = {
    login: () => { state.inviteFriendsModalOpen = false; state.dockPanel = null; openAuth(); },
    accept: (id) => act('/api/friends/respond', { requestId: id, accept: true }, 'Hai bạn đã là bạn bè.'),
    decline: (id) => act('/api/friends/respond', { requestId: id, accept: false }),
    withdraw: (id) => askConfirm('withdraw', id),
    'withdraw-yes': (id) => { ui.confirm = null; return act('/api/friends/remove', { userId: id }, 'Đã thu hồi lời mời.'); },
    more: (id) => { ui.confirm = null; ui.openId = ui.openId === id ? null : id; render(); },
    'confirm-no': () => clearConfirm(),
    remove: (id) => askConfirm('remove', id),
    'remove-yes': (id) => { ui.confirm = null; ui.openId = null; return act('/api/friends/remove', { userId: id }, 'Đã xóa khỏi danh sách bạn.'); },
    block: (id) => askConfirm('block', id),
    'block-yes': (id) => { ui.confirm = null; ui.openId = null; return act('/api/users/block', { targetUserId: id }, 'Đã chặn. Hai bạn không mời hay nghe thấy nhau nữa.'); },
    unblock: (id) => act('/api/users/unblock', { targetUserId: id }, 'Đã bỏ chặn.'),
    request: async (username) => {
      const res = await act('/api/friends/request', { username });
      if (!res) return;
      notify(res.accepted ? 'Hai bạn đã là bạn bè.' : `Đã gửi lời mời tới @${username}.`);
      ui.results = ui.results?.map((u) => (u.username === username ? { ...u, relation: res.accepted ? 'friend' : 'pending_out' } : u));
      render();
    },
    invite: async (id) => {
      const code = roomCode();
      if (!code) return notify('Bạn cần mở bàn trước khi mời.');
      const res = await act('/api/rooms/invite', { roomCode: code, targetUserId: id });
      if (!res) return;
      ui.invited.set(`${code}:${id}`, Date.now());
      setTimeout(render, 15_100);
      notify(res.online ? `Đã mời ${res.invitedName}.` : `${res.invitedName} đang ngoại tuyến, lời mời nằm trong hòm thư.`);
      render();
    },
    join: (code) => { state.dockPanel = null; joinRoom(code); },
    dm: (id) => onMessage?.(id),
    'play-with': (id) => { ui.openId = null; state.dockPanel = null; onPlayWith?.(id); },
    'copy-me': (name) => { navigator.clipboard?.writeText(`@${name}`); notify(`Đã sao chép @${name}.`); },
    copy: (code) => { navigator.clipboard?.writeText(code); notify(`Đã sao chép mã ${code}.`); },
    'close-modal': () => { state.inviteFriendsModalOpen = false; render(); },
    'invite-accept': () => { const code = state.incomingRoomInvite?.roomCode; state.incomingRoomInvite = null; if (code) joinRoom(code); render(); },
    'invite-dismiss': () => { state.incomingRoomInvite = null; render(); },
  };

  // Gắn một lần ở document: giao diện vẽ lại bao nhiêu lần cũng không phải gắn lại.
  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-fr]');
    if (el) return void actions[el.dataset.fr]?.(el.dataset.id);
  });
  document.addEventListener('input', (e) => { if (e.target.closest('[data-fr-search]')) search(e.target.value); });
  document.addEventListener('submit', (e) => { if (e.target.matches('[data-fr-search]')) e.preventDefault(); });

  /** Báo ra ngoài trình duyệt khi có lời mời kết bạn mới mà người chơi đang ở trang khác. */
  function noticeRequests(next) {
    const known = new Set((data().incoming || []).map((r) => r.id));
    for (const r of next?.incoming || []) if (!known.has(r.id)) alertUser?.('Lời mời kết bạn', `${nameOf(r.from)} muốn kết bạn với bạn.`);
  }

  return {
    noticeRequests,
    renderPage, renderBody, newCount: () => data().incoming?.length || 0, onlineCount: () => (data().friends || []).filter(isOn).length, renderInviteModal, renderInviteCard, receiveInvite,
    request: actions.request,
    openInvite: () => { state.inviteFriendsModalOpen = true; render(); },
    join: actions.join,
    /** Quan hệ của mình với một người: friend, incoming, outgoing, blocked hoặc none. Đọc từ dữ liệu sống nên bấm xong là đổi ngay. */
    relationOf: (userId) => {
      const d = data();
      if ((d.blocked || []).some((u) => u.id === userId)) return 'blocked';
      if ((d.friends || []).some((u) => u.id === userId)) return 'friend';
      if ((d.incoming || []).some((q) => q.from.id === userId)) return 'incoming';
      return (d.outgoing || []).some((q) => q.to.id === userId) ? 'outgoing' : 'none';
    },
    requestFrom: (userId) => (data().incoming || []).find((q) => q.from.id === userId)?.id,
    placeOf: (userId) => (data().friends || []).find((f) => f.id === userId)?.presence,
    isFriend: (userId) => (data().friends || []).some((f) => f.id === userId),
  };
}
