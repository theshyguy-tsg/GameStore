/**
 * Trạm trò chuyện: mọi khung chat trong Tụ Bàn đi qua đây.
 *
 * Một kênh là `loại` hoặc `loại:đích` (`world`, `room:ABCD`, `dm:<mã người>`). Thêm loại kênh mới chỉ cần gọi `add` một lần:
 *   add('clan', (id) => ({ messages, send(text), placeholder, hello, quick, page, history }))
 *     messages  tin đang có trên máy, cũ trước. `read(m)` đổi tin lạ về dạng chung { id, userId, displayName, avatarId, text, createdAt }.
 *     send      gửi đi, trả về true khi máy chủ đã nhận.
 *     page      số tin máy chủ gửi mỗi lần; đủ số này thì hiện nút xem tin cũ hơn.
 *     history   tên kênh phía máy chủ (GET /api/chat/history), bỏ trống thì kênh không có tin cũ.
 * Rồi vẽ ở đâu cũng được bằng `view('clan:12', 'desk')`. Ảnh bấm mở hồ sơ mini, dải ngày, gửi, câu nhanh, cuộn, lịch sử đều có sẵn.
 */
import { delegate } from './page-kit.js?v=20270131w';
import { followTalk, holdTalk, renderTalk, toEnd } from './talk.js?v=20270131w';

const KEEP = 600; // số tin tối đa giữ trên máy cho mỗi kênh

export function createTalkHub({ api, render, notify, faceOf, icon, me, isBlocked = () => false }) {
  const kinds = new Map();
  const logs = new Map(); // kênh -> { list, more, busy }
  const sending = new Set();

  const channel = (id) => { const [kind, ...rest] = id.split(':'); return kinds.get(kind)?.(rest.join(':')); };
  const isMine = (m) => Boolean(m.userId) && me().includes(m.userId);

  /** Nối tin mới vào phần lịch sử đã tải. Mất mạng lâu, tin mới không còn dính với phần cũ thì bắt đầu lại từ tin mới. */
  function log(id, ch) {
    const live = ch.read ? ch.messages.map(ch.read) : ch.messages;
    const cur = logs.get(id);
    const known = new Set(cur?.list.map((m) => m.id));
    const linked = cur && (!cur.list.length || !live.length || live.some((m) => known.has(m.id)));
    if (!linked) {
      const next = { list: [...live], more: Boolean(ch.history) && live.length >= ch.page, busy: false };
      logs.set(id, next);
      return next;
    }
    const fresh = new Map(live.map((m) => [m.id, m]));
    if (!cur.list.length) cur.more = Boolean(ch.history) && live.length >= ch.page;
    cur.list = [...cur.list.map((m) => fresh.get(m.id) || m), ...live.filter((m) => !known.has(m.id))].slice(-KEEP);
    return cur;
  }
  const messages = (id) => { const ch = channel(id); return ch ? log(id, ch).list.filter((m) => !isBlocked(m.userId)) : []; };

  async function older(id, box) {
    const ch = channel(id);
    const cur = ch && log(id, ch);
    if (!cur?.more || cur.busy) return;
    cur.busy = true;
    const res = await api(`/api/chat/history?channel=${encodeURIComponent(ch.history)}&before=${encodeURIComponent(cur.list[0].id)}`).catch(() => ({}));
    cur.busy = false;
    if (!Array.isArray(res.messages)) return notify(res.error || 'Chưa tải được tin cũ, thử lại nhé.');
    cur.list = [...(ch.read ? res.messages.map(ch.read) : res.messages), ...cur.list];
    cur.more = res.more && cur.list.length < KEEP;
    const restore = holdTalk(box);
    render();
    restore();
  }

  async function send(id, text) {
    const clean = String(text || '').trim();
    if (!clean || sending.has(id)) return false;
    sending.add(id);
    try { return Boolean(await channel(id)?.send(clean)); } finally { sending.delete(id); }
  }

  const at = (el) => { const box = el.closest('.tk'); return { box: box.dataset.id, id: box.dataset.ch }; };
  delegate('th', {
    send: async (el) => {
      const input = el.querySelector('input');
      const { id: field, value } = input;
      const { box, id } = at(el);
      toEnd(box);
      if (await send(id, value)) { const now = document.getElementById(field); if (now?.value === value) now.value = ''; }
    },
    quick: (el) => { const { box, id } = at(el); toEnd(box); return send(id, el.dataset.text); },
    older: (el) => { const { box, id } = at(el); return older(id, box); },
  });

  /** `place`: nơi vẽ, để cùng một kênh mở ở hai chỗ không giẫm lên nhau. */
  function view(id, place) {
    const ch = channel(id);
    const { more, busy } = log(id, ch);
    return renderTalk({ ...ch, id: `${place}-${id}`, channel: id, messages: messages(id), more, busy, isMine, face: faceOf, icon: icon('smile') });
  }

  return {
    add: (kind, make) => kinds.set(kind, make),
    view, messages, send, isMine,
    /** Những người vừa lên tiếng, mới nhất trước. */
    people: (id) => [...new Map(messages(id).filter((m) => m.userId).reverse().map((m) => [m.userId, m])).values()],
    /** Kênh có đang hiện ở đâu trên màn hình không. */
    isShown: (id) => [...document.querySelectorAll(`.tk[data-ch="${CSS.escape(id)}"]`)].some((el) => !el.closest('[inert]')), // khung chat bàn giữ sẵn cả hai kênh, kênh đang ẩn thì không tính
    jump: (id, place) => { toEnd(`${place}-${id}`); followTalk(); },
  };
}
