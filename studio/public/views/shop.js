/** Cửa hàng của một game: thêm, sửa, định giá và mở bán skin. Lưu là người chơi thấy ngay. */
import { IMAGE_TYPES, api, clone, esc, fold, nameFields, on, pickFile, readFile, same, toast, whenStageReady } from '../lib/core.js';

export const name = 'shop';
const STATUS = { draft: 'Nháp', soon: 'Sắp bán', live: 'Đang bán' };
const num = (n) => Number(n || 0).toLocaleString('vi-VN');
const hexToRgba = (hex, a) => `rgba(${[1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(', ')}, ${a})`;
const toHex = (v) => {
  if (/^#[0-9a-f]{6}$/i.test(v || '')) return v;
  const m = /rgba?\((\d+)[ ,]+(\d+)[ ,]+(\d+)/.exec(v || '');
  return m ? `#${m.slice(1, 4).map((x) => Number(x).toString(16).padStart(2, '0')).join('')}` : '#888888';
};

export function mount(el, params, ctx) {
  const { slug } = params;
  let shop = null;
  let cat = null; // loại đang lọc
  let edit = null; // món đang sửa
  let saved = null; // bản đã lưu của món đó, null khi là món mới
  let busy = false;

  const specOf = (item) => shop.specs[item.slot] || {};
  const priceText = (it) => [it.price.gold && `${num(it.price.gold)} xu`, it.price.gem && `${num(it.price.gem)} kim cương`].filter(Boolean).join(' hoặc ');
  const slotOptions = () => (Object.keys(shop.specs).length ? Object.keys(shop.specs) : [...new Set([...shop.categories.flatMap((c) => c.slots)])]).filter((s) => shop.slots[s]);

  el.innerHTML = `
    <section class="shop-list"><div class="bar"><div class="seg" data-ref="cats"></div><input type="search" data-ref="find" placeholder="Tìm món theo tên" aria-label="Tìm món theo tên" /><span class="count" data-ref="count" role="status"></span><button type="button" class="btn primary" data-act="new">Thêm món</button></div><div data-ref="list"></div></section>
    <aside class="inspector" aria-label="Sửa món" data-ref="form"></aside>`;
  const ref = Object.fromEntries([...el.querySelectorAll('[data-ref]')].map((x) => [x.dataset.ref, x]));

  function renderList() {
    const cats = [{ id: '', labelVi: 'Tất cả' }, ...shop.categories];
    ref.cats.innerHTML = cats.map((c) => `<button type="button" data-cat="${esc(c.id)}" aria-pressed="${(cat || '') === c.id}">${esc(c.labelVi)}</button>`).join('');
    const slots = shop.categories.find((c) => c.id === cat)?.slots;
    const items = shop.catalog.items.filter((x) => (!slots || slots.includes(x.slot)) && fold(x.nameVi).includes(fold(ref.find.value.trim())));
    ref.count.textContent = `${num(items.length)} món`;
    ref.list.innerHTML = items.length ? `<div class="tiles">${items.map((it) => `
      <button type="button" class="tile shop-tile" data-item="${esc(it.id)}" aria-current="${it.id === edit?.id}">
        <img src="${esc(it.previewImage)}" alt="" loading="lazy" style="${it.cssVars['--np'] ? `border-bottom: 7px solid ${esc(it.cssVars['--np'])}` : it.cssVars['--seat-line'] ? `box-shadow: inset 0 0 0 3px ${esc(it.cssVars['--seat-line'])}` : ''}" />
        <span><strong>${esc(it.nameVi)}</strong><small>${esc(shop.slots[it.slot]?.labelVi || it.slot)}</small>
          <small class="${it.status === 'live' && !it.isDefault ? 'ok' : ''}">${it.isDefault ? 'Mặc định, miễn phí' : it.free ? 'Miễn phí cho mọi người' : it.status === 'live' ? priceText(it) : STATUS[it.status]}</small>
          ${shop.owners[it.id] ? `<small>${num(shop.owners[it.id])} người có</small>` : ''}</span>
      </button>`).join('')}</div>` : `<p class="empty">${ref.find.value ? 'Không có món nào khớp.' : 'Chưa có món nào ở mục này.'}</p>`;
  }

  ref.list.addEventListener('load', (e) => e.target.classList?.toggle('is-wide', e.target.naturalWidth > e.target.naturalHeight * 1.5), true); // ảnh băng ngang mà để nguyên thì chỉ còn một dải mỏng

  const valueOf = (img) => (img.fx ? edit.fx?.[img.fx] : img.css ? /url\('([^']+)'\)/.exec(edit.cssVars[img.css] || '')?.[1] : edit.assetOverrides[img.asset.replace('{captain}', edit.characterId)]);

  function renderForm() {
    if (!edit) { ref.form.innerHTML = '<p class="empty">Chọn một món để sửa, hoặc thêm món mới.</p>'; return; }
    const spec = specOf(edit);
    const hasStage = slug === 'loan-bien' && edit.previewImage;
    const field = (label, html) => `<div class="text-field"><label>${label}</label>${html}</div>`;
    ref.form.innerHTML = `
      ${hasStage ? '<div class="skin-frame"><iframe src="stage/skin-stage.html" title="Xem thử"></iframe></div>' : ''}
      ${saved ? `<p class="meta">${esc(shop.slots[edit.slot]?.labelVi || edit.slot)}, mã <code>${esc(edit.id)}</code></p>`
        : field('Loại skin', `<select data-f="slot">${slotOptions().map((s) => `<option value="${esc(s)}" ${s === edit.slot ? 'selected' : ''}>${esc(shop.slots[s].labelVi)}</option>`).join('')}</select>`)}
      ${spec.needsCaptain ? field('Thuyền trưởng', `<select data-f="characterId" ${saved ? 'disabled' : ''}><option value="">Chọn thuyền trưởng</option>${shop.captains.map((c) => `<option value="${esc(c.id)}" ${c.id === edit.characterId ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select>`) : ''}
      ${field('Tên', `<input type="text" data-f="nameVi" maxlength="60" value="${esc(edit.nameVi)}" />`)}
      ${field('Mô tả', `<textarea data-f="descriptionVi" rows="2" maxlength="200">${esc(edit.descriptionVi)}</textarea>`)}
      ${spec.fx ? field('Kiểu hiệu ứng', `<select data-fx="kind" ${edit.isDefault ? 'disabled' : ''}>${Object.entries(spec.fx.kinds).map(([id, label]) => `<option value="${id}" ${id === edit.fx?.kind ? 'selected' : ''}>${esc(label)}</option>`).join('')}</select>`) : ''}
      ${spec.fx?.moves && edit.fx?.kind === 'sprite' ? field('Hạt bay thế nào', `<select data-fx="move">${Object.entries(spec.fx.moves).map(([id, label]) => `<option value="${id}" ${id === (edit.fx.move || 'fall') ? 'selected' : ''}>${esc(label)}</option>`).join('')}</select>`) : ''}
      ${edit.isDefault || slug !== 'tu-ban' ? '' : field('Cách có', `<div class="seg wide"><button type="button" data-free="0" aria-pressed="${!edit.free}">Phải mua</button><button type="button" data-free="1" aria-pressed="${Boolean(edit.free)}">Miễn phí cho mọi người</button></div>`)}
      ${edit.isDefault ? '' : `
        <div class="pair" ${edit.free ? 'hidden' : ''}>
          ${field('Giá xu', `<input type="number" min="0" step="50" data-price="gold" value="${edit.price.gold}" />`)}
          ${field('Giá kim cương', `<input type="number" min="0" step="10" data-price="gem" value="${edit.price.gem}" />`)}
        </div>
        ${field('Độ hiếm', `<select data-f="rarity">${Object.entries(shop.rarities).filter(([id]) => id !== 'common').map(([id, r]) => `<option value="${esc(id)}" ${id === edit.rarity ? 'selected' : ''}>${esc(r.labelVi)}</option>`).join('')}</select>`)}
        ${field('Trạng thái', `<div class="seg wide">${Object.entries(STATUS).map(([id, label]) => `<button type="button" data-status="${id}" aria-pressed="${edit.status === id}">${label}</button>`).join('')}</div>`)}`}
      ${edit.isDefault ? '' : `
        <h3>${spec.colors && spec.images ? 'Màu và ảnh' : spec.colors ? 'Màu' : 'Ảnh'}</h3>
        ${(spec.colors || []).map((c, i) => `<div class="field row"><label for="col-${i}">${esc(c.labelVi)}</label><input type="color" id="col-${i}" data-color="${i}" value="${toHex(edit.cssVars[c.css] || c.value)}" /></div>`).join('')}
        ${(spec.images || (spec.colors ? [] : [{ preview: true, labelVi: 'Ảnh đại diện' }])).map((img, i) => {
          if (img.only && edit.fx?.kind !== img.only) return '';
          const url = img.preview ? edit.previewImage : valueOf(img);
          return `<div class="skin-image">${url ? `<img src="${esc(url)}" alt="" />` : '<span></span>'}<div><b>${esc(img.labelVi)}</b>${img.size ? `<small>${img.size.join(' × ')}</small>` : ''}</div>
            <button type="button" class="btn" data-upload="${i}" ${spec.needsCaptain && !edit.characterId ? 'disabled' : ''}>${url ? 'Thay' : 'Tải lên'}</button></div>`;
        }).join('')}`}
      <div class="row-actions">
        <button type="button" class="btn primary" data-act="save" ${busy || (saved && same(saved, edit)) ? 'disabled' : ''}>${edit.status === 'live' ? 'Lưu và cập nhật cửa hàng' : 'Lưu'}</button>
        ${saved && !edit.isDefault && !shop.owners[edit.id] ? '<button type="button" class="btn quiet" data-act="delete">Xóa</button>' : ''}
      </div>`;
    nameFields(ref.form);
    if (hasStage) showStage();
  }
  async function showStage() {
    const stage = await whenStageReady(ref.form.querySelector('iframe'), 'skinStage');
    if (edit) stage?.show(edit);
  }
  /** Sửa ô chữ thì không vẽ lại cả bảng, để con trỏ không nhảy. */
  const touched = () => { ref.form.querySelector('[data-act="save"]').disabled = busy || Boolean(saved && same(saved, edit)); };

  function open(id) {
    saved = shop.catalog.items.find((x) => x.id === id) || null;
    edit = saved && clone(saved);
    ctx.select(id || '');
    renderList();
    renderForm();
  }
  const leaveOk = () => !edit || (saved ? same(saved, edit) : !edit.nameVi && !edit.previewImage) || window.confirm('Bỏ những thay đổi chưa lưu của món này?');

  function blank(slot) {
    const spec = shop.specs[slot] || {};
    return {
      id: '', slot, nameVi: '', descriptionVi: '', rarity: 'rare', status: 'draft', isDefault: false, price: { gold: 500, gem: 0 },
      previewImage: spec.previewImage || '', assetOverrides: {},
      ...(spec.fx ? { fx: { kind: spec.fx.first } } : {}),
      cssVars: Object.fromEntries((spec.colors || []).map((c) => [c.css, c.opacity ? hexToRgba(c.value, c.opacity) : c.value])),
    };
  }
  /** Mã đặt một lần từ tên, không đổi về sau vì kho đồ của người chơi lưu theo mã. */
  function newId() {
    const base = `${slug.split('-').map((x) => x[0]).join('')}_${edit.slot}_${fold(edit.nameVi).replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '')}`.slice(0, 54);
    let id = base;
    for (let n = 2; shop.catalog.items.some((x) => x.id === id); n += 1) id = `${base}_${n}`;
    return id;
  }

  async function run(fn) {
    if (busy) return;
    busy = true;
    try { await fn(); } catch (e) { toast(e.message, true); } finally { busy = false; }
  }

  ref.find.addEventListener('input', renderList);
  on(el, 'click', '[data-cat]', (b) => { cat = b.dataset.cat || null; renderList(); });
  on(el, 'click', '[data-item]', (b) => { if (b.dataset.item !== edit?.id && leaveOk()) open(b.dataset.item); });
  on(el, 'click', '[data-act="new"]', () => {
    if (!leaveOk()) return;
    const slots = shop.categories.find((c) => c.id === cat)?.slots || [];
    saved = null;
    edit = blank(slotOptions().find((s) => slots.includes(s)) || slotOptions()[0]);
    renderList();
    renderForm();
  });
  on(el, 'input', '[data-f]', (x) => {
    if (x.dataset.f === 'slot') { edit = { ...blank(x.value), nameVi: edit.nameVi, descriptionVi: edit.descriptionVi, price: edit.price, rarity: edit.rarity }; return renderForm(); }
    if (x.dataset.f === 'characterId') { edit.characterId = x.value; edit.assetOverrides = {}; edit.previewImage = ''; return renderForm(); }
    edit[x.dataset.f] = x.value;
    touched();
  });
  on(el, 'input', '[data-price]', (x) => { edit.price[x.dataset.price] = Math.max(0, Math.floor(Number(x.value) || 0)); touched(); });
  on(el, 'input', '[data-fx]', (x) => { edit.fx = { ...edit.fx, [x.dataset.fx]: x.value }; renderForm(); });
  on(el, 'click', '[data-free]', (b) => { if (b.dataset.free === '1') edit.free = true; else delete edit.free; renderForm(); });
  on(el, 'click', '[data-status]', (b) => { edit.status = b.dataset.status; renderForm(); });
  on(el, 'input', '[data-color]', (x) => {
    const c = specOf(edit).colors[x.dataset.color];
    edit.cssVars[c.css] = c.opacity ? hexToRgba(x.value, c.opacity) : x.value;
    touched();
    showStage();
  });
  on(el, 'click', '[data-upload]', async (b) => {
    const index = Number(b.dataset.upload);
    const img = specOf(edit).images?.[index];
    const file = await pickFile(IMAGE_TYPES);
    if (!file) return;
    await run(async () => {
      const { url } = await api(`/api/admin/shop/${slug}/image`, { slot: edit.slot, index, dataUrl: await readFile(file) });
      if (img?.fx) edit.fx = { ...edit.fx, [img.fx]: url };
      else if (img?.css) edit.cssVars[img.css] = `url('${url}')`;
      else if (img?.asset) edit.assetOverrides[img.asset.replace('{captain}', edit.characterId)] = url;
      if (index === 0 && !img?.optional) edit.previewImage = url;
    });
    renderForm();
  });
  on(el, 'click', '[data-act="save"]', () => run(async () => {
    if (!edit.id) {
      if (!edit.nameVi.trim()) throw new Error('Chưa có tên.');
      edit.id = newId();
    }
    try {
      const res = await api(`/api/admin/shop/${slug}/item`, { item: edit });
      shop = res;
    } catch (e) {
      if (!saved) edit.id = '';
      throw e;
    }
    toast(edit.status === 'live' ? 'Đã lưu, người chơi thấy ngay' : 'Đã lưu');
    busy = false;
    open(edit.id);
  }));
  on(el, 'click', '[data-act="delete"]', () => {
    if (!window.confirm(`Xóa hẳn "${edit.nameVi}" khỏi cửa hàng?`)) return;
    run(async () => { shop = await api(`/api/admin/shop/${slug}/delete`, { id: edit.id }); toast('Đã xóa'); busy = false; open(null); ctx.closeDetail(); });
  });

  api(`/api/admin/shop/${slug}`).then((res) => { shop = res; open(params.item); })
    .catch((e) => { el.innerHTML = `<p class="empty">Không đọc được cửa hàng: ${esc(e.message)}</p>`; });
  return {};
}
