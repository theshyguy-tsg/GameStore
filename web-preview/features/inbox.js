/** Hòm thư: tin chung do Studio soạn (`state.news`) và thông báo riêng của tài khoản (`state.notices`). Thư chưa đọc đứng trước. */
import { button, delegate, empty, esc, icon } from './page-kit.js?v=20270119m';

const LOCAL = 'lb_read_mail';

export function createInbox({ state, render, saveRead }) {
  let openId = null;
  const isRead = (id) => state.readMailIds.includes(id);
  const day = (iso) => (iso.slice(0, 10) === new Date().toISOString().slice(0, 10) ? 'Hôm nay' : new Date(iso).toLocaleDateString('vi-VN', { day: 'numeric', month: 'numeric' }));
  const items = () => [
    ...(state.notices || []).map((n) => ({ id: n.id, ico: 'bell', title: n.title, text: n.body, time: day(n.createdAt), read: n.read || isRead(n.id) })),
    ...(state.news || []).map((n) => ({ id: n.id, ico: 'daily', title: n.title, text: n.preview, time: day(n.date), read: isRead(n.id) })),
  ];
  const unread = () => items().filter((m) => !m.read).length;

  function mark(ids) {
    const next = [...new Set([...state.readMailIds, ...ids])];
    if (next.length === state.readMailIds.length) return;
    state.readMailIds = next;
    localStorage.setItem(LOCAL, JSON.stringify(next));
    saveRead(next);
  }
  delegate('ib', {
    open: (el) => { openId = openId === el.dataset.id ? null : el.dataset.id; mark([el.dataset.id]); render(); },
    all: () => { mark(items().map((m) => m.id)); render(); },
  });

  const line = (m) => `
    <button type="button" class="ib-item ${m.read ? '' : 'is-new'} ${m.id === openId ? 'is-open' : ''}" data-ib="open" data-id="${esc(m.id)}" aria-expanded="${m.id === openId}">
      ${icon(m.ico, 30)}<span><b>${esc(m.title)}</b><small>${esc(m.text)}</small></span><time>${esc(m.time)}</time>
    </button>`;

  function renderBody() {
    const list = items();
    if (!list.length) return empty({ ico: 'bell', title: 'Chưa có thư nào', text: 'Tin cập nhật và thông báo của bạn sẽ nằm ở đây.' });
    const n = unread();
    const sorted = [...list].sort((a, b) => Number(a.read) - Number(b.read));
    return `
      <div class="ib-top"><span class="pg-hint">${n ? `${n} thư chưa đọc` : 'Bạn đã đọc hết thư'}</span>${n ? button('Đọc hết', { kind: 'chip', on: { 'data-ib': 'all' } }) : ''}</div>
      <div class="ib-list">${sorted.map(line).join('')}</div>`;
  }
  return { unread, renderBody };
}
