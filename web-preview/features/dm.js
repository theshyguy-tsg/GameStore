/**
 * Tin nhắn riêng giữa bạn bè (DM), một loại kênh của talk-hub.js, nằm trong mục Chat của Bảng cá nhân.
 * Dữ liệu đọc từ /api/dm/conversations, /api/dm/messages, gửi qua /api/dm/send, và đẩy trực tiếp qua WS `dm_received`.
 */
import { avatar, button, delegate, empty, esc, icon } from './page-kit.js?v=20270127a';
import { followTalk, renderTalkHead, stamp } from './talk.js?v=20270127a';

const STATUS_LABEL = {
  in_lobby: 'Đang chờ ở bàn',
  in_game: 'Đang trong trận',
  online: 'Trực tuyến',
  offline: 'Ngoại tuyến',
};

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
}) {
  const ui = {
    tab: 'world', // 'world' | 'dm' | 'group'
    peerId: null,
    loading: false,
    loadedOnce: false,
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
  const textOf = (m) => (m.kind === 'call' ? callText(m) : m.text);
  /** Tin riêng đổi về dạng chung của trạm trò chuyện. */
  const read = (peer) => (m) => {
    const mine = m.fromUserId === meId();
    if (m.kind === 'call') return { id: m.id, userId: null, text: callText(m), createdAt: m.createdAt }; // dòng báo giữa khung
    return { id: m.id, userId: m.fromUserId, displayName: mine ? state.account?.profile?.displayName || 'Bạn' : peer.displayName, avatarId: mine ? state.account?.profile?.avatarId : peer.avatarId, text: m.text, createdAt: m.createdAt };
  };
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
      hello: `Gửi lời chào tới ${peer.displayName} nhé.`,
    };
  });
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
      const conv = dmState().conversations.find((c) => c.peerId === peerId);
      if (conv) conv.unread = 0;
    }
    if (isThreadOpen(peerId)) {
      render();
      jump(peerId);
    }
  }

  async function open(peerId = null) {
    if (isGuest()) return openAuth();
    ui.tab = 'dm';
    if (peerId) ui.peerId = peerId;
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

    appendToThread(peerId, message);
    const openNow = isThreadOpen(peerId) || (message.kind === 'call' && message.secs > 0); // cuộc gọi đã nghe thì không tính là tin mới
    upsertConversation(peerId, message, { incUnread: !fromMe && !openNow, meta });

    if (!fromMe) {
      const senderName = meta?.displayName || peerInfo(peerId).displayName || 'Bạn bè';
      if (openNow) {
        // Đánh dấu đã đọc phía server
        api(`/api/dm/messages?peerId=${encodeURIComponent(peerId)}&limit=1`).catch(() => {});
      } else {
        sfx?.('dm', 'ui_tap');
        notify(`${senderName}: ${String(textOf(message) || '').slice(0, 48)}`);
        alertUser?.(`Tin nhắn từ ${senderName}`, String(textOf(message) || '').slice(0, 100));
      }
    }
    if (state.dockPanel === 'chat' || !fromMe) render();
    if (openNow) jump(peerId);
  }

  function threadActions(peer) {
    const roomCode = state.room && !state.room.game ? state.room.roomCode : null;
    const inMyRoom = (state.room?.players || []).some((p) => p.userId === peer.id);
    const acts = [friendOf(peer.id) ? calls.callButton(`dm:${peer.id}`, state.presence?.[peer.id] || peer.presence?.status !== 'offline' ? '' : `${peer.displayName} đang ngoại tuyến`) : ''];
    if (inMyRoom) {
      acts.push('<span class="dm-tag">Cùng bàn</span>');
    } else if (roomCode) {
      acts.push(button('Mời vào bàn', { kind: 'chip', on: { 'data-dm': 'invite', 'data-id': peer.id } }));
    } else if (peer.presence?.status === 'in_lobby' && peer.presence?.roomCode && peer.presence.playerCount < peer.presence.maxPlayers) {
      acts.push(button('Vào bàn', { kind: 'main', on: { 'data-dm': 'join', 'data-id': peer.presence.roomCode } }));
    } else {
      acts.push(button('Rủ chơi', { kind: 'chip', on: { 'data-dm': 'play', 'data-id': peer.id } }));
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
      ui.peerId = id;
      void loadMessages(id);
    },
    back: () => { ui.peerId = null; render(); },
    invite: (el) => inviteToRoom(el.dataset.id),
    join: (el) => { state.dockPanel = null; joinRoom(el.dataset.id); },
    play: (el) => { state.dockPanel = null; playWith?.(el.dataset.id); },
    login: () => { state.dockPanel = null; openAuth(); },
  });

  function convRow(c) {
    const info = peerInfo(c.peerId);
    const active = ui.peerId === c.peerId;
    const status = info.presence?.status || 'offline';
    const preview = c.lastMessage
      ? `${c.lastMessage.fromUserId === meId() && c.lastMessage.kind !== 'call' ? 'Bạn: ' : ''}${textOf(c.lastMessage)}`
      : 'Bắt đầu trò chuyện';
    return `
      <button type="button" class="dm-item ${active ? 'is-on' : ''} ${c.unread ? 'has-unread' : ''}" data-dm="pick" data-id="${esc(c.peerId)}">
        ${avatar(avatarSrc(info.avatarId), { size: 38, status })}
        <span class="dm-item-text">
          <b>${esc(info.displayName)}</b>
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
        ${avatar(avatarSrc(f.avatarId), { size: 36, status })}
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
        ${convs.length ? `<div class="dm-group-lbl">Gần đây</div>${convs.map(convRow).join('')}` : ''}
        ${starters.length ? `<div class="dm-group-lbl">Bạn bè</div>${starters.map(friendStarterRow).join('')}` : ''}
        ${!convs.length && !starters.length ? empty({ ico: 'friends', title: 'Chưa có cuộc trò chuyện', text: 'Kết bạn ở mục Bạn bè để nhắn tin riêng và rủ nhau chơi.' }) : ''}
      </div>`;

    let threadHtml = `<div class="dm-empty-thread">${empty({ ico: 'chat', title: 'Chọn một người bạn', text: 'Tin nhắn riêng được đồng bộ thời gian thực trên mọi thiết bị.' })}</div>`;
    if (ui.peerId) {
      const peer = peerInfo(ui.peerId);
      const statusText = STATUS_LABEL[peer.presence?.status || 'offline'] || 'Ngoại tuyến';
      threadHtml = `
        <div class="dm-thread-col has-strip">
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
          <div>${calls.strip(`dm:${ui.peerId}`)}</div>
          ${ui.loading && !dmState().threads[ui.peerId]?.length ? '<p class="pg-wait">Đang tải tin nhắn…</p>' : talk.view(`dm:${ui.peerId}`, 'desk')}
        </div>`;
    }

    return `<div class="dm-shell ${ui.peerId ? 'has-peer' : ''}">${listHtml}${threadHtml}</div>`;
  }

  return {
    open,
    receive,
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
