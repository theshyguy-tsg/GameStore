/**
 * Thẻ hồ sơ mini: hiện khi rê chuột vào ảnh của mình ở thanh bên, rê tiếp sang thẻ thì thẻ vẫn mở để bấm được.
 *
 * Dáng gọn: ảnh, tên, giờ chơi với thanh cấp, ba số liệu. Thẻ thuộc về cả sảnh nên chỉ nói chuyện chung của mọi trò.
 * Không hiện xu, cũng không hiện hạng (hạng là của từng trò, xem ở Xếp hạng và Hồ sơ).
 * Thẻ mặc đủ đồ của chủ: khung ảnh, màu biển tên, và kiểu thẻ. Kiểu thẻ là một món trong cửa hàng của sảnh (shared/data/shop/catalog.tu-ban.json, loại `mini_profile`): tranh nền --img-mini-profile, màu nhấn --mini-accent, màu chữ --mini-ink.
 * Người khác thấy nền này khi mở thẻ của bạn trong phòng chờ. Kiểu dáng ở themes/me.css (.me-card).
 */
import { ASSET_VERSION } from '../assets-registry.js?v=20270131w';
import { vipTag } from './vip-tag.js?v=20270131w';
import { attrs, button, esc, icon, num, sheet } from './page-kit.js?v=20270131w';
import { playTime } from './play-level.js?v=20270131w';

export const HALL_SHOP = 'tu-ban';
const ZONE = '.rail-avatar-corner, .me-card';
const OPEN_AFTER = 90;
const CLOSE_AFTER = 300; // đủ để rê chuột qua khoảng hở giữa ảnh và thẻ

export function createMiniProfile({ state, games, isGuest, isSavedGuest = () => false, logout = null, render = () => {}, face, plate, isCustom = () => '' }) {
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
    if (confirmOpen && e.target.closest?.('[data-si="google"]')) confirmOpen = false; // chọn gắn Google thay vì bỏ tài khoản khách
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
  /** Nhân vật nhảy ra trên thẻ: hình ở --img-pop, hai loại hạt của cùng gói bay kèm. Kiểu chuyển động: themes/skin-pop.css */
  const popOf = (skinId) => { const art = state.skinIndex?.[skinId]?.previewImage; if (!art) return ''; const bit = (k) => esc(`${art.replace('/pop_', '/sp_').replace('.webp', '')}_${k}.webp?v=${ASSET_VERSION}`); return `<div class="pop" style="${esc(lookOf(skinId))}" data-key="pop-${esc(skinId)}" aria-hidden="true"><i class="pop-fig"></i>${[0, 1, 2, 3, 4, 5].map((i) => `<img src="${bit(i % 2 ? 'b' : 'a')}" style="--i:${i}" alt="" />`).join('')}</div>`; };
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
        <div class="me-card-go">${state.nav === 'profile' ? link('Sửa hồ sơ', { 'data-pf': 'edit' }) : link('Mở hồ sơ', { 'data-nav': 'profile' })}${link('Đổi diện mạo', { 'data-sp': 'game', 'data-id': HALL_SHOP, 'data-cat': 'profile' })}</div>`;
    const outSvg = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>';
    const outCorner = !isGuest() && logout
      ? `<button type="button" class="me-out-link" data-me="logout-ask" title="Đăng xuất" aria-label="Đăng xuất">${outSvg}</button>`
      : '';
    return `
      <section class="me-card ${open ? 'is-open' : ''}" aria-label="Thẻ hồ sơ" style="${esc(`${plate()};${lookOf(mine())}`)}">
        <header>
          ${face(72)}
          <span><b>${esc(profile.displayName || 'Người chơi')}${vipTag(user.id)}</b><small>${isGuest() ? 'Đang xem với tư cách khách' : `@${esc(user.username)}`}</small></span>
          ${outCorner}
        </header>
        ${body}
      </section>`;
  }

  /** Hộp hỏi lại, vẽ riêng khỏi thẻ vì thanh bên không có mặt ở mọi màn. */
  function renderConfirm() {
    if (!confirmOpen) return '';
    const { user } = state.account;
    return sheet({
        title: isSavedGuest() ? 'Bỏ tài khoản khách?' : 'Đăng xuất',
        close: { 'data-me': 'logout-cancel' },
        cls: 'pf-confirm',
        body: isSavedGuest()
          ? `<p class="pf-confirm-msg">Tài khoản khách chỉ nằm trên máy này. Đăng xuất là mất hẳn ${num(user.coins)} xu và ${num(user.gamesPlayed)} trận đã chơi, không lấy lại được. Gắn với Google thì giữ được hết.</p>`
          : '<p class="pf-confirm-msg">Bạn có chắc chắn muốn đăng xuất khỏi tài khoản này không?</p>',
        foot: isSavedGuest()
          ? `${button('Bỏ tài khoản', { kind: 'danger', on: { 'data-me': 'logout-yes' } })}${button('Gắn với Google', { kind: 'main', on: { 'data-si': 'google' } })}`
          : `${button('Hủy', { kind: 'chip', on: { 'data-me': 'logout-cancel' } })}${button('Đăng xuất', { kind: 'danger', on: { 'data-me': 'logout-yes' } })}`,
      });
  }

  /** Hình xem thử trong cửa hàng của sảnh: mỗi loại mặc thử lên chính người xem. */
  const preview = (src) => (item) => {
    const name = esc(state.account?.profile?.displayName || 'Người chơi');
    if (item.slot === 'avatar_frame') return `<div class="sp-pv is-avatar">${face('var(--pv-face, 104px)', { frameId: item.id })}</div>`;
    if (item.slot === 'nameplate') return `<div class="sp-pv is-plate"><div class="pf-plate ${isCustom(item.id)}" style="${esc(plate(item.id))}">${face(44)}<span><b>${name}</b><small>Sẵn sàng</small></span></div></div>`;
    if (item.slot === 'hall_scene') return `<div class="sp-pv is-scene"><canvas data-hall="${esc(item.id)}" aria-hidden="true"></canvas></div>`;
    if (item.slot === 'voice_wave') return `<div class="sp-pv is-wave"><div class="pf-plate" style="${esc(plate())}"><canvas data-wave="${esc(JSON.stringify({ kind: item.fx?.kind, colors: [item.cssVars['--vw-1'], item.cssVars['--vw-2']] }))}" aria-hidden="true"></canvas>${face(44)}<span><b>${name}</b><small>Đang nói</small></span></div></div>`;
    if (item.slot === 'profile_effect') return `<div class="sp-pv is-pop" style="${esc(lookOf(item.id))}"><i class="pop-fig"></i></div>`;
    if (item.slot === 'profile_cover') return `<div class="sp-pv is-cover" style="${esc(lookOf(item.id))}"></div>`;
    return miniPreview(src)(item);
  };
  /**
   * Sân khấu mặc thử của cửa hàng: thẻ hồ sơ, hàng ghế phòng chờ và một tin nhắn, đều là chính người xem.
   * `wear`: { avatar_frame, nameplate, mini_profile, profile_cover, hall_scene, voice_wave } là mã món đang thử; loại nào không thử thì dùng đồ đang mặc.
   */
  const stage = () => (wear) => {
    const { user, profile } = state.account || {}; const name = esc(profile?.displayName || 'Người chơi'); const now = state.shopLoadout?.equipped?.[HALL_SHOP] || {};
    const frame = wear.avatar_frame ? { frameId: wear.avatar_frame } : {}; const plateId = wear.nameplate; const wave = state.skinIndex?.[wear.voice_wave || now.voice_wave];
    const plateBox = `<div class="pf-plate ${isCustom(plateId || profile?.nameplateId)}" style="${esc(plate(plateId))}">${wear.voice_wave || wear.nameplate ? `<canvas data-wave="${esc(JSON.stringify({ kind: wave?.fx?.kind || 'sea', colors: [wave?.cssVars?.['--vw-1'], wave?.cssVars?.['--vw-2']] }))}" aria-hidden="true"></canvas>` : ''}${face(48, frame)}<span><b>${name}</b><small>Sẵn sàng</small></span></div>`;
    const seat = (label) => `<div class="tr-seat is-other"><i></i><span>${label}</span></div>`;
    return `
      <div class="tr-stage" data-focus="${Object.keys(wear).length > 1 ? 'all' : esc(Object.keys(wear)[0] || '')}">
        ${wear.hall_scene ? `<canvas class="tr-scene" data-hall="${esc(wear.hall_scene)}" aria-hidden="true"></canvas>` : ''}
        <div class="tr-card" style="${esc(`${plate(plateId)};${lookOf(wear.mini_profile || now.mini_profile)};${lookOf(wear.profile_cover || now.profile_cover)}`)}">
          <div class="tr-band"></div>${popOf(wear.profile_effect || now.profile_effect)}
          <header>${face(84, frame)}<span><b>${name}</b><small>@${esc(user?.username || 'khach')}</small></span></header>
          <ul>${[['swords', num(user?.gamesPlayed || 0), 'trận'], ['chest', (user?.games || []).length, 'trò'], ['friends', state.friends?.friends?.length || 0, 'bạn bè']].map(([ico, v, label]) => `<li>${icon(ico, 22)}<b>${v}</b><small>${label}</small></li>`).join('')}</ul>
        </div>
        <div class="tr-room">${seat('Tùng')}${plateBox}${seat('Bảo Ngọc')}</div>
        <div class="tr-chat">${face(40, frame)}<p><b>${name}</b><span>Đồ mới của mình nè, vào bàn chơi đi!</span></p></div>
      </div>`;
  };
  const miniPreview = (src) => (item) => `
    <div class="sp-pv is-mini-profile" style="${esc(lookOf(item.id))}"><span><img src="${esc(src())}" alt="" /><b>${esc(state.account?.profile?.displayName || 'Người chơi')}</b></span></div>`;

  /** Mọi nút Đăng xuất đều qua đây để hỏi lại. */
  const askLogout = () => { if (isGuest()) return; clearTimeout(timer); show(false); confirmOpen = true; render(); };

  return { renderCard, preview, stage, lookOf, popOf, askLogout, renderConfirm };
}
