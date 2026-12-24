/**
 * Đăng nhập. Google là cách chính; chơi tư cách khách là lối phụ và nói rõ khách bị giới hạn gì.
 *
 * Nút Google ở đây là nút của mình, bấm là mở cửa sổ chọn tài khoản của Google (luồng token). Google trả vé, máy chủ hỏi lại
 * Google vé đó có đúng của Tụ Bàn không rồi mới cho vào. Trình duyệt chỉ cần Client ID, là mã công khai; không có mã bí mật nào ở đây.
 *
 * Máy chủ cho biết đang mở cách nào (`/api/auth/config`, trường `mode`):
 *   google     nút Google thật, cộng hộp gợi ý một chạm ở góc màn hình
 *   local_dev  mở thẳng trên máy chạy game, chưa có Client ID: gõ Gmail để thử
 *   off        chưa có Client ID mà lại vào từ xa: chỉ còn lối khách
 * Đang là khách mà đăng nhập Google thì máy chủ nâng tài khoản khách lên, giữ nguyên giờ chơi, cấp và xu.
 */
import { Assets } from '../assets-registry.js?v=20270127a';
import { attrs, button, delegate, esc, icon, sheet } from './page-kit.js?v=20270127a';

const PERKS = [
  ['rank', 'Có tên trên bảng xếp hạng'],
  ['coin', 'Giữ cấp, giờ chơi và xu trên mọi máy'],
  ['friends', 'Kết bạn, mời bạn vào bàn'],
];
/** Chữ G bốn màu theo quy định của Google: không đổi màu, đứng trên nền trắng. */
const G = '<svg class="si-g" viewBox="0 0 48 48" width="20" height="20" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>';
/** Chữ "Đăng nhập" đúc vàng, vẽ riêng (tools/brand/wordmark_dang_nhap.html). */
const LETTERS = `<img class="si-letters" src="${Assets.brand('wordmark_dang_nhap_vi.webp')}" width="720" height="135" alt="Đăng nhập" />`;
/** Tấm bảng "Đăng nhập" ở thanh đầu, mở bảng đăng nhập. */
export const signInPlate = (cls = '') => `<button type="button" class="si-plate ${cls}" data-si="open"><i>${G}</i>${LETTERS}</button>`;
/** Nút trắng có chữ G, dùng ở mọi chỗ bấm là sang Google. */
export const googleButton = (label = 'Đăng nhập bằng Google', on = { 'data-si': 'google' }, cls = '') => `<button type="button" class="si-google ${cls}" ${attrs(on)}>${G}<span>${esc(label)}</span></button>`;
const CLOSE = { 'data-si': 'close' };
const LOCAL = ['localhost', '127.0.0.1'].includes(location.hostname);

export function createSignIn({ state, api, render, notify, onAccount }) {
  const ui = { open: false, then: null, busy: false, waiting: false, note: '', blocked: false };
  let config = { mode: 'off', googleClientId: null };
  let ready = null; // chờ mã của Google tải xong, chỉ khởi tạo một lần
  let popup = null; // cửa sổ chọn tài khoản, có sẵn thì bấm là mở ngay

  const isMember = () => state.account?.user?.authProvider === 'google';
  const isSavedGuest = () => Boolean(state.token) && !isMember();
  const say = (note, waiting = false) => { Object.assign(ui, { note, waiting }); if (ui.open) render(); else if (note) notify(note); };

  async function enter(path, body, hello) {
    if (ui.busy) return;
    ui.busy = true;
    const res = await api(path, { method: 'POST', body: JSON.stringify(body) }).catch(() => ({ error: 'Mất kết nối, thử lại nhé.' }));
    ui.busy = false;
    if (!res.ok) return say(res.error || 'Chưa đăng nhập được, thử lại nhé.');
    const { then } = ui;
    Object.assign(ui, { open: false, then: null, note: '', waiting: false });
    await onAccount(res);
    if (hello) notify(res.upgraded ? 'Đã gắn tài khoản với Google. Xu, cấp và giờ chơi được giữ nguyên.' : hello);
    then?.();
  }

  /* ---------- Google ---------- */
  function google() {
    ready ||= new Promise((done, fail) => {
      const from = Date.now();
      const look = () => {
        const { id, oauth2 } = window.google?.accounts || {};
        if (!id || !oauth2) return Date.now() - from > 6000 ? fail(new Error('blocked')) : setTimeout(look, 150);
        id.initialize({
          client_id: config.googleClientId,
          auto_select: true, // người đã từng đồng ý thì lần sau vào thẳng, không phải chọn lại
          use_fedcm_for_prompt: true,
          itp_support: true,
          callback: (r) => { if (r?.credential) enter('/api/auth/google', { idToken: r.credential }, 'Đã đăng nhập bằng Google.'); },
        });
        popup = oauth2.initTokenClient({
          client_id: config.googleClientId,
          scope: 'openid email profile',
          callback: (r) => (r?.access_token ? enter('/api/auth/google', { accessToken: r.access_token }, 'Đã đăng nhập bằng Google.') : say('Google chưa cho phép đăng nhập. Thử lại nhé.')),
          error_callback: (e) => (e?.type === 'popup_failed_to_open' ? stuck() : say(`Cửa sổ Google đã đóng.${LOCAL ? ` Nếu Google báo lỗi origin_mismatch, hãy thêm ${location.origin} vào Authorized JavaScript origins.` : ''}`)),
        });
        done(id);
      };
      look();
    });
    ready.catch(() => { ready = null; });
    return ready;
  }

  /** Cửa sổ Google không mở được: trình duyệt chặn, hoặc đang ở khung web trong Zalo, Facebook… Mở bảng và chỉ lối ra. */
  function stuck() {
    Object.assign(ui, { open: true, waiting: false, note: '', blocked: true });
    render();
  }

  /** Bấm nút Google. Cửa sổ phải mở ngay trong cú bấm, chờ lâu là trình duyệt chặn. */
  function start() {
    if (ui.busy || ui.waiting) return;
    if (config.mode !== 'google') return open(ui.then);
    const go = () => { ui.blocked = false; say('', true); popup.requestAccessToken({ prompt: 'select_account' }); };
    if (popup) return go();
    google().then(go).catch(() => say('Trình duyệt đang chặn Google. Hãy tắt trình chặn quảng cáo cho trang này rồi thử lại.'));
  }

  /** Hộp gợi ý một chạm của Google, chỉ hiện ở sảnh cho người chưa đăng nhập. */
  function offer() {
    if (config.mode === 'google' && !isMember() && !state.room && !ui.open) google().then((id) => id.prompt()).catch(() => {});
  }

  function setup(res) {
    config = { mode: res?.mode || 'off', googleClientId: res?.googleClientId || null };
    if (config.mode === 'google' && !isMember()) google().catch(() => {});
  }

  function open(then = null) {
    Object.assign(ui, { open: true, then: typeof then === 'function' ? then : null, note: '', waiting: false, blocked: false });
    render();
    // Client ID vừa được dán trong Studio thì nhận luôn, không bắt tải lại trang
    if (config.mode !== 'google') api('/api/auth/config').then((res) => { if (res?.mode && res.mode !== config.mode) { setup(res); if (ui.open) render(); } }).catch(() => {});
  }
  const close = () => { Object.assign(ui, { open: false, then: null, note: '', waiting: false }); render(); };

  /** Đăng xuất thì lần sau Google phải hỏi lại, không tự vào. */
  const forget = () => window.google?.accounts?.id?.disableAutoSelect?.();

  delegate('si', {
    open: () => open(),
    close,
    google: start,
    copy: async () => {
      const done = await navigator.clipboard?.writeText(location.origin).then(() => true, () => false);
      notify(done ? 'Đã sao chép. Dán vào Chrome, Edge hoặc Safari.' : `Mở ${location.origin} bằng Chrome, Edge hoặc Safari.`);
    },
    guest: () => enter('/api/auth/guest', {}, ''),
    typed: (el) => {
      const email = el.querySelector('input').value.trim();
      if (email) enter('/api/auth/google', { email }, 'Đã đăng nhập thử.');
    },
  });

  const bigButton = (off) => googleButton(ui.waiting ? 'Đang chờ Google…' : 'Tiếp tục với Google', { 'data-si': 'google', disabled: off || ui.waiting }, 'is-wide');
  const way = {
    google: () => bigButton(false),
    local_dev: () => `${bigButton(true)}
      <div class="si-setup">
        <p>Chưa có Client ID của Google. Mở <a href="http://localhost:8081/#/quan-tri/dang-nhap" target="_blank" rel="noopener">Studio, mục Đăng nhập Google</a> và dán vào.</p>
        <form data-si="typed">
          <input class="pg-input" id="si-email" type="email" inputmode="email" autocomplete="email" placeholder="ten@gmail.com" aria-label="Gmail dùng để thử" required />
          ${button('Vào thử', {}).replace('type="button"', 'type="submit"')}
        </form>
      </div>`,
    off: () => `${bigButton(true)}<p class="si-note">Đăng nhập Google chưa mở. Bạn vẫn chơi được với tư cách khách.</p>`,
  };

  function renderSheet() {
    if (!ui.open) return '';
    const linking = isSavedGuest();
    return sheet({
      title: linking ? 'Gắn tài khoản với Google' : 'Đăng nhập',
      close: CLOSE,
      cls: 'si-sheet',
      body: `
        <aside class="si-art"><ul>${PERKS.map(([ico, text]) => `<li>${icon(ico, 32)}<span>${esc(text)}</span></li>`).join('')}</ul></aside>
        <div class="si-door">
          <header><img class="si-mascot" src="${Assets.brand()}" width="84" height="84" alt="" />${LETTERS}</header>
          <p class="si-lead">${linking ? 'Gắn với Google để không mất xu, cấp và giờ chơi đang có.' : 'Dùng Gmail của bạn, không cần tạo mật khẩu.'}</p>
          ${way[config.mode]()}
          ${ui.blocked ? `
            <div class="si-stuck" role="alert">
              <p><b>Trang này không mở được cửa sổ Google.</b> Hãy mở game bằng Chrome, Edge hoặc Safari. Nếu đang dùng một trong số đó, cho phép cửa sổ bật lên rồi bấm lại.</p>
              ${button('Sao chép địa chỉ game', { on: { 'data-si': 'copy' } })}
            </div>` : ''}
          ${ui.note ? `<p class="si-note" role="alert">${esc(ui.note)}</p>` : ''}
          ${linking ? '' : `
            <div class="si-or"><span>hoặc</span></div>
            ${button('Chơi với tư cách khách', { on: { 'data-si': 'guest' } })}
            <p class="si-small">Khách không có hạng. Đổi máy hoặc xóa trình duyệt là mất dữ liệu.</p>`}
        </div>`,
    });
  }

  return { setup, open, start, renderSheet, offer, forget, isMember, isSavedGuest, isOpen: () => ui.open };
}
