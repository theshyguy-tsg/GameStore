/**
 * Ngăn menu ở phòng chờ: đi xem mục khác của Tụ Bàn mà vẫn giữ chỗ trong bàn.
 * Cùng khung, nút gỗ và nút đóng với bảng Cài đặt (pages.css); room-menu.css chỉ lo chỗ đứng sát mép trái.
 */
import { delegate, esc, icon } from './page-kit.js?v=20270127a';

const PLACES = [
  { id: 'play', title: 'Sảnh Tụ Bàn', icon: 'play' },
  { id: 'shop', title: 'Cửa hàng', icon: 'chest' },
  { id: 'daily', title: 'Nhiệm vụ', icon: 'daily' },
  { id: 'rank', title: 'Xếp hạng', icon: 'rank' },
  { id: 'guide', title: 'Hướng dẫn', icon: 'guide' },
  { id: 'friends', title: 'Bạn bè', icon: 'friends' },
];

/** `face()`: ảnh và cấp của mình. `level()`: dòng cấp. `invites()`: số lời mời kết bạn. `visit(id)`: sang trang khác, bàn vẫn giữ. */
export function createRoomMenu({ state, render, face, level, invites, visit }) {
  let entering = false; // chỉ trượt vào lúc vừa mở, không trượt lại mỗi lần bàn có tin mới
  const show = (on) => { state.lobbyDrawerOpen = on; entering = on; render(); entering = false; };
  delegate('rm', {
    close: () => show(false),
    go: (el) => { state.lobbyDrawerOpen = false; visit(el.dataset.id); },
  });

  function renderSheet() {
    if (!state.lobbyDrawerOpen || !state.room) return '';
    const { displayName } = state.account.profile;
    const place = (p) => {
      const n = p.id === 'friends' ? invites() : 0;
      return `<button type="button" data-rm="go" data-id="${p.id}">${icon(p.icon, 26)}<span>${p.title}</span>${n ? `<i aria-label="${n} lời mời">${n}</i>` : ''}</button>`;
    };
    return `
      <div class="pg-sheet-bg rm-bg ${entering ? 'is-entering' : ''}" data-rm="close" data-sheet-bg>
        <aside class="pg-sheet rm" role="dialog" aria-modal="true" aria-label="Menu">
          <div class="pg-sheet-head">
            <button type="button" class="rm-me" data-rm="go" data-id="profile" aria-label="Hồ sơ của ${esc(displayName)}">
              ${face()}<span><b>${esc(displayName)}</b><small>${esc(level())}</small></span>
            </button>
            <button type="button" class="pg-x" data-rm="close" aria-label="Đóng">×</button>
          </div>
          <div class="pg-sheet-body"><nav class="dk-nav rm-nav" aria-label="Các mục của Tụ Bàn">${PLACES.map(place).join('')}</nav></div>
          <div class="rm-seat">
            <p>Đang ngồi ở bàn <b>${esc(state.room.roomCode)}</b><small>Xem mục khác vẫn giữ chỗ của bạn.</small></p>
            <button type="button" class="pg-btn is-main" data-rm="close">Quay lại bàn</button>
          </div>
        </aside>
      </div>`;
  }
  return { toggle: () => show(!state.lobbyDrawerOpen), renderSheet };
}
