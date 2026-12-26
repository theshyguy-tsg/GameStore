/**
 * Bảng cá nhân: Bạn bè, Hòm thư, Cài đặt nằm chung một bảng giữa màn hình.
 *
 * Ba nút ở thanh bên, ở phòng chờ đều mở bảng này, chỉ khác mục đang chọn (`state.dockPanel`: 'friends' | 'inbox' | 'settings').
 * Đổi mục thì bảng đứng yên, chỉ nội dung thay. Thêm một mục chỉ cần thêm một dòng vào `sections`:
 *   { id, title, icon, badge(), body(), open?(), full?(), tools?(), subs?() }
 * `subs()` trả về các phần nhỏ của mục, hiện ngay dưới nút của mục đó: [{ label, icon, now, on: { data-… } }].
 * `full()` trả về true thì mục đó chiếm cả màn hình (Chat, xem themes/messenger.css). `tools()` là nút nhỏ cạnh nút đóng.
 */
import { attrs, delegate, esc, icon, sheet } from './page-kit.js?v=20270131w';

export function createDesk({ state, render, sections }) {
  const close = () => { state.dockPanel = null; render(); };
  function open(id) {
    const section = sections.find((s) => s.id === id);
    if (!section) return;
    Object.assign(state, { dockPanel: id, mobileNavOpen: false, lobbyDrawerOpen: false });
    render();
    document.querySelector('.dk-sheet .pg-sheet-body')?.scrollTo(0, 0); // sang mục khác thì xem từ đầu
    section.open?.();
  }
  delegate('dk', { close, go: (el) => open(el.dataset.id) });

  function renderSheet() {
    const cur = sections.find((s) => s.id === state.dockPanel);
    if (!cur) return '';
    const tab = (s) => {
      const n = s.badge?.() || 0;
      return `<button type="button" data-dk="go" data-id="${s.id}" aria-pressed="${s === cur}">${icon(s.icon, 26)}<span>${esc(s.title)}</span>${n ? `<i aria-label="${n} mục mới">${n}</i>` : ''}</button>${s === cur && s.subs ? `<div class="dk-subs" role="group" aria-label="Các phần của ${esc(s.title)}">${s.subs().map((x) => `<button type="button" ${attrs(x.on)} aria-pressed="${x.now}">${icon(x.icon, 20)}<span>${esc(x.label)}</span></button>`).join('')}</div>` : ''}`;
    };
    return sheet({
      title: cur.title,
      close: { 'data-dk': 'close' },
      cls: `dk-sheet is-${cur.id} ${cur.full?.() ? 'is-full' : ''}`,
      tools: cur.tools?.() || '',
      bar: `<nav class="dk-nav" aria-label="Mục của bảng">${sections.map(tab).join('')}</nav>`,
      body: cur.body(),
    });
  }
  return { open, renderSheet };
}
