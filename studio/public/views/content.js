/**
 * Trang sửa dùng chung cho mọi nội dung sảnh. Ô nhập được dựng từ bản mô tả trường trong server/src/content/hubSchema.js,
 * nên thêm trường mới ở đó là ô nhập tự có ở đây. Lưu là game thấy file đổi và đẩy cho người chơi ngay.
 */
import { api, clone, esc, fold, on, same, toast } from '../lib/core.js';

export const name = 'content';

const pathOf = (el) => el.dataset.path.split('.').map((k) => (/^\d+$/.test(k) ? Number(k) : k));
const at = (root, path) => path.reduce((v, k) => v?.[k], root);
const shown = (f, value) => !f.when || Object.entries(f.when).every(([k, ok]) => ok.includes(value?.[k]));

function blank(f) {
  if (f.type === 'group') return Object.fromEntries(f.fields.map((x) => [x.key, blank(x)]));
  if (f.type === 'list') return Array.from({ length: f.min || 0 }, () => blank(f.item));
  if (f.type === 'int') return f.min;
  if (f.type === 'choice') return f.options[0][0];
  if (f.type === 'color') return '#888888';
  return '';
}
/** Nhãn dạng "Gói {n}" thì bỏ chỗ điền số khi đứng một mình. */
const bare = (label) => (label.includes('{n}') ? label.replace(/\s*\{n\}/, '').toLowerCase() : label);
/** Mục mới có mã riêng; mã không đổi về sau vì tiến độ của người chơi gắn với nó. */
const newId = (label) => `${fold(label).replace(/[^a-z0-9]+/g, '_').slice(0, 16)}_${Date.now().toString(36)}`;

export function mount(el, params) {
  let doc = null;
  let data = null;
  let saved = null;
  let stamp = 0;
  const closed = new Set();
  const dirty = () => !same(data, saved);
  const hasPreview = () => doc.fields.some((f) => f.css);

  function control(f, value, path) {
    const p = path.join('.');
    const id = `f-${p}`;
    const wrap = (inner, cls = '') => `<div class="text-field is-${f.type} ${cls}"><label for="${id}">${esc(f.label)}</label>${inner}</div>`;
    if (f.type === 'id') return '';
    if (f.secret) return wrap(`<span class="cf-secret"><input type="password" autocomplete="off" spellcheck="false" id="${id}" data-path="${p}" maxlength="${f.max}" value="${esc(value)}" />${f.secret === 'make' ? `<button type="button" class="btn" data-secret="make" data-for="${id}">Tạo mã</button><button type="button" class="btn" data-secret="copy" data-for="${id}">Chép</button>` : ''}</span>`);
    if (f.type === 'text') return wrap(`<input type="text" id="${id}" data-path="${p}" maxlength="${f.max}" value="${esc(value)}" />`);
    if (f.type === 'area') return wrap(`<textarea id="${id}" data-path="${p}" maxlength="${f.max}" rows="2">${esc(value)}</textarea>`);
    if (f.type === 'int') return wrap(`<input type="number" id="${id}" data-path="${p}" min="${f.min}" max="${f.max}" value="${esc(value)}" />`);
    if (f.type === 'color') return wrap(`<input type="color" id="${id}" data-path="${p}" value="${esc(value)}" />`);
    if (f.type === 'choice') return wrap(`<select id="${id}" data-path="${p}" data-choice>${f.options.map(([v, t]) => `<option value="${esc(v)}" ${v === value ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select>`);
    if (f.type === 'group') return `<div class="cf-grid">${f.fields.filter((x) => shown(x, value)).map((x) => control(x, value?.[x.key], [...path, x.key])).join('')}</div>`;
    if (f.type === 'list') return `<div class="is-list"><div class="cf-sub"><span>${esc(f.label)}</span>${addButton(f, value, path)}</div>${items(f, value || [], path)}</div>`;
    return '';
  }
  const addButton = (f, value, path) => ((value?.length || 0) < f.max ? `<button type="button" class="btn" data-add="${path.join('.')}">Thêm ${esc(bare(f.itemLabel))}</button>` : '');

  function items(f, list, path) {
    if (f.compact) return `<div class="cf-compact">${list.map((v, i) => control({ ...f.item, label: f.itemLabel.replace('{n}', i + 1) }, v, [...path, i])).join('')}</div>`;
    const nested = f.item.fields?.some((x) => x.type === 'list');
    return `<div class="cf-items">${list.map((v, i) => {
      const p = [...path, i].join('.');
      const body = control(f.item, v, [...path, i]);
      const tool = (act, sign, label, off) => `<button type="button" class="btn quiet" data-${act}="${p}" aria-label="${label}" title="${label}" ${off ? 'disabled' : ''}>${sign}</button>`;
      return `<div class="cf-item">${nested ? `<details data-fold="${p}" ${closed.has(p) ? '' : 'open'}><summary>${esc(v.title || `${bare(f.itemLabel)} ${i + 1}`)}</summary>${body}</details>` : body}
        <div class="cf-tools">${tool('up', '↑', 'Đưa lên', i === 0)}${tool('down', '↓', 'Đưa xuống', i === list.length - 1)}${tool('remove', '×', 'Xóa', list.length <= f.min)}</div></div>`;
    }).join('')}</div>`;
  }

  /** Các trường đơn đứng cạnh nhau thì gom vào một lưới; mỗi danh sách, mỗi nhóm là một phần riêng. */
  function sections() {
    const simple = doc.fields.filter((f) => !['list', 'group'].includes(f.type));
    const rest = doc.fields.filter((f) => ['list', 'group'].includes(f.type));
    return `${simple.length ? `<section class="cf-section">${control({ type: 'group', fields: simple }, data, []).replace('<div', '<div')}</section>` : ''}
      ${rest.map((f) => `<section class="cf-section"><h2>${esc(f.label)}${f.type === 'list' && !f.compact ? addButton(f, data[f.key], [f.key]) : ''}</h2>${f.type === 'list' ? items(f, data[f.key] || [], [f.key]) : control(f, data[f.key], [f.key])}</section>`).join('')}`;
  }

  function render() {
    el.innerHTML = `
      <div class="bar save-bar"><p>${esc(doc.noteVi)}</p><button type="button" class="btn" data-act="undo">Bỏ thay đổi</button><button type="button" class="btn primary" data-act="save">Lưu và cập nhật game</button></div>
      <p class="cf-note">${esc(doc.noteVi)}</p>
      <div class="cf-body ${hasPreview() ? 'has-preview' : ''}"><div class="cf-form">${sections()}</div>${hasPreview() ? '<div class="cf-preview"><iframe src="stage/ui.html" title="Xem trước bộ khung"></iframe></div>' : ''}</div>`;
    marks();
    el.querySelector('iframe')?.addEventListener('load', preview);
  }
  /** Chỉ vẽ lại phần ô nhập, giữ nguyên khung xem trước và chỗ đang cuộn. */
  function redraw() { el.querySelector('.cf-form').innerHTML = sections(); marks(); preview(); }
  function marks() { for (const b of el.querySelectorAll('.save-bar .btn')) b.disabled = !dirty(); }
  function preview() {
    const frame = el.querySelector('iframe');
    if (frame) frame.contentWindow.setVars?.(Object.fromEntries(doc.fields.filter((f) => f.css).map((f) => [f.css, f.tpl ? f.tpl.replace('{v}', data[f.key]) : `${data[f.key]}${f.unit || ''}`])));
  }

  on(el, 'click', '[data-secret]', async (b) => {
    const box = document.getElementById(b.dataset.for);
    if (b.dataset.secret === 'make') { box.value = [...crypto.getRandomValues(new Uint8Array(24))].map((n) => n.toString(16).padStart(2, '0')).join(''); box.dispatchEvent(new Event('input', { bubbles: true })); toast('Đã tạo mã. Bấm Lưu, rồi Chép để dán sang SePay'); return; }
    if (!box.value) return void toast('Chưa có mã để chép', true);
    try { await navigator.clipboard.writeText(box.value); toast('Đã chép mã'); } catch { toast('Trình duyệt không cho chép', true); }
  });
  on(el, 'input', '[data-path]', (x) => {
    const path = pathOf(x);
    const key = path.pop();
    at(data, path)[key] = x.type === 'number' ? (x.value === '' ? '' : Number(x.value)) : x.value;
    if ('choice' in x.dataset && doc.fields.some((f) => JSON.stringify(f).includes('"when"'))) {
      const owner = at(data, path);
      if (['facts', 'steps'].includes(owner.type)) owner.items ??= [];
      redraw();
    } else { marks(); preview(); }
  });
  const specAt = (path) => path.reduce((f, k) => (typeof k === 'number' ? f.item : f.fields.find((x) => x.key === k)), { fields: doc.fields });
  on(el, 'click', '[data-add]', (b) => {
    const path = b.dataset.add.split('.').map((k) => (/^\d+$/.test(k) ? Number(k) : k));
    const f = specAt(path);
    const owner = at(data, path.slice(0, -1));
    const item = blank(f.item);
    if (f.item.fields?.some((x) => x.type === 'id')) item.id = newId(f.itemLabel);
    (owner[path.at(-1)] ??= []).push(item);
    redraw();
    el.querySelector(`[data-path^="${b.dataset.add}.${owner[path.at(-1)].length - 1}."]`)?.focus();
  });
  const move = (attr, fn) => on(el, 'click', `[data-${attr}]`, (b) => {
    const path = b.dataset[attr].split('.').map((k) => (/^\d+$/.test(k) ? Number(k) : k));
    const i = path.pop();
    fn(at(data, path), i);
    redraw();
  });
  move('up', (list, i) => list.splice(i - 1, 0, list.splice(i, 1)[0]));
  move('down', (list, i) => list.splice(i + 1, 0, list.splice(i, 1)[0]));
  move('remove', (list, i) => list.splice(i, 1));
  el.addEventListener('toggle', (e) => { const p = e.target.dataset?.fold; if (p) closed[e.target.open ? 'delete' : 'add'](p); }, true);

  const take = (r) => { doc = r.doc; data = r.data; saved = clone(data); stamp = r.stamp; };
  on(el, 'click', '[data-act="undo"]', () => { data = clone(saved); redraw(); });
  on(el, 'click', '[data-act="save"]', async (b) => {
    b.disabled = true;
    try {
      take(await api(`/api/admin/content/${doc.name}`, { data, stamp }));
      redraw();
      toast('Đã cập nhật vào game');
    } catch (e) { toast(e.message, true); marks(); }
  });

  const warn = (e) => { if (doc && dirty()) e.preventDefault(); };
  window.addEventListener('beforeunload', warn);
  async function open(id) {
    try {
      take(await api(`/api/admin/content/${id}`));
      closed.clear();
      (data.chapters || []).forEach((_, i) => { if (i) closed.add(`chapters.${i}`); });
      render();
    } catch (e) { el.innerHTML = `<p class="empty">Không mở được: ${esc(e.message)}</p>`; }
  }
  open(params.doc);
  return { update: (next) => { if (next.doc !== doc?.name) open(next.doc); }, destroy: () => window.removeEventListener('beforeunload', warn) };
}
