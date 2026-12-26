/**
 * Hoạt ảnh Nhân vật (Sprite Sheet & Frame Studio) — lấy cảm hứng tổ chức sheet từ Sprites INC
 * kết hợp trình phát frame trực tiếp trên lá bài Loạn Biển, tách nền chroma-key, onion skin và xuất Master Sheet.
 */
import { BASE, IMAGE_TYPES, api, esc, fold, on, readFile, toast } from '../lib/core.js';
import { db, itemName, itemOf, thumb } from '../lib/design.js';
import { renderCaptainCard } from '../game/games/loan-bien/card/card-template.js';

export const name = 'sprites';

const ACTIONS = [
  { id: 'idle', label: 'Đứng thở', tag: 'IDLE', defaultLoop: 'loop', defaultFps: 6, hint: 'Lặp liên tục trên lá nhân vật' },
  { id: 'skill', label: 'Xuất chiêu', tag: 'SKILL', defaultLoop: 'once', defaultFps: 10, hint: 'Chạy 1 lần khi kích hoạt kỹ năng' },
  { id: 'hit', label: 'Trúng đòn', tag: 'HIT', defaultLoop: 'once', defaultFps: 12, hint: 'Giật/né khi bị bắn hoặc mất máu' },
  { id: 'victory', label: 'Chiến thắng', tag: 'WIN', defaultLoop: 'loop', defaultFps: 8, hint: 'Ăn mừng khi thắng ván' },
  { id: 'intro', label: 'Ra trận', tag: 'INTRO', defaultLoop: 'once', defaultFps: 10, hint: 'Xuất hiện đầu trận đấu' },
];

const BACKDROPS = [
  { id: 'blue', label: 'Xanh Sprites INC', color: '#1f6fb8' },
  { id: 'dark', label: 'Tối Studio', color: '#10141d' },
  { id: 'green', label: 'Nỉ Bàn Đấu', color: '#1e4232' },
  { id: 'checker', label: 'Caro trong suốt', color: 'checker' },
];

const ui = {
  set: 'base',
  filter: '',
  search: '',
  charId: 'base_ace_jack',
  mode: 'idle', // action id | 'master'
  stageMode: 'card', // 'card' | 'canvas'
  backdrop: 'blue',
  zoom: 1,
  showGrid: false,
  showPivot: false,
  onionSkin: false,
  playing: true,
  frameIdx: 0,
  dir: 1,
};

/** Nạp ảnh HTMLImageElement từ URL hoặc dataUrl. */
function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Không đọc được ảnh.'));
    img.src = src;
  });
}

/** Tách nền chroma-key (hồng #FF00FF hoặc xanh lá #00FF00) ngay trên canvas trình duyệt bằng flood-fill biên + khử ám viền. */
function applyChromaKeyToCanvas(canvas, keyMode) {
  if (!keyMode || keyMode === 'none') return canvas;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const { width: w, height: h } = canvas;
  const imgData = ctx.getImageData(0, 0, w, h);
  const d = imgData.data;
  const isMagenta = keyMode === 'magenta';
  const total = w * h;
  const bgMask = new Uint8Array(total);
  const visited = new Uint8Array(total);

  for (let i = 0; i < total; i++) {
    const o = i * 4;
    const r = d[o], g = d[o + 1], b = d[o + 2];
    const score = isMagenta ? (Math.min(r, b) - g) : (g - Math.max(r, b));
    if (isMagenta ? (score > 70 && r > 130 && b > 130) : (score > 70 && g > 130)) {
      bgMask[i] = 1;
    }
  }

  const queue = new Int32Array(total);
  let head = 0, tail = 0;
  const push = (idx) => {
    if (!visited[idx]) { visited[idx] = 1; queue[tail++] = idx; }
  };

  for (let x = 0; x < w; x++) {
    if (bgMask[x]) push(x);
    if (bgMask[(h - 1) * w + x]) push((h - 1) * w + x);
  }
  for (let y = 0; y < h; y++) {
    if (bgMask[y * w]) push(y * w);
    if (bgMask[y * w + (w - 1)]) push(y * w + (w - 1));
  }
  // Lọc cả khe nền kín thuần màu (như khe giữa tay và thân)
  for (let i = 0; i < total; i++) {
    if (visited[i] || !bgMask[i]) continue;
    const o = i * 4;
    const r = d[o], g = d[o + 1], b = d[o + 2];
    const pure = isMagenta ? (r > 175 && b > 175 && g < 85) : (g > 175 && r < 85 && b < 85);
    if (pure) push(i);
  }

  while (head < tail) {
    const cur = queue[head++];
    const cx = cur % w;
    const cy = (cur - cx) / w;
    if (cx > 0 && bgMask[cur - 1] && !visited[cur - 1]) push(cur - 1);
    if (cx + 1 < w && bgMask[cur + 1] && !visited[cur + 1]) push(cur + 1);
    if (cy > 0 && bgMask[cur - w] && !visited[cur - w]) push(cur - w);
    if (cy + 1 < h && bgMask[cur + w] && !visited[cur + w]) push(cur + w);
  }

  for (let i = 0; i < total; i++) {
    const o = i * 4;
    if (visited[i]) {
      d[o + 3] = 0;
      continue;
    }
    const cx = i % w;
    const cy = (i - cx) / w;
    const nearBg = (cx > 0 && visited[i - 1]) || (cx + 1 < w && visited[i + 1]) || (cy > 0 && visited[i - w]) || (cy + 1 < h && visited[i + w]);
    if (nearBg) {
      const r = d[o], g = d[o + 1], b = d[o + 2];
      const score = isMagenta ? (Math.min(r, b) - g) : (g - Math.max(r, b));
      if (score > 14) {
        const k = Math.min(1, Math.max(0, (score - 14) / 80));
        d[o + 3] = Math.round(d[o + 3] * (1 - k));
        if (isMagenta) {
          d[o] = Math.max(0, Math.round(r - score * 0.85));
          d[o + 2] = Math.max(0, Math.round(b - score * 0.85));
        } else {
          d[o + 1] = Math.max(0, Math.round(g - score * 0.85));
        }
      }
    }
  }
  ctx.putImageData(imgData, 0, 0);
  return canvas;
}

/** Rút 6 màu đại diện từ một canvas để hiện thanh Palette kiểu Sprites INC. */
function extractPaletteFromCanvas(canvas, maxColors = 6) {
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const { width, height } = canvas;
  const d = ctx.getImageData(0, 0, width, height).data;
  const buckets = new Map();
  const step = Math.max(4, Math.floor((width * height) / 4000));
  for (let i = 0; i < width * height; i += step) {
    const o = i * 4;
    if (d[o + 3] < 200) continue;
    const r = Math.round(d[o] / 24) * 24;
    const g = Math.round(d[o + 1] / 24) * 24;
    const b = Math.round(d[o + 2] / 24) * 24;
    if (r < 28 && g < 28 && b < 28) continue; // bỏ viền mực đen
    const key = `${r},${g},${b}`;
    buckets.set(key, (buckets.get(key) || 0) + 1);
  }
  return [...buckets.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, maxColors)
    .map(([k]) => '#' + k.split(',').map((n) => Math.min(255, Number(n)).toString(16).padStart(2, '0')).join(''));
}

function pickMultipleFiles(accept) {
  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = accept;
    input.multiple = true;
    input.onchange = () => resolve([...(input.files || [])]);
    input.oncancel = () => resolve([]);
    input.click();
  });
}

function ensureCardStylesLoaded() {
  const urls = [
    `${BASE}/game/themes/games/loan-bien/card.tokens.css`,
    `${BASE}/game/themes/games/loan-bien/card.css`,
  ];
  for (const href of urls) {
    if (!document.querySelector(`link[href="${href}"]`)) {
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = href;
      document.head.appendChild(link);
    }
  }
}

export function mount(el, params, ctx) {
  ensureCardStylesLoaded();
  el.innerHTML = `
    <aside class="library" aria-label="Danh sách nhân vật">
      <div class="filters">
        <input type="search" data-ref="search" placeholder="Tìm thuyền trưởng" aria-label="Tìm thuyền trưởng" />
        <select data-ref="set" aria-label="Bộ bài">
          <option value="">Mọi bộ</option>
          ${db.expansions.map((x) => `<option value="${esc(x.id)}">${esc(x.nameVi || x.name)}</option>`).join('')}
        </select>
        <select data-ref="filter" aria-label="Trạng thái sprite">
          <option value="">Tất cả nhân vật</option>
          <option value="has">Đã có Sprite hoạt ảnh</option>
          <option value="empty">Chưa có Sprite</option>
        </select>
      </div>
      <ul class="item-list" data-ref="list"></ul>
    </aside>

    <section class="sp-stage" aria-label="Trình xem và phát hoạt ảnh Sprite">
      <div class="sp-action-matrix" data-ref="matrix"></div>

      <div class="sp-toolbar">
        <div class="seg" data-ref="stage-mode">
          <button type="button" data-stage="card" aria-pressed="true">Trên lá bài thật</button>
          <button type="button" data-stage="canvas" aria-pressed="false">Khung Sprite</button>
        </div>
        <div class="seg" data-ref="backdrops">
          ${BACKDROPS.map((b) => `<button type="button" data-bg="${b.id}" aria-pressed="${ui.backdrop === b.id}" title="${esc(b.label)}">${esc(b.label)}</button>`).join('')}
        </div>
        <div class="sp-toggles">
          <button type="button" class="btn quiet" data-act="zoom" data-ref="btn-zoom">1×</button>
          <button type="button" class="btn quiet" data-act="grid" aria-pressed="false">Lưới</button>
          <button type="button" class="btn quiet" data-act="pivot" aria-pressed="false">Tâm neo</button>
          <button type="button" class="btn quiet" data-act="onion" aria-pressed="false">Onion Skin</button>
        </div>
      </div>

      <div class="sp-viewport" data-ref="viewport" data-bg="${ui.backdrop}">
        <div class="sp-card-stage" data-ref="card-stage"></div>
        <div class="sp-canvas-stage" data-ref="canvas-stage" hidden>
          <canvas data-ref="player-canvas" width="256" height="256"></canvas>
        </div>
        <div class="sp-master-stage" data-ref="master-stage" hidden></div>
      </div>

      <div class="sp-transport" data-ref="transport">
        <button type="button" class="btn primary" data-act="toggle-play" data-ref="btn-play">Tạm dừng</button>
        <button type="button" class="btn" data-act="prev" title="Frame trước">◀</button>
        <button type="button" class="btn" data-act="next" title="Frame kế tiếp">▶</button>
        <label class="sp-fps">
          <span>FPS</span>
          <input type="range" min="2" max="24" step="1" value="6" data-ref="fps-slider" />
          <b data-ref="fps-val">6</b>
        </label>
        <select data-ref="loop-select" aria-label="Kiểu lặp">
          <option value="loop">Lặp vòng</option>
          <option value="pingpong">Qua lại (Ping-pong)</option>
          <option value="once">Chạy 1 lần</option>
        </select>
        <span class="sp-readout" data-ref="readout">Frame 1 / 1</span>
      </div>

      <div class="sp-strip-area" data-ref="strip-area"></div>
    </section>

    <aside class="inspector" data-ref="inspector" aria-label="Nhập và cắt Sprite Sheet"></aside>
  `;

  const ref = Object.fromEntries([...el.querySelectorAll('[data-ref]')].map((x) => [x.dataset.ref, x]));

  let spritesByChar = {};
  let conceptsByChar = {};
  let loadedSheets = new Map(); // url -> HTMLImageElement
  let draft = null; // staged unsaved clip: { action, canvas, dataUrl, cols, rows, frames, frameW, frameH, fps, loop, durationsMs, keyMode, sourceImg, mode }
  let raf = 0;
  let lastTick = performance.now();
  let cardPreviewCanvas = null;

  const getChar = () => itemOf('captain', ui.charId) || db.items.captain[0];
  const getSprite = (id = ui.charId) => spritesByChar[id] || null;
  const activeActionId = () => (ui.mode === 'master' ? 'idle' : ui.mode);

  /** Trả về clip đang xem (ưu tiên bản nháp đang chỉnh nếu cùng action). */
  function currentClip() {
    const act = activeActionId();
    if (draft && draft.charId === ui.charId && draft.action === act) return draft;
    return getSprite()?.clips?.[act] || null;
  }

  function currentPalette() {
    const sp = getSprite();
    if (sp?.palette?.length) return sp.palette;
    const cp = conceptsByChar[ui.charId];
    if (cp?.colors?.length) return cp.colors;
    return ['#1f6fb8', '#f3c86b', '#e9e2d2'];
  }

  function currentAnchor() {
    return getSprite()?.anchor || { x: 0.5, y: 1.0, scale: 1.0, offsetY: 0 };
  }

  async function ensureImage(clip) {
    if (!clip) return null;
    if (clip.canvas) return clip.canvas;
    if (!clip.url) return null;
    if (loadedSheets.has(clip.url)) return loadedSheets.get(clip.url);
    try {
      const img = await loadImage(clip.url);
      loadedSheets.set(clip.url, img);
      return img;
    } catch {
      return null;
    }
  }

  function filteredChars() {
    const q = fold(ui.search.trim());
    return db.items.captain.filter((c) => {
      if (ui.set && c.expansion !== ui.set) return false;
      if (q && !fold(itemName(c)).includes(q)) return false;
      const has = Object.keys(spritesByChar[c.id]?.clips || {}).length > 0;
      if (ui.filter === 'has' && !has) return false;
      if (ui.filter === 'empty' && has) return false;
      return true;
    });
  }

  function renderList() {
    const list = filteredChars();
    ref.list.innerHTML = list.map((c) => {
      const clips = Object.entries(spritesByChar[c.id]?.clips || {});
      const totalF = clips.reduce((s, [, cl]) => s + (cl.frames || 0), 0);
      const badge = clips.length
        ? `<small class="sp-has">${clips.length} clip · ${totalF}f</small>`
        : '<small>Chưa có sprite</small>';
      return `<li><button type="button" data-char="${esc(c.id)}" aria-current="${c.id === ui.charId}">
        <img src="${esc(thumb('captain', c.id))}" alt="" loading="lazy" />
        <div><b>${esc(itemName(c))}</b>${badge}</div>
      </button></li>`;
    }).join('') || '<p class="empty">Không có thuyền trưởng khớp bộ lọc.</p>';
  }

  function renderMatrix() {
    const sp = getSprite();
    const totalClips = Object.keys(sp?.clips || {}).length;
    ref.matrix.innerHTML = `
      ${ACTIONS.map((a) => {
        const cl = (draft && draft.charId === ui.charId && draft.action === a.id) ? draft : sp?.clips?.[a.id];
        const isDraft = Boolean(draft && draft.charId === ui.charId && draft.action === a.id);
        return `<button type="button" class="sp-act-btn ${cl ? 'has-clip' : ''} ${isDraft ? 'is-draft' : ''}" data-mode="${a.id}" aria-pressed="${ui.mode === a.id}">
          <span class="sp-act-tag">${a.tag}</span>
          <b>${a.label}</b>
          <small>${isDraft ? `Nháp · ${cl.frames}f` : cl ? `${cl.frames} frame · ${cl.fps} fps` : 'Trống'}</small>
        </button>`;
      }).join('')}
      <button type="button" class="sp-act-btn is-master" data-mode="master" aria-pressed="${ui.mode === 'master'}">
        <span class="sp-act-tag">SHEET</span>
        <b>Master Sheet</b>
        <small>${totalClips} hàng kiểu Sprites INC</small>
      </button>`;
  }

  function syncTransport() {
    const clip = currentClip();
    const isMaster = ui.mode === 'master';
    ref.transport.hidden = isMaster;
    if (!clip) {
      ref['btn-play'].textContent = 'Phát';
      ref.readout.textContent = 'Chưa có frame cho hành động này';
      return;
    }
    const total = Math.max(1, clip.frames || 1);
    const idx = Math.min(ui.frameIdx, total - 1);
    const dur = clip.durationsMs?.[idx] || Math.round(1000 / (clip.fps || 8));
    ref['btn-play'].textContent = ui.playing ? 'Tạm dừng' : 'Phát';
    ref['fps-slider'].value = String(clip.fps || 8);
    ref['fps-val'].textContent = String(clip.fps || 8);
    ref['loop-select'].value = clip.loop || 'loop';
    ref.readout.textContent = `Frame ${idx + 1} / ${total} · ${dur}ms · ${clip.frameW || 256}×${clip.frameH || 256}px`;
  }

  function renderCardStageDom() {
    const ch = getChar();
    const sp = getSprite();
    const clips = sp?.clips || {};
    const clip = currentClip();
    ref['card-stage'].innerHTML = `
      <div class="sp-live-card-wrap">
        <div class="sp-card-shell">${renderCaptainCard(ch)}</div>
        <div class="sp-card-controls">
          <strong>Xem trực tiếp trên lá nhân vật</strong>
          <p class="meta">${clip ? `Đang phát clip <b>${esc(activeActionId().toUpperCase())}</b> (${clip.frames} frame, ${clip.fps} FPS) ngay bên trong khung chân dung lá bài.` : 'Nhân vật này chưa có sprite cho hành động đang chọn — hãy nạp Sprite Sheet hoặc ghép Frame rời ở cột phải.'}</p>
          <div class="row-actions">
            ${ACTIONS.slice(0, 4).map((a) => `<button type="button" class="btn ${activeActionId() === a.id ? 'primary' : ''}" data-test-act="${a.id}" ${clips[a.id] || (draft?.action === a.id && draft?.charId === ui.charId) ? '' : 'disabled'}>Thử ${a.label}</button>`).join('')}
          </div>
        </div>
      </div>`;

    const portrait = ref['card-stage'].querySelector('.lbk-portrait');
    if (portrait && clip) {
      const staticImg = portrait.querySelector('img');
      if (staticImg) staticImg.style.opacity = '0';
      if (getComputedStyle(portrait).position === 'static') {
        portrait.style.position = 'relative';
      }
      cardPreviewCanvas = document.createElement('canvas');
      cardPreviewCanvas.className = 'lbk-sprite-canvas';
      cardPreviewCanvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;object-fit:contain;object-position:center bottom;pointer-events:none;';
      portrait.appendChild(cardPreviewCanvas);
    } else {
      cardPreviewCanvas = null;
    }
  }

  async function renderMasterSheetDom() {
    const ch = getChar();
    const sp = getSprite();
    const pal = currentPalette();
    const entries = ACTIONS.map((a) => {
      const cl = (draft && draft.charId === ui.charId && draft.action === a.id) ? draft : sp?.clips?.[a.id];
      return cl ? { action: a, clip: cl } : null;
    }).filter(Boolean);

    if (!entries.length) {
      ref['master-stage'].innerHTML = `<div class="empty"><strong>${esc(itemName(ch))} chưa có hàng Sprite nào</strong><p>Chọn <b>Đứng thở (Idle)</b> ở thanh trên rồi nạp Sprite Sheet hoặc ghép nhiều ảnh frame ở cột phải.</p></div>`;
      return;
    }

    ref['master-stage'].innerHTML = `
      <div class="sp-master-head">
        <div>
          <strong>MASTER SPRITE SHEET — ${esc(itemName(ch).toUpperCase())}</strong>
          <small>${entries.length} nhóm hoạt ảnh · Chuẩn đóng gói WebP + JSON cho Tụ Bàn Engine</small>
        </div>
        <button type="button" class="btn primary" data-act="download-master">Tải Master Sheet (.png)</button>
      </div>
      <div class="sp-master-rows" data-ref="master-rows"></div>
      <div class="sp-palette-bar">
        <span>Bảng màu chuẩn (Palette):</span>
        ${pal.map((hex) => `<button type="button" class="sp-swatch" data-hex="${esc(hex)}" title="Bấm để chép ${esc(hex)}"><i style="background:${esc(hex)}"></i><code>${esc(hex)}</code></button>`).join('')}
      </div>`;

    const rowsEl = ref['master-stage'].querySelector('[data-ref="master-rows"]');
    for (const { action, clip } of entries) {
      const src = await ensureImage(clip);
      if (!src) continue;
      const rowEl = document.createElement('div');
      rowEl.className = 'sp-master-row';
      rowEl.innerHTML = `<div class="sp-master-row-label"><span class="sp-act-tag">${action.tag}</span><b>${action.label}</b><small>${clip.frames} frames · ${clip.fps} FPS · ${clip.loop}</small></div><div class="sp-master-cells"></div>`;
      const cellsEl = rowEl.querySelector('.sp-master-cells');
      const cols = Math.max(1, clip.cols || 1);
      const rows = Math.max(1, clip.rows || 1);
      const sw = Math.floor((src.naturalWidth || src.width) / cols);
      const sh = Math.floor((src.naturalHeight || src.height) / rows);
      for (let i = 0; i < clip.frames; i++) {
        const cv = document.createElement('canvas');
        cv.width = 112;
        cv.height = 112;
        const c2 = cv.getContext('2d');
        const col = i % cols;
        const row = Math.floor(i / cols);
        c2.drawImage(src, col * sw, row * sh, sw, sh, 0, 0, 112, 112);
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'sp-master-cell';
        btn.title = `${action.label} · Frame #${i + 1}`;
        btn.appendChild(cv);
        btn.addEventListener('click', () => {
          ui.mode = action.id;
          ui.frameIdx = i;
          ui.playing = false;
          renderAll();
        });
        cellsEl.appendChild(btn);
      }
      rowsEl.appendChild(rowEl);
    }
  }

  async function renderStripArea() {
    if (ui.mode === 'master') {
      ref['strip-area'].innerHTML = '';
      return;
    }
    const clip = currentClip();
    const pal = currentPalette();
    const paletteHtml = `
      <div class="sp-palette-bar">
        <span>Palette:</span>
        ${pal.map((hex) => `<button type="button" class="sp-swatch" data-hex="${esc(hex)}" title="Chép ${esc(hex)}"><i style="background:${esc(hex)}"></i><code>${esc(hex)}</code></button>`).join('')}
        ${conceptsByChar[ui.charId]?.motifVi ? `<span class="sp-motif">Họa tiết: ${esc(conceptsByChar[ui.charId].motifVi)}</span>` : ''}
      </div>`;

    if (!clip) {
      ref['strip-area'].innerHTML = `${paletteHtml}<p class="meta">Chưa có dải frame cho mục <b>${esc(ACTIONS.find((a) => a.id === activeActionId())?.label || '')}</b>.</p>`;
      return;
    }

    const src = await ensureImage(clip);
    ref['strip-area'].innerHTML = `${paletteHtml}<div class="sp-frame-strip" data-ref="frame-strip"></div>`;
    const stripEl = ref['strip-area'].querySelector('[data-ref="frame-strip"]');
    if (!src) return;

    const cols = Math.max(1, clip.cols || 1);
    const rows = Math.max(1, clip.rows || 1);
    const sw = Math.floor((src.naturalWidth || src.width) / cols);
    const sh = Math.floor((src.naturalHeight || src.height) / rows);

    for (let i = 0; i < clip.frames; i++) {
      const cell = document.createElement('div');
      cell.className = `sp-frame-cell${i === ui.frameIdx ? ' is-active' : ''}`;
      cell.dataset.frame = String(i);
      const cv = document.createElement('canvas');
      cv.width = 88;
      cv.height = 88;
      const c2 = cv.getContext('2d');
      const col = i % cols;
      const row = Math.floor(i / cols);
      c2.drawImage(src, col * sw, row * sh, sw, sh, 0, 0, 88, 88);
      const dur = clip.durationsMs?.[i] || Math.round(1000 / (clip.fps || 8));
      cell.innerHTML = `<button type="button" class="sp-frame-pick" data-pick-frame="${i}"><span class="sp-frame-num">#${i + 1}</span></button>
        <input type="number" class="sp-frame-ms" min="30" max="2000" step="10" value="${dur}" data-ms-frame="${i}" title="Thời lượng frame #${i + 1} (ms)" />`;
      cell.querySelector('.sp-frame-pick').prepend(cv);
      stripEl.appendChild(cell);
    }
  }

  function renderInspector() {
    const ch = getChar();
    const actObj = ACTIONS.find((a) => a.id === activeActionId()) || ACTIONS[0];
    const clip = currentClip();
    const anchor = currentAnchor();
    const isDraft = Boolean(draft && draft.charId === ui.charId && draft.action === actObj.id);
    const hasSaved = Boolean(getSprite()?.clips?.[actObj.id]);
    const concept = conceptsByChar[ui.charId];

    ref.inspector.innerHTML = `
      <h2 class="sp-ins-title">${esc(itemName(ch))}</h2>
      <p class="meta">${esc(actObj.label)} (${actObj.tag}) — ${esc(actObj.hint)}</p>
      ${concept?.accessoriesVi ? `<p class="meta"><b>Phụ kiện:</b> ${esc(concept.accessoriesVi)}</p>` : ''}

      <h3>1. Nhập Asset Frame</h3>
      <div class="row-actions">
        <button type="button" class="btn primary" data-act="import-sheet">Nạp Sprite Sheet</button>
        <button type="button" class="btn" data-act="import-frames">Ghép nhiều Frame rời</button>
      </div>
      <p class="meta">Hỗ trợ PNG/WebP lưới nhiều ô (kiểu Sprites INC) hoặc chọn nhiều ảnh lẻ để tự đóng gói thành 1 Sprite Sheet .webp duy nhất.</p>

      <fieldset>
        <legend>Cắt lưới & Tách nền tự động</legend>
        <div class="pair">
          <label class="text-field"><span>Số cột (Cols)</span><input type="number" min="1" max="32" value="${clip?.cols || 4}" data-in="cols" /></label>
          <label class="text-field"><span>Số hàng (Rows)</span><input type="number" min="1" max="16" value="${clip?.rows || 1}" data-in="rows" /></label>
        </div>
        <div class="pair">
          <label class="text-field"><span>Tổng số Frame</span><input type="number" min="1" max="128" value="${clip?.frames || 4}" data-in="frames" /></label>
          <label class="text-field"><span>Tách nền tự động</span>
            <select data-in="keyMode">
              <option value="none" ${(draft?.keyMode || 'none') === 'none' ? 'selected' : ''}>Giữ nguyên (Đã trong suốt)</option>
              <option value="magenta" ${draft?.keyMode === 'magenta' ? 'selected' : ''}>Xóa nền Hồng (#FF00FF)</option>
              <option value="green" ${draft?.keyMode === 'green' ? 'selected' : ''}>Xóa nền Xanh lá (#00FF00)</option>
            </select>
          </label>
        </div>
      </fieldset>

      <fieldset>
        <legend>Vị trí trên lá bài (Anchor)</legend>
        <div class="field">
          <label>Tỉ lệ nhân vật (${Number(anchor.scale || 1).toFixed(2)}×)</label>
          <input type="range" min="0.7" max="1.4" step="0.02" value="${anchor.scale || 1}" data-anchor="scale" />
          <input type="number" class="num" min="0.7" max="1.4" step="0.02" value="${anchor.scale || 1}" data-anchor-num="scale" />
        </div>
        <div class="field">
          <label>Dịch dọc Y (${Math.round(anchor.offsetY || 0)}px)</label>
          <input type="range" min="-60" max="60" step="1" value="${anchor.offsetY || 0}" data-anchor="offsetY" />
          <input type="number" class="num" min="-60" max="60" step="1" value="${anchor.offsetY || 0}" data-anchor-num="offsetY" />
        </div>
      </fieldset>

      <div class="row-actions">
        <button type="button" class="btn primary" data-act="save-clip" ${clip ? '' : 'disabled'}>${isDraft ? 'Lưu nháp vào kho Game' : 'Lưu cấu hình clip'}</button>
        ${isDraft ? '<button type="button" class="btn quiet" data-act="discard-draft">Hủy nháp</button>' : ''}
        ${hasSaved ? '<button type="button" class="btn quiet" data-act="delete-clip">Xóa clip</button>' : ''}
      </div>
      ${clip?.sizeKb ? `<p class="meta">File đang dùng: <code>${esc(clip.sheet)}</code> (${clip.sizeKb} KB ${clip.sizeKb > 250 ? '— vượt 250 KB' : '— đạt chuẩn'})</p>` : ''}

      <ul class="links">
        <li><a href="#/loan-bien/chan-dung/captain:${esc(ui.charId)}">Mở Chân dung tĩnh của ${esc(itemName(ch))}</a></li>
        <li><a href="#/loan-bien/la-nhan-vat/${esc(ui.charId)}">Chỉnh bố cục Lá nhân vật</a></li>
      </ul>
    `;
  }

  function drawFrameToCanvas(targetCanvas, clip, src, frameIdx, { showGuides = false, onion = false } = {}) {
    if (!targetCanvas || !clip || !src) return;
    const cols = Math.max(1, clip.cols || 1);
    const rows = Math.max(1, clip.rows || 1);
    const total = Math.max(1, clip.frames || cols * rows);
    const idx = ((frameIdx % total) + total) % total;
    const sw = Math.floor((src.naturalWidth || src.width) / cols);
    const sh = Math.floor((src.naturalHeight || src.height) / rows);
    if (!sw || !sh) return;

    const zoom = showGuides ? ui.zoom : 1;
    const cw = Math.max(64, Math.round(sw * zoom));
    const ch = Math.max(64, Math.round(sh * zoom));
    if (targetCanvas.width !== cw || targetCanvas.height !== ch) {
      targetCanvas.width = cw;
      targetCanvas.height = ch;
    }

    const c = targetCanvas.getContext('2d');
    c.clearRect(0, 0, cw, ch);
    c.imageSmoothingEnabled = zoom <= 1;

    const anchor = currentAnchor();
    const scale = Number(anchor.scale || 1);
    const offsetY = Number(anchor.offsetY || 0) * zoom;
    const dw = cw * scale;
    const dh = ch * scale;
    const dx = (cw - dw) / 2;
    const dy = (ch - dh) + offsetY;

    if (onion && total > 1) {
      const prevIdx = (idx - 1 + total) % total;
      c.save();
      c.globalAlpha = 0.28;
      c.drawImage(src, (prevIdx % cols) * sw, Math.floor(prevIdx / cols) * sh, sw, sh, dx, dy, dw, dh);
      c.restore();
    }

    c.drawImage(src, (idx % cols) * sw, Math.floor(idx / cols) * sh, sw, sh, dx, dy, dw, dh);

    if (showGuides && ui.showGrid) {
      c.save();
      c.strokeStyle = 'rgba(255,255,255,0.22)';
      c.lineWidth = 1;
      for (let x = 32; x < cw; x += 32) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, ch); c.stroke(); }
      for (let y = 32; y < ch; y += 32) { c.beginPath(); c.moveTo(0, y); c.lineTo(cw, y); c.stroke(); }
      c.restore();
    }
    if (showGuides && ui.showPivot) {
      c.save();
      c.strokeStyle = '#f3c86b';
      c.lineWidth = 1.5;
      const px = cw * 0.5;
      const py = ch - 4 + offsetY;
      c.beginPath(); c.moveTo(px - 18, py); c.lineTo(px + 18, py); c.stroke();
      c.beginPath(); c.moveTo(px, py - 18); c.lineTo(px, py + 4); c.stroke();
      c.restore();
    }
  }

  async function renderCurrentFrame() {
    if (ui.mode === 'master') return;
    const clip = currentClip();
    if (!clip) {
      const cv = ref['player-canvas'];
      cv.getContext('2d').clearRect(0, 0, cv.width, cv.height);
      return;
    }
    const src = await ensureImage(clip);
    if (!src) return;
    if (ui.stageMode === 'card' && cardPreviewCanvas) {
      drawFrameToCanvas(cardPreviewCanvas, clip, src, ui.frameIdx, { showGuides: false, onion: false });
    } else {
      drawFrameToCanvas(ref['player-canvas'], clip, src, ui.frameIdx, { showGuides: true, onion: ui.onionSkin });
    }
    ref['strip-area'].querySelectorAll('.sp-frame-cell').forEach((cell) => {
      cell.classList.toggle('is-active', Number(cell.dataset.frame) === ui.frameIdx);
    });
    syncTransport();
  }

  function updateStageVisibility() {
    const isMaster = ui.mode === 'master';
    ref.viewport.dataset.bg = ui.backdrop;
    ref['card-stage'].hidden = isMaster || ui.stageMode !== 'card';
    ref['canvas-stage'].hidden = isMaster || ui.stageMode !== 'canvas';
    ref['master-stage'].hidden = !isMaster;
    ref['stage-mode'].querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.stage === ui.stageMode)));
    ref.backdrops.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.bg === ui.backdrop)));
    ref['btn-zoom'].textContent = `${ui.zoom}×`;
  }

  async function renderAll() {
    renderList();
    renderMatrix();
    updateStageVisibility();
    if (ui.mode === 'master') {
      await renderMasterSheetDom();
      ref['strip-area'].innerHTML = '';
    } else {
      renderCardStageDom();
      await renderStripArea();
      await renderCurrentFrame();
    }
    renderInspector();
    syncTransport();
  }

  function rebuildDraftFromSource(keyMode) {
    if (!draft?.sourceCanvas) return;
    const cv = document.createElement('canvas');
    cv.width = draft.sourceCanvas.width;
    cv.height = draft.sourceCanvas.height;
    cv.getContext('2d').drawImage(draft.sourceCanvas, 0, 0);
    applyChromaKeyToCanvas(cv, keyMode);
    draft.canvas = cv;
    draft.keyMode = keyMode;
    draft.dataUrl = cv.toDataURL('image/webp', 0.9);
    draft.frameW = Math.floor(cv.width / Math.max(1, draft.cols));
    draft.frameH = Math.floor(cv.height / Math.max(1, draft.rows));
    draft.palette = extractPaletteFromCanvas(cv, 6);
  }

  function stepLoop(now) {
    raf = requestAnimationFrame(stepLoop);
    if (!ui.playing || ui.mode === 'master') return;
    const clip = currentClip();
    if (!clip) return;
    const total = Math.max(1, clip.frames || 1);
    if (total <= 1) return;
    const dur = clip.durationsMs?.[ui.frameIdx] || Math.round(1000 / (clip.fps || 8));
    if (now - lastTick < dur) return;
    lastTick = now;

    if (clip.loop === 'pingpong') {
      let next = ui.frameIdx + ui.dir;
      if (next >= total) { ui.dir = -1; next = Math.max(0, total - 2); }
      else if (next < 0) { ui.dir = 1; next = Math.min(total - 1, 1); }
      ui.frameIdx = next;
    } else if (clip.loop === 'once') {
      if (ui.frameIdx + 1 < total) {
        ui.frameIdx += 1;
      } else {
        ui.frameIdx = 0;
        ui.playing = false;
      }
    } else {
      ui.frameIdx = (ui.frameIdx + 1) % total;
    }
    renderCurrentFrame();
  }

  async function exportMasterPng() {
    const ch = getChar();
    const sp = getSprite();
    const pal = currentPalette();
    const entries = ACTIONS.map((a) => {
      const cl = (draft && draft.charId === ui.charId && draft.action === a.id) ? draft : sp?.clips?.[a.id];
      return cl ? { action: a, clip: cl } : null;
    }).filter(Boolean);
    if (!entries.length) return toast('Chưa có clip nào để xuất Master Sheet', true);

    const cell = 160;
    const pad = 20;
    const labelH = 26;
    const maxCols = Math.max(...entries.map((e) => e.clip.frames || 1), 4);
    const width = pad * 2 + maxCols * (cell + 10);
    const height = pad * 2 + 54 + entries.length * (cell + labelH + 22) + 46;

    const cv = document.createElement('canvas');
    cv.width = width;
    cv.height = height;
    const c = cv.getContext('2d');
    c.fillStyle = ui.backdrop === 'dark' ? '#10141d' : ui.backdrop === 'green' ? '#1e4232' : '#1f6fb8';
    c.fillRect(0, 0, width, height);

    c.fillStyle = '#ffffff';
    c.font = 'bold 20px "Be Vietnam Pro", sans-serif';
    c.fillText(`TU BAN STUDIO — ${itemName(ch).toUpperCase()} SPRITE SHEET`, pad, pad + 24);

    let y = pad + 52;
    for (const { action, clip } of entries) {
      const src = await ensureImage(clip);
      if (!src) continue;
      c.fillStyle = 'rgba(0,0,0,0.35)';
      c.fillRect(pad, y, width - pad * 2, labelH);
      c.fillStyle = '#f3c86b';
      c.font = 'bold 13px ui-monospace, monospace';
      c.fillText(`${action.tag} · ${action.label.toUpperCase()} (${clip.frames}f · ${clip.fps} FPS · ${clip.loop})`, pad + 10, y + 17);
      y += labelH + 8;

      const cols = Math.max(1, clip.cols || 1);
      const rows = Math.max(1, clip.rows || 1);
      const sw = Math.floor((src.naturalWidth || src.width) / cols);
      const sh = Math.floor((src.naturalHeight || src.height) / rows);
      for (let i = 0; i < clip.frames; i++) {
        c.drawImage(src, (i % cols) * sw, Math.floor(i / cols) * sh, sw, sh, pad + i * (cell + 10), y, cell, cell);
      }
      y += cell + 14;
    }

    // Thanh Palette ở đáy sheet (giống Sprites INC)
    pal.forEach((hex, idx) => {
      c.fillStyle = hex;
      c.fillRect(pad + idx * 34, y + 4, 28, 22);
      c.strokeStyle = '#ffffff';
      c.strokeRect(pad + idx * 34, y + 4, 28, 22);
    });

    const a = document.createElement('a');
    a.href = cv.toDataURL('image/png');
    a.download = `${ui.charId}_master_sprite_sheet.png`;
    a.click();
    toast('Đã tải xuống Master Sheet (.png)');
  }

  const actions = {
    'toggle-play'() {
      ui.playing = !ui.playing;
      lastTick = performance.now();
      syncTransport();
    },
    prev() {
      const clip = currentClip();
      if (!clip) return;
      ui.playing = false;
      ui.frameIdx = (ui.frameIdx - 1 + clip.frames) % clip.frames;
      renderCurrentFrame();
    },
    next() {
      const clip = currentClip();
      if (!clip) return;
      ui.playing = false;
      ui.frameIdx = (ui.frameIdx + 1) % clip.frames;
      renderCurrentFrame();
    },
    zoom() {
      ui.zoom = ui.zoom >= 3 ? 1 : ui.zoom + 1;
      ui.stageMode = 'canvas';
      updateStageVisibility();
      renderCurrentFrame();
    },
    grid(btn) {
      ui.showGrid = !ui.showGrid;
      btn.setAttribute('aria-pressed', String(ui.showGrid));
      ui.stageMode = 'canvas';
      updateStageVisibility();
      renderCurrentFrame();
    },
    pivot(btn) {
      ui.showPivot = !ui.showPivot;
      btn.setAttribute('aria-pressed', String(ui.showPivot));
      ui.stageMode = 'canvas';
      updateStageVisibility();
      renderCurrentFrame();
    },
    onion(btn) {
      ui.onionSkin = !ui.onionSkin;
      btn.setAttribute('aria-pressed', String(ui.onionSkin));
      ui.stageMode = 'canvas';
      updateStageVisibility();
      renderCurrentFrame();
    },
    'download-master': exportMasterPng,
    async 'import-sheet'() {
      const files = await pickMultipleFiles(IMAGE_TYPES);
      if (!files.length) return;
      try {
        const dataUrl = await readFile(files[0]);
        const img = await loadImage(dataUrl);
        const srcCv = document.createElement('canvas');
        // Giới hạn kích thước sheet an toàn (<= 1024px mỗi cạnh để nhẹ <= 250 KB)
        const maxSide = 1024;
        const ratio = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight));
        srcCv.width = Math.max(32, Math.round(img.naturalWidth * ratio));
        srcCv.height = Math.max(32, Math.round(img.naturalHeight * ratio));
        srcCv.getContext('2d').drawImage(img, 0, 0, srcCv.width, srcCv.height);

        const actObj = ACTIONS.find((a) => a.id === activeActionId()) || ACTIONS[0];
        const ratioWH = srcCv.width / srcCv.height;
        const guessCols = ratioWH > 1.6 ? Math.max(2, Math.round(ratioWH)) : 2;
        const guessRows = ratioWH > 1.6 ? 1 : 2;
        const frames = guessCols * guessRows;
        draft = {
          charId: ui.charId,
          action: actObj.id,
          sourceCanvas: srcCv,
          canvas: srcCv,
          cols: guessCols,
          rows: guessRows,
          frames,
          frameW: Math.floor(srcCv.width / guessCols),
          frameH: Math.floor(srcCv.height / guessRows),
          fps: actObj.defaultFps,
          loop: actObj.defaultLoop,
          durationsMs: Array.from({ length: frames }, () => Math.round(1000 / actObj.defaultFps)),
          keyMode: 'none',
        };
        // Tự dò góc ảnh xem có nền hồng/xanh thuần không
        const px = srcCv.getContext('2d').getImageData(2, 2, 1, 1).data;
        if (px[3] > 240 && px[0] > 200 && px[2] > 200 && px[1] < 60) draft.keyMode = 'magenta';
        else if (px[3] > 240 && px[1] > 200 && px[0] < 60 && px[2] < 60) draft.keyMode = 'green';
        rebuildDraftFromSource(draft.keyMode);
        ui.frameIdx = 0;
        ui.playing = true;
        await renderAll();
        toast(`Đã nạp Sprite Sheet (${guessCols}×${guessRows}) — chỉnh lưới rồi bấm Lưu`);
      } catch (e) {
        toast(`Không nạp được Sprite Sheet: ${e.message}`, true);
      }
    },
    async 'import-frames'() {
      const files = (await pickMultipleFiles(IMAGE_TYPES)).sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
      if (!files.length) return;
      try {
        const imgs = await Promise.all(files.map((f) => readFile(f).then(loadImage)));
        const cellSize = 256;
        const cols = imgs.length;
        const srcCv = document.createElement('canvas');
        srcCv.width = cols * cellSize;
        srcCv.height = cellSize;
        const c = srcCv.getContext('2d');
        imgs.forEach((im, idx) => {
          const s = Math.min(cellSize / im.naturalWidth, cellSize / im.naturalHeight);
          const dw = Math.round(im.naturalWidth * s);
          const dh = Math.round(im.naturalHeight * s);
          const ox = idx * cellSize + Math.floor((cellSize - dw) / 2);
          const oy = cellSize - dh; // neo sát đáy khung
          c.drawImage(im, ox, oy, dw, dh);
        });

        const actObj = ACTIONS.find((a) => a.id === activeActionId()) || ACTIONS[0];
        draft = {
          charId: ui.charId,
          action: actObj.id,
          sourceCanvas: srcCv,
          canvas: srcCv,
          cols,
          rows: 1,
          frames: cols,
          frameW: cellSize,
          frameH: cellSize,
          fps: actObj.defaultFps,
          loop: actObj.defaultLoop,
          durationsMs: Array.from({ length: cols }, () => Math.round(1000 / actObj.defaultFps)),
          keyMode: 'none',
        };
        const px = srcCv.getContext('2d').getImageData(2, 2, 1, 1).data;
        if (px[3] > 240 && px[0] > 200 && px[2] > 200 && px[1] < 60) draft.keyMode = 'magenta';
        else if (px[3] > 240 && px[1] > 200 && px[0] < 60 && px[2] < 60) draft.keyMode = 'green';
        rebuildDraftFromSource(draft.keyMode);
        ui.frameIdx = 0;
        ui.playing = true;
        await renderAll();
        toast(`Đã ghép ${cols} ảnh rời thành 1 Sprite Sheet ngang`);
      } catch (e) {
        toast(`Không ghép được frame: ${e.message}`, true);
      }
    },
    async 'save-clip'() {
      const clip = currentClip();
      if (!clip) return;
      const act = activeActionId();
      try {
        const res = await api('/api/sprites/save-clip', {
          gameSlug: 'loan-bien',
          characterId: ui.charId,
          action: act,
          dataUrl: clip.dataUrl || null,
          cols: clip.cols,
          rows: clip.rows,
          frames: clip.frames,
          frameW: clip.frameW || 256,
          frameH: clip.frameH || 256,
          fps: clip.fps || 8,
          loop: clip.loop || 'loop',
          durationsMs: clip.durationsMs,
          anchor: currentAnchor(),
          palette: clip.palette?.length ? clip.palette : currentPalette(),
        });
        spritesByChar[ui.charId] = res.sprite;
        loadedSheets.clear();
        draft = null;
        await renderAll();
        toast(`Đã lưu hoạt ảnh ${act.toUpperCase()} cho ${itemName(getChar())}`);
      } catch (e) {
        toast(`Chưa lưu được sprite: ${e.message}`, true);
      }
    },
    'discard-draft'() {
      draft = null;
      ui.frameIdx = 0;
      renderAll();
      toast('Đã hủy bản nháp sprite');
    },
    async 'delete-clip'() {
      const act = activeActionId();
      try {
        const res = await api('/api/sprites/delete-clip', { gameSlug: 'loan-bien', characterId: ui.charId, action: act });
        spritesByChar[ui.charId] = res.sprite;
        draft = null;
        ui.frameIdx = 0;
        await renderAll();
        toast(`Đã xóa clip ${act.toUpperCase()}`);
      } catch (e) {
        toast(`Chưa xóa được clip: ${e.message}`, true);
      }
    },
  };

  // Event bindings
  on(el, 'click', '[data-act]', (btn) => actions[btn.dataset.act]?.(btn));
  on(ref.list, 'click', '[data-char]', (btn) => {
    ui.charId = btn.dataset.char;
    ui.frameIdx = 0;
    draft = null;
    ctx.select(ui.charId);
    renderAll();
  });
  on(ref.matrix, 'click', '[data-mode]', (btn) => {
    ui.mode = btn.dataset.mode;
    ui.frameIdx = 0;
    ui.playing = true;
    renderAll();
  });
  on(ref['stage-mode'], 'click', '[data-stage]', (btn) => {
    ui.stageMode = btn.dataset.stage;
    updateStageVisibility();
    if (ui.stageMode === 'card') renderCardStageDom();
    renderCurrentFrame();
  });
  on(ref.backdrops, 'click', '[data-bg]', (btn) => {
    ui.backdrop = btn.dataset.bg;
    updateStageVisibility();
    if (ui.mode === 'master') renderMasterSheetDom();
  });
  on(el, 'click', '[data-test-act]', (btn) => {
    ui.mode = btn.dataset.testAct;
    ui.frameIdx = 0;
    ui.playing = true;
    renderAll();
  });
  on(el, 'click', '[data-pick-frame]', (btn) => {
    ui.frameIdx = Number(btn.dataset.pickFrame);
    ui.playing = false;
    renderCurrentFrame();
  });
  on(el, 'click', '[data-hex]', (btn) => {
    navigator.clipboard?.writeText(btn.dataset.hex).catch(() => {});
    toast(`Đã chép mã màu ${btn.dataset.hex}`);
  });

  // Per-frame ms input
  el.addEventListener('change', (e) => {
    const msInput = e.target.closest('[data-ms-frame]');
    if (msInput) {
      const clip = currentClip();
      if (!clip) return;
      const idx = Number(msInput.dataset.msFrame);
      clip.durationsMs = clip.durationsMs || Array.from({ length: clip.frames }, () => Math.round(1000 / (clip.fps || 8)));
      clip.durationsMs[idx] = Math.max(30, Math.min(2000, Number(msInput.value) || 120));
      syncTransport();
      return;
    }
    const gridIn = e.target.closest('[data-in]');
    if (gridIn) {
      const clip = currentClip();
      if (!clip) return;
      const field = gridIn.dataset.in;
      if (field === 'keyMode') {
        if (draft) {
          rebuildDraftFromSource(gridIn.value);
          renderAll();
        } else {
          toast('Chế độ tách nền áp dụng khi bạn vừa nạp Sprite Sheet/Frame mới');
        }
        return;
      }
      const val = Math.max(1, Number(gridIn.value) || 1);
      clip[field] = val;
      if (field === 'cols' || field === 'rows') {
        clip.frames = Math.min(clip.cols * clip.rows, clip.frames || clip.cols * clip.rows);
        if (clip.frames < clip.cols * clip.rows && field === 'cols') clip.frames = clip.cols * clip.rows;
        const src = clip.canvas || loadedSheets.get(clip.url);
        if (src) {
          clip.frameW = Math.floor((src.naturalWidth || src.width) / clip.cols);
          clip.frameH = Math.floor((src.naturalHeight || src.height) / clip.rows);
        }
      }
      clip.durationsMs = Array.from({ length: clip.frames }, (_, i) => clip.durationsMs?.[i] || Math.round(1000 / (clip.fps || 8)));
      ui.frameIdx = Math.min(ui.frameIdx, clip.frames - 1);
      renderAll();
    }
  });

  // FPS & Loop & Anchor sliders
  ref['fps-slider'].addEventListener('input', () => {
    const clip = currentClip();
    if (!clip) return;
    clip.fps = Number(ref['fps-slider'].value);
    clip.durationsMs = Array.from({ length: clip.frames }, () => Math.round(1000 / clip.fps));
    syncTransport();
    renderStripArea();
  });
  ref['loop-select'].addEventListener('change', () => {
    const clip = currentClip();
    if (!clip) return;
    clip.loop = ref['loop-select'].value;
    ui.playing = true;
    syncTransport();
  });
  ref.inspector.addEventListener('input', (e) => {
    const aKey = e.target.dataset.anchor || e.target.dataset.anchorNum;
    if (!aKey) return;
    const sp = spritesByChar[ui.charId] || (spritesByChar[ui.charId] = { characterId: ui.charId, anchor: { x: 0.5, y: 1, scale: 1, offsetY: 0 }, clips: {}, palette: [] });
    sp.anchor = sp.anchor || { x: 0.5, y: 1, scale: 1, offsetY: 0 };
    sp.anchor[aKey] = Number(e.target.value);
    const pair = ref.inspector.querySelector(e.target.dataset.anchor ? `[data-anchor-num="${aKey}"]` : `[data-anchor="${aKey}"]`);
    if (pair) pair.value = e.target.value;
    renderCurrentFrame();
  });

  // Filter inputs
  for (const key of ['search', 'set', 'filter']) {
    ref[key].value = ui[key];
    ref[key].addEventListener('input', () => {
      ui[key] = ref[key].value;
      renderList();
    });
  }

  async function init(nextParams) {
    try {
      const data = await api('/api/sprites?game=loan-bien');
      spritesByChar = data.sprites || {};
      conceptsByChar = data.concepts || {};
    } catch (e) {
      toast(`Không tải được danh sách sprite: ${e.message}`, true);
    }
    if (nextParams?.item && itemOf('captain', nextParams.item)) {
      ui.charId = nextParams.item;
    } else if (!spritesByChar[ui.charId]) {
      const firstWithSprite = Object.keys(spritesByChar)[0];
      if (firstWithSprite && itemOf('captain', firstWithSprite)) ui.charId = firstWithSprite;
    }
    await renderAll();
    if (!raf) raf = requestAnimationFrame(stepLoop);
  }

  init(params);

  return {
    update(next) {
      if (next?.item && itemOf('captain', next.item) && next.item !== ui.charId) {
        ui.charId = next.item;
        ui.frameIdx = 0;
        draft = null;
        renderAll();
      }
    },
    destroy() {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
    },
  };
}
