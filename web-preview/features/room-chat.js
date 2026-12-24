/** Chat của một bàn: cột bên phòng chờ và khung nổi trong trận dùng chung một nội dung. Khung và cách gửi ở talk-hub.js. */
import { delegate, esc } from './page-kit.js?v=20270127a';
import { followTalk, renderTalkHead } from './talk.js?v=20270127a';

const QUICK = {
  wait: ['Nhổ neo thôi!', 'Chờ mình chút', 'Rủ thêm người đi'],
  play: ['Đừng bắn mình!', 'Nhắm Đô Đốc!', 'Tin mình đi', 'Trận hay quá!'],
};

export function createRoomChat({ state, render, send, talk, faceOf }) {
  const ui = { tab: 'room', open: false, seen: null };
  const list = () => state.room?.chatMessages || [];
  const channel = () => (ui.tab === 'room' ? `room:${state.room?.roomCode}` : ui.tab);
  talk.add('room', () => ({
    messages: list(),
    scope: 'game',
    send: (text) => { send(text); return true; },
    page: 40,
    history: state.token ? 'room' : null, // khách chưa đăng nhập chỉ xem được các tin gần nhất
    placeholder: 'Nhắn cho cả bàn',
    quick: QUICK[state.room?.game ? 'play' : 'wait'],
    hello: 'Chưa ai lên tiếng. Chào thủy thủ đoàn đi nào.',
  }));
  const visible = () => ui.tab === 'room' && (state.room?.game ? ui.open : state.lobbyChatOpen);

  /** Số tin của người khác tới sau tin cuối mình đã thấy. */
  function unread() {
    const all = list();
    if (visible()) ui.seen = all.at(-1)?.id || null;
    const at = all.findIndex((m) => m.id === ui.seen);
    return all.slice(at + 1).filter((m) => m.userId && !talk.isMine(m)).length;
  }
  const badge = () => { const n = unread(); return n ? `<em class="mt-badge">${n > 9 ? '9+' : n}</em>` : ''; };

  delegate('rc', {
    tab: (el) => { ui.tab = el.dataset.id; render(); talk.jump(channel(), 'table'); },
    toggle: () => { ui.open = !ui.open; render(); if (ui.open) talk.jump(channel(), 'table'); },
  });
  const tabs = () => `<div class="tk-tabs" role="group" aria-label="Kênh">${[['room', 'Trong bàn'], ['world', 'Thế giới']].map(([id, label]) => `<button type="button" data-rc="tab" data-id="${id}" aria-pressed="${ui.tab === id}">${esc(label)}</button>`).join('')}</div>`;

  /** Đầu khung: đang nói chuyện với những ai. */
  function head(closeAttr, invite) {
    const crew = [...(state.room?.players || [])].filter((p) => !p.isBot).sort((a, b) => (a.id === state.room.youId) - (b.id === state.room.youId));
    const others = crew.filter((p) => p.id !== state.room.youId);
    const names = others.slice(0, 2).map((p) => p.name).join(', ');
    const rest = others.length - 2;
    const inRoom = ui.tab === 'room';
    const away = crew.filter((p) => p.link !== 'here').length;
    return `<header>${renderTalkHead({
      faces: (inRoom ? crew.map((p) => ({ userId: p.userId || p.id, displayName: p.name, avatarId: p.avatarId, scope: 'game' })) : talk.people('world')).slice(0, 3).map((m) => ({ ...m, src: faceOf(m) })),
      title: !inRoom ? 'Thế giới' : !names ? 'Chat trong bàn' : rest > 0 ? `${names} và ${rest} người khác` : names,
      count: !inRoom ? ((state.liveOnline?.total || state.liveOnline?.users) ? `${state.liveOnline.total || state.liveOnline.users} người đang online` : '') : `${crew.length} người${away ? `, ${away} đang vắng` : ''}`,
      actions: `${invite && inRoom ? '<button type="button" class="tk-invite" data-open-invite-friends="1">Mời</button>' : ''}<button type="button" class="tk-x" ${closeAttr} aria-label="Đóng chat">×</button>`,
    })}${tabs()}</header>`;
  }

  return {
    badge,
    isOpen: () => ui.open,
    close: () => { ui.open = false; },
    leave: () => Object.assign(ui, { open: false, seen: null, tab: 'room' }),
    follow: () => followTalk(),
    /** Cột chat của phòng chờ. */
    renderWaiting: () => `<aside class="tk-ship tb-wr-chat ${state.lobbyChatOpen ? '' : 'is-shut'}" id="tb-wr-chat-panel" aria-label="Chat">${head('id="btn-min-chat"', true)}${talk.view(channel(), 'table')}</aside>`,
    /** Khung chat nổi trong trận. */
    renderTable: () => (ui.open ? `<section class="mt-side tk-ship is-chat" data-key="chat-panel" aria-label="Chat">${head('data-rc="toggle"', false)}${talk.view(channel(), 'table')}</section>` : ''),
  };
}
