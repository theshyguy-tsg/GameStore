/**
 * Thẻ hồ sơ mini: hiện khi rê chuột vào ảnh của mình ở thanh bên, rê tiếp sang thẻ thì thẻ vẫn mở để bấm được.
 *
 * Dáng gọn: ảnh, tên, giờ chơi với thanh cấp, ba số liệu. Thẻ thuộc về cả sảnh nên chỉ nói chuyện chung của mọi trò.
 * Không hiện xu, cũng không hiện hạng (hạng là của từng trò, xem ở Xếp hạng và Hồ sơ).
 * Nền thẻ là một món trong cửa hàng của sảnh (shared/data/shop/catalog.tu-ban.json, loại `mini_profile`).
 * Người khác thấy nền này khi mở thẻ của bạn trong phòng chờ. Kiểu dáng ở themes/me.css (.me-card).
 */
import { attrs, button, esc, icon, num, sheet } from './page-kit.js?v=20270128a';
import { playTime } from './play-level.js?v=20270128a';

export const HALL_SHOP = 'tu-ban';
const ZONE = '.rail-avatar-corner, .me-card';
const OPEN_AFTER = 90;
const CLOSE_AFTER = 300; // đủ để rê chuột qua khoảng hở giữa ảnh và thẻ

export function createMiniProfile({ state, games, isGuest, logout = null, render = () => {} }) {
  let open = false;
  let want = false;
  let timer = 0;
  let confirmOpen = false;

  function show(on) {
    open = on;
    document.querySelector('.me-card')?.classList.toggle('is-open', on);
  }
  function aim(on, after) {
    if (on === want) return;
    want = on;
    clearTimeout(timer);
    timer = setTimeout(() => show(want), after);
  }
  const isMouse = (e) => e.pointerType === 'mouse';
  document.addEventListener('pointerover', (e) => { if (isMouse(e)) aim(Boolean(e.target.closest?.(ZONE)), want ? CLOSE_AFTER : OPEN_AFTER); });
  document.documentElement.addEventListener('pointerleave', (e) => { if (isMouse(e)) aim(false, CLOSE_AFTER); });
  document.addEventListener('focusin', (e) => {
    const inside = Boolean(e.target.closest?.(ZONE));
    if (!inside || e.target.matches(':focus-visible')) aim(inside, 0);
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && open) { clearTimeout(timer); show(false); } });
  // Bấm vào ảnh hoặc một nút trên thẻ là đi nơi khác, thẻ đóng lại
  document.addEventListener('click', (e) => {
    if (e.target.closest?.('[data-me="logout-yes"]')) {
      confirmOpen = false;
      render();
      void logout?.();
      return;
    }
    const cancelEl = e.target.closest?.('[data-me="logout-cancel"]');
    if (cancelEl && (!cancelEl.matches('[data-sheet-bg]') || e.target === cancelEl)) {
      confirmOpen = false;
      render();
      return;
    }
    if (e.target.closest?.('[data-me="logout-ask"]')) {
      clearTimeout(timer);
      show(false);
      confirmOpen = true;
      render();
      return;
    }
    if (e.target.closest?.('.rail-avatar-corner, .me-card button')) { clearTimeout(timer); show(false); }
  });

  /** Biến giao diện của một nền, dùng trong style="…". Không có nền thì để CSS dùng nền mặc định. */
  const lookOf = (skinId) => Object.entries(state.skinIndex?.[skinId]?.cssVars || {}).map(([k, v]) => `${k}:${v}`).join(';');
  const mine = () => state.shopLoadout?.equipped?.[HALL_SHOP]?.mini_profile;

  const link = (label, on) => `<button type="button" ${attrs(on)}>${label}</button>`;

  function renderCard(src) {
    const { user, profile } = state.account;
    const played = user.games || [];
    const top = played[0];
    const facts = [
      ['swords', num(user.gamesPlayed), 'trận đã chơi'],
      ['chest', `${played.length}/${games.list().length}`, 'trò đã chơi'],
      ['friends', state.friends?.friends?.length || 0, 'bạn bè'],
    ];
    const body = isGuest() ? `
        <p>Đăng nhập Google để giữ giờ chơi, bạn bè và đồ đã mua.</p>
        <div class="me-card-go">${link('Đăng nhập', { 'data-si': 'open' })}</div>` : `
        ${top ? `<div class="me-card-time"><span>Đã chơi ${playTime(played.reduce((sum, g) => sum + g.seconds, 0))}</span><small>${esc(games.nameOf(top.gameId))} cấp ${top.level}</small><i><em style="width:${Math.min(100, (top.into / top.need) * 100)}%"></em></i></div>` : '<p>Mỗi giờ chơi một trò là lên một cấp ở trò đó.</p>'}
        <ul>${facts.map(([ico, value, label]) => `<li>${icon(ico, 24)}<b>${value}</b><small>${label}</small></li>`).join('')}</ul>
        <div class="me-card-go">${link('Mở hồ sơ', { 'data-nav': 'profile' })}${link('Đổi nền', { 'data-sp': 'game', 'data-id': HALL_SHOP })}</div>`;
    const outSvg = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>';
    const outCorner = !isGuest() && logout
      ? `<button type="button" class="me-out-link" data-me="logout-ask" title="Đăng xuất" aria-label="Đăng xuất">${outSvg}</button>`
      : '';
    const confirmSheet = confirmOpen
      ? sheet({
        title: 'Đăng xuất',
        close: { 'data-me': 'logout-cancel' },
        cls: 'pf-confirm',
        body: '<p class="pf-confirm-msg">Bạn có chắc chắn muốn đăng xuất khỏi tài khoản này không?</p>',
        foot: `${button('Hủy', { kind: 'chip', on: { 'data-me': 'logout-cancel' } })}${button('Đăng xuất', { kind: 'danger', on: { 'data-me': 'logout-yes' } })}`,
      })
      : '';
    return `
      <section class="me-card ${open ? 'is-open' : ''}" aria-label="Thẻ hồ sơ" style="${esc(lookOf(mine()))}">
        <header>
          <img src="${esc(src)}" alt="" />
          <span><b>${esc(profile.displayName || 'Người chơi')}</b><small>${isGuest() ? 'Đang xem với tư cách khách' : `@${esc(user.username)}`}</small></span>
          ${outCorner}
        </header>
        ${body}
      </section>
      ${confirmSheet}`;
  }

  /** Hình xem thử trong cửa hàng: đầu thẻ với ảnh và tên của chính người xem. */
  const preview = (src) => (item) => `
    <div class="sp-pv is-mini-profile" style="${esc(lookOf(item.id))}"><span><img src="${esc(src())}" alt="" /><b>${esc(state.account?.profile?.displayName || 'Người chơi')}</b></span></div>`;

  return { renderCard, preview, lookOf };
}
