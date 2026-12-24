/**
 * Khung của Tụ Bàn Studio: điều hướng, thanh trên cùng, nút Duyệt chung.
 * Mỗi khu là một file trong views/, xuất ra `mount(el, params, ctx)` và trả về { update, destroy }.
 */
import { $, api, esc, toast } from './lib/core.js';
import { approve, db, flush, loadDesign, pendingChanges, saveState, subscribe } from './lib/design.js';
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
import * as content from './views/content.js';
import * as audience from './views/audience.js';
import * as missionsCheck from './views/missions-check.js';
import * as review from './views/review.js';
import * as files from './views/files.js';

const LOAN_BIEN = 'loan-bien';
/** Các khu của Loạn Biển. `group` là tiêu đề nhóm trên thanh điều hướng. */
const SECTIONS = [
  { id: '', label: 'Tổng quan', view: overview },
  { id: 'cho-duyet', label: 'Chờ duyệt', view: review },
  { id: 'la-bai', group: 'Lá bài', label: 'Lá bài', view: cards, props: { kind: 'play' } },
  { id: 'vai-tro', group: 'Lá bài', label: 'Lá vai trò', view: cards, props: { kind: 'role' } },
  { id: 'mat-lung', group: 'Lá bài', label: 'Mặt lưng', view: cards, props: { kind: 'back' } },
  { id: 'chan-dung', group: 'Nhân vật', label: 'Chân dung', view: portraits },
  { id: 'hoat-anh', group: 'Nhân vật', label: 'Hoạt ảnh (Sprite)', view: sprites },
  { id: 'la-nhan-vat', group: 'Nhân vật', label: 'Lá nhân vật', view: cards, props: { kind: 'captain' } },
  { id: 'ban-choi', group: 'Bàn chơi', label: 'Màu và ảnh', view: table },
  { id: 'am-thanh', group: 'Bàn chơi', label: 'Âm thanh', view: sounds },
  { id: 'huong-dan', group: 'Nội dung', label: 'Hướng dẫn', view: content, props: { doc: `guide.${LOAN_BIEN}` } },
  { id: 'cua-hang', group: 'Kinh doanh', label: 'Cửa hàng', view: shop, props: { slug: LOAN_BIEN } },
];
/** Phần quản trị chung, không thuộc game nào. */
const ADMIN = 'quan-tri';
const ADMIN_SECTIONS = [
  { id: '', label: 'Đang diễn ra', view: live },
  { id: 'nguoi-dung', label: 'Người dùng', view: audience },
  { id: 'nguoi-choi', label: 'Người chơi & Ban', view: players },
  { id: 'nhiem-vu', label: 'Nhiệm vụ', view: content, props: { doc: 'missions' } },
  { id: 'kiem-tra-nhiem-vu', label: 'Kiểm tra nhiệm vụ', view: missionsCheck },
  { id: 'bac-hang', label: 'Bậc hạng', view: content, props: { doc: 'ranks' } },
  { id: 'cap', label: 'Cấp theo giờ chơi', view: content, props: { doc: 'levels' } },
  { id: 'dang-nhap', label: 'Đăng nhập Google', view: content, props: { doc: 'login' } },
  { id: 'bo-khung', label: 'Bộ khung giao diện', view: content, props: { doc: 'ui' } },
  { id: 'tin', label: 'Tin hòm thư', view: news },
  { id: 'cua-hang-sanh', label: 'Nền thẻ hồ sơ', view: shop, props: { slug: 'tu-ban' } },
];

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
  return [...files.SECTIONS.map((s) => ({ ...s, view: files, props: { slug, bucket: s.id } })), { id: 'cua-hang', group: 'Kinh doanh', label: 'Cửa hàng', view: shop, props: { slug } }];
}

function renderNav() {
  const game = games.find((g) => g.slug === route.slug);
  if (!game) {
    const at = (slug, section) => (slug === route.slug && section === route.section ? 'aria-current="page"' : '');
    $('nav').innerHTML = `
      <h2>Quản trị</h2>${ADMIN_SECTIONS.map((s) => `<a href="${href(ADMIN, s.id)}" ${at(ADMIN, s.id)}>${s.label}</a>`).join('')}
      <h2>Thiết kế và bán hàng</h2><a href="#/" ${at('', '')}>Kệ game</a>${games.map((g) => `<a href="${href(g.slug)}">${esc(g.name)}</a>`).join('')}`;
    return;
  }
  const pending = route.slug === LOAN_BIEN ? pendingChanges() : [];
  let group;
  const links = sectionsOf(route.slug).map((s) => {
    const head = s.group && s.group !== group ? `<h2>${s.group}</h2>` : '';
    group = s.group;
    const n = s.id === 'cho-duyet' ? pending.length : pending.filter((c) => c.area === s.id).length;
    return `${head}<a href="${href(route.slug, s.id)}" ${s.id === route.section ? 'aria-current="page"' : ''}>${s.label}${n ? `<b title="${n} thay đổi chờ duyệt">${n}</b>` : ''}</a>`;
  }).join('');
  $('nav').innerHTML = `
    <a class="all-games" href="#/">Kệ game</a>
    <div class="current-game">${game.boxArt ? `<img src="${esc(game.boxArt)}" alt="" />` : ''}<strong>${esc(game.name)}</strong></div>
    ${links}`;
}

const SAVE_TEXT = { failed: 'Chưa lưu được nháp', saving: 'Đang lưu nháp', saved: 'Nháp đã lưu' };
function renderTop() {
  const inLoanBien = route.slug === LOAN_BIEN;
  const state = saveState();
  $('save-state').textContent = inLoanBien ? SAVE_TEXT[state] : '';
  $('save-state').classList.toggle('is-dirty', state !== 'saved');
  const linked = db.gameRevision !== null;
  $('game-link').textContent = linked ? 'Đã nối với game' : 'Game chưa chạy';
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
  mounted = { view, slug: route.slug, handle: view.mount($('view'), params, ctx) };
}

$('btn-approve-all').addEventListener('click', () => flush().then(askApproveAll, () => {}));
window.addEventListener('hashchange', show);
window.addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { e.preventDefault(); flush().catch(() => {}); }
});

try {
  const [list] = await Promise.all([api('/api/studio/games'), loadDesign()]);
  games = list.games;
  subscribe(() => { renderNav(); renderTop(); });
  show();
} catch (e) {
  $('view').innerHTML = `<p class="empty">Không mở được Studio: ${esc(e.message)}</p>`;
  toast('Không mở được Studio', true);
}
