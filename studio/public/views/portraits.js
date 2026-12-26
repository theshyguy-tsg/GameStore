/** Chân dung: kho hình của mọi thuyền trưởng và vai, tách khỏi phần chỉnh lá. */
import { IMAGE_TYPES, esc, fold, on, pickFile, readFile, toast } from '../lib/core.js';
import { approve, db, discard, draftOf, isBorrowed, itemName, itemOf, replaceArt, soundState, soundSummary, subscribe, thumb } from '../lib/design.js';
import { playSound } from '../game/games/loan-bien/audio/sounds.js';

export const name = 'portraits';
const ui = { set: 'base', state: '', search: '', picked: 'captain:base_iron_bart' };

export function mount(el, params, ctx) {
  el.innerHTML = `
    <section class="gallery">
      <div class="bar">
        <input type="search" data-ref="search" placeholder="Tìm theo tên" aria-label="Tìm theo tên" />
        <select data-ref="set" aria-label="Bộ bài"><option value="">Mọi bộ</option>${db.expansions.map((x) => `<option value="${esc(x.id)}">${esc(x.nameVi || x.name)}</option>`).join('')}</select>
        <select data-ref="state" aria-label="Trạng thái"><option value="">Mọi trạng thái</option><option value="missing">Chưa có chân dung</option><option value="pending">Chờ duyệt</option></select>
        <span class="count" data-ref="count" role="status"></span>
      </div>
      <div class="portraits" data-ref="grid"></div>
    </section>
    <aside class="inspector" data-ref="detail" aria-label="Chi tiết nhân vật"></aside>`;
  const ref = Object.fromEntries([...el.querySelectorAll('[data-ref]')].map((x) => [x.dataset.ref, x]));
  const split = (key) => { const [kind, id] = key.split(':'); return { kind, id }; };

  const people = () => [
    ...(ui.set && ui.set !== 'base' ? [] : db.items.role.map((it) => ({ kind: 'role', it, note: 'Vai trò' }))),
    ...db.items.captain.filter((it) => !ui.set || it.expansion === ui.set).map((it) => ({ kind: 'captain', it, note: `${it.maxHp} máu` })),
  ].filter(({ kind, it }) => (
    fold(itemName(it)).includes(fold(ui.search.trim()))
    && (ui.state !== 'missing' || isBorrowed(kind, it.id))
    && (ui.state !== 'pending' || draftOf(kind, it.id)?.draftArt)
  ));

  function renderGrid() {
    const list = people();
    ref.count.textContent = `${list.length} nhân vật`;
    ref.grid.innerHTML = list.map(({ kind, it, note }) => {
      const missing = isBorrowed(kind, it.id);
      return `<button type="button" class="${missing ? 'is-missing' : ''}" data-key="${kind}:${esc(it.id)}" aria-current="${ui.picked === `${kind}:${it.id}`}">
        ${missing ? '<span class="no-art">Chưa có hình</span>' : `<img src="${esc(thumb(kind, it.id))}" alt="" loading="lazy" />`}
        <b>${esc(itemName(it))}</b><small class="${draftOf(kind, it.id)?.draftArt ? 'wait' : ''}">${draftOf(kind, it.id)?.draftArt ? 'Chờ duyệt' : note}</small></button>`;
    }).join('') || '<p class="empty">Không có nhân vật nào khớp bộ lọc.</p>';
  }

  function renderDetail() {
    const { kind, id } = split(ui.picked);
    const it = itemOf(kind, id);
    const missing = isBorrowed(kind, id);
    const draft = draftOf(kind, id);
    const route = kind === 'role' ? 'vai-tro' : 'la-nhan-vat';
    ref.detail.innerHTML = `
      <div class="big-portrait">${missing ? '<span class="no-art">Chưa có hình</span>' : `<img src="${esc(thumb(kind, id))}" alt="Chân dung ${esc(itemName(it))}" />`}</div>
      <h2>${esc(itemName(it))}</h2>
      <p class="meta">${esc(it.abilityVi || it.full || '')}</p>
      <div class="row-actions"><button type="button" class="btn" data-act="art">${missing ? 'Thêm chân dung' : 'Thay chân dung'}</button><small>Ảnh vuông, nền trong suốt</small></div>
      ${draft?.draftArt ? `<div class="row-actions"><button type="button" class="btn primary" data-act="approve">Duyệt</button><button type="button" class="btn quiet" data-act="discard">Bỏ nháp</button></div>` : ''}
      <ul class="links">
        <li><a href="#/loan-bien/${route}/${esc(id)}">Chỉnh lá của ${esc(itemName(it))}</a></li>
        ${kind === 'captain' ? `<li><a href="#/loan-bien/hoat-anh/${esc(id)}">Hoạt ảnh Sprite (Frame-by-frame)</a></li>` : ''}
        ${kind === 'captain' ? `<li><a href="#/loan-bien/am-thanh/${encodeURIComponent(ui.picked)}">Tiếng khi dùng kỹ năng</a>
          <span>${esc(soundSummary(soundState(ui.picked).entry))}</span><button type="button" class="play" data-act="play" aria-label="Nghe thử"></button></li>` : ''}
      </ul>`;
  }
  const change = () => { const { kind, id } = split(ui.picked); return [{ type: 'items', value: { kind, id } }]; };
  const act = {
    async art() {
      const { kind, id } = split(ui.picked);
      const file = await pickFile(IMAGE_TYPES);
      if (!file) return;
      try {
        await replaceArt(kind, id, await readFile(file));
        toast('Đã đưa chân dung vào bản nháp');
      } catch (e) {
        toast(`Chưa thay được chân dung: ${e.message}`, true);
      }
    },
    approve: () => approve(change()),
    discard: () => discard(change()),
    play: () => playSound(ui.picked, 'skill'),
  };
  on(el, 'click', '[data-act]', (b) => act[b.dataset.act]());
  on(ref.grid, 'click', '[data-key]', (b) => {
    ui.picked = b.dataset.key;
    ctx.select(ui.picked);
    ref.grid.querySelector('[aria-current=true]')?.setAttribute('aria-current', 'false');
    b.setAttribute('aria-current', 'true');
    renderDetail();
  });
  for (const key of ['search', 'set', 'state']) {
    ref[key].value = ui[key];
    ref[key].addEventListener('input', () => {
      ui[key] = ref[key].value;
      if (key === 'state' && ui.state) { ui.set = ''; ref.set.value = ''; }
      renderGrid();
    });
  }
  function render() { renderGrid(); renderDetail(); }
  function open({ item }) {
    if (item === 'thieu') { Object.assign(ui, { state: 'missing', set: '' }); ref.state.value = 'missing'; ref.set.value = ''; }
    const { kind, id } = split(item || '');
    if (['captain', 'role'].includes(kind) && itemOf(kind, id)) ui.picked = item;
    render();
  }
  open(params);
  const stop = subscribe((type) => { if (type !== 'save' && type !== 'link' && type !== 'layout') render(); });
  return { update: open, destroy: stop };
}
