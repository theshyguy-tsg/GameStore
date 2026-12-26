/** Âm thanh: chọn, tải lên, cắt và nghe thử tiếng cho từng tình huống, từng lá, từng thuyền trưởng. */
import { SOUND_GROUPS, defaultSound, isSoundKey, loadSoundFile, normalizeSound, playEntry } from '../game/games/loan-bien/audio/sounds.js';
import { esc, fold, on, pickFile, readFile, same, toast } from '../lib/core.js';
import {
  SOUND_EVENTS, SOUND_PRESETS, approve, db, deleteSound, discard, itemName, itemOf, setSoundDraft, soundLabel, soundState, soundSummary, subscribe, thumb, uploadSound,
} from '../lib/design.js';

export const name = 'sounds';
const ui = { tab: 'events', search: '', picked: 'card_draw' };
const SOURCE_LABEL = { shared: 'Tiếng chung', off: 'Im lặng', preset: 'Có sẵn', file: 'File riêng' };

export function mount(el, params, ctx) {
  el.innerHTML = `
    <section class="sound-list">
      <div class="bar">
        <div class="seg" data-ref="tabs">
          <button type="button" data-tab="events">Tình huống</button><button type="button" data-tab="play">Từng lá</button><button type="button" data-tab="captain">Từng thuyền trưởng</button>
        </div>
        <input type="search" data-ref="search" placeholder="Tìm theo tên" aria-label="Tìm theo tên" />
      </div>
      <div data-ref="list"></div>
    </section>
    <aside class="inspector" aria-label="Chỉnh tiếng">
      <h2 data-ref="name"></h2>
      <p class="meta" data-ref="meta"></p>
      <div class="row-actions">
        <button type="button" class="btn" data-ref="play">Nghe thử</button>
        <button type="button" class="btn primary" data-ref="approve">Duyệt</button>
        <button type="button" class="btn quiet" data-ref="discard">Bỏ nháp</button>
      </div>
      <div class="seg wide" data-ref="sources"></div>
      <div data-ref="presets" class="presets"></div>
      <div data-ref="files">
        <div class="drop" data-ref="drop"><button type="button" class="btn" data-ref="upload">Tải file lên</button><small>hoặc thả file vào đây. MP3, M4A, WAV, tối đa 600 KB.</small></div>
        <ul class="file-list" data-ref="library"></ul>
      </div>
      <div data-ref="trim" class="trim">
        <canvas data-ref="wave" width="560" height="120" aria-hidden="true"></canvas>
        <div class="field"><label for="s-start">Bắt đầu từ giây</label><input type="range" id="s-start" data-set="start" min="0" step="0.01" /><input type="number" class="num" data-set="start" min="0" step="0.05" aria-label="Bắt đầu từ giây, nhập số" /></div>
        <div class="field"><label for="s-end">Dừng ở giây</label><input type="range" id="s-end" data-set="end" min="0" step="0.01" /><input type="number" class="num" data-set="end" min="0" step="0.05" aria-label="Dừng ở giây, nhập số" /></div>
      </div>
      <div data-ref="mix">
        <div class="field"><label for="s-volume">Âm lượng</label><input type="range" id="s-volume" data-set="volume" min="0" max="2" step="0.05" /><input type="number" class="num" data-set="volume" min="0" max="2" step="0.05" aria-label="Âm lượng, nhập số" /></div>
        <div class="field"><label for="s-pitch">Cao độ</label><input type="range" id="s-pitch" data-set="pitch" min="0.5" max="2" step="0.05" /><input type="number" class="num" data-set="pitch" min="0.5" max="2" step="0.05" aria-label="Cao độ, nhập số" /></div>
        <div class="field row"><label for="s-vibrate">Rung điện thoại Android</label><input type="checkbox" id="s-vibrate" /></div>
      </div>
    </aside>`;
  const ref = Object.fromEntries([...el.querySelectorAll('[data-ref]')].map((x) => [x.dataset.ref, x]));

  let stopPlaying = () => {};
  function play(entry) {
    stopPlaying();
    stopPlaying = playEntry(entry, { late: true });
  }
  const isItem = (key) => key.includes(':');
  const fallbackOf = (key) => (key.startsWith('play:') ? 'card_play' : 'skill');
  /** Tiếng người chơi thật sự nghe: lá không có tiếng riêng thì dùng tiếng chung. */
  const heard = (key) => soundState(key).entry || soundState(fallbackOf(key)).entry;
  const sourceOf = (entry) => entry?.source || 'shared';

  /* ---------- Danh sách ---------- */
  function row(key, label, image = '') {
    const { entry, isDraft } = soundState(key);
    const silent = heard(key).source === 'off';
    return `<li class="${key === ui.picked ? 'is-current' : ''}">
      <button type="button" class="play" data-play="${esc(key)}" ${silent ? 'disabled' : ''} aria-label="Nghe ${esc(label)}"></button>
      <button type="button" class="pick" data-key="${esc(key)}" aria-current="${key === ui.picked}">${image}<b>${esc(label)}</b>
        <span class="${!entry || entry.source === 'off' ? 'dim' : ''}">${esc(soundSummary(entry))}</span>${isDraft ? '<small class="wait">Chờ duyệt</small>' : ''}</button></li>`;
  }
  function renderList() {
    for (const b of ref.tabs.children) b.setAttribute('aria-pressed', b.dataset.tab === ui.tab);
    const q = fold(ui.search.trim());
    const match = (label) => fold(label).includes(q);
    let html;
    if (ui.tab === 'events') {
      html = SOUND_GROUPS.map((g) => {
        const rows = SOUND_EVENTS.filter((e) => e.group === g.id && match(e.labelVi)).map((e) => row(e.id, e.labelVi)).join('');
        return rows && `<h2>${g.labelVi}</h2><ul>${rows}</ul>`;
      }).join('');
    } else {
      const rows = db.items[ui.tab].filter((it) => match(itemName(it)))
        .map((it) => row(`${ui.tab}:${it.id}`, itemName(it), `<img src="${esc(thumb(ui.tab, it.id))}" alt="" loading="lazy" />`)).join('');
      html = rows && `<p class="meta">${ui.tab === 'play' ? 'Lá không đặt tiếng riêng sẽ dùng "Lá bay ra chồng bỏ" hoặc "Lắp trang bị".' : 'Thuyền trưởng không đặt tiếng riêng sẽ dùng "Kỹ năng thuyền trưởng kích hoạt".'}</p><ul>${rows}</ul>`;
    }
    ref.list.innerHTML = html || '<p class="empty">Không có tiếng nào khớp.</p>';
  }

  /* ---------- Bảng chỉnh ---------- */
  function renderInspector() {
    const key = ui.picked;
    const { entry, isDraft } = soundState(key);
    const source = sourceOf(entry);
    ref.name.textContent = soundLabel(key).replace(/^Tiếng: /, '');
    ref.meta.textContent = isItem(key) && !entry ? `Đang dùng tiếng chung: ${soundSummary(heard(key)).toLocaleLowerCase('vi')}` : soundSummary(entry);
    ref.play.disabled = heard(key).source === 'off';
    ref.approve.disabled = !isDraft;
    ref.discard.hidden = !isDraft;
    ref.sources.innerHTML = Object.entries(SOURCE_LABEL).filter(([id]) => id !== 'shared' || isItem(key))
      .map(([id, label]) => `<button type="button" data-source="${id}" aria-pressed="${id === (wantsFile ? 'file' : source)}">${label}</button>`).join('');
    ref.presets.hidden = source !== 'preset' || wantsFile;
    ref.presets.innerHTML = Object.entries(SOUND_PRESETS).map(([id, p]) => `<button type="button" data-preset="${id}" aria-pressed="${entry?.preset === id}">${p.labelVi}</button>`).join('');
    ref.files.hidden = source !== 'file' && !wantsFile;
    ref.library.innerHTML = db.live.soundFiles.map((f) => `
      <li class="${entry?.file === f.file ? 'is-current' : ''}"><button type="button" class="pick" data-file="${esc(f.file)}" aria-pressed="${entry?.file === f.file}">${esc(f.file)}</button><small>${f.kb} KB</small>
        <button type="button" class="btn quiet" data-remove="${esc(f.file)}" aria-label="Xóa ${esc(f.file)}">Xóa</button></li>`).join('') || '<li class="empty">Kho chưa có file nào.</li>';
    ref.trim.hidden = source !== 'file';
    ref.mix.hidden = source === 'shared' || source === 'off';
    if (!ref.mix.hidden) syncInputs(entry);
    if (source === 'file') drawWave(entry);
  }
  function syncInputs(entry, duration = null) {
    for (const input of el.querySelectorAll('[data-set]')) {
      const key = input.dataset.set;
      if (duration && (key === 'start' || key === 'end')) input.max = duration.toFixed(2);
      if (input !== document.activeElement || input.type === 'range') input.value = key === 'end' && !entry.end ? (duration || 0).toFixed(2) : entry[key] ?? 0;
    }
    el.querySelector('#s-vibrate').checked = entry.vibrate;
  }
  async function drawWave(entry) {
    const canvas = ref.wave;
    const g = canvas.getContext('2d');
    let buffer;
    try {
      buffer = await loadSoundFile(entry.file);
    } catch {
      g.clearRect(0, 0, canvas.width, canvas.height);
      ref.meta.textContent = `Trình duyệt không giải mã được ${entry.file}. Hãy xuất lại thành MP3.`;
      return;
    }
    const latest = soundState(ui.picked).entry;
    if (latest?.file !== entry.file) return;
    syncInputs(latest, buffer.duration);
    const { width: w, height: h } = canvas;
    const samples = buffer.getChannelData(0);
    const bars = 140;
    const size = Math.floor(samples.length / bars) || 1;
    const peaks = Array.from({ length: bars }, (_, i) => {
      let max = 0;
      for (let k = i * size; k < (i + 1) * size; k += 8) max = Math.max(max, Math.abs(samples[k] || 0));
      return max;
    });
    const top = Math.max(...peaks, 0.01);
    g.clearRect(0, 0, w, h);
    const tone = getComputedStyle(document.documentElement);
    peaks.forEach((p, i) => {
      const t = (i / bars) * buffer.duration;
      const used = t >= latest.start && t <= (latest.end || buffer.duration);
      g.fillStyle = used ? tone.getPropertyValue('--gold') : tone.getPropertyValue('--dash');
      const height = Math.max(2, (p / top) * (h - 8));
      g.fillRect((i * w) / bars, (h - height) / 2, w / bars - 1.5, height);
    });
  }

  /* ---------- Thao tác ---------- */
  let wantsFile = false; // đang ở thẻ "File riêng" nhưng chưa chọn file nào
  const edit = (patch) => setSoundDraft(ui.picked, normalizeSound({ ...soundState(ui.picked).entry, ...patch }));
  function pick(key) {
    ui.picked = key;
    wantsFile = false;
    ctx.select(key);
    renderList();
    renderInspector();
  }
  const useFile = (file) => { wantsFile = false; edit({ source: 'file', file, start: 0, end: 0 }); play(soundState(ui.picked).entry); };
  async function upload(file) {
    if (!file) return;
    try {
      useFile(await uploadSound(file.name, await readFile(file)));
      toast('Đã đưa file vào bản nháp');
    } catch (e) {
      toast(`Chưa tải lên được: ${e.message}`, true);
    }
  }

  on(el, 'click', '[data-tab]', (b) => { ui.tab = b.dataset.tab; renderList(); });
  on(el, 'click', '[data-play]', (b) => play(heard(b.dataset.play)));
  on(el, 'click', '[data-key]', (b) => pick(b.dataset.key));
  on(el, 'click', '[data-source]', (b) => {
    const { source } = b.dataset;
    const before = soundState(ui.picked).entry;
    wantsFile = false;
    if (source === sourceOf(before)) return renderInspector();
    if (source === 'shared') return setSoundDraft(ui.picked, null);
    if (source === 'off') return edit({ source });
    if (source === 'preset') return edit({ source, preset: defaultSound(ui.picked)?.preset || 'card' });
    wantsFile = true;
    return renderInspector();
  });
  on(el, 'click', '[data-preset]', (b) => { edit({ source: 'preset', preset: b.dataset.preset }); play(soundState(ui.picked).entry); });
  on(el, 'click', '[data-file]', (b) => useFile(b.dataset.file));
  on(el, 'click', '[data-remove]', (b) => deleteSound(b.dataset.remove).then(() => toast('Đã xóa file'), (e) => toast(e.message, true)));
  el.addEventListener('input', (e) => {
    const { set } = e.target.dataset;
    if (!set || e.target.value === '') return;
    const value = Number(e.target.value);
    edit({ [set]: set === 'end' && value >= Number(e.target.max) ? 0 : value });
  });
  el.addEventListener('change', (e) => {
    if (e.target.id === 's-vibrate') edit({ vibrate: e.target.checked });
    else if (e.target.type === 'range') play(soundState(ui.picked).entry);
  });
  ref.search.value = ui.search;
  ref.search.addEventListener('input', () => { ui.search = ref.search.value; renderList(); });
  ref.play.addEventListener('click', () => play(heard(ui.picked)));
  ref.approve.addEventListener('click', () => approve([{ type: 'sounds', value: ui.picked }]));
  ref.discard.addEventListener('click', () => discard([{ type: 'sounds', value: ui.picked }]));
  ref.upload.addEventListener('click', () => pickFile('.mp3,.m4a,.wav,audio/mpeg,audio/mp4,audio/wav').then(upload));
  for (const type of ['dragover', 'dragleave', 'drop']) {
    ref.drop.addEventListener(type, (e) => { e.preventDefault(); ref.drop.classList.toggle('is-over', type === 'dragover'); });
  }
  ref.drop.addEventListener('drop', (e) => upload(e.dataTransfer.files[0]));

  function open({ item }) {
    const [kind, id] = (item || '').split(':');
    if (isSoundKey(item) && (id ? itemOf(kind, id) : true)) {
      ui.picked = item;
      ui.tab = id ? kind : 'events';
    }
    renderList();
    renderInspector();
    ref.list.querySelector('.is-current')?.scrollIntoView({ block: 'nearest' });
  }
  open(params);
  let lastEntry = null;
  const stop = subscribe((type) => {
    if (type === 'save' || type === 'link' || type === 'layout') return;
    renderList();
    // Đang kéo thanh trượt thì chỉ cập nhật số, không vẽ lại cả bảng
    const { entry } = soundState(ui.picked);
    const onlyNumbers = lastEntry && entry && same([lastEntry.source, lastEntry.file, lastEntry.preset], [entry.source, entry.file, entry.preset]);
    if (onlyNumbers && el.querySelector('.inspector').contains(document.activeElement) && document.activeElement.matches('[data-set]')) {
      syncInputs(entry);
      ref.approve.disabled = !soundState(ui.picked).isDraft;
      ref.discard.hidden = !soundState(ui.picked).isDraft;
      if (entry.source === 'file') drawWave(entry);
    } else {
      renderInspector();
    }
    lastEntry = entry;
  });
  return { update: open, destroy() { stop(); stopPlaying(); } };
}
