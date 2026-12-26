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
 *
 * Bảng có ba mặt (`ui.step`):
 *   in       chọn cách vào
 *   make     tạo người chơi: tên, mã @ (chỉ tài khoản Google), ảnh. Khách bấm Vào chơi thì tài khoản mới được mở.
 *   blocked  tài khoản hoặc mạng đang bị khóa, nói rõ lý do và hạn
 * Tài khoản Google mới, hoặc người bị yêu cầu đặt lại tên, có `user.setup` cho tới khi xong bước make.
 */
import { Assets } from '../assets-registry.js?v=20270131w';
import { renderSquareAvatar } from '../components/avatar-frame.js?v=20270131w';
import { attrs, button, delegate, esc, icon, sheet } from './page-kit.js?v=20270131w';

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
const NAME = { min: 2, max: 20 };
/** Tên gợi ý: ngắn, vui, hợp với mọi trò. Hai phần ghép lại không quá 20 ký tự. */
const WHO = ['Mèo', 'Cáo', 'Gấu', 'Cú', 'Rùa', 'Sóc', 'Thỏ', 'Hổ', 'Voi', 'Nhím', 'Vịt', 'Cá Heo'];
const HOW = ['Mê Bài', 'Ngủ Nướng', 'Nhanh Trí', 'May Mắn', 'Cầm Cờ', 'Bốc Phét', 'Tính Kỹ', 'Đãng Trí', 'Lì Đòn', 'Ăn Đêm', 'Vui Vẻ', 'Hay Quên'];
const any = (list, not) => { let x; do x = list[Math.floor(Math.random() * list.length)]; while (list.length > 1 && x === not); return x; };
/** Mặt cho người mới chọn: avatar mặc định của Tụ Bàn (shared/data/hub/avatars.json, máy chủ gửi qua /api/avatars). */
let castOf = () => [];
const faceIds = () => { const l = castOf(); return l.length ? l : ['av_meo', 'av_cao', 'av_cu', 'av_gau']; };
const chars = (v) => [...String(v || '').trim()].length;
const when = (iso) => new Date(iso).toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: 'numeric', month: 'numeric', year: 'numeric' });
const CLOSE = { 'data-si': 'close' };
const LOCAL = ['localhost', '127.0.0.1'].includes(location.hostname);

export function createSignIn({ state, api, render, notify, onAccount, avatarSrc, restore }) {
  castOf = () => (state.avatarItems || []).filter((x) => x.category === 'cast').map((x) => x.id);
  const ui = { open: false, step: 'in', then: null, why: '', busy: false, waiting: false, note: '', blocked: false, bar: null, make: null };
  let config = { mode: 'off', googleClientId: null, guests: true };
  let asked = 0; // số thứ tự lần hỏi tên, để câu trả lời tới trễ không đè lên chữ vừa gõ
  let askTimer = 0;
  let ready = null; // chờ mã của Google tải xong, chỉ khởi tạo một lần
  let popup = null; // cửa sổ chọn tài khoản, có sẵn thì bấm là mở ngay

  const isMember = () => state.account?.user?.authProvider === 'google';
  const isSavedGuest = () => Boolean(state.token) && !isMember();
  /** Đã có tài khoản nhưng chưa chọn tên xong (Google mới, hoặc bị yêu cầu đặt lại tên). */
  const pending = () => Boolean(state.token && state.account?.user?.setup);
  const say = (note, waiting = false) => { Object.assign(ui, { note, waiting }); if (ui.open) render(); else if (note) notify(note); };

  async function enter(path, body, hello) {
    if (ui.busy) return;
    ui.busy = true;
    ui.note = '';
    if (ui.open) render();
    const res = await api(path, { method: 'POST', body: JSON.stringify(body) }).catch(() => ({ error: 'Mất kết nối, thử lại nhé.' }));
    ui.busy = false;
    if (res.bar) return showBar(res.bar);
    if (!res.ok) return ui.step === 'make' && ui.open ? wrong(res) : say(res.error || 'Chưa đăng nhập được, thử lại nhé.');
    await onAccount(res);
    if (pending()) { Object.assign(ui, { open: true, note: '', waiting: false }); return make(res.upgraded ? 'link' : 'google'); }
    return done(hello && (res.upgraded ? 'Đã gắn tài khoản với Google. Xu, cấp và giờ chơi được giữ nguyên.' : `Chào ${state.account.profile.displayName}, mừng bạn trở lại.`));
  }
  /** Xong hết: đóng bảng rồi làm tiếp việc người chơi định làm (vào bàn, lập bàn...). */
  function done(hello = '') {
    const { then } = ui;
    reset();
    render();
    if (hello) notify(hello);
    then?.();
  }
  function reset() {
    clearTimeout(askTimer);
    asked += 1;
    Object.assign(ui, { open: false, step: 'in', then: null, why: '', note: '', waiting: false, blocked: false, make: null, bar: null });
  }
  function showBar(bar) {
    Object.assign(ui, { open: true, step: 'blocked', bar, busy: false, waiting: false, make: null });
    render();
  }

  /* ---------- Tạo người chơi ---------- */
  /** kind: guest (chưa có tài khoản) · google (vừa đăng nhập lần đầu) · link (khách vừa gắn Google) · rename (bị yêu cầu đổi tên) */
  function make(kind) {
    const { user, profile } = kind === 'guest' ? {} : state.account;
    const funny = `${any(WHO)} ${any(HOW)}`;
    ui.step = 'make';
    ui.make = {
      kind,
      withHandle: kind === 'google' || kind === 'link',
      auto: true, // mã @ còn đi theo tên hiển thị; người chơi tự gõ là thôi
      name: user?.setup?.name || funny,
      handle: '',
      face: kind === 'link' || kind === 'rename' ? profile.avatarId : any(faceIds()),
      bad: {},
      tips: [],
      checking: false,
      fine: false,
      reason: user?.setup?.reason || '',
    };
    render();
    ask(0);
    if (matchMedia('(hover: hover)').matches) setTimeout(() => { const el = document.getElementById('si-name'); el?.focus({ preventScroll: true }); el?.select(); }, 60);
  }
  const nameError = (v) => { const n = chars(v); return n < NAME.min ? `Tên cần ít nhất ${NAME.min} ký tự.` : n > NAME.max ? `Tên dài tối đa ${NAME.max} ký tự.` : ''; };

  /** Hỏi máy chủ tên và mã @ có dùng được không, sau khi ngừng gõ một nhịp. */
  function ask(wait = 350) {
    clearTimeout(askTimer);
    const m = ui.make;
    const turn = ++asked;
    const early = nameError(m.name);
    if (early) { m.checking = false; m.fine = false; return; }
    m.checking = true;
    askTimer = setTimeout(async () => {
      const body = { displayName: m.name, ...(m.withHandle ? { username: m.auto ? '' : m.handle } : {}) };
      const res = await api('/api/auth/check', { method: 'POST', body: JSON.stringify(body) }).catch(() => null);
      if (turn !== asked || ui.make !== m) return;
      m.checking = false;
      if (!res?.ok) return paintMake(); // mất mạng: không chặn, lúc bấm Vào chơi máy chủ kiểm lại
      m.bad = {};
      if (res.displayName.error) m.bad.name = res.displayName.error;
      if (m.withHandle) {
        const { value, error, suggest = [] } = res.username;
        m.tips = suggest;
        if (value) m.handle = value;
        else if (m.auto) { m.handle = suggest[0] || ''; m.tips = suggest.slice(1); }
        else m.bad.handle = error || 'Hãy chọn tên đăng ký.';
      }
      m.fine = !m.bad.name && !m.bad.handle;
      paintMake();
    }, wait);
  }
  /** Máy chủ từ chối lúc bấm Vào chơi: báo ngay dưới đúng ô. */
  function wrong(res) {
    const m = ui.make;
    const key = { displayName: 'name', username: 'handle' }[res.field];
    if (key) m.bad = { [key]: res.error }; else ui.note = res.error || 'Chưa tạo được, thử lại nhé.';
    if (res.suggest?.length) { m.tips = res.suggest; m.auto = false; }
    m.fine = false;
    render();
    if (key) document.getElementById(`si-${key}`)?.focus();
  }
  async function submit() {
    const m = ui.make;
    if (!m || ui.busy) return;
    const early = nameError(m.name);
    if (early) { m.bad = { name: early }; render(); return void document.getElementById('si-name')?.focus(); }
    if (m.kind === 'guest') return enter('/api/auth/guest', { displayName: m.name, avatarId: m.face }, '');
    ui.busy = true;
    ui.note = '';
    render();
    const res = await api('/api/auth/setup', { method: 'POST', body: JSON.stringify({ displayName: m.name, avatarId: m.face, ...(m.withHandle ? { username: m.handle } : {}) }) }).catch(() => ({ error: 'Mất kết nối, thử lại nhé.' }));
    ui.busy = false;
    if (res.bar) return showBar(res.bar);
    if (!res.ok) return wrong(res);
    state.account = res.account;
    done(m.kind === 'link' ? 'Đã gắn với Google. Xu, cấp và giờ chơi được giữ nguyên.' : `Xong rồi. Chào ${res.account.profile.displayName}!`);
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
    Object.assign(ui, { open: true, step: 'in', waiting: false, note: '', blocked: true });
    render();
  }

  /** Bấm nút Google. Cửa sổ phải mở ngay trong cú bấm, chờ lâu là trình duyệt chặn. */
  function start() {
    if (ui.busy || ui.waiting) return;
    if (pending()) return open(ui.then);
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
    config = { mode: res?.mode || 'off', googleClientId: res?.googleClientId || null, guests: res?.guests !== false };
    if (config.mode === 'google' && !isMember()) google().catch(() => {});
  }

  /** `then` là việc làm tiếp khi vào xong, `why` nói cho người chơi biết vì sao cần đăng nhập. */
  function open(then = null, why = '') {
    Object.assign(ui, { open: true, step: 'in', then: typeof then === 'function' ? then : null, why: String(why || ''), note: '', waiting: false, blocked: false, bar: null });
    if (pending()) return make(state.account.user.setup.nameOnly ? 'rename' : 'google');
    render();
    // Có thẻ phiên mà chưa nhận được tài khoản: lúc mở trang mất mạng, hoặc đang bị khóa. Hỏi lại trước khi bắt đăng nhập
    if (state.token && state.account?.isEphemeralGuest) restore().then((res) => { if (!ui.open || ui.step !== 'in') return; if (res.bar) showBar(res.bar); else if (res.ok) (pending() ? open(ui.then, ui.why) : done()); });
    // Client ID vừa được dán trong Studio thì nhận luôn, không bắt tải lại trang
    if (config.mode !== 'google') api('/api/auth/config').then((res) => { if (res?.mode && res.mode !== config.mode) { setup(res); if (ui.open) render(); } }).catch(() => {});
  }
  const close = () => { reset(); render(); };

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
    guest: () => make('guest'),
    back: () => { asked += 1; Object.assign(ui, { step: 'in', make: null, note: '' }); render(); },
    make: () => submit(),
    name: (el) => {
      const m = ui.make;
      if (!m) return;
      m.name = el.value;
      m.bad = m.auto ? {} : { handle: m.bad.handle };
      if (chars(m.name) > NAME.max) m.bad.name = nameError(m.name);
      m.fine = false;
      ask();
      paintMake();
    },
    handle: (el) => {
      const m = ui.make;
      if (!m) return;
      el.value = el.value.toLowerCase().replace(/^@+/, '').replace(/[^a-z0-9_]/g, '').slice(0, 20);
      Object.assign(m, { handle: el.value, auto: !el.value, fine: false, tips: [] });
      delete m.bad.handle;
      ask();
      paintMake();
    },
    tip: (el) => { Object.assign(ui.make, { handle: el.dataset.id, auto: false, tips: [], fine: false }); delete ui.make.bad.handle; ask(0); render(); },
    funny: () => { const m = ui.make; m.name = `${any(WHO, m.name.split(' ')[0])} ${any(HOW)}`; m.bad = {}; m.fine = false; ask(0); render(); },
    face: (el) => { ui.make.face = el.dataset.id; render(); },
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
    off: () => `${bigButton(true)}<p class="si-note">Đăng nhập Google chưa mở.${config.guests ? ' Bạn vẫn chơi được với tư cách khách.' : ' Bạn quay lại sau nhé.'}</p>`,
  };

  /* ---------- Vẽ ---------- */
  const faceOf = (id, size) => renderSquareAvatar({ src: avatarSrc(id), alt: '', frameId: 'frame_default', isCustom: String(id).startsWith('custom:'), size });
  const hintOf = {
    name: () => 'Mọi người thấy tên này. Không cần dùng tên thật.',
    handle: () => 'Bạn bè gõ mã này để tìm bạn.',
  };
  const stateOf = (key) => { const m = ui.make; return m.bad[key] ? 'bad' : m.checking ? 'wait' : m.fine ? 'ok' : ''; };
  const tipsHtml = () => ui.make.tips.map((t) => `<button type="button" data-si="tip" data-id="${esc(t)}">@${esc(t)}</button>`).join('');

  /** Đang gõ thì chỉ sửa mấy chỗ liên quan, không vẽ lại cả bảng nên con trỏ và bàn phím điện thoại đứng yên. */
  function paintMake() {
    const m = ui.make;
    const root = document.querySelector('.si-make');
    if (!m || !root) return;
    for (const key of ['name', 'handle']) {
      const box = root.querySelector(`[data-field="${key}"]`);
      if (!box) continue;
      box.dataset.state = stateOf(key);
      const input = box.querySelector('input');
      input.setAttribute('aria-invalid', String(Boolean(m.bad[key])));
      if (key === 'handle' && input !== document.activeElement) input.value = m.handle;
      const note = box.querySelector('.si-hint');
      const text = m.bad[key] || hintOf[key]();
      if (note.textContent !== text) note.textContent = text;
    }
    root.querySelector('[data-count]').textContent = `${chars(m.name)}/${NAME.max}`;
    const tips = root.querySelector('.si-tips');
    if (tips) { const html = m.bad.handle ? tipsHtml() : ''; if (tips.innerHTML !== html) tips.innerHTML = html; }
    root.querySelector('.si-card b').textContent = m.name.trim() || 'Tên của bạn';
    const at = root.querySelector('.si-card small');
    if (at && m.withHandle) at.textContent = m.handle ? `@${m.handle}` : '@…';
  }

  const TITLES = {
    guest: ['Tạo người chơi', 'Đặt tên, chọn ảnh rồi vào chơi ngay.'],
    google: ['Tạo người chơi', 'Đăng nhập xong rồi. Chọn tên để mọi người nhận ra bạn.'],
    link: ['Chọn tên đăng ký', 'Đã gắn với Google. Xu, cấp và giờ chơi được giữ nguyên.'],
    rename: ['Chọn tên khác', ''],
  };
  function renderMake() {
    const m = ui.make;
    const [title, lead] = TITLES[m.kind];
    const all = faceIds(); const faces = all.includes(m.face) ? all : [m.face, ...all];
    const second = m.kind === 'guest' ? button('Quay lại', { on: { 'data-si': 'back' } }) : button('Để sau', { on: CLOSE });
    return sheet({
      title,
      close: CLOSE,
      cls: 'si-sheet si-make',
      body: `
        <aside class="si-art si-show">
          <div class="si-card">${faceOf(m.face, 132)}<b>${esc(m.name.trim() || 'Tên của bạn')}</b><small>${m.withHandle ? `@${esc(m.handle || '…')}` : m.kind === 'guest' ? 'Tài khoản khách' : `@${esc(state.account.user.username)}`}</small></div>
          <p>Người khác thấy bạn như thế này</p>
        </aside>
        <form class="si-form" id="si-form" data-si="make" autocomplete="off" novalidate>
          <header><h3 class="pg-carve">${esc(title)}</h3><p>${esc(m.kind === 'rename' ? `Tên cũ đã được gỡ. ${m.reason}` : lead)}</p></header>
          <div class="si-field" data-field="name" data-state="${stateOf('name')}">
            <label for="si-name">Tên hiển thị</label><span class="si-count" data-count>${chars(m.name)}/${NAME.max}</span>
            <div class="si-input"><input class="pg-input" id="si-name" data-si="name" type="text" value="${esc(m.name)}" maxlength="40" enterkeyhint="${m.withHandle ? 'next' : 'go'}" autocapitalize="words" spellcheck="false" aria-describedby="si-name-hint" aria-invalid="${Boolean(m.bad.name)}" /><i aria-hidden="true"></i></div>
            ${button('Đổi gợi ý', { kind: 'chip', on: { 'data-si': 'funny' } })}
            <p class="si-hint" id="si-name-hint" aria-live="polite">${esc(m.bad.name || hintOf.name())}</p>
          </div>
          ${m.withHandle ? `
          <div class="si-field" data-field="handle" data-state="${stateOf('handle')}">
            <label for="si-handle">Tên đăng ký</label>
            <div class="si-input is-at"><input class="pg-input" id="si-handle" data-si="handle" type="text" inputmode="email" value="${esc(m.handle)}" maxlength="21" enterkeyhint="go" autocapitalize="none" autocorrect="off" spellcheck="false" aria-describedby="si-handle-hint" aria-invalid="${Boolean(m.bad.handle)}" /><i aria-hidden="true"></i></div>
            <p class="si-hint" id="si-handle-hint" aria-live="polite">${esc(m.bad.handle || hintOf.handle())}</p>
            <div class="si-tips">${m.bad.handle ? tipsHtml() : ''}</div>
          </div>` : ''}
          <fieldset class="si-faces"><legend>Ảnh đại diện</legend><div>
            ${faces.map((id) => `<button type="button" data-si="face" data-id="${esc(id)}" aria-pressed="${id === m.face}" aria-label="Chọn ảnh này"><img src="${esc(avatarSrc(id))}" alt="" loading="lazy" decoding="async" /></button>`).join('')}
          </div></fieldset>
          ${ui.note ? `<p class="si-note" role="alert">${esc(ui.note)}</p>` : ''}
        </form>`,
      foot: `${second}${button(ui.busy ? 'Đang tạo…' : m.kind === 'rename' ? 'Lưu tên mới' : 'Vào chơi', { kind: 'main', on: { form: 'si-form', disabled: ui.busy } }).replace('type="button"', 'type="submit"')}`,
    });
  }

  function renderBar() {
    const { kind, reason, until } = ui.bar;
    return sheet({
      title: kind === 'ip' ? 'Mạng này đang bị khóa' : 'Tài khoản đang bị khóa',
      close: CLOSE,
      cls: 'si-bar',
      body: `${icon('lock', 64)}
        <dl>${reason ? `<dt>Lý do</dt><dd>${esc(reason)}</dd>` : ''}<dt>Mở lại</dt><dd>${until ? esc(when(until)) : 'Khi người quản lý gỡ khóa'}</dd></dl>
        <p>${kind === 'ip' ? 'Thử mạng khác, hoặc nhắn người quản lý Tụ Bàn nếu bạn nghĩ đây là nhầm lẫn.' : 'Xu, cấp và bạn bè của bạn vẫn được giữ. Nhắn người quản lý Tụ Bàn nếu bạn nghĩ đây là nhầm lẫn.'}</p>`,
      foot: button('Đã hiểu', { kind: 'main', on: CLOSE }),
    });
  }

  function renderSheet() {
    if (!ui.open) return '';
    if (ui.step === 'make') return renderMake();
    if (ui.step === 'blocked') return renderBar();
    const linking = isSavedGuest();
    const lead = linking ? 'Gắn với Google để không mất xu, cấp và giờ chơi đang có.' : ui.why || 'Dùng Gmail của bạn, không cần tạo mật khẩu.';
    return sheet({
      title: linking ? 'Gắn tài khoản với Google' : 'Đăng nhập',
      close: CLOSE,
      cls: 'si-sheet',
      body: `
        <aside class="si-art"><ul>${PERKS.map(([ico, text]) => `<li>${icon(ico, 32)}<span>${esc(text)}</span></li>`).join('')}</ul></aside>
        <div class="si-door">
          <header><img class="si-mascot" src="${Assets.brandMark(104)}" width="104" height="104" alt="" />${LETTERS}</header>
          <p class="si-lead">${esc(lead)}</p>
          ${way[config.mode]()}
          ${ui.blocked ? `
            <div class="si-stuck" role="alert">
              <p><b>Trang này không mở được cửa sổ Google.</b> Hãy mở game bằng Chrome, Edge hoặc Safari. Nếu đang dùng một trong số đó, cho phép cửa sổ bật lên rồi bấm lại.</p>
              ${button('Sao chép địa chỉ game', { on: { 'data-si': 'copy' } })}
            </div>` : ''}
          ${ui.note ? `<p class="si-note" role="alert">${esc(ui.note)}</p>` : ''}
          ${linking || !config.guests ? '' : `
            <div class="si-or"><span>hoặc</span></div>
            ${button('Chơi với tư cách khách', { on: { 'data-si': 'guest' } })}
            <p class="si-small">Khách không có hạng. Đổi máy hoặc xóa trình duyệt là mất dữ liệu.</p>`}
        </div>`,
    });
  }

  return { setup, open, start, pending, showBar, renderSheet, offer, forget, isMember, isSavedGuest, isOpen: () => ui.open };
}
