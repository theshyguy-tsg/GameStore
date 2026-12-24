/** Tổng quan Loạn Biển: lối vào từng khu, việc còn thiếu, và phần nào của game đồng bộ được từ Studio. */
import { esc } from '../lib/core.js';
import { SOUND_EVENTS, db, imageUrl, isBorrowed, pendingChanges, soundState, subscribe, thumb } from '../lib/design.js';

export const name = 'overview';

const SYNC = [
  ['Chữ và tranh trên lá, tên vai, tên thuyền trưởng', 'la-bai', 'card/design/card-content.json'],
  ['Bố cục lá', 'la-bai', 'card/design/card-layout.json'],
  ['Âm thanh', 'am-thanh', 'design/sounds.json'],
  ['Màu và ảnh bàn chơi, khung lá, hộp mở rộng', 'ban-choi', 'design/theme.json'],
];
const FIXED = [
  ['Luật chơi: số lá, chất, tầm bắn, máu', 'shared/data/cards.json, characters.json', 'Đổi là đổi luật nên cần chạy lại bộ kiểm tra ván đấu'],
  ['Vị trí ghế, nút, chồng bài trên bàn', 'games/loan-bien/table-engine.js, arena.js', 'Chưa có công cụ kéo thả'],
  ['Thời lượng và đường bay của hiệu ứng', 'games/loan-bien/combatFx.js', 'Chưa có công cụ chỉnh'],
  ['Sảnh, hồ sơ, bạn bè của Tụ Bàn', 'styles.css, hub.redesign.css, app.js', 'Thuộc nền tảng, dùng chung cho mọi game'],
];

export function mount(el) {
  const path = (route) => `#/loan-bien/${route}`;
  function render() {
    const count = (kind) => db.items[kind].length;
    const missing = (kind) => db.items[kind].filter((it) => isBorrowed(kind, it.id)).length;
    const silent = SOUND_EVENTS.filter((e) => soundState(e.id).entry.source === 'off').length;
    const pics = (kind, ids) => ids.map((id) => `<img src="${esc(thumb(kind, id))}" alt="" />`).join('');
    const todo = [
      missing('captain') && ['chan-dung/thieu', `${missing('captain')} thuyền trưởng chưa có chân dung`],
      missing('play') && ['la-bai', `${missing('play')} lá đang mượn tranh của lá khác`],
      silent && ['am-thanh', `${silent} tình huống chưa có tiếng`],
    ].filter(Boolean);
    const waiting = pendingChanges().length;
    el.innerHTML = `
      <div class="areas">
        <a href="${path('la-bai')}"><div class="pics is-cards">${pics('play', ['quickdraw', 'dodge', 'whiskey'])}</div><strong>Lá bài</strong><small>${count('play')} lá, ${count('role')} vai trò, mặt lưng</small></a>
        <a href="${path('chan-dung')}"><div class="pics">${pics('captain', ['base_iron_bart', 'base_ghost_paul', 'base_hawk_rose'])}</div><strong>Nhân vật</strong><small>${count('captain')} thuyền trưởng: chân dung và lá</small></a>
        <a href="${path('ban-choi')}"><div class="pics is-table"><img src="${esc(imageUrl('table/table_arena_master.webp'))}" alt="" /></div><strong>Bàn chơi</strong><small>Màu, mặt bàn, nút, khung lá</small></a>
        <a href="${path('am-thanh')}"><div class="pics is-sound" aria-hidden="true">${[30, 62, 44, 86, 100, 70, 92, 52, 34, 58, 26].map((h) => `<i style="height:${h}%"></i>`).join('')}</div><strong>Âm thanh</strong><small>${SOUND_EVENTS.length} tình huống, từng lá, từng thuyền trưởng</small></a>
      </div>
      <div class="columns">
        <section><h2>Việc còn thiếu</h2><ul class="links">
          ${waiting ? `<li><a href="${path('cho-duyet')}">${waiting} thay đổi chờ duyệt</a></li>` : ''}
          ${todo.map(([route, label]) => `<li><a href="${path(route)}">${label}</a></li>`).join('')}</ul></section>
        <section><h2>Đồng bộ sang game khi duyệt</h2><ul class="links">
          ${SYNC.map(([label, route, file]) => `<li><a href="${path(route)}">${label}</a><code>${file}</code></li>`).join('')}</ul></section>
      </div>
      <section><h2>Vẫn phải sửa bằng code hoặc file dữ liệu</h2>
        <table><thead><tr><th>Phần</th><th>Nằm ở đâu</th><th>Vì sao</th></tr></thead><tbody>
          ${FIXED.map((r) => `<tr><td>${r[0]}</td><td><code>${r[1]}</code></td><td>${r[2]}</td></tr>`).join('')}</tbody></table></section>`;
  }
  render();
  return { destroy: subscribe((type) => { if (type !== 'save' && type !== 'link') render(); }) };
}
