/**
 * Tin nhắn riêng giữa bạn bè (DM), một loại kênh của talk-hub.js, nằm trong mục Chat của Bảng cá nhân.
 * Như một ứng dụng nhắn tin: đang gõ, đã xem, ghi âm, gọi thoại, và Góc hẹn hò cho hai người (server/src/social/pairs.js).
 * Dữ liệu đọc từ /api/dm/conversations, /api/dm/messages, gửi qua /api/dm/send, và đẩy trực tiếp qua WS `dm_received`.
 */
import { vipTag } from './vip-tag.js?v=20270131w';
import { avatar, button, delegate, empty, esc, icon } from './page-kit.js?v=20270131w';
import { createVoiceNotes } from './voice-note.js?v=20270131w';
import { followTalk, renderTalkHead, stamp } from './talk.js?v=20270131w';

const STATUS_LABEL = {
  in_lobby: 'Đang chờ ở bàn',
  in_game: 'Đang trong trận',
  online: 'Trực tuyến',
  offline: 'Ngoại tuyến',
};

const TONES = [['rose', 'Hoa hồng'], ['night', 'Trời sao'], ['candle', 'Ánh nến']];
const TYPING_MS = 4500;
const dayCount = (iso) => Math.floor((new Date().setHours(0, 0, 0, 0) - new Date(iso).setHours(0, 0, 0, 0)) / 86_400_000) + 1;

const QUICK_DM = ['Chào bạn!', 'Làm ván Loạn Biển không?', 'Chờ mình chút nhé!'];

export function createDm({
  state,
  api,
  render,
  notify,
  isGuest,
  openAuth,
  avatarSrc,
  talk,
  joinRoom,
  playWith,
  sfx,
  alertUser,
  onOpenChat,
  calls,
  onTab,
  voice,
  wsSend,
  pushCard = () => '',
  onSeen = () => {},
}) {
  const ui = {
    tab: 'world', // 'world' | 'dm' | 'group'
    peerId: null,
    loading: false,
    loadedOnce: false,
    pairs: new Map(), // peerId -> { state, mine, since, tone, vanish } hoặc null
    pairOpen: false, // đang mở phần tùy chỉnh Góc hẹn hò
    typing: new Map(), // peerId -> hết hiệu lực lúc nào
    peersCache: new Map(), // peerId -> { id, username, displayName, avatarId }
  };

  const dmState = () => {
    if (!state.dm) state.dm = { conversations: [], threads: {} };
    return state.dm;
  };
  const meId = () => state.account?.user?.id || '';
  const friendList = () => state.friends?.friends || [];
  const friendOf = (id) => friendList().find((f) => f.id === id) || null;

  function rememberPeer(info) {
    if (!info?.id) return;
    const prev = ui.peersCache.get(info.id) || {};
    ui.peersCache.set(info.id, {
      id: info.id,
      username: info.username || prev.username || '',
      displayName: info.displayName || prev.displayName || 'Người chơi',
      avatarId: info.avatarId || prev.avatarId || 'av_navy_01',
    });
  }

  function peerInfo(id) {
    const f = friendOf(id);
    if (f) return { id: f.id, username: f.username, displayName: f.displayName || f.username, avatarId: f.avatarId, presence: f.presence || { status: 'offline' } };
    const conv = dmState().conversations.find((c) => c.peerId === id);
    if (conv) return { id: conv.peerId, username: conv.username, displayName: conv.displayName || conv.username, avatarId: conv.avatarId, presence: { status: 'offline' } };
    const cached = ui.peersCache.get(id);
    return { id, username: cached?.username || '', displayName: cached?.displayName || 'Người chơi', avatarId: cached?.avatarId || 'av_navy_01', presence: { status: 'offline' } };
  }

  const unreadCount = () => dmState().conversations.reduce((sum, c) => sum + Number(c.unread || 0), 0);

  const callText = (m) => {
    if (m.secs) return `Cuộc gọi thoại, ${m.secs < 60 ? `${m.secs} giây` : `${Math.floor(m.secs / 60)} phút${m.secs % 60 ? ` ${m.secs % 60} giây` : ''}`}`;
    return m.fromUserId === meId() ? 'Bạn đã gọi, chưa có người bắt máy' : 'Cuộc gọi nhỡ';
  };
  const noteText = (m) => `${m.fromUserId === meId() ? 'Bạn' : peerInfo(m.fromUserId).displayName} ${m.text}`;
  const textOf = (m) => (m.kind === 'note' ? noteText(m) : m.kind === 'call' ? callText(m) : m.kind === 'voice' ? `Đoạn ghi âm ${m.secs} giây` : m.text);
  /** Tin riêng đổi về dạng chung của trạm trò chuyện. */
  const read = (peer) => (m) => {
    const mine = m.fromUserId === meId();
    if (m.kind === 'call') return { id: m.id, userId: null, text: callText(m), createdAt: m.createdAt }; // dòng báo giữa khung
    if (m.kind === 'note') return { id: m.id, userId: null, text: noteText(m), createdAt: m.createdAt };
    return { id: m.id, userId: m.fromUserId, displayName: mine ? state.account?.profile?.displayName || 'Bạn' : peer.displayName, avatarId: mine ? state.account?.profile?.avatarId : peer.avatarId, text: m.text, voice: m.kind === 'voice' ? m : null, createdAt: m.createdAt };
  };
  const notes = createVoiceNotes({
    token: () => state.token, openMic: voice.openMic, micError: voice.micError, notify, render,
    onSent: (peerId, message) => { appendToThread(peerId, message); upsertConversation(peerId, message); render(); jump(peerId); },
  });
  talk.add('dm', (peerId) => {
    const peer = peerInfo(peerId);
    const messages = dmState().threads[peerId] || [];
    return {
      messages,
      read: read(peer),
      send: (text) => send(peerId, text),
      page: 60,
      history: `dm:${peerId}`,
      placeholder: `Nhắn cho ${peer.displayName}`,
      quick: messages.length ? null : QUICK_DM,
      voice: notes.bubble,
      mic: notes.supported && friendOf(peerId) ? notes.button(peerId) : '',
      panel: notes.panel(peerId),
      hello: `Gửi lời chào tới ${peer.displayName} nhé.`,
      tail: `<li class="tk-live" data-key="live" data-dm-live="${esc(peerId)}">${liveLine(peerId)}</li>`,
    };
  });
  /** Dòng dưới tin cuối: người kia đang gõ, hoặc tin của mình đã được xem chưa. */
  function liveLine(peerId) {
    if ((ui.typing.get(peerId) || 0) > Date.now()) return `<span class="tk-typing" role="status" aria-label="${esc(peerInfo(peerId).displayName)} đang gõ"><i></i><i></i><i></i></span>`;
    const last = (dmState().threads[peerId] || []).filter((m) => m.kind !== 'call' && m.kind !== 'note').at(-1);
    return last?.fromUserId === meId() ? `<small>${last.read ? 'Đã xem' : 'Đã gửi'}</small>` : '';
  }
  /** Chỉ sửa đúng dòng này, không vẽ lại cả màn theo từng nhịp gõ. */
  const paintLive = (peerId) => { document.querySelectorAll(`[data-dm-live="${CSS.escape(peerId)}"]`).forEach((el) => { el.innerHTML = liveLine(peerId); }); followTalk(); };
  let typedAt = 0;
  document.addEventListener('input', (e) => {
    const channel = e.target.closest?.('.tk-form') && e.target.closest('.tk')?.dataset.ch;
    if (!channel?.startsWith('dm:') || !e.target.value || Date.now() - typedAt < 2500) return;
    typedAt = Date.now();
    wsSend?.({ type: 'dm_typing', to: channel.slice(3) });
  });
  /** Tin nhẹ từ máy chủ: đang gõ, đã xem, góc hẹn hò đổi. */
  function signal(msg) {
    if (msg.type === 'dm_typing') {
      ui.typing.set(msg.by, Date.now() + TYPING_MS);
      paintLive(msg.by);
      setTimeout(() => paintLive(msg.by), TYPING_MS + 60);
    } else if (msg.type === 'dm_seen') {
      for (const m of dmState().threads[msg.by] || []) if (m.toUserId === msg.by) m.read = true;
      paintLive(msg.by);
    } else if (msg.type === 'dm_pair') {
      const was = ui.pairs.get(msg.peerId)?.state;
      ui.pairs.set(msg.peerId, msg.pair);
      if (msg.pair?.state === 'on' && was !== 'on') { ui.pairOpen = false; sfx?.('notice', 'ui_tap'); }
      if (state.dockPanel === 'chat') render();
    }
  }
  const pairOf = (id) => ui.pairs.get(id) || null;
  async function setPair(act, more = {}) {
    const peerId = ui.peerId;
    const res = await api('/api/dm/pair', { method: 'POST', body: JSON.stringify({ peerId, act, ...more }) }).catch(() => ({}));
    if (res.error || res.ok === false) return notify(res.error || 'Chưa làm được, bạn thử lại nhé.');
    ui.pairs.set(peerId, res.pair);
    if (act !== 'set') ui.pairOpen = false;
    render();
    return undefined;
  }
  /** Phần dưới đầu khung: lời mời đang chờ, số ngày bên nhau, hoặc phần tùy chỉnh. */
  function renderPair(peer) {
    const p = pairOf(peer.id);
    if (p?.state === 'asked' && !p.mine) {
      return `<div class="dp is-ask"><span class="dp-heart" aria-hidden="true"></span><p><b>${esc(peer.displayName)} mời bạn vào Góc hẹn hò</b><small>Khung chat riêng của hai người. Thông báo không ghi nội dung tin.</small></p>${button('Đồng ý', { kind: 'main', on: { 'data-dm': 'pair', 'data-act': 'accept' } })}${button('Để sau', { on: { 'data-dm': 'pair', 'data-act': 'decline' } })}</div>`;
    }
    if (p?.state === 'on' && !ui.pairOpen) return `<button type="button" class="dp is-days" data-dm="pair-open"><span class="dp-heart" aria-hidden="true"></span><b>Ngày thứ ${dayCount(p.since)} bên nhau</b>${p.vanish ? '<small>Tin tự biến mất sau một ngày</small>' : ''}</button>`;
    if (!ui.pairOpen) return '';
    if (p?.state === 'on') {
      return `<div class="dp is-set"><div class="dp-row"><b>Khung cảnh</b><span class="dp-tones" role="radiogroup" aria-label="Khung cảnh">${TONES.map(([id, name]) => `<button type="button" role="radio" class="is-${id}" aria-checked="${p.tone === id}" data-dm="pair" data-act="set" data-tone="${id}"><i></i>${name}</button>`).join('')}</span></div>
        <label class="dp-row"><span><b>Tin tự biến mất</b><small>Tin gửi từ lúc bật sẽ mất sau một ngày, ở cả hai máy.</small></span><input type="checkbox" role="switch" class="pg-switch" data-dm="vanish" ${p.vanish ? 'checked' : ''} /></label>
        <div class="dp-row"><button type="button" class="dp-end" data-dm="pair" data-act="end">Đóng góc hẹn hò</button>${button('Xong', { kind: 'main', on: { 'data-dm': 'pair-open' } })}</div></div>`;
    }
    return `<div class="dp is-new"><span class="dp-heart" aria-hidden="true"></span><p><b>Góc hẹn hò với ${esc(peer.displayName)}</b><small>Khung chat đổi khung cảnh cho cả hai, đếm ngày bên nhau, thông báo không ghi nội dung tin. ${esc(peer.displayName)} phải đồng ý thì mới mở, ai cũng đóng được bất cứ lúc nào.</small></p>
      ${p ? button('Rút lời mời', { on: { 'data-dm': 'pair', 'data-act': 'end' } }) : button('Gửi lời mời', { kind: 'main', on: { 'data-dm': 'pair', 'data-act': 'ask' } })}${button('Để sau', { on: { 'data-dm': 'pair-open' } })}</div>`;
  }
  const jump = (peerId) => talk.jump(`dm:${peerId}`, 'desk');

  const isThreadOpen = (peerId) => state.dockPanel === 'chat' && ui.tab === 'dm' && ui.peerId === peerId;

  const ago = (iso) => {
    const ms = Date.now() - Date.parse(iso || '');
    if (!Number.isFinite(ms)) return '';
    const min = Math.floor(ms / 60_000);
    if (min < 1) return 'Vừa xong';
    if (min < 60) return `${min}p`;
    return stamp(iso);
  };

  function upsertConversation(peerId, message, { incUnread = false, meta = null } = {}) {
    if (meta) rememberPeer(meta);
    const list = dmState().conversations;
    const idx = list.findIndex((c) => c.peerId === peerId);
    const info = peerInfo(peerId);
    const next = idx >= 0
      ? {
          ...list[idx],
          username: meta?.username || info.username || list[idx].username,
          displayName: meta?.displayName || info.displayName || list[idx].displayName,
          avatarId: meta?.avatarId || info.avatarId || list[idx].avatarId,
          unread: incUnread ? Number(list[idx].unread || 0) + 1 : 0,
          lastMessage: message,
        }
      : {
          peerId,
          username: meta?.username || info.username || '',
          displayName: meta?.displayName || info.displayName || 'Người chơi',
          avatarId: meta?.avatarId || info.avatarId || 'av_navy_01',
          unread: incUnread ? 1 : 0,
          lastMessage: message,
        };
    if (idx >= 0) list.splice(idx, 1);
    list.unshift(next);
  }

  function appendToThread(peerId, message) {
    const threads = dmState().threads;
    const list = threads[peerId] || (threads[peerId] = []);
    if (!list.some((m) => m.id === message.id)) {
      list.push(message);
      if (list.length > 100) list.splice(0, list.length - 100);
    }
  }

  async function loadConversations() {
    if (isGuest()) {
      dmState().conversations = [];
      dmState().threads = {};
      return;
    }
    const res = await api('/api/dm/conversations').catch(() => ({}));
    if (Array.isArray(res.items)) {
      dmState().conversations = res.items;
      for (const c of res.items) ui.pairs.set(c.peerId, c.pair || null);
      for (const c of res.items) rememberPeer({ id: c.peerId, username: c.username, displayName: c.displayName, avatarId: c.avatarId });
      ui.loadedOnce = true;
    }
  }

  async function loadMessages(peerId, { silent = false } = {}) {
    if (!peerId || isGuest()) return;
    if (!silent) {
      ui.loading = true;
      render();
    }
    const res = await api(`/api/dm/messages?peerId=${encodeURIComponent(peerId)}&limit=60`).catch(() => ({}));
    ui.loading = false;
    if (Array.isArray(res.items)) {
      dmState().threads[peerId] = res.items;
      ui.pairs.set(peerId, res.pair || null);
      const conv = dmState().conversations.find((c) => c.peerId === peerId);
      if (conv) conv.unread = 0;
      onSeen(`dm:${peerId}`);
    }
    if (isThreadOpen(peerId)) {
      render();
      jump(peerId);
    }
  }

  async function open(peerId = null) {
    if (isGuest()) return openAuth();
    ui.tab = 'dm';
    if (peerId !== ui.peerId) ui.pairOpen = false;
    ui.peerId = peerId;
    onOpenChat?.();
    if (!ui.loadedOnce) await loadConversations();
    if (ui.peerId) await loadMessages(ui.peerId);
    else render();
  }

  async function send(targetId, text) {
    if (isGuest()) { openAuth(); return false; }
    const res = await api('/api/dm/send', {
      method: 'POST',
      body: JSON.stringify({ toUserId: targetId, text }),
    }).catch(() => ({}));
    if (res.error || res.ok === false) {
      notify(res.error || 'Chưa gửi được tin nhắn.');
      return false;
    }
    if (res.message) {
      appendToThread(targetId, res.message);
      upsertConversation(targetId, res.message, { incUnread: false });
      render();
      jump(targetId);
    }
    return true;
  }

  function receive(payload) {
    const message = payload?.message;
    if (!message || isGuest()) return;
    const my = meId();
    if (!my) return;
    const fromMe = message.fromUserId === my;
    const peerId = fromMe ? message.toUserId : message.fromUserId;
    const meta = fromMe ? payload.recipient : payload.sender;
    if (meta) rememberPeer(meta);

    if (!fromMe) ui.typing.delete(peerId);
    appendToThread(peerId, message);
    const openNow = isThreadOpen(peerId) || (message.kind === 'call' && message.secs > 0) || (message.kind === 'note' && message.read); // cuộc gọi đã nghe thì không tính là tin mới
    upsertConversation(peerId, message, { incUnread: !fromMe && !openNow, meta });

    if (!fromMe) {
      const senderName = meta?.displayName || peerInfo(peerId).displayName || 'Bạn bè';
      if (openNow) {
        // Đánh dấu đã đọc phía server
        api(`/api/dm/messages?peerId=${encodeURIComponent(peerId)}&limit=1`).catch(() => {});
      } else {
        sfx?.('dm', 'ui_tap');
        const secret = pairOf(peerId)?.state === 'on';
        const what = secret ? 'Bạn có tin nhắn mới' : message.kind === 'note' ? textOf(message) : `${senderName}: ${textOf(message)}`;
        notify(secret ? `${senderName} vừa nhắn cho bạn` : String(what).slice(0, 60));
        alertUser?.(senderName, secret ? what : String(textOf(message) || '').slice(0, 100), { tag: `dm:${peerId}`, channel: `dm:${peerId}` });
      }
    }
    if (state.dockPanel === 'chat' || !fromMe) render();
    if (openNow) jump(peerId);
  }

  function threadActions(peer) {
    const roomCode = state.room && !state.room.game ? state.room.roomCode : null;
    const inMyRoom = (state.room?.players || []).some((p) => p.userId === peer.id);
    const chip = (what, id, ico, label) => `<button type="button" class="pg-btn is-chip cl-start" data-dm="${what}" data-id="${esc(id)}" title="${label}">${icon(ico, 24)}<span>${label}</span></button>`;
    const pair = pairOf(peer.id);
    const acts = [friendOf(peer.id) ? calls.callButton(`dm:${peer.id}`) : '',
      friendOf(peer.id) ? `<button type="button" class="pg-btn is-chip cl-start dp-btn ${pair ? `is-${pair.state}` : ''}" data-dm="pair-open" aria-expanded="${ui.pairOpen}" title="Góc hẹn hò" aria-label="Góc hẹn hò"><i class="dp-heart"></i></button>` : ''];
    if (inMyRoom) {
      acts.push('<span class="dm-tag">Cùng bàn</span>');
    } else if (roomCode) {
      acts.push(chip('invite', peer.id, 'play', 'Mời vào bàn'));
    } else if (peer.presence?.status === 'in_lobby' && peer.presence?.roomCode && peer.presence.playerCount < peer.presence.maxPlayers) {
      acts.push(button('Vào bàn', { kind: 'main', on: { 'data-dm': 'join', 'data-id': peer.presence.roomCode } }));
    } else {
      acts.push(chip('play', peer.id, 'play', 'Rủ chơi'));
    }
    return acts.join('');
  }

  async function inviteToRoom(peerId) {
    const code = state.room && !state.room.game ? state.room.roomCode : null;
    if (!code) return notify('Bạn cần mở bàn trước khi mời.');
    const res = await api('/api/rooms/invite', {
      method: 'POST',
      body: JSON.stringify({ roomCode: code, targetUserId: peerId }),
    }).catch(() => ({}));
    if (res.error || res.ok === false) return notify(res.error || 'Chưa gửi được lời mời.');
    notify(res.online ? `Đã mời ${res.invitedName} vào bàn ${code}.` : `${res.invitedName} đang ngoại tuyến, lời mời đã gửi vào Hòm thư.`);
  }

  delegate('dm', {
    tab: (el) => {
      const next = el.dataset.id;
      if (next !== 'world' && isGuest()) return openAuth();
      ui.tab = next;
      onTab?.(next);
      if (next === 'dm' && !ui.loadedOnce) void loadConversations().then(() => render());
      render();
      if (next === 'world') talk.jump('world', 'desk');
      else if (next === 'dm' && ui.peerId) jump(ui.peerId);
    },
    pick: (el) => {
      const id = el.dataset.id;
      if (id !== ui.peerId) ui.pairOpen = false;
      ui.peerId = id;
      void loadMessages(id);
    },
    back: () => { ui.peerId = null; ui.pairOpen = false; render(); },
    'pair-open': () => { ui.pairOpen = !ui.pairOpen; render(); },
    pair: (el) => setPair(el.dataset.act, el.dataset.tone ? { tone: el.dataset.tone } : {}),
    vanish: (el) => setPair('set', { vanish: el.checked }),
    invite: (el) => inviteToRoom(el.dataset.id),
    join: (el) => { state.dockPanel = null; joinRoom(el.dataset.id); },
    play: (el) => { state.dockPanel = null; playWith?.(el.dataset.id); },
    login: () => { state.dockPanel = null; openAuth(); },
  });

  function convRow(c) {
    const info = peerInfo(c.peerId);
    const active = ui.peerId === c.peerId;
    const status = info.presence?.status || 'offline';
    const pair = pairOf(c.peerId);
    const preview = pair?.state === 'on' && c.lastMessage?.kind !== 'note' ? (c.unread ? 'Có tin nhắn mới' : 'Góc hẹn hò của hai bạn') : c.lastMessage
      ? `${c.lastMessage.fromUserId === meId() && !['call', 'note'].includes(c.lastMessage.kind) ? 'Bạn: ' : ''}${textOf(c.lastMessage)}`
      : 'Bắt đầu trò chuyện';
    return `
      <button type="button" class="dm-item ${active ? 'is-on' : ''} ${c.unread ? 'has-unread' : ''}" data-dm="pick" data-id="${esc(c.peerId)}">
        ${avatar(avatarSrc(info.avatarId), { size: 38, status, id: info.id })}
        <span class="dm-item-text">
          <b>${esc(info.displayName)}${vipTag(c.peerId, { small: true })}${pair?.state === 'on' ? '<i class="dp-heart" title="Góc hẹn hò"></i>' : ''}</b>
          <small>${esc(preview)}</small>
        </span>
        <span class="dm-item-meta">
          ${c.lastMessage?.createdAt ? `<time>${esc(ago(c.lastMessage.createdAt))}</time>` : ''}
          ${c.unread ? `<i>${c.unread > 99 ? '99+' : c.unread}</i>` : ''}
        </span>
      </button>`;
  }

  function friendStarterRow(f) {
    const status = f.presence?.status || 'offline';
    return `
      <button type="button" class="dm-item" data-dm="pick" data-id="${esc(f.id)}">
        ${avatar(avatarSrc(f.avatarId), { size: 36, status, id: f.id })}
        <span class="dm-item-text">
          <b>${esc(f.displayName || f.username)}</b>
          <small>${esc(STATUS_LABEL[status] || STATUS_LABEL.offline)}</small>
        </span>
        <span class="dm-start-lbl">Nhắn</span>
      </button>`;
  }

  /** `more`: thẻ của phần khác, dạng { id, icon, label, unread }. */
  function renderSubTabs(more = []) {
    const unread = unreadCount();
    const online = Number(state.liveOnline?.total || state.liveOnline?.users || 0);
    return `
      <div class="dm-tabs" role="tablist" aria-label="Kênh trò chuyện">
        <button type="button" role="tab" data-dm="tab" data-id="world" aria-selected="${ui.tab === 'world'}">
          ${icon('world_chat', 18)}
          <span>Thế giới</span>
          ${online > 0 ? `<em data-live-online>${online}</em>` : ''}
        </button>
        <button type="button" role="tab" data-dm="tab" data-id="dm" aria-selected="${ui.tab === 'dm'}">
          ${icon('chat', 18)}
          <span>Tin riêng</span>
          ${unread > 0 ? `<i class="dm-badge">${unread > 99 ? '99+' : unread}</i>` : ''}
        </button>
        ${more.map((t) => `<button type="button" role="tab" data-dm="tab" data-id="${t.id}" aria-selected="${ui.tab === t.id}">${icon(t.icon, 18)}<span>${esc(t.label)}</span>${t.unread ? `<i class="dm-badge">${t.unread > 99 ? '99+' : t.unread}</i>` : ''}</button>`).join('')}
      </div>`;
  }

  function renderDmBody() {
    if (isGuest()) {
      return empty({
        ico: 'chat',
        title: 'Nhắn tin riêng với bạn bè',
        text: 'Đăng nhập để trò chuyện riêng và rủ bạn bè vào bàn chơi ngay.',
        actions: button('Đăng nhập', { kind: 'main', on: { 'data-dm': 'login' } }),
      });
    }
    const convs = dmState().conversations;
    const convPeerIds = new Set(convs.map((c) => c.peerId));
    const starters = friendList()
      .filter((f) => !convPeerIds.has(f.id))
      .sort((a, b) => Number(b.presence?.status !== 'offline') - Number(a.presence?.status !== 'offline'));

    const listHtml = `
      <div class="dm-list-col">
        ${pushCard()}
        ${convs.length ? `<div class="dm-group-lbl">Gần đây</div>${convs.map(convRow).join('')}` : ''}
        ${starters.length ? `<div class="dm-group-lbl">Bạn bè</div>${starters.map(friendStarterRow).join('')}` : ''}
        ${!convs.length && !starters.length ? empty({ ico: 'friends', title: 'Chưa có cuộc trò chuyện', text: 'Kết bạn ở mục Bạn bè để nhắn tin riêng và rủ nhau chơi.' }) : ''}
      </div>`;

    let threadHtml = `<div class="dm-empty-thread">${empty({ ico: 'chat', title: 'Chọn một người bạn', text: 'Tin nhắn riêng được đồng bộ thời gian thực trên mọi thiết bị.' })}</div>`;
    if (ui.peerId) {
      const peer = peerInfo(ui.peerId);
      const statusText = STATUS_LABEL[peer.presence?.status || 'offline'] || 'Ngoại tuyến';
      threadHtml = `
        <div class="dm-thread-col has-strip ${pairOf(peer.id)?.state === 'on' ? `is-pair is-${pairOf(peer.id).tone}` : ''}">
          <div class="dm-thread-head">
            <button type="button" class="dm-back" data-dm="back" aria-label="Quay lại danh sách">‹</button>
            ${renderTalkHead({
              faces: [{ userId: peer.id, displayName: peer.displayName, avatarId: peer.avatarId, src: avatarSrc(peer.avatarId) }],
              title: peer.displayName,
              count: peer.presence?.status === 'in_lobby' && peer.presence?.roomCode
                ? `${statusText} ${peer.presence.roomCode}`
                : statusText,
              actions: `<div class="dm-head-acts">${threadActions(peer)}</div>`,
            })}
          </div>
          <div class="dm-under">${calls.strip(`dm:${ui.peerId}`)}${renderPair(peer)}</div>
          ${ui.loading && !dmState().threads[ui.peerId]?.length ? '<p class="pg-wait">Đang tải tin nhắn…</p>' : talk.view(`dm:${ui.peerId}`, 'desk')}
        </div>`;
    }

    return `<div class="dm-shell ${ui.peerId ? 'has-peer' : ''}">${listHtml}${threadHtml}</div>`;
  }

  return {
    open,
    receive,
    signal,
    toneOf: (id) => (pairOf(id)?.state === 'on' ? pairOf(id).tone : ''),
    faceIdOf: (id) => peerInfo(id).avatarId,
    /** Người nhắn gần đây, cho thanh lối tắt. */
    recent: (n) => dmState().conversations.slice(0, n).map((c) => ({ ...peerInfo(c.peerId), unread: Number(c.unread || 0) })),
    loadConversations,
    unreadCount,
    getTab: () => ui.tab,
    setTab: (tab) => { ui.tab = tab; },
    renderSubTabs,
    renderDmBody,
    refresh: () => {
      if (state.dockPanel === 'chat' && ui.tab === 'dm') {
        render();
        if (ui.peerId) followTalk();
      }
    },
  };
}
