/**
 * Khung của Tụ Bàn Studio: điều hướng, thanh trên cùng, nút Duyệt chung.
 * Mỗi khu là một file trong views/, xuất ra `mount(el, params, ctx)` và trả về { update, destroy }.
 */
import { $, BASE, api, esc, toast } from './lib/core.js';
import { approve, db, flush, loadDesign, pendingChanges, saveState, subscribe } from './lib/design.js';
import { icon } from './lib/icons.js';
import * as home from './views/home.js';
import * as overview from './views/overview.js';
import * as cards from './views/cards.js';
import * as portraits from './views/portraits.js';
import * as sprites from './views/sprites.js';
import * as table from './views/table.js';
import * as sounds from './views/sounds.js';
import * as shop from './views/shop.js';
import * as live from './views/live.js';
import * as players from './views/players.js';
import * as news from './views/news.js';
import * as vip from './views/vip.js';
import * as content from './views/content.js';
import * as audience from './views/audience.js';
import * as missionsCheck from './views/missions-check.js';
import * as review from './views/review.js';
import * as files from './views/files.js';

const pitch = await import('./views/pitch.js').catch(() => null); // chuyện nội bộ, không vào git: máy nào không có thì ẩn mục này
const LOAN_BIEN = 'loan-bien';
/** Các khu của Loạn Biển. `group` là tiêu đề nhóm trên thanh điều hướng. */
const SECTIONS = [
  { id: '', label: 'Tổng quan', ico: 'today', short: 'Tổng quan', view: overview },
  { id: 'cho-duyet', label: 'Chờ duyệt', ico: 'check', short: 'Chờ duyệt', view: review },
  { id: 'la-bai', group: 'Lá bài', label: 'Lá bài', ico: 'cards', short: 'Lá bài', view: cards, props: { kind: 'play' } },
  { id: 'vai-tro', group: 'Lá bài', label: 'Lá vai trò', ico: 'face', short: 'Vai trò', view: cards, props: { kind: 'role' } },
  { id: 'mat-lung', group: 'Lá bài', label: 'Mặt lưng', ico: 'cards', short: 'Mặt lưng', view: cards, props: { kind: 'back' } },
  { id: 'chan-dung', group: 'Nhân vật', label: 'Chân dung', ico: 'people', short: 'Chân dung', view: portraits },
  { id: 'hoat-anh', group: 'Nhân vật', label: 'Hoạt ảnh (Sprite)', ico: 'film', short: 'Hoạt ảnh', view: sprites },
  { id: 'la-nhan-vat', group: 'Nhân vật', label: 'Lá nhân vật', ico: 'cards', short: 'Lá nhân vật', view: cards, props: { kind: 'captain' } },
  { id: 'ban-choi', group: 'Bàn chơi', label: 'Màu và ảnh', ico: 'palette', short: 'Màu và ảnh', view: table },
  { id: 'am-thanh', group: 'Bàn chơi', label: 'Âm thanh', ico: 'sound', short: 'Âm thanh', view: sounds },
  { id: 'huong-dan', group: 'Nội dung', label: 'Hướng dẫn', ico: 'book', short: 'Hướng dẫn', view: content, props: { doc: `guide.${LOAN_BIEN}` } },
  { id: 'cua-hang', group: 'Kinh doanh', label: 'Cửa hàng', view: shop, props: { slug: LOAN_BIEN }, ico: 'bag', short: 'Cửa hàng' },
];
/** Phần quản trị chung, không thuộc game nào. `home`: giữ tiền và mã nên máy chủ chỉ cho mở trên máy này (studio/adminRoutes.js). */
const ADMIN = 'quan-tri';
const ADMIN_SECTIONS = [
  { id: '', group: 'Hằng ngày', label: 'Hôm nay', ico: 'today', short: 'Hôm nay', view: live },
  { id: 'nguoi-choi', group: 'Hằng ngày', label: 'Người chơi và khóa', ico: 'people', short: 'Người chơi', view: players },
  { id: 'nguoi-dung', group: 'Hằng ngày', label: 'Số liệu người dùng', ico: 'chart', short: 'Số liệu', view: audience },
  { id: 'don-nap', group: 'Hằng ngày', label: 'Đơn nạp và VIP', ico: 'receipt', short: 'Đơn nạp', view: vip },
  { id: 'goi-von', group: 'Kinh doanh', label: 'Kế hoạch gọi vốn', ico: 'plan', short: 'Gọi vốn', view: pitch },
  { id: 'cua-hang-sanh', group: 'Kinh doanh', label: 'Cửa hàng chung', ico: 'bag', short: 'Cửa hàng', view: shop, props: { slug: 'tu-ban' } },
  { id: 'bac-vip', group: 'Kinh doanh', label: 'Bậc VIP và gói nạp', ico: 'crown', short: 'VIP, gói nạp', view: content, props: { doc: 'vip' } },
  { id: 'nhan-tien', group: 'Kinh doanh', label: 'Tài khoản nhận tiền', ico: 'bank', short: 'Nhận tiền', view: content, props: { doc: 'payment' }, home: true },
  { id: 'nhiem-vu', group: 'Phần thưởng', label: 'Nhiệm vụ', ico: 'quest', short: 'Nhiệm vụ', view: content, props: { doc: 'missions' } },
  { id: 'kiem-tra-nhiem-vu', group: 'Phần thưởng', label: 'Kiểm tra nhiệm vụ', ico: 'check', short: 'Kiểm tra', view: missionsCheck },
  { id: 'bac-hang', group: 'Phần thưởng', label: 'Bậc hạng', ico: 'medal', short: 'Bậc hạng', view: content, props: { doc: 'ranks' } },
  { id: 'cap', group: 'Phần thưởng', label: 'Cấp theo giờ chơi', ico: 'clock', short: 'Cấp chơi', view: content, props: { doc: 'levels' } },
  { id: 'tin', group: 'Tin và cài đặt', label: 'Tin hòm thư', ico: 'mail', short: 'Gửi tin', view: news },
  { id: 'dang-nhap', group: 'Tin và cài đặt', label: 'Đăng nhập Google', ico: 'key', short: 'Đăng nhập', view: content, props: { doc: 'login' }, home: true },
  { id: 'tao-nguoi-choi', group: 'Tin và cài đặt', label: 'Tạo người chơi', ico: 'gift', short: 'Người mới', view: content, props: { doc: 'accounts' } },
  { id: 'bo-khung', group: 'Tin và cài đặt', label: 'Bộ khung giao diện', ico: 'frame', short: 'Bộ khung', view: content, props: { doc: 'ui' } },
].filter((s) => s.view);

let games = [];
let route = { slug: '', section: '', item: '' };
let mounted = null; // { view, handle, key }

function parseRoute() {
  const [slug = '', section = '', item = ''] = window.location.hash.replace(/^#\/?/, '').split('/').map(decodeURIComponent);
  return { slug, section, item };
}
const href = (slug, section = '', item = '') => `#/${[slug, section, item && encodeURIComponent(item)].filter(Boolean).join('/')}`;

function sectionsOf(slug) {
  if (slug === ADMIN) return ADMIN_SECTIONS;
  if (slug === LOAN_BIEN) return SECTIONS;
  return [...files.SECTIONS.map((s) => ({ ...s, view: files, props: { slug, bucket: s.id } })), { id: 'cua-hang', group: 'Kinh doanh', label: 'Cửa hàng', ico: 'bag', view: shop, props: { slug } }];
}

/** Một mục: trên máy tính là một dòng, trên điện thoại là một ô có hình (phone.css). */
const navItem = ({ to, ico, label, short, on, badge = 0, locked = false, pic = '', cls = '' }) => `<a class="nav-item ${cls}" href="${to}" ${on ? 'aria-current="page"' : ''}>${pic ? `<img src="${esc(pic)}" alt="" />` : icon(ico)}<span class="nav-long">${esc(label)}</span><span class="nav-short">${esc(short || label)}</span>${badge ? `<b title="${badge} thay đổi chờ duyệt">${badge}</b>` : ''}${locked ? `<small title="Chỉ mở trên máy tính ở nhà">${icon('lock', 15)}<span class="sr">Chỉ mở trên máy tính ở nhà</span></small>` : ''}</a>`;
const navGroups = (list, one) => [...Map.groupBy(list, (s) => s.group || '')].map(([title, items]) => `<section>${title ? `<h2>${title}</h2>` : ''}<div class="nav-set">${items.map(one).join('')}</div></section>`).join('');
/** Bốn chỗ hay mở nhất, luôn nằm dưới ngón cái trên điện thoại. */
const TABS = ['', 'nguoi-choi', 'cua-hang-sanh', 'nguoi-dung'];

function renderNav() {
  const game = games.find((g) => g.slug === route.slug);
  $('tabs').innerHTML = `${TABS.map((id) => { const s = ADMIN_SECTIONS.find((x) => x.id === id); return `<a href="${href(ADMIN, id)}" ${route.slug === ADMIN && route.section === id ? 'aria-current="page"' : ''}>${icon(s.ico, 24)}<span>${s.short}</span></a>`; }).join('')}
    <button type="button" id="btn-all" aria-expanded="${document.body.classList.contains('is-menu')}" aria-controls="nav" ${route.slug === ADMIN && TABS.includes(route.section) ? '' : 'data-here'}>${icon('all', 24)}<span>Tất cả</span></button>`;
  if (!game) {
    const at = (slug, section) => slug === route.slug && section === route.section;
    $('nav').innerHTML = navGroups(ADMIN_SECTIONS, (s) => navItem({ to: href(ADMIN, s.id), ...s, on: at(ADMIN, s.id), locked: s.home && Boolean(BASE) }))
      + `<section><h2>Thiết kế từng trò</h2><div class="nav-set">${navItem({ to: '#/', ico: 'games', label: 'Kệ game', on: at('', '') })}${games.map((g) => navItem({ to: href(g.slug), ico: 'games', pic: g.boxArt, label: g.name, cls: 'is-game' })).join('')}</div></section>`;
    return;
  }
  const pending = route.slug === LOAN_BIEN ? pendingChanges() : [];
  $('nav').innerHTML = `
    <section><div class="nav-set">${navItem({ to: href(ADMIN), ico: 'back', label: 'Về quản trị', short: 'Quản trị' })}${navItem({ to: '#/', ico: 'games', label: 'Kệ game' })}</div></section>
    <div class="current-game">${game.boxArt ? `<img src="${esc(game.boxArt)}" alt="" />` : ''}<strong>${esc(game.name)}</strong></div>
    ${navGroups(sectionsOf(route.slug), (s) => navItem({ to: href(route.slug, s.id), ...s, ico: s.ico || 'image', on: s.id === route.section, badge: s.id === 'cho-duyet' ? pending.length : pending.filter((c) => c.area === s.id).length }))}`;
}

const SAVE_TEXT = { failed: 'Chưa lưu được nháp', saving: 'Đang lưu nháp', saved: 'Nháp đã lưu' };
function renderTop() {
  const inLoanBien = route.slug === LOAN_BIEN;
  const state = saveState();
  $('save-state').textContent = inLoanBien ? SAVE_TEXT[state] : '';
  $('save-state').classList.toggle('is-dirty', state !== 'saved');
  const linked = db.gameRevision !== null;
  $('game-link').textContent = linked ? 'Game đang chạy' : 'Game chưa chạy';
  $('game-link').title = `Cổng ${db.gamePort}`;
  $('game-link').classList.toggle('is-on', linked);
  const count = pendingChanges().filter((c) => !c.rejected).length;
  $('btn-approve-all').hidden = !inLoanBien;
  $('btn-approve-all').textContent = count ? `Duyệt tất cả (${count})` : 'Duyệt tất cả';
  $('btn-approve-all').disabled = !count;
}

function askApproveAll() {
  const all = pendingChanges();
  const ready = all.filter((c) => !c.rejected);
  const skipped = all.length - ready.length;
  $('approve-title').textContent = `Đưa ${ready.length} thay đổi vào game?`;
  $('approve-list').innerHTML = ready.map((c) => `<li>${esc(c.label)} <small>${esc(c.what)}</small></li>`).join('');
  $('approve-skip').textContent = skipped ? `Bỏ qua ${skipped} lá đang đánh dấu Cần sửa.` : '';
  const dialog = $('approve-dialog');
  dialog.returnValue = '';
  dialog.onclose = () => { if (dialog.returnValue === 'ok') approve(ready); };
  dialog.showModal();
}

const ctx = {
  /** Đổi địa chỉ mà không tạo thêm bước Quay lại (dùng khi chọn mục trong cùng một khu). */
  select(item) {
    window.history.replaceState(null, '', href(route.slug, route.section, item));
    route.item = item;
  },
  go: (path) => { window.location.hash = `/${LOAN_BIEN}/${path}`; },
  games: () => games,
  /** Món vừa xóa thì không còn gì để xem trong bảng chi tiết. */
  closeDetail: () => closeSheet(),
};

function show() {
  route = parseRoute();
  const known = route.slug === ADMIN || games.some((g) => g.slug === route.slug);
  const section = known ? sectionsOf(route.slug).find((s) => s.id === route.section) : null;
  if (route.slug && !section) {
    window.location.replace(known ? href(route.slug) : '#/');
    return;
  }
  const view = section?.view || home;
  const game = games.find((g) => g.slug === route.slug);
  const title = section ? section.label : 'Kệ game';
  $('title').textContent = title;
  document.title = game ? `${title} | ${game.name} | Tụ Bàn Studio` : 'Tụ Bàn Studio';
  const params = { ...section?.props, item: route.item };
  renderNav();
  const here = $('nav').querySelector('[aria-current]');
  if (here) $('nav').scrollTop = here.offsetTop - $('nav').offsetTop - $('nav').clientHeight / 2; // mục đang mở luôn nằm trong tầm nhìn
  closeSheet();
  renderTop();
  if (mounted?.view === view && mounted.slug === route.slug && mounted.handle?.update) {
    mounted.handle.update(params);
    return;
  }
  mounted?.handle?.destroy?.();
  $('view-actions').innerHTML = '';
  // Mỗi khu nhận một phần tử mới tinh. Dùng lại phần tử cũ thì nút của khu trước vẫn nghe lệnh ở khu sau.
  const fresh = $('view').cloneNode(false);
  fresh.className = `view-${view.name}`;
  $('view').replaceWith(fresh);
  window.scrollTo(0, 0);
  mounted = { view, slug: route.slug, handle: view.mount($('view'), params, ctx) };
}

/* Điện thoại: chọn một món, một người thì bảng chi tiết trượt lên. Phím Quay lại của máy đóng bảng thay vì rời Studio. */
const OPENS = '.shop-tile, .shop-list [data-act="new"], tr[data-pick], .portraits button, .sound-list .pick';
const phone = window.matchMedia('(max-width: 760px)');
const sheetOpen = () => document.body.classList.contains('is-sheet');
function closeSheet(back = true) {
  if (!sheetOpen()) return;
  document.body.classList.remove('is-sheet');
  if (back && window.history.state?.sheet) window.history.back();
}
let picked = false; // xét ngay lúc bấm, vì danh sách vẽ lại xong thì nút vừa bấm không còn nằm trong trang
document.addEventListener('click', (e) => { picked = Boolean(e.target.closest?.(OPENS)); }, true);
document.addEventListener('click', () => {
  if (!phone.matches || sheetOpen() || !picked) return;
  const box = $('view').querySelector('.inspector');
  if (!box) return;
  box.scrollTop = 0;
  document.body.classList.add('is-sheet');
  window.history.pushState({ sheet: true }, '', window.location.href);
});
window.addEventListener('popstate', () => closeSheet(false));
$('sheet-close').addEventListener('click', () => closeSheet());
$('sheet-shade').addEventListener('click', () => closeSheet());

/* Nền tối hay nền sáng, nhớ trên từng máy. index.html đặt trước lần vẽ đầu để khỏi chớp. */
function paintTone() {
  const light = document.documentElement.dataset.nen === 'sang';
  $('btn-tone').innerHTML = `${icon(light ? 'moon' : 'sun', 20)}<span>${light ? 'Nền tối' : 'Nền sáng'}</span>`;
}
$('btn-tone').addEventListener('click', () => {
  const light = document.documentElement.dataset.nen !== 'sang';
  if (light) document.documentElement.dataset.nen = 'sang'; else delete document.documentElement.dataset.nen;
  try { localStorage.setItem('studio_nen', light ? 'sang' : 'toi'); } catch { /* máy chặn lưu thì chỉ đổi cho lần này */ }
  paintTone();
});
paintTone();

/* Điện thoại: thanh điều hướng là một tấm mở ra khi bấm Tất cả. */
const openMenu = (open) => { document.body.classList.toggle('is-menu', open); document.getElementById('btn-all')?.setAttribute('aria-expanded', String(open)); };
$('tabs').addEventListener('click', (e) => { if (e.target.closest('#btn-all')) openMenu(!document.body.classList.contains('is-menu')); else if (e.target.closest('a')) openMenu(false); });
$('btn-side-close').addEventListener('click', () => openMenu(false));
$('menu-shade').addEventListener('click', () => openMenu(false));
$('nav').addEventListener('click', (e) => { if (e.target.closest('a')) openMenu(false); });
window.addEventListener('keydown', (e) => { if (e.key === 'Escape') { openMenu(false); closeSheet(); } });
$('link-game').hidden = !BASE;

$('btn-approve-all').addEventListener('click', () => flush().then(askApproveAll, () => {}));
window.addEventListener('hashchange', show);
window.addEventListener('hashchange', () => openMenu(false));
window.addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { e.preventDefault(); flush().catch(() => {}); }
});

try {
  const [list] = await Promise.all([api('/api/studio/games'), loadDesign()]);
  games = list.games;
  subscribe(() => { renderNav(); renderTop(); });
  if (BASE && !window.location.hash) window.history.replaceState(null, '', href(ADMIN)); // vào từ nút Quản trị thì mở thẳng phần việc hằng ngày
  show();
} catch (e) {
  $('view').innerHTML = `<p class="empty">Không mở được Studio: ${esc(e.message)}</p>`;
  toast('Không mở được Studio', true);
}
