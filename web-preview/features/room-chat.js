/**
 * Chat của một bàn: cột bên phòng chờ và khung nổi trong trận dùng chung một nội dung. Khung và cách gửi ở talk-hub.js.
 * Hai kênh Trong bàn và Thế giới luôn được dựng sẵn, chồng lên nhau. Đổi kênh chỉ là cho danh sách này mờ đi và danh sách kia hiện ra,
 * còn đầu khung, ô gõ và nền đứng yên, nên không có gì phải dựng lại hay nhảy chỗ. Kiểu dáng: .rc-pages trong themes/talk.css.
 */
import { delegate, esc } from './page-kit.js?v=20270131w';
import { followTalk, renderTalkHead } from './talk.js?v=20270131w';

const QUICK = {
  loan_bien: { wait: ['Nhổ neo thôi!', 'Chờ mình chút', 'Rủ thêm người đi'], play: ['Đừng bắn mình!', 'Nhắm Đô Đốc!', 'Tin mình đi', 'Trận hay quá!'] },
  ban_tau: { wait: ['Nhổ neo thôi!', 'Chờ mình chút', 'Chơi bản cổ điển nhé'], play: ['Bắn hay đấy!', 'Suýt thì chìm', 'Trượt rồi!', 'Trận nữa nhé?'] },
  tac_ke: { wait: ['Chia bài thôi!', 'Chờ mình chút', 'Chơi bản Bão đi'], play: ['Đổi màu đi mà!', 'Đừng cộng bốn!', 'Quên hô kìa!', 'Ván nữa nhé?'] },
  co_caro: { wait: ['Vào ván thôi!', 'Chờ mình chút', 'Chơi luật nào?'], play: ['Nước hay đấy!', 'Để mình nghĩ đã', 'Suýt thì thua', 'Ván nữa nhé?'] },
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
    quick: (QUICK[state.room?.gameId] || QUICK.loan_bien)[state.room?.game ? 'play' : 'wait'],
    hello: 'Chưa ai lên tiếng. Gửi lời chào cả bàn đi nào.',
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
    tab: (el) => { if (ui.tab === el.dataset.id) return; ui.tab = el.dataset.id; render(); talk.jump(channel(), 'table'); },
    toggle: () => { ui.open = !ui.open; render(); if (ui.open) talk.jump(channel(), 'table'); },
  });
  const tabs = () => `<div class="tk-tabs" role="group" aria-label="Kênh">${[['room', 'Trong bàn'], ['world', 'Thế giới']].map(([id, label]) => `<button type="button" data-rc="tab" data-id="${id}" aria-pressed="${ui.tab === id}">${esc(label)}</button>`).join('')}<i class="tk-line" aria-hidden="true"></i></div>`;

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
      count: !inRoom ? ((state.liveOnline?.total || state.liveOnline?.users) ? `${state.liveOnline.total || state.liveOnline.users} người đang online` : 'Mọi người trong Tụ Bàn') : `${crew.length} người${away ? `, ${away} đang vắng` : ''}`,
      key: ui.tab,
      blank: '/assets/platform/icons/globe.png',
      actions: `${invite ? `<button type="button" class="tk-invite ${inRoom ? '' : 'is-off'}" data-open-invite-friends="1" ${inRoom ? '' : 'tabindex="-1" aria-hidden="true"'}>Mời</button>` : ''}<button type="button" class="tk-x" ${closeAttr} aria-label="Đóng chat">×</button>`,
    })}${tabs()}</header>`;
  }

  const page = (id, name) => `<div class="rc-page" data-key="rc-${id}" ${ui.tab === id ? '' : 'inert'}>${talk.view(name, 'table')}</div>`;
  const pages = () => `<div class="rc-pages" data-at="${ui.tab}">${page('room', `room:${state.room?.roomCode}`)}${page('world', 'world')}</div>`;
  /** Vạch vàng dưới tab trượt tới tab đang mở. */
  function slideLine() {
    for (const box of document.querySelectorAll('.tk-ship .tk-tabs')) {
      const on = box.querySelector("[aria-pressed='true']");
      if (on?.offsetWidth) { box.style.setProperty('--line-x', `${on.offsetLeft}px`); box.style.setProperty('--line-w', on.offsetWidth); }
    }
  }

  return {
    badge,
    isOpen: () => ui.open,
    close: () => { ui.open = false; },
    leave: () => Object.assign(ui, { open: false, seen: null, tab: 'room' }),
    follow: () => { followTalk(); slideLine(); },
    /** Cột chat của phòng chờ. */
    renderWaiting: () => `<aside class="tk-ship tb-wr-chat ${state.lobbyChatOpen ? '' : 'is-shut'}" id="tb-wr-chat-panel" aria-label="Chat">${head('id="btn-min-chat"', true)}${pages()}</aside>`,
    /** Khung chat nổi trong trận. */
    renderTable: () => (ui.open ? `<section class="mt-side tk-ship is-chat" data-key="chat-panel" aria-label="Chat">${head('data-rc="toggle"', false)}${pages()}</section>` : ''),
  };
}
