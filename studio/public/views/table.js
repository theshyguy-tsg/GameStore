/** Màu và ảnh của phòng chờ và bàn chơi, xem trước ngay trên game thật với một phòng mẫu. */
import { IMAGE_TYPES, esc, on, pickFile, readFile, toast, whenStageReady } from '../lib/core.js';
import {
  COLOR_FAMILIES, IMAGE_GROUPS, approve, colorOf, discard, imageUrl, isColorDraft, isImageDraft, pendingChanges, replaceImage, setColorDraft, shownTheme, subscribe, themeCss,
} from '../lib/design.js';

export const name = 'table';
const SCENES = [['waiting', 'Phòng chờ'], ['opening', 'Chia vai'], ['turn', 'Lượt của mình'], ['board', 'Bảng kéo'], ['response', 'Bị bắn'], ['over', 'Tổng kết']];
const DEVICES = [['phone', 'Điện thoại', 390, 844], ['wide', 'Xoay ngang', 844, 390], ['desktop', 'Máy tính', 1440, 860]];
const ui = { device: window.innerWidth < 760 ? 'phone' : 'desktop', scene: 'turn', players: 7, tab: 'images' };
const GROUP_NOTE = { frames: '<a href="#/loan-bien/la-bai">Xem trên lá thật</a>', boxes: 'Hiện khi chọn gói mở rộng lúc tạo bàn' };
const seg = (key, label, options) => `<div class="seg" role="group" aria-label="${label}">${options.map(([id, text]) => `<button type="button" data-set="${key}" data-value="${id}">${text}</button>`).join('')}</div>`;

export function mount(el) {
  el.innerHTML = `
    <section class="preview" aria-label="Xem trước">
      <div class="preview-bar">
        ${seg('scene', 'Cảnh', SCENES)}
        <label class="players">Số người <select data-ref="players">${[4, 5, 6, 7, 8].map((n) => `<option ${n === ui.players ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
      </div>
      <div class="frame-wrap is-device" data-ref="wrap"><iframe data-ref="frame" src="stage/table-stage.html" title="Bàn chơi, chạy bằng chính mã game" tabindex="-1"></iframe><p class="frame-note" data-ref="note" role="status">Đang mở bàn mẫu</p></div>
      <div class="preview-bar is-foot">
        ${seg('device', 'Màn hình', DEVICES)}
        <button type="button" class="btn quiet hold" data-ref="compare">Giữ để xem bản trong game</button>
      </div>
    </section>
    <aside class="inspector" aria-label="Màu và ảnh">
      ${seg('tab', 'Phần cần sửa', [['images', 'Ảnh'], ['colors', 'Màu']]).replace('class="seg"', 'class="seg wide"')}
      <div class="row-actions" data-ref="actions"><button type="button" class="btn primary" data-ref="approve">Duyệt khu này</button><button type="button" class="btn quiet" data-ref="discard">Bỏ nháp</button></div>
      <div data-ref="colors">
        <p class="meta">Đổi màu chính, các sắc độ cùng nhóm đổi theo.</p>
        ${COLOR_FAMILIES.map((f) => `
        <div class="color-row" data-family="${f.id}">
          <input type="color" id="c-${f.id}" />
          <label for="c-${f.id}"><b>${f.labelVi}</b><small>${f.noteVi}</small></label>
          <button type="button" class="btn quiet" data-reset="${f.id}">Màu gốc</button>
        </div>`).join('')}</div>
      <div data-ref="images"></div>
    </aside>`;
  const ref = Object.fromEntries([...el.querySelectorAll('[data-ref]')].map((x) => [x.dataset.ref, x]));
  const rows = [...ref.colors.querySelectorAll('[data-family]')];
  let stage;

  function fit() {
    const [, , w, h] = DEVICES.find(([id]) => id === ui.device);
    const scale = Math.min(1, ref.wrap.clientWidth / w, ref.wrap.clientHeight / h);
    ref.frame.style.cssText = `width:${w}px;height:${h}px;top:${Math.max(0, (ref.wrap.clientHeight - h * scale) / 2)}px;transform:translateX(-50%) scale(${scale})`;
  }
  function renderControls() {
    for (const b of el.querySelectorAll('[data-set]')) b.setAttribute('aria-pressed', String(ui[b.dataset.set]) === b.dataset.value);
    ref.colors.hidden = ui.tab !== 'colors';
    ref.images.hidden = ui.tab !== 'images';
  }
  async function showScene() {
    renderControls();
    fit();
    if (!stage) return;
    try {
      await stage.show({ scene: ui.scene, players: ui.players });
      ref.note.hidden = true;
    } catch (e) {
      ref.note.hidden = false;
      ref.note.textContent = e.message;
    }
  }
  const showTheme = (live = false) => stage?.setTheme(themeCss({ live }), shownTheme(live));

  /** Khoanh chỗ dùng ảnh trên khung xem trước. `jump` thì chuyển sang cảnh có ảnh đó trước. */
  const slotOf = (path) => { for (const g of IMAGE_GROUPS) { const img = g.images.find((i) => i.path === path); if (img) return { ...img, scene: img.scene || g.scene }; } return null; };
  const spot = (path) => stage?.spot(path && imageUrl(path).split('?')[0]) || 0;
  let spotting = 0;
  async function find(path) {
    const { scene, noteVi } = slotOf(path);
    const turn = ++spotting;
    if (!spot(path) && scene && scene !== ui.scene) {
      ui.scene = scene;
      await showScene();
      await new Promise((r) => { setTimeout(r, 450); }); // chờ hiệu ứng mở cảnh
      if (turn === spotting) spot(path);
    }
    if (turn === spotting && !spot(path)) toast(noteVi || 'Ảnh này không hiện trong các cảnh mẫu');
  }

  const changes = () => pendingChanges().filter((c) => c.area === 'ban-choi');
  function renderPanel() {
    ref.actions.hidden = !changes().length;
    for (const row of rows) {
      const id = row.dataset.family;
      const input = row.querySelector('input');
      if (document.activeElement !== input) input.value = colorOf(id);
      row.classList.toggle('is-changed', isColorDraft(id));
      row.querySelector('button').hidden = colorOf(id) === COLOR_FAMILIES.find((f) => f.id === id).base;
    }
    ref.images.innerHTML = IMAGE_GROUPS.map((g, i) => `
      <h3 class="${i ? '' : 'first'}">${g.labelVi}</h3>${GROUP_NOTE[g.id] ? `<p class="meta">${GROUP_NOTE[g.id]}</p>` : ''}
      <ul class="image-list is-large">${g.images.map((img) => `
        <li class="${isImageDraft(img.path) ? 'is-changed' : ''}" data-image="${img.path}">
          <button type="button" class="where" data-find="${img.path}" title="Chỉ chỗ dùng ảnh này"><img src="${esc(imageUrl(img.path))}" alt="" loading="lazy" /><b>${esc(img.labelVi)}</b></button>
          ${isImageDraft(img.path) ? `<button type="button" class="btn quiet" data-drop="${img.path}">Bỏ nháp</button>` : ''}
          <button type="button" class="btn" data-slot="${img.path}" aria-label="Thay ảnh ${esc(img.labelVi)}">Thay</button></li>`).join('')}
      </ul>`).join('');
  }

  on(el, 'click', '[data-set]', (b) => { ui[b.dataset.set] = b.dataset.value; if (b.dataset.set === 'tab') renderControls(); else { spot(); showScene(); } });
  ref.players.addEventListener('change', () => { ui.players = Number(ref.players.value); spot(); showScene(); });
  ref.colors.addEventListener('input', (e) => setColorDraft(e.target.closest('[data-family]').dataset.family, e.target.value));
  on(el, 'click', '[data-reset]', (b) => setColorDraft(b.dataset.reset, COLOR_FAMILIES.find((f) => f.id === b.dataset.reset).base));
  on(el, 'click', '[data-drop]', (b) => discard([{ type: 'images', value: b.dataset.drop }]));
  on(el, 'click', '[data-find]', (b) => find(b.dataset.find));
  ref.images.addEventListener('pointerover', (e) => { const li = e.target.closest('[data-image]'); if (li && !li.contains(e.relatedTarget)) spot(li.dataset.image); });
  ref.images.addEventListener('pointerleave', () => { spotting += 1; spot(); });
  on(el, 'click', '[data-slot]', async (b) => {
    const file = await pickFile(IMAGE_TYPES);
    if (!file) return;
    try {
      await replaceImage(b.dataset.slot, await readFile(file));
      toast('Đã đưa ảnh vào bản nháp');
    } catch (e) {
      toast(`Chưa thay được ảnh: ${e.message}`, true);
    }
  });
  ref.approve.addEventListener('click', () => approve(changes()));
  ref.discard.addEventListener('click', () => discard(changes()));
  ref.compare.addEventListener('pointerdown', () => showTheme(true));
  for (const type of ['pointerup', 'pointerleave', 'pointercancel', 'blur', 'keyup']) ref.compare.addEventListener(type, () => showTheme());
  ref.compare.addEventListener('keydown', (e) => { if (e.key === ' ' || e.key === 'Enter') showTheme(true); });
  const resized = new ResizeObserver(fit);
  resized.observe(ref.wrap);

  renderPanel();
  showScene();
  whenStageReady(ref.frame, 'tableStage').then(async (api) => {
    if (!api || !el.contains(ref.frame)) return;
    stage = api;
    showTheme();
    await showScene();
  });
  const stop = subscribe((type) => {
    if (type === 'save' || type === 'link' || type === 'layout') return;
    renderPanel();
    showTheme();
  });
  return { destroy() { stop(); resized.disconnect(); } };
}
