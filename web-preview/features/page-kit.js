/**
 * Bộ khung chung của mọi màn phụ: Nhiệm vụ, Xếp hạng, Bạn bè, Hướng dẫn, Cài đặt.
 *
 * Mỗi mảnh giao diện (đầu trang, khung, hàng, tab, thanh tiến độ, nút, trang trống) chỉ được viết ở đây một lần,
 * kiểu dáng ở themes/pages.css, màu và cỡ chữ ở biến --pg-* (Studio, mục "Bộ khung giao diện").
 * Màn mới ghép từ các mảnh này nên tự đồng bộ với các màn khác.
 *
 * Mọi hàm trả về chuỗi HTML. Chuỗi truyền vào `html`, `body`, `aside`, `actions` là HTML đã an toàn; các chữ còn lại được esc() ở đây.
 */
import { frameArt, frameOf } from './skin-tag.js?v=20270131w';
import { iconUrl, markUrl } from '../themes/hub/look.js?v=20270131w';

export const esc = (v) => String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
export const num = (n) => Number(n || 0).toLocaleString('vi-VN');
export const icon = (name, size = 24) => `<img class="pg-ico" src="${iconUrl(esc(name))}" width="${size}" height="${size}" alt="" decoding="async" />`;
export const coins = (n, sign = '') => `<span class="pg-coins"><img src="${markUrl('gold', '/assets/platform/hub/currencies/currency_gold_coin.webp')}" width="20" height="20" alt="xu" />${sign}${num(n)}</span>`;
/** { 'data-x': 1, disabled: true } -> thuộc tính HTML. Giá trị false/null thì bỏ. */
export const attrs = (o = {}) => Object.entries(o).filter(([, v]) => v !== false && v != null).map(([k, v]) => (v === true ? k : `${k}="${esc(v)}"`)).join(' ');

/** Trang. `art` là tên biến ảnh nền đầu trang (--img-page-<art>), khai báo ở platform.tokens.css. */
export const page = ({ name, art, lead = '', aside = '', back = null, body, cls = '' }) => `
  <div class="hub-page-shell pg ${cls}">
    <header class="pg-mast" style="--art: var(--img-page-${art}); --art-at: var(--img-page-${art}-at)">
      <div class="pg-mast-text">
        ${back ? `<button type="button" class="pg-back" ${attrs(back.on)}>${esc(back.label)}</button>` : ''}
        <h2 class="pg-carve ${back ? '' : 'pg-name'}">${esc(name)}</h2>
        ${lead ? `<p>${lead}</p>` : ''}
      </div>
      ${aside ? `<div class="pg-mast-aside">${aside}</div>` : ''}
    </header>
    ${body}
  </div>`;

/** Một tầng tủ: tên khắc, thẻ đếm bằng gỗ (`count` là số, `unit` là đơn vị), rồi nội dung. */
export const panel = ({ title = '', count = '', unit = '', aside = '', body, cls = '' }) => `
  <section class="pg-panel ${cls}">
    ${title ? `<div class="pg-panel-head"><h3 class="pg-carve">${esc(title)}</h3>${pill(count, unit)}${aside ? `<span class="pg-panel-aside">${aside}</span>` : ''}</div>` : ''}
    ${body}
  </section>`;
export const pill = (count, unit = '') => (count === '' && !unit ? '' : `<span class="pg-pill">${count === '' ? '' : `<b>${esc(count)}</b>`}${unit ? `<em>${esc(unit)}</em>` : ''}</span>`);

/** Vài điều cần biết về một thứ, mỗi điều một hình và một dòng chữ, ngăn nhau bằng vạch đồng: facts([['people', '3 đến 8 người']]) */
export const facts = (list) => `<ul class="pg-facts">${list.filter(([, text]) => text).map(([ico, text]) => `<li>${ico ? icon(ico, 24) : ''}${esc(text)}</li>`).join('')}</ul>`;

/** Tấm bảng bấm được: hình, tên, một dòng tình hình. */
export const tile = ({ ico, title, sub = '', count = 0, on = {}, cls = '' }) => `
  <button type="button" class="pg-tile ${cls}" ${attrs(on)}>${icon(ico, 40)}<span><b>${esc(title)}</b><small>${esc(sub)}</small></span>${count ? `<i>${esc(count)}</i>` : ''}</button>`;

/** Thanh kệ gỗ ngăn hai tầng, hoặc đỡ đồ vật đứng trên nó. */
export const BEAM = '<i class="pg-beam" aria-hidden="true"></i>';
/** Tủ: một khung gỗ duy nhất, bên trong là các tầng ngăn nhau bằng thanh kệ. Tầng rỗng tự bỏ qua. */
export const cabinet = (tiers, { cls = '' } = {}) => {
  const list = tiers.filter(Boolean);
  return list.length ? `<div class="pg-cab ${cls}">${list.join(BEAM)}</div>` : '';
};

/** Hộp trò chơi đứng trên kệ, giống tủ hộp ở sảnh. `cta` là chữ trên bảng gỗ dưới chân hộp. */
export const boxItem = ({ img, name, sub = '', cta = '', off = false, big = false, on = {} }) => `
  <button type="button" class="pg-box ${big ? 'is-big' : ''} ${off ? 'is-off' : ''}" ${attrs({ ...on, disabled: off })}>
    <span class="pg-box-art"><img src="${esc(img)}" alt="" /></span>
    <span class="pg-box-text"><b>${esc(name)}</b>${sub ? `<small>${esc(sub)}</small>` : ''}${cta ? `<em class="pg-chip">${esc(cta)}</em>` : ''}</span>
  </button>`;

/** kind: '' (gỗ) | 'main' (vàng, mỗi mảng một nút) | 'chip' (nút gỗ nhỏ, việc phụ trong hàng) | 'danger' | 'quiet' */
export const button = (label, { kind = '', html = '', on = {} } = {}) => `<button type="button" class="pg-btn ${kind ? `is-${kind}` : ''}" ${attrs(on)}>${html || esc(label)}</button>`;

/** Dải chọn một trong nhiều. `on(id)` trả về thuộc tính cho từng nút. */
export const tabs = (items, active, on, { cls = '', label = '' } = {}) => `
  <div class="pg-tabs ${cls}" role="group" ${label ? `aria-label="${esc(label)}"` : ''}>
    ${items.map(([id, text]) => `<button type="button" aria-pressed="${id === active}" ${attrs(on(id))}>${esc(text)}</button>`).join('')}
  </div>`;

export const progress = (value, max, { label = 'Tiến độ' } = {}) => `
  <span class="pg-bar" role="progressbar" aria-label="${esc(label)}" aria-valuemin="0" aria-valuemax="${max}" aria-valuenow="${value}"><i style="width:${max ? Math.min(100, (value / max) * 100) : 0}%"></i></span>`;

/** `id`: mã người chơi, có thì hiện luôn khung ảnh người đó đang đeo. */
export const avatar = (src, { size = 44, status = '', id = '' } = {}) => `
  <span class="pg-av ${id && frameOf(id) ? 'has-frame' : ''}" style="--av:${size}px"><img src="${esc(src)}" alt="" loading="lazy" decoding="async" />${id ? frameArt(id) : ''}${status ? `<i class="is-${status}"></i>` : ''}</span>`;

/** Hàng danh sách: hình, hai dòng chữ, phần bên phải. */
export const row = ({ lead = '', title, sub = '', extra = '', actions = '', cls = '' }) => `
  <div class="pg-row ${cls}">${lead}<span class="pg-row-text"><b>${esc(title)}</b>${sub ? `<small>${esc(sub)}</small>` : ''}${extra}</span>${actions ? `<span class="pg-row-acts">${actions}</span>` : ''}</div>`;

/**
 * Danh sách lựa chọn trong hộp hỏi: mỗi hàng là một nút, có hình, tên việc và điều sẽ xảy ra, nên đọc tới đâu bấm được tới đó.
 * `tone`: '' | 'main' (việc nên chọn) | 'danger' (khó làm lại). choices([{ ico, art, title, text, tone, on }]). `art` là đường dẫn tranh nhỏ, có thì thay cho `ico`.
 */
export const choices = (list) => `<div class="pg-choices">${list.filter(Boolean).map(({ ico, art = '', title, text, tone = '', on = {} }) => `
  <button type="button" class="${tone ? `is-${tone}` : ''}" ${attrs(on)}><span class="pg-choice-art">${art ? `<img src="${esc(art)}" alt="" />` : icon(ico, 40)}</span><b>${esc(title)}</b><small>${esc(text)}</small></button>`).join('')}</div>`;

export const empty = ({ ico = '', art = '', title, text = '', actions = '' }) => `
  <div class="pg-empty">${art || (ico ? icon(ico, 52) : '')}<b>${esc(title)}</b>${text ? `<p>${esc(text)}</p>` : ''}${actions}</div>`;

/** Bảng nổi giữa màn hình. `close` là thuộc tính của nút đóng, gắn cả vào nền. `bar` là dải mục, `foot` là hàng nút, cả hai nằm yên khi phần giữa cuộn. `tools`: nút nhỏ cạnh nút đóng. */
export const sheet = ({ title, body, close, bar = '', foot = '', cls = '', tools = '', style = '' }) => `
  <div class="pg-sheet-bg" ${attrs(close)} data-sheet-bg>
    <div class="pg-sheet ${cls}" ${style ? `style="${esc(style)}"` : ''} role="dialog" aria-modal="true" aria-label="${esc(title)}">
      <div class="pg-sheet-head"><h3 class="pg-carve">${esc(title)}</h3>${tools}<button type="button" class="pg-x" aria-label="Đóng" ${attrs(close)}>×</button></div>
      ${bar ? `<div class="pg-sheet-bar">${bar}</div>` : ''}
      <div class="pg-sheet-body">${body}</div>
      ${foot ? `<div class="pg-sheet-foot">${foot}</div>` : ''}
    </div>
  </div>`;

/**
 * Nghe thao tác một lần ở document cho cả màn: phần tử có `data-<key>="tên"` gọi `actions.tên(phần tử, sự kiện)`.
 * Vẽ lại bao nhiêu lần cũng không phải gắn lại. Bấm vào trong hộp nổi không tính là bấm nền.
 */
export function delegate(key, actions) {
  const run = (type) => (e) => {
    const el = e.target.closest?.(`[data-${key}]`);
    if (!el || (el.matches('[data-sheet-bg]') && e.target !== el)) return;
    const wants = el.matches('input, select, textarea') ? 'input' : el.matches('form') ? 'submit' : 'click';
    if (wants !== type) return;
    if (type === 'submit') e.preventDefault();
    actions[el.dataset[key]]?.(el, e);
  };
  for (const type of ['click', 'input', 'submit']) document.addEventListener(type, run(type));
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || e.defaultPrevented) return;
    const top = [...document.querySelectorAll('[data-sheet-bg]')].at(-1); // nhiều bảng chồng nhau thì chỉ đóng bảng trên cùng
    if (!top?.matches(`[data-${key}]`)) return;
    e.preventDefault();
    top.querySelector('.pg-x')?.click();
  });
}

/** "5 giờ 12 phút" tới mốc thời gian `at`. */
export function until(at) {
  const min = Math.max(1, Math.ceil((at - Date.now()) / 60_000));
  const h = Math.floor(min / 60);
  return h ? `${h} giờ ${min % 60} phút` : `${min} phút`;
}
