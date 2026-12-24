/**
 * Màn Hồ sơ và bảng Sửa hồ sơ.
 *
 * Màn chia bốn mục: Tổng quan, Trận đấu, Hội chơi, Tài khoản; quản trị viên có thêm Hệ thống (máy chủ quyết định ai thấy).
 * Sửa hồ sơ làm trên bản nháp: chọn tới đâu xem trước tới đó, bấm Lưu mới gửi. Luật tên, mã @, lời giới thiệu, ảnh
 * nằm ở server/src/profile/identity.js; ở đây chỉ chặn sớm độ dài và báo lỗi máy chủ trả về ngay dưới ô sai.
 */
import { renderSquareAvatar } from '../components/avatar-frame.js?v=20270127a';
import { NAMEPLATE_CATALOG } from '../components/nameplate-catalog.js?v=20270127a';
import { playTime, toNext } from './play-level.js?v=20270127a';
import { avatar, button, cabinet, coins, delegate, empty, esc, facts, icon, num, panel, progress, row, sheet, tabs } from './page-kit.js?v=20270127a';
import { googleButton } from './sign-in.js?v=20270127a';

const NAME = { min: 2, max: 20 };
const HANDLE_MAX = 20;
const BIO_MAX = 120;
const SECTIONS = [['info', 'Thông tin'], ['photo', 'Ảnh'], ['frame', 'Khung'], ['plate', 'Biển tên']];
const FRAMES = [['frame_default', 'Đồng cổ điển'], ['frame_admiral', 'Đô đốc'], ['frame_pirate', 'Hải tặc đỏ'], ['frame_kraken', 'Kraken']];
const SAME_FRAME = { fr_brass_helm: 'frame_default', fr_teal_wave: 'frame_admiral' }; // khung cũ, cùng một hình
const PHOTO = { types: /^image\/(png|jpeg|gif|webp)$/, max: 2 * 1024 * 1024, side: 384, target: 120 * 1024 };
const REASONS = [[/ĐIỂM DANH|điểm danh/i, 'daily'], [/thắng|trận/i, 'swords'], [/mua/i, 'chest']];
const day = (v) => new Date(v).toLocaleDateString('vi-VN', { day: 'numeric', month: 'numeric', year: 'numeric' });
const when = (v) => new Date(v).toLocaleString('vi-VN', { day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' });
const len = (v) => [...String(v || '')].length;

/** "Chrome trên Windows" từ chuỗi nhận dạng của trình duyệt. */
function deviceName(ua = '') {
  const app = /Edg\//.test(ua) ? 'Edge' : /OPR\//.test(ua) ? 'Opera' : /Firefox\//.test(ua) ? 'Firefox' : /Chrome\//.test(ua) ? 'Chrome' : /Safari\//.test(ua) ? 'Safari' : '';
  const os = /iPhone|iPad/.test(ua) ? 'iPhone hoặc iPad' : /Android/.test(ua) ? 'Android' : /Windows/.test(ua) ? 'Windows' : /Mac OS/.test(ua) ? 'máy Mac' : /Linux/.test(ua) ? 'Linux' : '';
  return app && os ? `${app} trên ${os}` : app || os || 'Trình duyệt';
}

/** Cắt vuông giữa ảnh, thu về 384 điểm và nén. Ảnh động giữ nguyên để không mất chuyển động. */
async function packPhoto(file) {
  if (file.type === 'image/gif') {
    return new Promise((done, fail) => { const r = new FileReader(); r.onload = () => done(r.result); r.onerror = fail; r.readAsDataURL(file); });
  }
  const img = await createImageBitmap(file);
  const side = Math.min(img.width, img.height);
  const c = Object.assign(document.createElement('canvas'), { width: PHOTO.side, height: PHOTO.side });
  c.getContext('2d').drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, PHOTO.side, PHOTO.side);
  let out = '';
  for (let q = 0.88; q > 0.45; q -= 0.1) {
    out = c.toDataURL('image/webp', q);
    if (!out.startsWith('data:image/webp')) out = c.toDataURL('image/jpeg', q);
    if (out.length * 0.75 < PHOTO.target) break;
  }
  return out;
}

export function createProfile({ state, api, render, notify, games, friends, signIn, logout, isGuest, avatarSrc, isCustom, roleLabel, captains, walletOf, setCoins }) {
  const ui = { tab: 'overview', data: null, clans: null, clan: null, admin: false, ops: null, replay: null, edit: null, confirm: null };
  const member = () => signIn.isMember();
  const me = () => state.account;
  const face = (o = {}) => renderSquareAvatar({ src: avatarSrc(o.avatarId ?? me().profile.avatarId), alt: '', frameId: o.frameId ?? me().profile.frameId, isCustom: isCustom(o.avatarId ?? me().profile.avatarId), size: o.size });

  /* ---------- Tải ---------- */
  async function load() {
    if (isGuest()) return;
    const [dash, all, mine] = await Promise.all(['/api/dashboard', '/api/clans', '/api/clans/mine'].map((p) => api(p).catch(() => ({}))));
    if (dash.ok) Object.assign(ui, { data: dash.dashboard, admin: Boolean(dash.isAdmin) });
    if (all.ok) ui.clans = all.items || [];
    if (mine.ok) ui.clan = mine.clan || null;
    if (ui.admin && ui.tab === 'ops') await loadOps();
  }
  async function loadOps() {
    const [t, reports, gifts] = await Promise.all(['/api/ops/telemetry', '/api/ops/reports', '/api/ops/gift'].map((p) => api(p).catch(() => ({}))));
    ui.ops = t.ok ? { t: t.telemetry, reports: reports.items || [], gifts: gifts.items || [] } : null;
  }
  const reload = async () => { await load(); if (state.nav === 'profile') render(); };
  /** Gửi một thao tác, báo kết quả, rồi tải lại màn. */
  async function act(path, body, done) {
    const res = await api(path, { method: 'POST', body: JSON.stringify(body || {}) }).catch(() => ({ error: 'Mất kết nối, thử lại nhé.' }));
    notify(res.ok ? done(res) : res.error || 'Chưa làm được, thử lại nhé.');
    if (res.ok) await reload();
  }

  /* ---------- Sửa hồ sơ ---------- */
  const saved = () => {
    const { user, profile: p } = me();
    return { displayName: p.displayName || '', username: user.username || '', bio: p.bio || '', avatarId: p.avatarId, frameId: SAME_FRAME[p.frameId] || p.frameId || 'frame_default', nameplateId: p.nameplateId || 'np_default' };
  };
  const hasPendingPhoto = () => Boolean(ui.edit?.crop);
  const changed = () => { const s = saved(); return Object.fromEntries(Object.entries(ui.edit.draft).filter(([k, v]) => v !== s[k])); };
  const dirtyCount = () => Object.keys(changed()).length + (hasPendingPhoto() ? 1 : 0);

  /* ---------- Lịch sử 2 ảnh gần nhất (ưu tiên DB từ profile.avatarHistory, fallback localStorage cho Khách) ---------- */
  const histKey = () => `tb_avatar_hist_${me()?.user?.id || 'guest'}`;
  const getAvatarHistory = () => {
    const dbHist = me()?.profile?.avatarHistory;
    if (Array.isArray(dbHist) && dbHist.length) return dbHist.filter((u) => typeof u === 'string' && u).slice(0, 2);
    try { return JSON.parse(localStorage.getItem(histKey()) || '[]').filter((u) => typeof u === 'string' && u).slice(0, 2); }
    catch { return []; }
  };
  const pushAvatarHistory = (url) => {
    if (!url) return;
    const prev = getAvatarHistory().filter((u) => u !== url);
    try { localStorage.setItem(histKey(), JSON.stringify([url, ...prev].slice(0, 2))); } catch { /* quota */ }
  };

  /** Vẽ ảnh đã xoay/phóng/dịch ra canvas vuông 320x320 và xuất WebP dataUrl. */
  async function renderCroppedDataUrl(crop) {
    const img = await new Promise((resolve, reject) => {
      const i = new Image();
      i.crossOrigin = 'anonymous';
      i.onload = () => resolve(i);
      i.onerror = () => reject(new Error('Không đọc được ảnh để cắt.'));
      i.src = crop.src;
    });
    const OUT = 320;
    const cv = document.createElement('canvas');
    cv.width = OUT;
    cv.height = OUT;
    const c = cv.getContext('2d');
    c.fillStyle = '#120c08';
    c.fillRect(0, 0, OUT, OUT);
    c.save();
    c.translate(OUT / 2 + (crop.x / 100) * OUT, OUT / 2 + (crop.y / 100) * OUT);
    c.rotate(((crop.rot || 0) * Math.PI) / 180);
    const baseScale = Math.max(OUT / img.naturalWidth, OUT / img.naturalHeight);
    const s = baseScale * (crop.zoom || 1);
    c.drawImage(img, -img.naturalWidth * s / 2, -img.naturalHeight * s / 2, img.naturalWidth * s, img.naturalHeight * s);
    c.restore();
    return cv.toDataURL('image/webp', 0.9);
  }

  function edit(tab = 'info') {
    if (isGuest()) return signIn.open(() => edit(tab));
    ui.edit = { tab, draft: saved(), errors: {}, busy: false, photo: '', crop: null, confirmSave: false };
    render();
    if (!ui.data) reload();
  }
  const close = () => { ui.edit = null; render(); };

  function localErrors(d) {
    const e = {};
    const n = len(d.displayName.trim());
    if (n < NAME.min || n > NAME.max) e.displayName = `Tên hiển thị dài từ ${NAME.min} đến ${NAME.max} ký tự.`;
    if (member() && !/^[a-z0-9_]{3,20}$/.test(d.username) && d.username !== me().user.username) e.username = `Chỉ gồm chữ thường không dấu, số và dấu _, dài 3 đến ${HANDLE_MAX} ký tự.`;
    if (len(d.bio) > BIO_MAX) e.bio = `Tối đa ${BIO_MAX} ký tự.`;
    return e;
  }
  /** Đang gõ thì chỉ sửa đúng mấy chỗ liên quan, không vẽ lại cả bảng. */
  function refresh(field) {
    const { draft, errors } = ui.edit;
    const put = (sel, text) => { const el = document.querySelector(sel); if (el) el.textContent = text; };
    put(`[data-count="${field}"]`, countText(field, draft[field]));
    put(`[data-error="${field}"]`, errors[field] || '');
    document.getElementById(`pf-${field}`)?.setAttribute('aria-invalid', String(Boolean(errors[field])));
    document.querySelectorAll('.pf-look [data-name]').forEach((el) => { el.textContent = draft.displayName || 'Tên của bạn'; });
    put('.pf-look [data-handle]', `@${draft.username}`);
    const foot = document.querySelector('.pg-sheet-foot');
    if (foot) foot.innerHTML = footer();
  }
  async function save(confirmed = false) {
    const { draft } = ui.edit;
    ui.edit.errors = localErrors(draft);
    if (Object.keys(ui.edit.errors).length) { ui.edit.confirmSave = false; ui.edit.tab = 'info'; return render(); }
    if (!dirtyCount() || ui.edit.busy) return undefined;
    if (!confirmed) {
      ui.edit.confirmSave = true;
      return render();
    }
    ui.edit.confirmSave = false;
    ui.edit.busy = true;
    render();

    // Nếu có ảnh / góc ảnh mới thì xuất & tải lên trước khi lưu hồ sơ
    if (ui.edit.crop) {
      try {
        const dataUrl = ui.edit.crop.isGif ? ui.edit.crop.src : await renderCroppedDataUrl(ui.edit.crop);
        const upRes = await api('/api/profile/avatar', { method: 'POST', body: JSON.stringify({ dataUrl, filename: ui.edit.crop.filename || 'avatar.webp' }) });
        if (!upRes.ok) {
          ui.edit.busy = false;
          ui.edit.photo = upRes.error || 'Chưa tải được ảnh, thử lại nhé.';
          notify(ui.edit.photo);
          return render();
        }
        state.account = upRes.account;
        const newUrl = upRes.account.profile.customAvatarUrl;
        if (newUrl) pushAvatarHistory(newUrl);
        ui.edit.draft.avatarId = upRes.account.profile.avatarId;
        ui.edit.crop = null;
      } catch (err) {
        ui.edit.busy = false;
        notify(err.message || 'Không xử lý được ảnh đã chỉnh.');
        return render();
      }
    }

    const patch = changed();
    if (Object.keys(patch).length) {
      const res = await api('/api/profile', { method: 'PUT', body: JSON.stringify(patch) }).catch(() => ({ error: 'Mất kết nối, thử lại nhé.' }));
      if (!ui.edit) return undefined;
      if (!res.ok) {
        ui.edit.busy = false;
        if (['displayName', 'username', 'bio'].includes(res.field)) Object.assign(ui.edit, { errors: { [res.field]: res.error }, tab: 'info' });
        else notify(res.error || 'Chưa lưu được hồ sơ.');
        return render();
      }
      state.account = res.account;
    }
    ui.edit = null;
    notify('Đã xác nhận và lưu hồ sơ thành công.');
    render();
    return reload();
  }
  async function upload(file) {
    const bad = (text) => { if (ui.edit) { ui.edit.photo = text; render(); } };
    if (!PHOTO.types.test(file.type)) return bad('Chỉ nhận ảnh PNG, JPG, GIF hoặc WEBP.');
    if (file.type === 'image/gif' && file.size > PHOTO.max) return bad('Ảnh động nặng tối đa 2 MB.');
    const reader = new FileReader();
    reader.onload = () => {
      if (!ui.edit) return;
      ui.edit.crop = { src: reader.result, filename: file.name, isGif: file.type === 'image/gif', zoom: 1, rot: 0, x: 0, y: 0 };
      ui.edit.photo = file.type === 'image/gif' ? 'Ảnh động GIF đã sẵn sàng — bấm Lưu để xác nhận.' : 'Kéo hoặc dùng thanh trượt để căn góc ảnh, xong bấm Lưu.';
      render();
    };
    reader.onerror = () => bad('Không đọc được ảnh này. Hãy thử ảnh khác.');
    reader.readAsDataURL(file);
  }

  delegate('pf', {
    tab: (el) => { ui.tab = el.dataset.id; render(); if (ui.tab === 'ops') loadOps().then(render); },
    login: () => signIn.start(),
    logout: () => logout(),
    edit: (el) => edit(el.dataset.id || 'info'),
    close,
    save: () => save(false),
    'save-confirm': () => save(true),
    'save-cancel': () => { ui.edit.confirmSave = false; render(); },
    'crop-open': () => {
      const own = me().profile.customAvatarUrl;
      if (!own) return;
      ui.edit.crop = { src: own, filename: 'avatar.webp', isGif: /\.gif(\?|$)/i.test(own), zoom: 1, rot: 0, x: 0, y: 0 };
      ui.edit.photo = 'Chỉnh góc, thu phóng và vị trí ảnh rồi bấm Lưu.';
      render();
    },
    'crop-rot': (el) => {
      if (!ui.edit?.crop) return;
      const step = Number(el.dataset.step || 90);
      ui.edit.crop.rot = ((ui.edit.crop.rot + step + 180) % 360) - 180;
      render();
    },
    'crop-reset': () => {
      if (!ui.edit?.crop) return;
      Object.assign(ui.edit.crop, { zoom: 1, rot: 0, x: 0, y: 0 });
      render();
    },
    'crop-step-zoom': (el) => {
      if (!ui.edit?.crop) return;
      const d = Number(el.dataset.step || 0.15);
      ui.edit.crop.zoom = Math.min(3, Math.max(1, Math.round((ui.edit.crop.zoom + d) * 100) / 100));
      render();
    },
    'crop-val': (el) => {
      if (!ui.edit?.crop) return;
      ui.edit.crop[el.dataset.prop] = Number(el.value);
      const preview = document.querySelector('.pf-crop-box img');
      if (preview) {
        const c = ui.edit.crop;
        preview.style.transform = `translate(${c.x}%, ${c.y}%) rotate(${c.rot}deg) scale(${c.zoom})`;
      }
      const lbl = document.querySelector(`[data-crop-label="${el.dataset.prop}"]`);
      if (lbl) lbl.textContent = el.dataset.prop === 'zoom' ? `${Number(el.value).toFixed(2)}×` : (el.dataset.prop === 'rot' ? `${el.value}°` : `${el.value}%`);
    },
    'crop-close': () => { if (ui.edit) { ui.edit.crop = null; ui.edit.photo = ''; render(); } },
    'hist-pick': (el) => {
      const url = el.dataset.url;
      if (!url || !ui.edit) return;
      ui.edit.crop = { src: url, filename: 'avatar.webp', isGif: /\.gif(\?|$)/i.test(url), zoom: 1, rot: 0, x: 0, y: 0 };
      ui.edit.photo = 'Đã chọn lại ảnh gần đây — kéo để căn góc rồi bấm Lưu.';
      render();
    },
    section: (el) => { ui.edit.tab = el.dataset.id; render(); },
    text: (el) => {
      const { field } = el.dataset;
      const { draft, errors } = ui.edit;
      if (field === 'username') el.value = el.value.toLowerCase().replace(/[^a-z0-9_]/g, '');
      draft[field] = field === 'bio' ? el.value.replace(/\n/g, ' ') : el.value;
      if (errors[field]) { const now = localErrors(draft)[field]; if (now) errors[field] = now; else delete errors[field]; }
      refresh(field);
    },
    pick: (el) => { ui.edit.draft[el.dataset.field] = el.dataset.id; render(); },
    photo: () => (member() ? document.getElementById('pf-file')?.click() : signIn.open()),
    file: (el) => { const file = el.files?.[0]; if (file) upload(file); },
    replay: async (el) => {
      const res = await api(`/api/matches/${encodeURIComponent(el.dataset.id)}/replay`).catch(() => ({}));
      if (!res.ok) return notify(res.error || 'Chưa mở được trận này.');
      ui.replay = res.replay;
      return render();
    },
    'replay-close': () => { ui.replay = null; render(); },
    'confirm-cancel': () => { ui.confirm = null; render(); },
    'confirm-ok': () => { const fn = ui.confirm?.run; ui.confirm = null; render(); return fn?.(); },
    revoke: () => {
      ui.confirm = {
        title: 'Đăng xuất máy khác',
        text: 'Tất cả các thiết bị khác đang đăng nhập tài khoản này sẽ bị đăng xuất ngay.',
        okLabel: 'Đăng xuất hết',
        run: () => act('/api/sessions/revoke-others', null, (r) => `Đã đăng xuất ${r.removed} máy khác.`),
      };
      render();
    },
    'clan-new': (el) => act('/api/clans/create', { name: el.elements.name.value, tag: el.elements.tag.value }, (r) => `Đã lập hội [${r.clan.tag}] ${r.clan.name}.`),
    'clan-join': (el) => act('/api/clans/join', { clanId: el.dataset.id }, (r) => `Đã vào hội [${r.clan.tag}].`),
    'clan-leave': () => {
      ui.confirm = {
        title: 'Rời hội chơi',
        text: 'Bạn có chắc chắn muốn rời hội chơi hiện tại không?',
        okLabel: 'Rời hội',
        run: () => act('/api/clans/leave', null, () => 'Đã rời hội.'),
      };
      render();
    },
    backup: () => act('/api/ops/backup', null, (r) => `Đã sao lưu: ${r.backup.filename}`),
    gift: (el) => act('/api/ops/gift/create', { code: el.elements.code.value.trim(), rewardCoins: Number(el.elements.coins.value), maxUses: Number(el.elements.max.value) }, (r) => `Đã tạo mã ${r.giftCode.code}.`),
    report: (el) => act('/api/ops/reports/resolve', { reportId: el.dataset.id, status: el.dataset.status }, () => 'Đã cập nhật báo cáo.'),
  });
  // Ô chọn tệp phát "change", không phải "input", khi chọn lại đúng tệp cũ
  document.addEventListener('change', (e) => { if (e.target.id === 'pf-file') e.target.value = ''; });

  // Kéo chuột / vuốt tay trực tiếp trong khung cắt ảnh kiểu Facebook
  let dragState = null;
  document.addEventListener('pointerdown', (e) => {
    const box = e.target.closest?.('.pf-crop-box');
    if (!box || !ui.edit?.crop || ui.edit.crop.isGif) return;
    e.preventDefault();
    box.setPointerCapture?.(e.pointerId);
    box.classList.add('is-dragging');
    dragState = { box, sx: e.clientX, sy: e.clientY, ox: ui.edit.crop.x, oy: ui.edit.crop.y };
  });
  document.addEventListener('pointermove', (e) => {
    if (!dragState || !ui.edit?.crop) return;
    const rect = dragState.box.getBoundingClientRect();
    const dxPct = ((e.clientX - dragState.sx) / Math.max(1, rect.width)) * 100;
    const dyPct = ((e.clientY - dragState.sy) / Math.max(1, rect.height)) * 100;
    ui.edit.crop.x = Math.round(Math.max(-45, Math.min(45, dragState.ox + dxPct)));
    ui.edit.crop.y = Math.round(Math.max(-45, Math.min(45, dragState.oy + dyPct)));
    const img = dragState.box.querySelector('img');
    if (img) {
      const c = ui.edit.crop;
      img.style.transform = `translate(${c.x}%, ${c.y}%) rotate(${c.rot}deg) scale(${c.zoom})`;
    }
  });
  const endDrag = () => {
    if (!dragState) return;
    dragState.box.classList.remove('is-dragging');
    dragState = null;
  };
  document.addEventListener('pointerup', endDrag);
  document.addEventListener('pointercancel', endDrag);
  document.addEventListener('wheel', (e) => {
    const box = e.target.closest?.('.pf-crop-box');
    if (!box || !ui.edit?.crop || ui.edit.crop.isGif) return;
    e.preventDefault();
    const step = e.deltaY < 0 ? 0.1 : -0.1;
    ui.edit.crop.zoom = Math.min(3, Math.max(1, Math.round((ui.edit.crop.zoom + step) * 100) / 100));
    const img = box.querySelector('img');
    if (img) {
      const c = ui.edit.crop;
      img.style.transform = `translate(${c.x}%, ${c.y}%) rotate(${c.rot}deg) scale(${c.zoom})`;
    }
    const slider = document.querySelector('.pf-crop-zoom input[type="range"]');
    if (slider) slider.value = String(ui.edit.crop.zoom);
  }, { passive: false });

  /* ---------- Đầu trang ---------- */
  function head() {
    const { user, profile: p } = me();
    const s = ui.data?.summary;
    const friendCount = state.friends?.friends?.length || 0;
    const top = user.games?.[0];
    const best = s?.best;
    const stats = [
      ['Thắng', s ? `${num(s.wins)}/${num(s.gamesPlayed)}` : `${num(user.wins)}/${num(user.gamesPlayed)}`, 'trận'],
      ['Tỉ lệ thắng', `${s?.winRate ?? 0}%`, s?.gamesPlayed ? '' : 'chưa có trận'],
      ['Giờ chơi', playTime(s?.playSeconds || 0), top ? `${games.nameOf(top.gameId)} cấp ${top.level}` : ''],
      ['Điểm hạng', member() ? (best ? num(best.elo) : 'Chưa có') : 'Cần đăng nhập', member() && best ? games.nameOf(best.gameId) : ''],
      ['Điểm danh', `${num(s?.streak || 0)} ngày`, 'liên tiếp'],
    ];
    return `
      <div class="pg-cab pf-head">
        <div class="pf-id">
          <button type="button" class="pf-face" data-pf="edit" data-id="photo" aria-label="Đổi ảnh đại diện">${face({ size: 'var(--face)' })}</button>
          <div class="pf-who">
            <h2>${esc(p.displayName || 'Người chơi')}</h2>
            <p class="pf-handle">${isGuest() ? 'Bạn đang xem với tư cách khách' : `@${esc(user.username)}`}</p>
            ${p.bio ? `<p class="pf-bio">${esc(p.bio)}</p>` : ''}
            ${isGuest() ? '' : facts([['friends', `${num(friendCount)} bạn bè`], ['anchor', ui.clan ? `Hội ${ui.clan.name}` : ''], ['daily', user.createdAt ? `Vào Tụ Bàn ${day(user.createdAt)}` : '']])}
          </div>
          <div class="pf-acts">
            ${member() ? '' : googleButton('Đăng nhập bằng Google', { 'data-pf': 'login' })}
            ${isGuest() ? '' : button('Sửa hồ sơ', { kind: member() ? 'main' : '', on: { 'data-pf': 'edit' } })}
          </div>
        </div>
        ${member() ? '' : `<p class="pf-warn">${isGuest() ? 'Đăng nhập để có tên riêng, xu, cấp và hạng.' : 'Tài khoản khách chỉ nằm trên máy này. Đăng nhập Google để không mất xu, cấp và bạn bè.'}</p>`}
        ${isGuest() ? '' : `<dl class="pf-stats">${stats.map(([label, value, note]) => `<div><dt>${label}</dt><dd>${esc(value)}</dd><small>${esc(note)}</small></div>`).join('')}</dl>`}
      </div>`;
  }

  /* ---------- Các mục ---------- */
  function overview() {
    const mine = me().user.games || [];
    const others = games.list().filter((g) => !mine.some((x) => x.gameId === g.id));
    const pals = state.friends?.friends || [];
    const badges = (state.missions?.achievements || []);
    const won = badges.filter((a) => a.unlocked);
    return `<div class="pg-cols is-wide-left">
      ${cabinet([
        panel({
          title: 'Trò đã chơi', count: `${mine.length}/${games.list().length}`,
          body: mine.length ? `<ul class="pf-levels">${mine.map((g) => {
            const rank = member() ? me().user.ranks?.[g.gameId] : null;
            return `<li><img src="${esc(games.flatBox(g.gameId))}" alt="" /><div><h4>${esc(games.nameOf(g.gameId))}<b>Cấp ${g.level}</b></h4>${progress(g.into, g.need, { label: `Cấp ${esc(games.nameOf(g.gameId))}` })}<small>${playTime(g.seconds)}${rank ? `, thắng ${num(rank.wins)}/${num(rank.gamesPlayed)} trận hạng` : ''}</small><small>${toNext(g)}</small></div></li>`;
          }).join('')}</ul>` : empty({ ico: 'play', title: 'Chưa chơi trò nào', text: 'Mỗi giờ chơi một trò là lên một cấp ở trò đó.', actions: button('Về sảnh chọn trò', { kind: 'main', on: { 'data-nav': 'play' } }) }),
        }),
        others.length ? `<div class="pf-unplayed" aria-label="Trò chưa chơi">${others.map((g) => `<img src="${esc(games.flatBox(g.id))}" alt="${esc(g.name)}" title="${esc(g.name)}" />`).join('')}</div>` : '',
      ])}
      ${cabinet([
        panel({ title: 'Thành tựu', count: `${won.length}/${badges.length}`, aside: button('Xem hết', { kind: 'chip', on: { 'data-nav': 'daily' } }), body: won.length ? `<ul class="pf-badges">${won.slice(0, 6).map((a) => `<li>${icon('rank', 26)}<span>${esc(a.title)}</span></li>`).join('')}</ul>` : '<p class="pg-hint">Chơi trận đầu tiên để mở thành tựu đầu tiên.</p>' }),
        panel({
          title: 'Bạn bè', count: pals.length || '', aside: button(pals.length ? 'Xem hết' : 'Thêm bạn', { kind: 'chip', on: { 'data-dock': 'friends' } }),
          body: pals.length ? `<div class="pg-list">${pals.slice(0, 4).map((f) => row({ lead: avatar(avatarSrc(f.avatarId), { size: 42 }), title: f.displayName, sub: f.top ? `${games.nameOf(f.top.gameId)} cấp ${f.top.level}` : `@${f.username}` })).join('')}</div>` : '<p class="pg-hint">Kết bạn để rủ nhau vào bàn nhanh hơn.</p>',
        }),
      ])}
    </div>`;
  }

  const share = (list, name) => `<ul class="pf-share">${list.map((x) => `<li><span>${esc(name(x))}</span>${progress(x.wins, x.played, { label: `Tỉ lệ thắng ${esc(name(x))}` })}<b>${num(x.wins)}/${num(x.played)}</b></li>`).join('')}</ul>`;
  function matches() {
    const d = ui.data;
    if (!d) return '<p class="pg-wait">Đang tải các trận…</p>';
    if (!d.recentMatches.length) return cabinet([empty({ ico: 'swords', title: 'Chưa có trận nào', text: 'Chơi xong một trận là trận đó hiện ở đây, xem lại được từng lượt.', actions: button('Về sảnh', { kind: 'main', on: { 'data-nav': 'play' } }) })]);
    return `<div class="pg-cols is-wide-left">
      ${cabinet([panel({
        title: 'Trận gần đây', count: d.recentMatches.length, unit: 'trận',
        body: `<ul class="pf-matches">${d.recentMatches.map((m) => `
          <li class="${m.won ? 'is-won' : ''}"><strong>${m.won ? 'Thắng' : 'Thua'}</strong><span><b>${esc(roleLabel(m.role))}${m.captain && m.captain !== '—' ? `, ${esc(m.captain)}` : ''}</b><small>${m.endedAt ? `${when(m.endedAt)}, ` : ''}${num(m.rounds)} vòng</small></span>${button('Xem lại', { kind: 'chip', on: { 'data-pf': 'replay', 'data-id': m.id } })}</li>`).join('')}</ul>`,
      })])}
      ${cabinet([
        panel({ title: 'Theo vai', body: `<p class="pg-hint">Số trận thắng trên số trận đã chơi, tính ${d.recentMatches.length} trận gần nhất.</p>${share(d.byRole, (r) => roleLabel(r.role))}` }),
        d.byCaptain.length ? panel({ title: 'Theo thuyền trưởng', body: share(d.byCaptain, (c) => c.name) }) : '',
      ])}
    </div>`;
  }

  function clans() {
    if (!ui.clans) return '<p class="pg-wait">Đang tải các hội…</p>';
    const mine = ui.clan;
    const others = ui.clans.filter((c) => c.id !== mine?.id);
    return cabinet([
      mine ? panel({
        title: `${mine.name}`, count: `[${mine.tag}]`, aside: button('Rời hội', { kind: 'chip', on: { 'data-pf': 'clan-leave' } }),
        body: `<div class="pg-list pf-two">${mine.members.map((m) => row({ lead: m.isLeader ? icon('crown', 32) : icon('profile', 32), title: m.displayName, sub: m.isLeader ? 'Trưởng hội' : `@${m.username}`, actions: `<span class="pg-note">${num(m.elo)} điểm</span>` })).join('')}</div>`,
      }) : panel({
        title: 'Lập hội mới',
        body: `<form class="pf-clan" data-pf="clan-new"><input class="pg-input" id="pf-clan-name" name="name" placeholder="Tên hội, từ 3 ký tự" minlength="3" maxlength="32" aria-label="Tên hội" required /><input class="pg-input" id="pf-clan-tag" name="tag" placeholder="Ký hiệu" minlength="2" maxlength="5" aria-label="Ký hiệu hội, 2 đến 5 chữ" required /><button type="submit" class="pg-btn is-main">Lập hội</button></form>`,
      }),
      panel({
        title: mine ? 'Các hội khác' : 'Hội đang mở', count: others.length || '',
        body: others.length ? `<div class="pg-list pf-two">${others.map((c) => row({ lead: icon('anchor', 34), title: `[${c.tag}] ${c.name}`, sub: `Trưởng hội ${c.leaderName}, ${c.memberCount}/30 người`, actions: mine ? '' : button('Vào hội', { kind: 'chip', on: { 'data-pf': 'clan-join', 'data-id': c.id } }) })).join('')}</div>` : '<p class="pg-hint">Chưa có hội nào khác.</p>',
      }),
    ]);
  }

  function account() {
    const { user } = me();
    const d = ui.data;
    const wait = d?.handleWaitUntil;
    const sessions = d?.sessions || [];
    return `<div class="pg-cols">
      ${cabinet([
        panel({
          title: 'Đăng nhập',
          body: `<div class="pg-list">
            ${member() ? row({ lead: icon('check', 34), title: 'Google', sub: `${user.email}. Chỉ mình bạn thấy địa chỉ này.` }) : row({ lead: icon('lock', 34), title: 'Tài khoản khách', sub: 'Chỉ nằm trên máy này.', actions: googleButton('Đăng nhập', { 'data-pf': 'login' }) })}
            ${row({ lead: icon('profile', 34), title: `@${user.username}`, sub: !member() ? 'Đăng nhập Google để đổi tên đăng ký.' : wait ? `Đổi được lại từ ngày ${day(wait)}.` : 'Bạn bè tìm bạn bằng tên này. Đổi xong phải chờ 14 ngày mới đổi tiếp.', actions: member() && !wait ? button('Đổi', { kind: 'chip', on: { 'data-pf': 'edit' } }) : '' })}
          </div>`,
        }),
        panel({
          title: 'Máy đang đăng nhập', count: sessions.length || '', aside: sessions.length > 1 ? button('Đăng xuất máy khác', { kind: 'chip', on: { 'data-pf': 'revoke' } }) : '',
          body: `<div class="pg-list">${sessions.map((s) => row({ lead: icon(/Android|iPhone/.test(s.userAgent) ? 'phone' : 'globe', 32), title: deviceName(s.userAgent), sub: s.isCurrent ? 'Máy này, đang dùng' : `Dùng lần cuối ${when(s.lastSeenAt)}` })).join('')}</div>`,
        }),
        `<div class="pf-out">${button('Đăng xuất', { kind: 'danger', on: { 'data-pf': 'logout' } })}</div>`,
      ])}
      ${cabinet([panel({
        title: 'Sổ xu', aside: coins(walletOf().gold),
        body: d?.ledger.length ? `<div class="pg-list">${d.ledger.slice(0, 10).map((l) => row({ lead: icon(REASONS.find(([re]) => re.test(l.reason))?.[1] || 'coin', 30), title: l.reason, sub: l.createdAt ? when(l.createdAt) : '', actions: `<b class="pf-delta ${l.delta < 0 ? 'is-out' : ''}">${l.delta > 0 ? '+' : ''}${num(l.delta)}</b>` })).join('')}</div>` : '<p class="pg-hint">Chưa có lần cộng hay trừ xu nào.</p>',
      })])}
    </div>`;
  }

  const backupNote = (b) => (b.error ? `Lỗi: ${b.error}` : b.copyError ? 'Chưa chép được ra ngoài' : b.latestAt ? `Gần nhất ${new Date(b.latestAt).toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' })}` : 'Chưa có');
  function ops() {
    if (!ui.ops) return '<p class="pg-wait">Đang đọc máy chủ…</p>';
    const { t, reports, gifts } = ui.ops;
    const cell = (label, value, note = '') => `<div><dt>${label}</dt><dd>${esc(value)}</dd><small>${esc(note)}</small></div>`;
    return `
      ${cabinet([panel({
        title: 'Máy chủ', aside: button('Sao lưu ngay', { kind: 'chip', on: { 'data-pf': 'backup' } }),
        body: `<dl class="pf-stats">${cell('Đang nối', num(t.live.onlineConnections), `${num(t.live.onlineUsers)} người`)}${cell('Bộ nhớ', `${num(t.memoryMB.rss)} MB`)}${cell('Ảnh tải lên', `${t.avatarDisk.totalMB} MB`, `${num(t.avatarDisk.fileCount)} ảnh`)}${cell('Bản sao lưu', num(t.backups.count), backupNote(t.backups))}${cell('Chạy liên tục', playTime(t.uptimeSec))}</dl>`,
      })])}
      <div class="pg-cols">
        ${cabinet([panel({
          title: 'Mã quà tặng', count: gifts.length || '',
          body: `<form class="pf-gift" data-pf="gift">
              <label>Mã<input class="pg-input" id="pf-gift-code" name="code" placeholder="NOEL2026" maxlength="24" required /></label>
              <label>Số xu<input class="pg-input" id="pf-gift-coins" name="coins" type="number" min="10" max="10000" value="200" /></label>
              <label>Số lượt<input class="pg-input" id="pf-gift-max" name="max" type="number" min="1" max="10000" value="50" /></label>
              <button type="submit" class="pg-btn is-main">Tạo mã</button>
            </form>
            <div class="pg-list">${gifts.slice(0, 8).map((g) => row({ title: g.code, sub: `Đã dùng ${(g.usedBy || []).length}/${g.maxUses} lượt`, actions: coins(g.rewardCoins) })).join('')}</div>`,
        })])}
        ${cabinet([panel({
          title: 'Báo cáo', count: reports.filter((r) => r.status === 'open').length || '',
          body: reports.length ? `<div class="pg-list">${reports.slice(0, 8).map((r) => row({ title: r.reason, sub: r.detail || '', actions: r.status === 'open' ? button('Đã xử lý', { kind: 'chip', on: { 'data-pf': 'report', 'data-id': r.id, 'data-status': 'resolved' } }) + button('Bỏ qua', { kind: 'quiet', on: { 'data-pf': 'report', 'data-id': r.id, 'data-status': 'dismissed' } }) : '<span class="pg-note">Đã xong</span>' })).join('')}</div>` : '<p class="pg-hint">Không có báo cáo nào.</p>',
        })])}
      </div>`;
  }

  function renderPage() {
    const list = [['overview', 'Tổng quan', overview], ['matches', 'Trận đấu', matches], ['clans', 'Hội chơi', clans], ['account', 'Tài khoản', account], ...(ui.admin ? [['ops', 'Hệ thống', ops]] : [])];
    const now = list.find(([id]) => id === ui.tab) || list[0];
    return `
      <div class="hub-page-shell pg pf">
        ${head()}
        ${isGuest() ? '' : `${tabs(list, now[0], (id) => ({ 'data-pf': 'tab', 'data-id': id }), { label: 'Mục của hồ sơ', cls: 'pf-tabs' })}${now[2]()}`}
      </div>`;
  }

  /* ---------- Bảng sửa ---------- */
  const countText = (field, v) => `${len(v)}/${{ displayName: NAME.max, username: HANDLE_MAX, bio: BIO_MAX }[field]}`;
  function field(key, label, note, control) {
    const { draft, errors } = ui.edit;
    return `<div class="pf-field"><label for="pf-${key}">${label}</label><em data-count="${key}">${countText(key, draft[key])}</em>${control}<small>${note}</small><small class="pf-error" data-error="${key}" role="alert">${esc(errors[key] || '')}</small></div>`;
  }
  const input = (key, o = {}) => `<input class="pg-input" id="pf-${key}" data-pf="text" data-field="${key}" value="${esc(ui.edit.draft[key])}" maxlength="${o.max}" autocomplete="off" ${o.off ? 'disabled' : ''} aria-invalid="${Boolean(ui.edit.errors[key])}" ${o.more || ''} />`;

  const choice = (key, id, html, name, cls = '') => {
    const on = ui.edit.draft[key] === id;
    return `<button type="button" class="pf-opt ${cls}" data-pf="pick" data-field="${key}" data-id="${esc(id)}" aria-pressed="${on}">${html}<span>${esc(name)}</span></button>`;
  };
  const SECTION = {
    info: () => {
      const wait = ui.data?.handleWaitUntil;
      return `
        ${field('displayName', 'Tên hiển thị', 'Mọi người thấy tên này ở bàn chơi. Không dùng đường dẫn, email hay số điện thoại.', input('displayName', { max: NAME.max }))}
        ${field('username', 'Tên đăng ký', !member() ? 'Đăng nhập Google để đổi.' : wait ? `Bạn đổi được lại từ ngày ${day(wait)}.` : 'Bạn bè tìm bạn bằng tên này. Đổi xong phải chờ 14 ngày mới đổi tiếp.', `<span class="pf-at">@</span>${input('username', { max: HANDLE_MAX, off: !member() || Boolean(wait), more: 'autocapitalize="none" spellcheck="false"' })}`)}
        ${field('bio', 'Lời giới thiệu', member() ? 'Hiện dưới tên trong hồ sơ của bạn.' : 'Đăng nhập Google để viết.', `<textarea class="pg-input" id="pf-bio" data-pf="text" data-field="bio" rows="3" maxlength="${BIO_MAX}" ${member() ? '' : 'disabled'} placeholder="Ví dụ: hay chơi buổi tối, thích trò ẩn vai">${esc(ui.edit.draft.bio)}</textarea>`)}
        ${member() ? '' : `<div class="pf-need">${googleButton('Đăng nhập bằng Google', { 'data-pf': 'login' })}</div>`}`;
    },
    photo: () => {
      const own = me().profile.customAvatarUrl;
      const crop = ui.edit.crop;
      const history = getAvatarHistory();
      const pic = (src, cls = '') => `<img class="${cls}" src="${esc(src)}" alt="" loading="lazy" />`;
      const cropperHtml = crop ? `
        <div class="pf-crop-panel is-fb">
          <div class="pf-crop-head">
            <b>Kéo ảnh để căn chỉnh</b>
            <button type="button" class="pg-btn" data-pf="crop-close">Đóng</button>
          </div>
          <div class="pf-crop-fb-stage">
            <div class="pf-crop-box">
              <img src="${esc(crop.src)}" alt="Xem trước cắt ảnh" draggable="false" style="transform:translate(${crop.x}%, ${crop.y}%) rotate(${crop.rot}deg) scale(${crop.zoom})" />
              <div class="pf-crop-grid" aria-hidden="true"></div>
            </div>
            <small class="pf-crop-tip">Giữ chuột / chạm kéo để di chuyển · Cuộn chuột để phóng to</small>
            ${crop.isGif ? '<p class="pg-hint">Ảnh động GIF giữ nguyên chuyển động — bấm Lưu để xác nhận.</p>' : `
              <div class="pf-crop-zoom">
                <button type="button" class="pg-btn" data-pf="crop-step-zoom" data-step="-0.15" aria-label="Thu nhỏ">−</button>
                <input type="range" min="1" max="3" step="0.05" value="${crop.zoom}" data-pf="crop-val" data-prop="zoom" aria-label="Thu phóng" />
                <button type="button" class="pg-btn" data-pf="crop-step-zoom" data-step="0.15" aria-label="Phóng to">+</button>
              </div>
              <div class="pf-crop-btns">
                <button type="button" class="pg-btn" data-pf="crop-rot" data-step="-90">↺ Xoay trái</button>
                <button type="button" class="pg-btn" data-pf="crop-rot" data-step="90">↻ Xoay phải</button>
                <button type="button" class="pg-btn" data-pf="crop-reset">Đặt lại</button>
              </div>`}
          </div>
        </div>` : '';
      const histHtml = history.length ? `
        <h4>2 ảnh gần nhất</h4>
        <div class="pf-opts pf-hist-row">
          ${history.map((u, idx) => `<button type="button" class="pf-opt" data-pf="hist-pick" data-url="${esc(u)}">${pic(u)}<span>Gần đây #${idx + 1}</span></button>`).join('')}
        </div>` : '';
      return `
        <h4>Ảnh của bạn</h4>
        <div class="pf-opts">
          ${own ? choice('avatarId', `custom:${own}`, pic(own), 'Ảnh đã tải lên') : ''}
          ${own && member() ? `<button type="button" class="pf-opt is-add" data-pf="crop-open">${icon('gear', 34)}<span>Chỉnh góc ảnh</span></button>` : ''}
          <button type="button" class="pf-opt is-add" data-pf="photo">${icon(member() ? 'people' : 'lock', 40)}<span>${member() ? (own ? 'Tải ảnh khác' : 'Tải ảnh lên') : 'Cần đăng nhập Google'}</span></button>
          <input type="file" id="pf-file" data-pf="file" accept="image/png,image/jpeg,image/gif,image/webp" hidden />
        </div>
        ${cropperHtml}
        ${histHtml}
        <p class="pg-hint" role="status">${esc(ui.edit.photo || 'Ảnh vuông đẹp nhất. PNG, JPG, WEBP, hoặc ảnh động GIF tới 2 MB.')}</p>
        <h4>Thuyền trưởng</h4>
        <div class="pf-opts">${captains().map(([id, name]) => choice('avatarId', id, pic(avatarSrc(id), 'is-pixel'), name)).join('')}</div>
        <h4>Phe</h4>
        <div class="pf-opts">${(state.avatarItems || []).filter((i) => i.category === 'base_avatar').map((i) => choice('avatarId', i.id, pic(avatarSrc(i.id), 'is-pixel'), i.name)).join('')}</div>`;
    },
    frame: () => `<div class="pf-opts is-frames">${FRAMES.map(([id, name]) => choice('frameId', id, face({ avatarId: ui.edit.draft.avatarId, frameId: id, size: 96 }), name)).join('')}</div>`,
    plate: () => `<p class="pg-hint">Màu của hàng ghế mang tên bạn trong phòng chờ.</p><div class="pf-plates">${NAMEPLATE_CATALOG.map((np) => `<button type="button" class="pf-plate ${np.cls}" style="--np:${np.accent}" data-pf="pick" data-field="nameplateId" data-id="${np.id}" aria-pressed="${ui.edit.draft.nameplateId === np.id}">${face({ avatarId: ui.edit.draft.avatarId, frameId: ui.edit.draft.frameId, size: 46 })}<span><b>${esc(np.nameVi)}</b><small>${esc(np.descVi)}</small></span></button>`).join('')}</div>`,
  };

  function look() {
    const { draft } = ui.edit;
    const np = NAMEPLATE_CATALOG.find((x) => x.id === draft.nameplateId) || NAMEPLATE_CATALOG[0];
    return `
      <aside class="pf-look" aria-label="Xem trước">
        ${face({ avatarId: draft.avatarId, frameId: draft.frameId, size: 'var(--face)' })}
        <div class="pf-look-id"><b data-name>${esc(draft.displayName)}</b><small data-handle>@${esc(draft.username)}</small></div>
        <div class="pf-look-seat"><small>Ở phòng chờ</small><div class="pf-plate ${np.cls}" style="--np:${np.accent}">${face({ avatarId: draft.avatarId, frameId: draft.frameId, size: 40 })}<span><b data-name>${esc(draft.displayName)}</b><small>Sẵn sàng</small></span></div></div>
      </aside>`;
  }
  function footer() {
    const n = dirtyCount();
    if (ui.edit.confirmSave) {
      return `<span class="pf-confirm-msg">Xác nhận lưu ${hasPendingPhoto() ? 'ảnh đại diện & ' : ''}thông tin hồ sơ?</span>${button('Quay lại', { on: { 'data-pf': 'save-cancel' } })}${button(ui.edit.busy ? 'Đang lưu…' : 'Xác nhận lưu', { kind: 'main', on: { 'data-pf': 'save-confirm', disabled: ui.edit.busy } })}`;
    }
    return `<span>${n ? 'Có thay đổi chưa lưu' : 'Chưa đổi gì'}</span>${button('Hủy', { on: { 'data-pf': 'close' } })}${button(ui.edit.busy ? 'Đang lưu…' : 'Lưu', { kind: 'main', on: { 'data-pf': 'save', disabled: !n || ui.edit.busy } })}`;
  }

  function renderSheet() {
    if (ui.confirm) {
      const c = ui.confirm;
      return sheet({
        title: c.title,
        close: { 'data-pf': 'confirm-cancel' },
        cls: 'pf-confirm',
        body: `<p class="pf-confirm-msg">${esc(c.text)}</p>`,
        foot: `${button('Hủy', { kind: 'chip', on: { 'data-pf': 'confirm-cancel' } })}${button(c.okLabel || 'Xác nhận', { kind: 'danger', on: { 'data-pf': 'confirm-ok' } })}`,
      });
    }
    if (ui.replay) {
      const r = ui.replay;
      const mvpText = r.mvp ? `★ MVP: ${r.mvp.name}${r.mvp.score ? ` (${r.mvp.score}đ)` : ''}` : '';
      const board = Array.isArray(r.players) && r.players.length
        ? `<div class="pf-recap">${r.players.map((p) => `
            <div class="pf-recap-row ${p.isMvp ? 'is-mvp' : ''}">
              <span><b>${esc(p.name)}</b>${p.isMvp ? ' <em class="pf-mvp">★ MVP</em>' : ''} <small>${esc(roleLabel(p.role))}${p.characterName ? ` · ${esc(p.characterName)}` : ''}</small></span>
              ${Array.isArray(p.awards) && p.awards.length ? `<span class="pf-awards">${p.awards.map((a) => `<em title="${esc(a.desc || '')}">${esc(a.label)}</em>`).join('')}</span>` : ''}
            </div>`).join('')}</div>`
        : '';
      return sheet({
        title: 'Xem lại trận', close: { 'data-pf': 'replay-close' }, cls: 'pf-replay',
        body: `<p class="pg-hint">${esc([r.winnerLabel || 'Đã kết thúc', `${num(r.rounds)} vòng`, mvpText].filter(Boolean).join(' · '))}</p>
          ${board}
          ${r.events?.length ? `<ol class="pf-log">${r.events.map((ev) => `<li>${esc(ev.text || ev.message || '')}</li>`).join('')}</ol>` : empty({ ico: 'scroll', title: 'Trận này không có nhật ký', text: 'Trận diễn ra trước khi có phần xem lại.' })}`,
      });
    }
    if (!ui.edit || !me()) return '';
    return sheet({
      title: 'Sửa hồ sơ', close: { 'data-pf': 'close' }, cls: 'pf-edit',
      bar: tabs(SECTIONS, ui.edit.tab, (id) => ({ 'data-pf': 'section', 'data-id': id }), { label: 'Phần muốn sửa' }),
      body: `${look()}<div class="pf-form is-${ui.edit.tab}">${SECTION[ui.edit.tab]()}</div>`,
      foot: footer(),
    });
  }

  return { load, reload, edit, renderPage, renderSheet, isOpen: () => Boolean(ui.edit || ui.replay), reset: () => Object.assign(ui, { tab: 'overview', data: null, clans: null, clan: null, admin: false, ops: null, replay: null, edit: null }) };
}
