/** Chat của một bàn: cột bên phòng chờ và khung nổi trong trận dùng chung một nội dung. */
import { delegate, esc } from './page-kit.js?v=20270119m';
import { followTalk, renderTalk, renderTalkHead, toEnd } from './talk.js?v=20270119m';

const QUICK = {
  wait: ['Nhổ neo thôi!', 'Chờ mình chút', 'Rủ thêm người đi'],
  play: ['Đừng bắn mình!', 'Nhắm Đô Đốc!', 'Tin mình đi', 'Trận hay quá!'],
};

export function createRoomChat({ state, render, send, world, faceOf, icon }) {
  const ui = { tab: 'room', open: false, seen: null };
  const list = () => state.room?.chatMessages || [];
  const meId = () => state.account?.user?.id;
  const visible = () => ui.tab === 'room' && (state.room?.game ? ui.open : state.lobbyChatOpen);

  /** Số tin của người khác tới sau tin cuối mình đã thấy. */
  function unread() {
    const all = list();
    if (visible()) ui.seen = all.at(-1)?.id || null;
    const at = all.findIndex((m) => m.id === ui.seen);
    return all.slice(at + 1).filter((m) => m.userId !== meId() && m.displayName !== 'Hệ thống').length;
  }
  const badge = () => { const n = unread(); return n ? `<em class="mt-badge">${n > 9 ? '9+' : n}</em>` : ''; };

  const say = (text) => { toEnd(ui.tab); return ui.tab === 'room' ? (send(text), true) : world.send(text); };
  delegate('rc', {
    tab: (el) => { ui.tab = el.dataset.id; toEnd(ui.tab); render(); },
    toggle: () => { ui.open = !ui.open; toEnd('room'); render(); },
    quick: (el) => say(el.dataset.text),
    send: async (el) => {
      const input = el.querySelector('input');
      const { id, value } = input;
      if (!value.trim()) return;
      if (await say(value.trim())) { const now = document.getElementById(id); if (now) now.value = ''; }
    },
  });

  const talk = () => renderTalk({
    id: ui.tab,
    messages: ui.tab === 'room' ? list() : state.worldChat || [],
    meId: meId(),
    face: faceOf,
    icon: icon('smile'),
    form: { 'data-rc': 'send' },
    placeholder: ui.tab === 'room' ? 'Nhắn cho cả bàn' : 'Nhắn cho thế giới',
    quick: ui.tab === 'room' ? { on: { 'data-rc': 'quick' }, list: QUICK[state.room?.game ? 'play' : 'wait'] } : null,
    hello: ui.tab === 'room' ? 'Chưa ai lên tiếng. Chào thủy thủ đoàn đi nào.' : 'Kênh chung đang yên ắng.',
  });
  const tabs = () => `<div class="tk-tabs" role="group" aria-label="Kênh">${[['room', 'Trong bàn'], ['world', 'Thế giới']].map(([id, label]) => `<button type="button" data-rc="tab" data-id="${id}" aria-pressed="${ui.tab === id}">${esc(label)}</button>`).join('')}</div>`;

  /** Đầu khung: đang nói chuyện với những ai. */
  function head(closeAttr, invite) {
    const crew = [...(state.room?.players || [])].filter((p) => !p.isBot).sort((a, b) => (a.id === state.room.youId) - (b.id === state.room.youId));
    const others = crew.filter((p) => p.id !== state.room.youId);
    const names = others.slice(0, 2).map((p) => p.name).join(', ');
    const rest = others.length - 2;
    const inRoom = ui.tab === 'room';
    const hall = [...new Map([...(state.worldChat || [])].reverse().map((m) => [m.userId || m.displayName, m])).values()];
    const away = crew.filter((p) => p.link !== 'here').length;
    return `<header>${renderTalkHead({
      faces: (inRoom ? crew.map((p) => ({ userId: p.userId, avatarId: p.avatarId })) : hall).slice(0, 3).map(faceOf),
      title: !inRoom ? 'Thế giới' : !names ? 'Chat trong bàn' : rest > 0 ? `${names} và ${rest} người khác` : names,
      count: !inRoom ? (state.liveOnline?.users ? `${state.liveOnline.users} người đang mở app` : '') : `${crew.length} người${away ? `, ${away} đang vắng` : ''}`,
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
    renderWaiting: () => `<aside class="tk-ship tb-wr-chat ${state.lobbyChatOpen ? '' : 'is-shut'}" id="tb-wr-chat-panel" aria-label="Chat">${head('id="btn-min-chat"', true)}${talk()}</aside>`,
    /** Khung chat nổi trong trận. */
    renderTable: () => (ui.open ? `<section class="mt-side tk-ship is-chat" data-key="chat-panel" aria-label="Chat">${head('data-rc="toggle"', false)}${talk()}</section>` : ''),
  };
}
