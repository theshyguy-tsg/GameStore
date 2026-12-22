/**
 * Standalone Character Creation Workshop (✦ Xưởng NV) inside Studio (:8081)
 * - 48x48 pixel-art canvas editor with Symmetry X, Fill, Eyedropper, Undo & Starter Silhouette
 * - Live Concept Card preview (auto Đô Đốc +1 HP note when maxHp === 3)
 * - Persistent drafts in studio/specs/character_drafts.json via /api/drafts & /api/draft
 * - 1-click Save PNG -> studio/assets/characters/<id>.png & Copy Brief for Chat
 */

const CANVAS_SIZE = 48;
const ZOOM = 6; // 48 * 6 = 288px crisp display
const DEFAULT_PALETTE = [
  '#0a0e18', '#1c3866', '#c42834', '#e0a830',
  '#f2c65c', '#c6dced', '#e6b692', '#704222',
  '#207c4e', '#6630ac', '#4ce0ec', '#fffef8',
];

const cState = {
  open: false,
  tool: 'brush', // brush | eraser | fill | pick
  color: '#e0a830',
  symmetry: true,
  showGrid: true,
  undoStack: [],
  drafts: [],
  form: {
    id: 'custom_captain',
    name: 'Thuyền Trưởng Mới',
    title: 'Kẻ Săn Kho Báu',
    expansion: 'custom',
    maxHp: 4,
    archetype: 'Hải Tặc / Tấn công',
    props: 'Kiếm cong, mũ ba góc viền vàng',
    styleNotes: '2D pixel art 48x48, viền tối #0a0e18, 3 sắc độ, có nháy mắt & bồng bềnh 12f',
    abilityVi: 'Mô tả kỹ năng đặc biệt của nhân vật...',
    palette: ['#0a0e18', '#1c3866', '#c42834', '#e0a830', '#f2c65c'],
  },
};

let pixelCanvas = null;
let pixelCtx = null;
let isDrawing = false;

function showToast(msg) {
  const t = document.getElementById('toast');
  if (!t) return;
  t.textContent = msg;
  t.style.display = 'block';
  clearTimeout(window.__creatorToastTimer);
  window.__creatorToastTimer = setTimeout(() => { t.style.display = 'none'; }, 2400);
}

function escHtml(s) {
  return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function pushUndo() {
  if (!pixelCtx) return;
  cState.undoStack.push(pixelCtx.getImageData(0, 0, CANVAS_SIZE, CANVAS_SIZE));
  if (cState.undoStack.length > 25) cState.undoStack.shift();
}

function undo() {
  if (!pixelCtx || !cState.undoStack.length) return;
  pixelCtx.putImageData(cState.undoStack.pop(), 0, 0);
  syncPreviewSprite();
}

function setPixel(x, y, col) {
  if (!pixelCtx || x < 0 || y < 0 || x >= CANVAS_SIZE || y >= CANVAS_SIZE) return;
  const drawOne = (px, py) => {
    if (px < 0 || py < 0 || px >= CANVAS_SIZE || py >= CANVAS_SIZE) return;
    if (col === null) pixelCtx.clearRect(px, py, 1, 1);
    else {
      pixelCtx.fillStyle = col;
      pixelCtx.fillRect(px, py, 1, 1);
    }
  };
  drawOne(x, y);
  if (cState.symmetry) drawOne(CANVAS_SIZE - 1 - x, y);
}

function floodFill(startX, startY, fillHex) {
  if (!pixelCtx) return;
  const img = pixelCtx.getImageData(0, 0, CANVAS_SIZE, CANVAS_SIZE);
  const d = img.data;
  const idx = (x, y) => (y * CANVAS_SIZE + x) * 4;
  const si = idx(startX, startY);
  const tr = d[si], tg = d[si + 1], tb = d[si + 2], ta = d[si + 3];
  const r = parseInt(fillHex.slice(1, 3), 16);
  const g = parseInt(fillHex.slice(3, 5), 16);
  const b = parseInt(fillHex.slice(5, 7), 16);
  if (tr === r && tg === g && tb === b && ta === 255) return;
  const stack = [[startX, startY]];
  const seen = new Uint8Array(CANVAS_SIZE * CANVAS_SIZE);
  while (stack.length) {
    const [x, y] = stack.pop();
    if (x < 0 || y < 0 || x >= CANVAS_SIZE || y >= CANVAS_SIZE) continue;
    const p = y * CANVAS_SIZE + x;
    if (seen[p]) continue;
    const i = p * 4;
    if (d[i] !== tr || d[i + 1] !== tg || d[i + 2] !== tb || d[i + 3] !== ta) continue;
    seen[p] = 1;
    d[i] = r; d[i + 1] = g; d[i + 2] = b; d[i + 3] = 255;
    stack.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
  }
  pixelCtx.putImageData(img, 0, 0);
}

function drawStarterSilhouette() {
  if (!pixelCtx) return;
  pushUndo();
  pixelCtx.clearRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);
  // Crisp starter bust silhouette (hat/hair + face + shoulders + coat)
  const rect = (x, y, w, h, c) => { pixelCtx.fillStyle = c; pixelCtx.fillRect(x, y, w, h); };
  rect(14, 14, 20, 14, '#e6b692'); // Face base
  rect(15, 13, 18, 2, '#e6b692');
  rect(16, 20, 3, 3, '#0a0e18');  // Left eye
  rect(29, 20, 3, 3, '#0a0e18');  // Right eye
  rect(10, 29, 28, 15, '#1c3866'); // Coat base
  rect(12, 28, 24, 3, '#e0a830');  // Collar trim
  rect(19, 31, 10, 13, '#c42834'); // Inner vest
  rect(12, 40, 24, 3, '#422814');  // Belt
  rect(21, 39, 6, 4, '#f2c65c');   // Buckle
  rect(11, 10, 26, 5, '#0a0e18');  // Hat brim
  rect(14, 5, 20, 6, '#1c3866');   // Hat crown
  rect(13, 11, 22, 2, '#e0a830');  // Hat band
  syncPreviewSprite();
  showToast('Đã tạo khung dáng nền 48×48!');
}

function syncPreviewSprite() {
  const prev = document.getElementById('cw-preview-img');
  if (prev && pixelCanvas) prev.src = pixelCanvas.toDataURL('image/png');
}

function buildBriefText() {
  const f = cState.form;
  const hpNote = Number(f.maxHp) === 3 ? ' (Đô Đốc +1 → 4 máu)' : '';
  return [
    `Tạo nhân vật mới cho Loạn Biển (48×48 GIF 12f @ 120ms):`,
    `- Tên: ${f.name} (${f.id})`,
    `- Danh hiệu: ${f.title || '—'}`,
    `- Bản mở rộng: ${f.expansion} | Máu gốc: ${f.maxHp}${hpNote}`,
    `- Vai trò / Kiểu chơi: ${f.archetype || '—'}`,
    `- Đạo cụ & Vũ khí: ${f.props || '—'}`,
    `- Bảng màu: ${(f.palette || []).join(', ')}`,
    `- Phong cách: ${f.styleNotes || '2D pixel art, viền tối #0a0e18'}`,
    `- Kỹ năng: ${f.abilityVi || '—'}`,
  ].join('\n');
}

async function loadDrafts() {
  try {
    const res = await fetch('/api/drafts').then((r) => r.json());
    cState.drafts = res.drafts || [];
  } catch {
    cState.drafts = [];
  }
}

async function saveDraft() {
  const res = await fetch('/api/draft', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(cState.form),
  }).then((r) => r.json());
  if (!res.ok) return showToast(res.error || 'Lỗi lưu nháp');
  cState.drafts = res.drafts || [];
  showToast(`💾 Đã lưu nháp: ${cState.form.name}`);
  renderDraftChips();
}

async function saveSpritePng() {
  if (!pixelCanvas) return;
  const safeId = (cState.form.id || 'custom_captain').replace(/[^a-zA-Z0-9_-]/g, '_');
  const filename = `${safeId}.png`;
  const dataUrl = pixelCanvas.toDataURL('image/png');
  const res = await fetch('/api/upload', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ kind: 'characters', filename, dataUrl }),
  }).then((r) => r.json());
  if (!res.ok) return showToast(res.error || 'Lỗi lưu PNG');
  cState.form.spriteFile = res.name;
  showToast(`✓ Đã lưu sprite → studio/assets/characters/${res.name}`);
}

function renderDraftChips() {
  const host = document.getElementById('cw-draft-list');
  if (!host) return;
  if (!cState.drafts.length) {
    host.innerHTML = '<span class="cw-muted">Chưa có bản nháp. Điền form rồi bấm “Lưu nháp”.</span>';
    return;
  }
  host.innerHTML = cState.drafts.map((d) => `
    <span class="cw-draft-chip ${d.id === cState.form.id ? 'active' : ''}" data-draft-id="${escHtml(d.id)}">
      <button type="button" class="cw-draft-load" data-load="${escHtml(d.id)}">${escHtml(d.name)} <small>(${escHtml(d.id)})</small></button>
      <button type="button" class="cw-draft-del" data-del="${escHtml(d.id)}" title="Xóa nháp">×</button>
    </span>
  `).join('');
  host.querySelectorAll('[data-load]').forEach((b) => b.addEventListener('click', () => {
    const found = cState.drafts.find((x) => x.id === b.dataset.load);
    if (!found) return;
    cState.form = { ...found };
    renderWorkshop();
  }));
  host.querySelectorAll('[data-del]').forEach((b) => b.addEventListener('click', async () => {
    const res = await fetch(`/api/draft?id=${encodeURIComponent(b.dataset.del)}`, { method: 'DELETE' }).then((r) => r.json());
    if (res.ok) {
      cState.drafts = res.drafts || [];
      renderDraftChips();
      showToast('Đã xóa bản nháp.');
    }
  }));
}

function updateConceptCard() {
  const f = cState.form;
  const nameEl = document.getElementById('cw-card-name');
  const titleEl = document.getElementById('cw-card-title');
  const expEl = document.getElementById('cw-card-exp');
  const hpEl = document.getElementById('cw-card-hp');
  const abEl = document.getElementById('cw-card-ab');
  const archEl = document.getElementById('cw-card-arch');
  const noteEl = document.getElementById('cw-hp-note');
  if (nameEl) nameEl.textContent = f.name || 'Nhân vật mới';
  if (titleEl) titleEl.textContent = f.title || '';
  if (expEl) expEl.textContent = f.expansion || 'custom';
  if (archEl) archEl.textContent = f.archetype || '';
  if (abEl) abEl.textContent = f.abilityVi || '';
  if (hpEl) hpEl.innerHTML = Array.from({ length: Number(f.maxHp) || 4 }).map(() => '<span class="cw-plank"></span>').join('');
  if (noteEl) noteEl.style.display = Number(f.maxHp) === 3 ? 'block' : 'none';
}

function renderWorkshop() {
  const host = document.getElementById('creator-workshop');
  if (!host) return;
  const f = cState.form;
  const savedCanvasData = pixelCanvas ? pixelCanvas.toDataURL('image/png') : null;

  host.innerHTML = `
    <div class="cw-shell">
      <!-- Left: 48x48 Pixel Canvas Editor -->
      <div class="cw-col cw-canvas-col">
        <div class="cw-head">
          <strong>🎨 Canvas 48×48</strong>
          <div class="cw-mini-btns">
            <button type="button" class="cw-tbtn ${cState.tool === 'brush' ? 'active' : ''}" data-tool="brush" title="Bút">Bút</button>
            <button type="button" class="cw-tbtn ${cState.tool === 'eraser' ? 'active' : ''}" data-tool="eraser" title="Tẩy">Tẩy</button>
            <button type="button" class="cw-tbtn ${cState.tool === 'fill' ? 'active' : ''}" data-tool="fill" title="Đổ màu">Đổ</button>
            <button type="button" class="cw-tbtn ${cState.tool === 'pick' ? 'active' : ''}" data-tool="pick" title="Hút màu">Hút</button>
          </div>
        </div>
        <div class="cw-canvas-wrap ${cState.showGrid ? 'grid' : ''}">
          <canvas id="cw-canvas" width="${CANVAS_SIZE}" height="${CANVAS_SIZE}" style="width:${CANVAS_SIZE * ZOOM}px;height:${CANVAS_SIZE * ZOOM}px"></canvas>
        </div>
        <div class="cw-mini-btns" style="justify-content:space-between;width:100%">
          <label class="cw-chk"><input type="checkbox" id="cw-sym" ${cState.symmetry ? 'checked' : ''} /> Đối xứng X</label>
          <label class="cw-chk"><input type="checkbox" id="cw-grid" ${cState.showGrid ? 'checked' : ''} /> Lưới</label>
          <button type="button" class="cw-tbtn" id="cw-undo">↩ Hoàn tác</button>
          <button type="button" class="cw-tbtn" id="cw-clear">Xóa</button>
        </div>
        <div class="cw-swatches">
          ${DEFAULT_PALETTE.map((c) => `<button type="button" class="cw-sw ${cState.color.toLowerCase() === c ? 'active' : ''}" data-sw="${c}" style="background:${c}" title="${c}"></button>`).join('')}
          <input type="color" id="cw-color-pick" value="${cState.color}" title="Màu tùy chọn" />
        </div>
        <div class="cw-btn-row">
          <button type="button" class="btn btn-sm" id="cw-base">⚡ Dáng nền</button>
          <button type="button" class="btn btn-sm btn-gold" id="cw-save-png">💾 Lưu PNG</button>
        </div>
      </div>

      <!-- Right: Live Concept Card + Character Spec Brief -->
      <div class="cw-col cw-form-col">
        <div class="cw-concept-card">
          <div class="cw-card-art">
            <img id="cw-preview-img" alt="preview" />
          </div>
          <div class="cw-card-info">
            <div class="cw-card-top">
              <strong id="cw-card-name">${escHtml(f.name)}</strong>
              <span class="insp-pill exp" id="cw-card-exp">${escHtml(f.expansion)}</span>
            </div>
            <div class="cw-card-title" id="cw-card-title">${escHtml(f.title)}</div>
            <div class="cw-card-arch" id="cw-card-arch">${escHtml(f.archetype)}</div>
            <div class="cw-hp-row" id="cw-card-hp"></div>
            <div class="cw-hp-warn" id="cw-hp-note" style="display:none">⚠ 3 máu gốc · Đô Đốc chỉ có 4 máu</div>
            <div class="cw-card-ab" id="cw-card-ab">${escHtml(f.abilityVi)}</div>
          </div>
        </div>

        <div class="cw-grid2">
          <label>Tên nhân vật<input id="cw-name" value="${escHtml(f.name)}" /></label>
          <label>Mã ID (file)<input id="cw-id" value="${escHtml(f.id)}" /></label>
          <label>Danh hiệu<input id="cw-title" value="${escHtml(f.title)}" /></label>
          <label>Máu gốc (2–6)<input id="cw-hp" type="number" min="2" max="6" value="${f.maxHp}" /></label>
          <label>Bản mở rộng
            <select id="cw-exp">
              ${['custom', 'base', 'dodge_city', 'high_noon', 'fistful', 'wild_west_show', 'gold_rush', 'valley_of_shadows', 'armed_dangerous', 'legends'].map((x) => `<option value="${x}" ${f.expansion === x ? 'selected' : ''}>${x}</option>`).join('')}
            </select>
          </label>
          <label>Phong cách / Vai trò<input id="cw-arch" value="${escHtml(f.archetype)}" placeholder="vd: Hải Tặc / Sát thương" /></label>
        </div>
        <label class="cw-full">Đạo cụ & Vũ khí đặc trưng<input id="cw-props" value="${escHtml(f.props)}" /></label>
        <label class="cw-full">Kỹ năng (abilityVi)<textarea id="cw-ab" rows="2">${escHtml(f.abilityVi)}</textarea></label>
        <label class="cw-full">Ghi chú mỹ thuật / Animation<input id="cw-style" value="${escHtml(f.styleNotes)}" /></label>

        <div class="cw-btn-row">
          <button type="button" class="btn btn-teal" id="cw-save-draft">💾 Lưu nháp</button>
          <button type="button" class="btn btn-gold" id="cw-copy-brief">📋 Copy Brief gửi Chat</button>
        </div>
        <div class="cw-drafts-box">
          <div class="cw-drafts-lbl">Bản nháp (<code>character_drafts.json</code>):</div>
          <div id="cw-draft-list" class="cw-draft-list"></div>
        </div>
      </div>
    </div>
  `;

  pixelCanvas = document.getElementById('cw-canvas');
  pixelCtx = pixelCanvas.getContext('2d');
  pixelCtx.imageSmoothingEnabled = false;

  if (savedCanvasData) {
    const img = new Image();
    img.onload = () => { pixelCtx.drawImage(img, 0, 0); syncPreviewSprite(); };
    img.src = savedCanvasData;
  } else {
    drawStarterSilhouette();
  }

  // Drawing pointer events
  const getCoords = (e) => {
    const rect = pixelCanvas.getBoundingClientRect();
    const x = Math.floor((e.clientX - rect.left) / rect.width * CANVAS_SIZE);
    const y = Math.floor((e.clientY - rect.top) / rect.height * CANVAS_SIZE);
    return [x, y];
  };
  const applyTool = (e) => {
    const [x, y] = getCoords(e);
    if (cState.tool === 'brush') setPixel(x, y, cState.color);
    else if (cState.tool === 'eraser') setPixel(x, y, null);
    else if (cState.tool === 'fill') floodFill(x, y, cState.color);
    else if (cState.tool === 'pick') {
      const p = pixelCtx.getImageData(x, y, 1, 1).data;
      if (p[3] > 0) {
        cState.color = `#${[p[0], p[1], p[2]].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
        document.getElementById('cw-color-pick').value = cState.color;
        cState.tool = 'brush';
        showToast(`Đã hút màu ${cState.color}`);
      }
    }
    syncPreviewSprite();
  };
  pixelCanvas.addEventListener('pointerdown', (e) => {
    pushUndo();
    isDrawing = true;
    pixelCanvas.setPointerCapture(e.pointerId);
    applyTool(e);
  });
  pixelCanvas.addEventListener('pointermove', (e) => {
    if (!isDrawing || cState.tool === 'fill' || cState.tool === 'pick') return;
    applyTool(e);
  });
  pixelCanvas.addEventListener('pointerup', () => { isDrawing = false; });

  // Toolbar bindings
  host.querySelectorAll('[data-tool]').forEach((b) => b.addEventListener('click', () => {
    cState.tool = b.dataset.tool;
    host.querySelectorAll('[data-tool]').forEach((x) => x.classList.toggle('active', x.dataset.tool === cState.tool));
  }));
  host.querySelectorAll('[data-sw]').forEach((b) => b.addEventListener('click', () => {
    cState.color = b.dataset.sw;
    document.getElementById('cw-color-pick').value = cState.color;
    host.querySelectorAll('[data-sw]').forEach((x) => x.classList.toggle('active', x.dataset.sw === cState.color));
  }));
  document.getElementById('cw-color-pick')?.addEventListener('input', (e) => { cState.color = e.target.value; });
  document.getElementById('cw-sym')?.addEventListener('change', (e) => { cState.symmetry = e.target.checked; });
  document.getElementById('cw-grid')?.addEventListener('change', (e) => {
    cState.showGrid = e.target.checked;
    host.querySelector('.cw-canvas-wrap')?.classList.toggle('grid', cState.showGrid);
  });
  document.getElementById('cw-undo')?.addEventListener('click', undo);
  document.getElementById('cw-clear')?.addEventListener('click', () => {
    pushUndo();
    pixelCtx.clearRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);
    syncPreviewSprite();
  });
  document.getElementById('cw-base')?.addEventListener('click', drawStarterSilhouette);
  document.getElementById('cw-save-png')?.addEventListener('click', saveSpritePng);

  // Form bindings
  const bind = (id, key, num = false) => {
    document.getElementById(id)?.addEventListener('input', (e) => {
      cState.form[key] = num ? Number(e.target.value) : e.target.value;
      updateConceptCard();
    });
  };
  bind('cw-name', 'name');
  bind('cw-id', 'id');
  bind('cw-title', 'title');
  bind('cw-hp', 'maxHp', true);
  bind('cw-exp', 'expansion');
  bind('cw-arch', 'archetype');
  bind('cw-props', 'props');
  bind('cw-ab', 'abilityVi');
  bind('cw-style', 'styleNotes');

  document.getElementById('cw-save-draft')?.addEventListener('click', saveDraft);
  document.getElementById('cw-copy-brief')?.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(buildBriefText());
      showToast('📋 Đã copy Brief — Ctrl+V gửi Chat để dựng GIF!');
    } catch {
      showToast('Không copy tự động được.');
    }
  });

  updateConceptCard();
  renderDraftChips();
}

function setCreatorOpen(on) {
  cState.open = Boolean(on);
  const ws = document.getElementById('creator-workshop');
  const wrap = document.getElementById('sprite-wrap');
  const table = document.getElementById('tabletop-2d');
  const btn = document.getElementById('btn-mode-creator');
  if (ws) ws.style.display = cState.open ? 'flex' : 'none';
  if (cState.open) {
    if (wrap) wrap.style.display = 'none';
    if (table) table.style.display = 'none';
    loadDrafts().then(() => renderWorkshop());
  } else if (wrap && (!table || table.style.display === 'none')) {
    wrap.style.display = '';
  }
  btn?.classList.toggle('active', cState.open);
}

// Wire top-bar toggle button cleanly
document.getElementById('btn-mode-creator')?.addEventListener('click', () => setCreatorOpen(!cState.open));
// Hide workshop when user enters 2D tabletop mode
document.getElementById('btn-mode-table')?.addEventListener('click', () => { if (cState.open) setCreatorOpen(false); });
document.getElementById('btn-toggle-table')?.addEventListener('click', () => { if (cState.open) setCreatorOpen(false); });
