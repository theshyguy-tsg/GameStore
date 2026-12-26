/** Tin chung trong hòm thư của mọi người chơi. Lưu là hiện ngay ở sảnh. */
import { api, clone, esc, fold, nameFields, on, same, toast } from '../lib/core.js';

export const name = 'news';

export function mount(el) {
  let items = [];
  let saved = [];
  const dirty = () => !same(items, saved);
  function render() {
    el.innerHTML = `
      <div class="bar"><p>Tin ghim luôn nằm đầu hòm thư.</p><button type="button" class="btn" data-act="add">Thêm tin</button><button type="button" class="btn primary" data-act="save" ${dirty() ? '' : 'disabled'}>Lưu và gửi tới người chơi</button></div>
      ${items.map((it, i) => `
        <section class="news-item" data-i="${i}">
          <div class="text-field"><label>Tiêu đề</label><input type="text" data-f="title" maxlength="80" value="${esc(it.title)}" /></div>
          <div class="text-field"><label>Nội dung</label><textarea data-f="preview" rows="3" maxlength="300">${esc(it.preview)}</textarea></div>
          <div class="bar"><input type="date" data-f="date" value="${esc(it.date)}" aria-label="Ngày" /><label class="check"><input type="checkbox" data-f="pinned" ${it.pinned ? 'checked' : ''} /> Ghim</label><button type="button" class="btn quiet" data-act="remove">Xóa</button></div>
        </section>`).join('') || '<p class="empty">Hòm thư chưa có tin nào.</p>'}`;
    nameFields(el);
  }
  on(el, 'input', '[data-f]', (x) => {
    items[x.closest('[data-i]').dataset.i][x.dataset.f] = x.type === 'checkbox' ? x.checked : x.value;
    el.querySelector('[data-act="save"]').disabled = !dirty();
  });
  on(el, 'click', '[data-act="add"]', () => { items.unshift({ id: '', pinned: false, icon: 'calendar', title: '', preview: '', date: new Date().toLocaleDateString('sv') }); render(); });
  on(el, 'click', '[data-act="remove"]', (b) => { items.splice(b.closest('[data-i]').dataset.i, 1); render(); });
  on(el, 'click', '[data-act="save"]', async () => {
    try {
      const list = items.map((x) => ({ ...x, id: x.id || `tin_${fold(x.title).replace(/[^a-z0-9]+/g, '_').slice(0, 30)}_${Date.now().toString(36)}` }));
      ({ items } = await api('/api/admin/news', { items: list }));
      saved = clone(items);
      toast('Đã gửi tới hòm thư của người chơi');
      render();
    } catch (e) { toast(e.message, true); }
  });
  api('/api/admin/news').then((r) => { items = r.items; saved = clone(items); render(); }).catch((e) => { el.innerHTML = `<p class="empty">Không đọc được tin: ${esc(e.message)}</p>`; });
  return {};
}
