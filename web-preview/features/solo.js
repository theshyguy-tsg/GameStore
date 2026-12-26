/**
 * Đấu với máy, một chạm từ sảnh: chọn mức rồi vào thẳng ván, không qua phòng chờ.
 * Trò nào có mục này thì khai `solo` trong game.config.json: [{ id, ico, title, text }], `id` là giá trị gửi lên máy chủ ở options.level.
 */
import { choices, delegate, sheet } from './page-kit.js?v=20270131w';

export function createSolo({ render, games, createRoom }) {
  let at = null;
  const show = (id) => { at = id; render(); };
  delegate('solo', {
    open: (el) => show(el.dataset.id),
    close: () => show(null),
    go: (el) => { const id = at; at = null; createRoom(true, ['base'], id, { solo: true, options: { level: el.dataset.id } }); },
  });
  return {
    isOpen: () => Boolean(at),
    renderSheet() {
      const g = at && games.get(at);
      if (!g?.solo) return '';
      return sheet({ title: 'Đấu với máy', close: { 'data-solo': 'close' }, cls: 'lv', body: choices(g.solo.map((s, i) => ({ ico: s.ico, title: s.title, text: s.text, tone: i === 1 ? 'main' : '', on: { 'data-solo': 'go', 'data-id': s.id } }))) });
    },
  };
}
