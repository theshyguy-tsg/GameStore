/** Chỉnh lá: chữ, tranh, bố cục của lá bài, lá nhân vật, lá vai trò và mặt lưng. */
import { SMALL_TIER_MAX_PX, layoutToCss, normalizeLayout } from '../game/games/loan-bien/card/card-layout.js';
import { cleanText } from '../game/games/loan-bien/card/card-content.js';
import { IMAGE_TYPES, clone, esc, fold, on, pickFile, readFile, same, toast, whenStageReady } from '../lib/core.js';
import {
  CARD_LAYOUT, CONTENT_FIELDS, GROUP_LABEL, KIND_LABEL, approve, cardGroup, db, discard, draftOf, flush, isBorrowed, isRejected, itemName, itemOf,
  layoutChanged, previewContent, replaceArt, reviewOf, setLayout, setReview, setTextDraft, soundState, soundSummary, subscribe, themeCss, thumb, useContent,
} from '../lib/design.js';
import { cardToPng } from '../lib/export-png.js';

export const name = 'cards';

const SAMPLE_HAND = ['quickdraw', 'dodge', 'express_line', 'buffalo_rifle', 'powder_keg', 'iron_plate'];
/** Kéo một phần trên lá thì đổi thông số nào. `sign: -1` cho mép dưới. */
const DRAG_MAP = {
  play: {
    name: (item) => [{ key: cardGroup(item) === 'lenh' ? 'nameTopLenh' : 'nameTop', axis: 'dy' }],
    rank: () => [{ key: 'rankTop', axis: 'dy' }, { key: 'rankLeft', axis: 'dx' }],
    stamp: () => [{ key: 'stampTop', axis: 'dy' }],
    art: () => [{ key: 'artTop', axis: 'dy' }, { key: 'artBottom', axis: 'dy', sign: -1 }],
  },
  captain: {
    portrait: () => [{ key: 'portraitTop', axis: 'dy' }],
    name: () => [{ key: 'nameTop', axis: 'dy' }],
    text: () => [{ key: 'textTop', axis: 'dy' }, { key: 'textBottom', axis: 'dy', sign: -1 }],
    tag: () => [{ key: 'tagTop', axis: 'dy' }],
  },
};
DRAG_MAP.role = DRAG_MAP.captain;
const ART_NOTE = { play: 'Ảnh vuông', captain: 'Ảnh vuông, giữ nền trong suốt', role: 'Ảnh vuông, giữ nền trong suốt', back: 'Ảnh dọc tỉ lệ 3:4' };
const HINTS = {
  single: 'Kéo trực tiếp số, tên hoặc tranh trên lá để đổi vị trí.',
  hand: 'Bấm một lá để xem trạng thái đang chọn.',
  sheet: 'Xem cả bộ cùng lúc để tìm tên bị tràn. Bấm một lá để chỉnh.',
};

/** Lựa chọn được nhớ khi đi qua lại giữa các khu. */
const ui = {
  kind: 'play', tier: 'small', view: 'single', device: '390', focus: null,
  selected: { play: 'quickdraw', captain: 'base_iron_bart', role: 'marshal', back: 'deck_back' },
  search: '', set: 'base', group: '', state: '',
};
let undoStack = [];
let redoStack = [];

export function mount(el, params, ctx) {
  el.innerHTML = `
    <aside class="library" aria-label="Danh sách lá">
      <div class="filters" data-ref="filters">
        <input type="search" data-ref="search" placeholder="Tìm theo tên" aria-label="Tìm theo tên" />
        <select data-ref="set" aria-label="Bộ bài"><option value="">Mọi bộ</option>${db.expansions.map((x) => `<option value="${esc(x.id)}">${esc(x.nameVi || x.name)}</option>`).join('')}</select>
        <select data-ref="group" aria-label="Nhóm lá"><option value="">Mọi nhóm</option>${Object.entries(GROUP_LABEL).map(([id, label]) => `<option value="${id}">${label}</option>`).join('')}</select>
        <select data-ref="state" aria-label="Trạng thái"><option value="">Mọi trạng thái</option><option value="pending">Chờ duyệt</option><option value="rejected">Cần sửa</option><option value="borrowed">Chưa có tranh riêng</option></select>
      </div>
      <ul class="item-list" data-ref="list"></ul>
    </aside>
    <section class="preview" aria-label="Xem trước">
      <div class="preview-bar">
        <div class="seg" data-ref="views">
          <button type="button" data-view="single">Từng lá</button><button type="button" data-view="hand">Trên tay</button><button type="button" data-view="sheet">Cả bộ</button>
        </div>
        <div class="seg" data-ref="devices"><button type="button" data-device="390">Điện thoại</button><button type="button" data-device="1180">Máy tính</button></div>
        <button type="button" class="btn quiet hold" data-ref="compare">Giữ để xem bản trong game</button>
      </div>
      <div class="frame-wrap" data-ref="wrap"><iframe data-ref="frame" src="stage/card-stage.html" title="Lá bài hiển thị như trong game"></iframe></div>
      <p class="hint" data-ref="hint"></p>
    </section>
    <aside class="inspector" aria-label="Nội dung và bố cục">
      <h2 data-ref="name"></h2>
      <p class="meta" data-ref="meta"></p>
      <div class="row-actions"><button type="button" class="btn" data-ref="art"></button><small data-ref="art-note"></small></div>
      <div data-ref="texts"></div>
      <a class="sound-link" data-ref="sound"></a>
      <div class="row-actions">
        <button type="button" class="btn primary" data-ref="approve">Duyệt lá này</button>
        <button type="button" class="btn" data-ref="reject" aria-pressed="false">Cần sửa</button>
        <button type="button" class="btn quiet" data-ref="discard">Bỏ nháp</button>
      </div>
      <input type="text" data-ref="note" maxlength="300" placeholder="Cần sửa gì?" aria-label="Ghi chú cần sửa" />
      <div data-ref="layout">
        <h3 data-ref="layout-title"></h3>
        <div class="row-actions" data-ref="layout-actions">
          <button type="button" class="btn primary" data-ref="approve-layout">Duyệt bố cục</button>
          <button type="button" class="btn quiet" data-ref="discard-layout">Bỏ nháp</button>
        </div>
        <div class="seg wide" data-ref="tiers"></div>
        <div data-ref="fields"></div>
        <button type="button" class="btn quiet" data-ref="reset">Đưa bố cục này về mặc định</button>
      </div>
    </aside>`;
  const ref = Object.fromEntries([...el.querySelectorAll('[data-ref]')].map((x) => [x.dataset.ref, x]));
  const actions = document.getElementById('view-actions');
  actions.innerHTML = `
    <button type="button" class="btn quiet" data-act="undo" title="Ctrl+Z">Hoàn tác</button>
    <button type="button" class="btn quiet" data-act="redo" title="Ctrl+Shift+Z">Làm lại</button>
    <button type="button" class="btn" data-act="export">Xuất PNG</button>`;

  let stage;
  const item = () => itemOf(ui.kind, ui.selected[ui.kind]);
  const current = () => ({ type: 'items', value: { kind: ui.kind, id: item().id } });
  const saved = () => db.live.layout;

  /* ---------- Danh sách ---------- */
  function visibleItems() {
    const q = fold(ui.search.trim());
    const inState = {
      '': () => true,
      pending: (id) => draftOf(ui.kind, id),
      rejected: (id) => isRejected(ui.kind, id),
      borrowed: (id) => isBorrowed(ui.kind, id),
    }[ui.state];
    return db.items[ui.kind].filter((it) => (
      (!q || fold(itemName(it)).includes(q))
      && inState(it.id)
      && (!ui.set || !it.expansion || it.expansion === ui.set)
      && (!ui.group || ui.kind !== 'play' || cardGroup(it) === ui.group)
    ));
  }

  function subtitle(it) {
    const what = { play: () => GROUP_LABEL[cardGroup(it)], captain: () => `${it.maxHp} máu`, role: () => it.badge, back: () => 'Dùng cho cả bộ' }[ui.kind]();
    return isBorrowed(ui.kind, it.id) ? `${what}, mượn tranh` : what;
  }
  function badge(it) {
    if (isRejected(ui.kind, it.id)) return '<small class="fix">Cần sửa</small>';
    return draftOf(ui.kind, it.id) ? '<small class="wait">Chờ duyệt</small>' : '';
  }

  function renderLibrary() {
    const filterable = ui.kind === 'play' || ui.kind === 'captain';
    ref.filters.hidden = !filterable;
    ref.group.hidden = ui.kind !== 'play';
    const items = filterable ? visibleItems() : db.items[ui.kind];
    ref.list.innerHTML = items.length
      ? items.map((it) => `
        <li><button type="button" data-id="${esc(it.id)}" aria-current="${it.id === ui.selected[ui.kind]}">
          <img src="${esc(thumb(ui.kind, it.id))}" alt="" loading="lazy" />
          <span><b>${esc(itemName(it))}</b><small>${esc(subtitle(it))}</small> ${badge(it)}</span>
        </button></li>`).join('')
      : '<li class="empty">Không có lá nào khớp bộ lọc.</li>';
  }

  /* ---------- Khung xem trước ---------- */
  function fitFrame() {
    const device = ui.view === 'hand' ? Number(ui.device) : 0;
    ref.wrap.classList.toggle('is-device', device > 0);
    if (!device) { ref.frame.style.cssText = ''; return; }
    const scale = Math.min(1, ref.wrap.clientWidth / device);
    ref.frame.style.cssText = `width:${device}px;height:${ref.wrap.clientHeight / scale}px;transform:translateX(-50%) scale(${scale})`;
  }

  function renderPreview() {
    if (ui.view === 'hand' && ui.kind !== 'play') ui.view = 'single';
    if (ui.view === 'sheet' && ui.kind === 'back') ui.view = 'single';
    for (const b of ref.views.children) {
      b.setAttribute('aria-pressed', b.dataset.view === ui.view);
      b.hidden = (b.dataset.view === 'hand' && ui.kind !== 'play') || (b.dataset.view === 'sheet' && ui.kind === 'back');
    }
    for (const b of ref.devices.children) b.setAttribute('aria-pressed', b.dataset.device === ui.device);
    ref.devices.hidden = ui.view !== 'hand';
    ref.hint.textContent = ui.kind === 'back' ? 'Mặt lưng là một ảnh nguyên tấm nên không có thông số bố cục.' : HINTS[ui.view];
    fitFrame();
    if (!stage) return;
    const ids = [ui.selected.play, ...SAMPLE_HAND.filter((id) => id !== ui.selected.play)].slice(0, 6);
    const hand = ids.map((id, i) => {
      const def = itemOf('play', id);
      return { ...def, ...(def.instances?.[0] || {}), uid: `s${i}`, nameVi: itemName(def) };
    });
    // Đợi iframe nhận bề rộng mới rồi mới tính độ xòe
    requestAnimationFrame(() => stage.show({ kind: ui.kind, view: ui.view, item: item(), items: ui.kind === 'role' ? db.items.role : visibleItems(), hand, tier: ui.tier, selectedUid: null }));
  }

  /* ---------- Bảng thông số ---------- */
  const activeTier = () => (CARD_LAYOUT[ui.kind]?.tiers[ui.tier] ? ui.tier : 'large');

  function fieldHtml(field, tier) {
    const value = db.layout[ui.kind][tier][field.key];
    const id = `f-${field.key}`;
    if (field.type === 'toggle') {
      return `<div class="field row" data-key="${field.key}"><label for="${id}">${field.labelVi}</label><input type="checkbox" id="${id}" ${value ? 'checked' : ''} /></div>`;
    }
    if (field.type === 'choice') {
      return `<div class="field stack" data-key="${field.key}"><label id="${id}">${field.labelVi}</label><div class="seg wide" role="group" aria-labelledby="${id}">
        ${field.options.map((o) => `<button type="button" data-value="${o.value}">${o.labelVi}</button>`).join('')}</div></div>`;
    }
    const attrs = `min="${field.min}" max="${field.max}" step="${field.step}" value="${value}"`;
    return `<div class="field" data-key="${field.key}"><label for="${id}">${field.labelVi}</label>
      <input type="range" id="${id}" ${attrs} /><input type="number" class="num" aria-label="${field.labelVi}, nhập số" ${attrs} /></div>`;
  }

  function renderInspector() {
    const it = item();
    ref.name.textContent = itemName(it);
    ref.meta.textContent = ui.kind === 'play' && it.count > 1 ? `${subtitle(it)}, ${it.count} lá trong bộ` : subtitle(it);
    ref.art.textContent = isBorrowed(ui.kind, it.id) ? 'Thêm tranh riêng' : 'Thay tranh';
    ref['art-note'].textContent = ART_NOTE[ui.kind];
    ref.texts.innerHTML = CONTENT_FIELDS[ui.kind].map((f) => {
      const id = `t-${f.key}`;
      const attrs = `id="${id}" data-text="${f.key}" maxlength="${f.max}"`;
      return `<div class="text-field"><label for="${id}">${f.labelVi}</label>${f.multiline
        ? `<textarea ${attrs} rows="3">${esc(it[f.key])}</textarea>`
        : `<input type="text" ${attrs} value="${esc(it[f.key])}" />`}<small role="alert"></small></div>`;
    }).join('');
    const spec = CARD_LAYOUT[ui.kind];
    ref.layout.hidden = !spec;
    if (spec) {
      const tier = activeTier();
      ref['layout-title'].textContent = `Bố cục chung: ${KIND_LABEL[ui.kind].toLocaleLowerCase('vi')}`;
      ref.tiers.hidden = Object.keys(spec.tiers).length < 2;
      ref.tiers.innerHTML = Object.entries(spec.tiers).map(([t, label]) => `<button type="button" data-tier="${t}" aria-pressed="${t === tier}">${label}</button>`).join('');
      ref.fields.innerHTML = spec.groups.map((g) => `<fieldset data-group="${g.id}" class="${ui.focus === g.id ? 'is-focus' : ''}"><legend>${g.labelVi}</legend>
        ${g.fields.filter((f) => tier in f.def).map((f) => fieldHtml(f, tier)).join('')}</fieldset>`).join('');
    }
    syncStatus();
    syncFields();
  }

  /** Cập nhật nút và dấu "đã đổi" mà không vẽ lại ô đang nhập. */
  function syncStatus() {
    const { id } = item();
    const draft = draftOf(ui.kind, id);
    const rejected = isRejected(ui.kind, id);
    ref.name.textContent = itemName(item());
    ref.approve.disabled = !draft;
    ref.discard.hidden = !draft;
    ref.reject.setAttribute('aria-pressed', rejected);
    ref.note.hidden = !rejected;
    if (document.activeElement !== ref.note) ref.note.value = reviewOf(ui.kind, id)?.note || '';
    for (const input of ref.texts.querySelectorAll('[data-text]')) input.parentElement.classList.toggle('is-changed', Boolean(draft && input.dataset.text in draft));
    const soundKey = `${ui.kind}:${id}`;
    ref.sound.hidden = ui.kind !== 'play' && ui.kind !== 'captain';
    if (!ref.sound.hidden) {
      ref.sound.href = `#/loan-bien/am-thanh/${encodeURIComponent(soundKey)}`;
      ref.sound.textContent = `${ui.kind === 'play' ? 'Tiếng khi ra lá' : 'Tiếng khi dùng kỹ năng'}: ${soundSummary(soundState(soundKey).entry).toLocaleLowerCase('vi')}`;
    }
  }
  function syncFields() {
    ref['layout-actions'].hidden = !layoutChanged(ui.kind);
    actions.querySelector('[data-act=undo]').disabled = !undoStack.length;
    actions.querySelector('[data-act=redo]').disabled = !redoStack.length;
    if (!CARD_LAYOUT[ui.kind]) return;
    const tier = activeTier();
    for (const row of ref.fields.querySelectorAll('.field')) {
      const value = db.layout[ui.kind][tier][row.dataset.key];
      row.classList.toggle('is-changed', value !== saved()[ui.kind][tier][row.dataset.key]);
      for (const inp of row.querySelectorAll('input')) {
        if (inp.type === 'checkbox') inp.checked = value;
        else if (inp !== document.activeElement || inp.type === 'range') inp.value = value;
      }
      for (const b of row.querySelectorAll('[data-value]')) b.setAttribute('aria-pressed', b.dataset.value === value);
    }
  }
  function renderAll() {
    renderLibrary();
    renderInspector();
    renderPreview();
  }

  /* ---------- Bố cục: thay đổi và hoàn tác ---------- */
  let gestureStart = null;
  function beginGesture() { gestureStart ??= clone(db.layout); }
  function endGesture() {
    if (gestureStart && !same(gestureStart, db.layout)) {
      undoStack.push(gestureStart);
      redoStack = [];
    }
    gestureStart = null;
    syncFields();
  }
  const setValues = (tier, values) => setLayout({ ...db.layout, [ui.kind]: { ...db.layout[ui.kind], [tier]: { ...db.layout[ui.kind][tier], ...values } } });
  function step(from, to) {
    if (!from.length) return;
    to.push(clone(db.layout));
    setLayout(from.pop());
  }

  let dragFrom = null;
  function onDrag(phase, info) {
    const tier = ui.kind === 'play' && info.width <= SMALL_TIER_MAX_PX ? 'small' : 'large';
    if (phase === 'start') {
      ui.tier = tier;
      ui.focus = info.part;
      beginGesture();
      dragFrom = clone(db.layout[ui.kind][tier]);
      renderInspector();
      ref.fields.querySelector(`[data-group="${info.part}"]`)?.scrollIntoView({ block: 'nearest' });
    } else if (phase === 'move') {
      const targets = DRAG_MAP[ui.kind][info.part](item());
      setValues(tier, Object.fromEntries(targets.map((t) => [t.key, dragFrom[t.key] + info[t.axis] * (t.sign || 1)])));
    } else {
      endGesture();
    }
  }

  async function exportPng() {
    const wasView = ui.view;
    try {
      if (ui.view !== 'single') {
        ui.view = 'single';
        renderPreview();
        await new Promise((r) => { setTimeout(r, 120); });
      }
      const blob = await cardToPng(ref.frame.contentWindow, themeCss() + layoutToCss(db.layout));
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `loan_bien_${item().id}.png`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
      toast(`Đã xuất ${a.download} (1080×1440)`);
    } catch (e) {
      toast(`Không xuất được PNG: ${e.message}`, true);
    } finally {
      if (ui.view !== wasView) {
        ui.view = wasView;
        renderPreview();
      }
    }
  }

  function select(id) {
    ui.selected[ui.kind] = id;
    if (ui.view === 'sheet') ui.view = 'single';
    ctx.select(id);
    renderAll();
  }

  /* ---------- Gắn sự kiện ---------- */
  on(el, 'click', '[data-id]', (b) => select(b.dataset.id));
  on(el, 'click', '[data-view]', (b) => { ui.view = b.dataset.view; renderPreview(); });
  on(el, 'click', '[data-device]', (b) => { ui.device = b.dataset.device; renderPreview(); });
  on(el, 'click', '[data-tier]', (b) => { ui.tier = b.dataset.tier; renderInspector(); renderPreview(); });
  on(el, 'click', '[data-value]', (b) => {
    beginGesture();
    setValues(activeTier(), { [b.closest('.field').dataset.key]: b.dataset.value });
    endGesture();
  });
  ref.fields.addEventListener('input', (e) => {
    if (e.target.type === 'number' && e.target.value === '') return;
    beginGesture();
    setValues(activeTier(), { [e.target.closest('.field').dataset.key]: e.target.type === 'checkbox' ? e.target.checked : Number(e.target.value) });
  });
  ref.fields.addEventListener('change', (e) => {
    endGesture();
    if (e.target.type === 'number') e.target.value = db.layout[ui.kind][activeTier()][e.target.closest('.field').dataset.key];
  });
  ref.texts.addEventListener('input', (e) => {
    const field = CONTENT_FIELDS[ui.kind].find((f) => f.key === e.target.dataset.text);
    const text = cleanText(e.target.value, field.max);
    e.target.parentElement.querySelector('small').textContent = text ? '' : 'Ô này không được để trống.';
    if (text) setTextDraft(ui.kind, item().id, field.key, text);
  });
  ref.texts.addEventListener('change', (e) => {
    e.target.value = item()[e.target.dataset.text];
    e.target.parentElement.querySelector('small').textContent = '';
  });

  const refilter = () => { renderLibrary(); if (ui.view === 'sheet') renderPreview(); };
  for (const key of ['search', 'set', 'group', 'state']) {
    ref[key].value = ui[key];
    ref[key].addEventListener('input', () => {
      ui[key] = ref[key].value;
      if (key === 'state' && ui.state) { ui.set = ''; ref.set.value = ''; } // lá cần tìm có thể nằm ở bộ khác
      refilter();
    });
  }

  ref.art.addEventListener('click', async () => {
    const { kind } = ui;
    const { id } = item();
    const file = await pickFile(IMAGE_TYPES);
    if (!file) return;
    try {
      await replaceArt(kind, id, await readFile(file));
      toast('Đã đưa tranh vào bản nháp');
    } catch (e) {
      toast(`Chưa thay được tranh: ${e.message}`, true);
    }
  });
  ref.approve.addEventListener('click', () => approve([current()]));
  ref.discard.addEventListener('click', () => discard([current()]));
  ref['approve-layout'].addEventListener('click', () => approve([{ type: 'layoutKinds', value: ui.kind }]));
  ref['discard-layout'].addEventListener('click', () => discard([{ type: 'layoutKinds', value: ui.kind }]));
  const markReview = (status, note) => setReview(ui.kind, item().id, status, note).catch((e) => toast(`Chưa ghi được đánh dấu: ${e.message}`, true));
  ref.reject.addEventListener('click', async () => {
    const next = isRejected(ui.kind, item().id) ? 'reset' : 'rejected';
    await markReview(next);
    if (next === 'rejected') ref.note.focus();
  });
  ref.note.addEventListener('change', () => markReview('rejected', ref.note.value));
  ref.reset.addEventListener('click', () => {
    beginGesture();
    setValues(activeTier(), normalizeLayout()[ui.kind][activeTier()]);
    endGesture();
  });
  actions.querySelector('[data-act=undo]').addEventListener('click', () => step(undoStack, redoStack));
  actions.querySelector('[data-act=redo]').addEventListener('click', () => step(redoStack, undoStack));
  actions.querySelector('[data-act=export]').addEventListener('click', exportPng);

  let comparing = false;
  function showVersion(live) {
    if (!stage || live === comparing) return;
    comparing = live;
    const content = live ? clone(db.live.content) : previewContent();
    useContent(content);
    stage.setContent(content);
    stage.setTheme(themeCss({ live }));
    stage.setLayout(live ? saved() : db.layout);
    renderPreview();
  }
  ref.compare.addEventListener('pointerdown', () => showVersion(true));
  for (const type of ['pointerup', 'pointerleave', 'pointercancel', 'blur', 'keyup']) ref.compare.addEventListener(type, () => showVersion(false));
  ref.compare.addEventListener('keydown', (e) => { if (e.key === ' ' || e.key === 'Enter') showVersion(true); });

  function onShortcut(e) {
    if (!(e.ctrlKey || e.metaKey)) return;
    const key = e.key.toLowerCase();
    if (key === 's') { e.preventDefault(); flush().catch(() => {}); }
    if (e.target.matches?.('input[type=text], input[type=search], textarea')) return; // để ô chữ tự hoàn tác
    if (key === 'z') { e.preventDefault(); if (e.shiftKey) step(redoStack, undoStack); else step(undoStack, redoStack); }
    if (key === 'y') { e.preventDefault(); step(redoStack, undoStack); }
  }
  window.addEventListener('keydown', onShortcut);
  window.addEventListener('resize', renderPreview);

  const stop = subscribe((type) => {
    if (type === 'save' || type === 'link') return;
    if (type === 'approved' || type === 'discarded') {
      undoStack = [];
      redoStack = [];
      renderInspector();
    }
    if (type !== 'layout') {
      stage?.setContent(previewContent());
      renderLibrary();
      syncStatus();
      renderPreview();
    }
    stage?.setLayout(db.layout);
    syncFields();
  });

  function open({ kind, item: id }) {
    ui.kind = kind;
    ui.focus = null;
    if (itemOf(kind, id)) {
      ui.selected[kind] = id;
      const { expansion } = itemOf(kind, id);
      if (expansion && ui.set && expansion !== ui.set) { ui.set = expansion; ref.set.value = expansion; }
    }
    renderAll();
    ref.list.querySelector('[aria-current=true]')?.scrollIntoView({ block: 'nearest' });
  }
  open(params);
  whenStageReady(ref.frame, 'cardStage').then((api) => {
    if (!api || !el.contains(ref.frame)) return;
    stage = api;
    ref.frame.contentWindow.addEventListener('keydown', onShortcut); // tiêu điểm nằm trong iframe sau khi kéo
    stage.onDrag = onDrag;
    stage.onPick = select;
    stage.setContent(previewContent());
    stage.setTheme(themeCss());
    stage.setLayout(db.layout);
    renderPreview();
  });

  return {
    update: open,
    destroy() {
      stop();
      window.removeEventListener('keydown', onShortcut);
      window.removeEventListener('resize', renderPreview);
    },
  };
}
