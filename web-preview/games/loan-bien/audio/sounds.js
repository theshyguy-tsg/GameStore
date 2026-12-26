/**
 * Loạn Biển — Âm thanh: danh sách tình huống có tiếng, tiếng có sẵn và bộ phát.
 *
 * Studio chọn tiếng cho từng tình huống rồi ghi vào design/sounds.json khi duyệt.
 * Tình huống nào không có trong file đó thì dùng tiếng mặc định khai báo ở đây.
 * Ngoài các tình huống chung, mỗi lá (`play:<id>`) và mỗi thuyền trưởng (`captain:<id>`) có thể có tiếng riêng.
 *
 * Dùng chung cho game, server Studio và giao diện Studio. Import KHÔNG kèm `?v=`.
 */

export const SOUND_GROUPS = [
  { id: 'turn', labelVi: 'Ván đấu' },
  { id: 'card', labelVi: 'Lá bài' },
  { id: 'combat', labelVi: 'Giao chiến' },
  { id: 'ui', labelVi: 'Nút và phòng chờ' },
];

const ev = (id, group, labelVi, preset, extra) => ({ id, group, labelVi, def: preset ? { source: 'preset', preset, ...extra } : { source: 'off' } });

export const SOUND_EVENTS = [
  ev('turn_start', 'turn', 'Tới lượt mình'),
  ev('win', 'turn', 'Phe mình thắng'),
  ev('lose', 'turn', 'Phe mình thua'),
  ev('shuffle', 'turn', 'Xào lại chồng bài'),
  ev('card_draw', 'card', 'Chia bài, rút bài', 'card'),
  ev('card_play', 'card', 'Lá bay ra chồng bỏ', 'card'),
  ev('equip', 'card', 'Lắp trang bị', 'clang'),
  ev('card_select', 'card', 'Chạm vào lá trên tay', 'card'),
  ev('card_choose', 'card', 'Chọn lá trong hộp chọn', 'card'),
  ev('card_zoom', 'card', 'Phóng to lá khi xem vai', 'card'),
  ev('deck_tap', 'card', 'Chạm vào chồng rút', 'card'),
  ev('play_confirm', 'combat', 'Xác nhận ra bài', 'slide', { vibrate: true }),
  ev('shot', 'combat', 'Súng, pháo khai hỏa', 'broadside'),
  ev('defend_confirm', 'combat', 'Xác nhận đỡ đòn', 'chime'),
  ev('barrel_check', 'combat', 'Lật bài thử né', 'chime'),
  ev('heal_confirm', 'combat', 'Dùng bài để hồi máu', 'chime'),
  ev('hit', 'combat', 'Có người mất máu', 'hit', { vibrate: true }),
  ev('heal', 'combat', 'Có người được hồi máu', 'gulp'),
  ev('dodge', 'combat', 'Né đòn thành công', 'splash'),
  ev('skill', 'combat', 'Kỹ năng thuyền trưởng kích hoạt'),
  ev('ui_tap', 'ui', 'Bật tắt tiếng, đổi cài đặt', 'card'),
  ev('notice', 'ui', 'Báo kết quả mô phỏng', 'chime'),
  ev('open_game', 'ui', 'Mở hộp game từ sảnh', 'card'),
  ev('poke_tomato', 'ui', 'Ném cà chua', 'cannon', { vibrate: true }),
  ev('poke_rum', 'ui', 'Cụng ly rum', 'chime'),
  ev('poke_rose', 'ui', 'Tặng hoa', 'chime'),
  ev('poke_cannon', 'ui', 'Ném bom', 'cannon', { vibrate: true }),
  ev('poke_slipper', 'ui', 'Phi dép', 'hit', { vibrate: true }),
  ev('poke_fish', 'ui', 'Ném xương cá', 'splash'),
  ev('poke_shell', 'ui', 'Ném vỏ trứng', 'card'),
  ev('poke_egg', 'ui', 'Ném trứng', 'card'),
  ev('poke_cheer', 'ui', 'Cổ vũ', 'chime'),
];
const EVENT_BY_ID = new Map(SOUND_EVENTS.map((e) => [e.id, e]));

/**
 * Tiếng tổng hợp sẵn, không cần file. Mỗi tiếng gồm một hoặc nhiều lớp:
 * wave (hoặc 'noise'), from → to (Hz) trong `glide` giây, âm lượng `peak`, tắt dần sau `decay` giây, bắt đầu ở `at`.
 */
export const SOUND_PRESETS = {
  card: { labelVi: 'Lật lá', layers: [{ wave: 'triangle', from: 500, to: 220, glide: 0.05, peak: 0.08, decay: 0.06 }] },
  chime: { labelVi: 'Chuông ngân', layers: [{ wave: 'sine', from: 660, to: 990, glide: 0.14, peak: 0.08, decay: 0.18 }] },
  cannon: { labelVi: 'Đại bác gọn', layers: [{ wave: 'sawtooth', from: 140, to: 38, glide: 0.22, peak: 0.14, decay: 0.24 }] },
  slide: { labelVi: 'Bài trượt trên nỉ', layers: [{ wave: 'noise', from: 2600, to: 5200, glide: 0.12, peak: 0.09, decay: 0.14 }] },
  shuffle: { labelVi: 'Xào bài', layers: [0, 0.06, 0.12, 0.18, 0.25, 0.32].map((at) => ({ wave: 'noise', from: 3200, to: 4600, glide: 0.04, peak: 0.08, decay: 0.05, at })) },
  broadside: { labelVi: 'Khai hỏa lớn', layers: [
    { wave: 'noise', from: 900, to: 90, glide: 0.5, peak: 0.3, decay: 0.7 },
    { wave: 'sine', from: 110, to: 32, glide: 0.4, peak: 0.34, decay: 0.55 },
  ] },
  hit: { labelVi: 'Trúng đòn', layers: [
    { wave: 'noise', from: 1400, to: 300, glide: 0.08, peak: 0.2, decay: 0.12 },
    { wave: 'square', from: 170, to: 60, glide: 0.12, peak: 0.08, decay: 0.16 },
  ] },
  clang: { labelVi: 'Thép va nhau', layers: [
    { wave: 'triangle', from: 1870, to: 1840, glide: 0.2, peak: 0.07, decay: 0.32 },
    { wave: 'sine', from: 2960, to: 2920, glide: 0.2, peak: 0.05, decay: 0.24 },
  ] },
  bell: { labelVi: 'Chuông tàu', layers: [
    { wave: 'sine', from: 784, to: 782, glide: 0.8, peak: 0.12, decay: 1.1 },
    { wave: 'sine', from: 2110, to: 2100, glide: 0.5, peak: 0.04, decay: 0.6 },
    { wave: 'sine', from: 784, to: 782, glide: 0.8, peak: 0.1, decay: 1.2, at: 0.28 },
  ] },
  splash: { labelVi: 'Sóng vỗ', layers: [{ wave: 'noise', from: 500, to: 1800, glide: 0.35, peak: 0.16, decay: 0.75 }] },
  gulp: { labelVi: 'Uống rum', layers: [0, 0.13, 0.26].map((at) => ({ wave: 'sine', from: 260, to: 420, glide: 0.07, peak: 0.12, decay: 0.09, at })) },
  fanfare: { labelVi: 'Kèn thắng trận', layers: [[392, 0], [523, 0.14], [659, 0.28], [784, 0.42]].map(([f, at]) => ({ wave: 'triangle', from: f, to: f, glide: 0.1, peak: 0.12, decay: at > 0.4 ? 0.7 : 0.2, at })) },
  defeat: { labelVi: 'Chìm tàu', layers: [[330, 0], [294, 0.22], [220, 0.44]].map(([f, at]) => ({ wave: 'triangle', from: f, to: f * 0.96, glide: 0.2, peak: 0.12, decay: at > 0.4 ? 0.8 : 0.26, at })) },
};

export const SOUND_FILE_RE = /^[a-z0-9_]{1,60}\.(mp3|m4a|wav)$/;
const ITEM_KEY_RE = /^(play|captain):[a-z0-9_]{1,60}$/;
export const isSoundKey = (key) => EVENT_BY_ID.has(key) || ITEM_KEY_RE.test(key);

const num = (v, min, max, fallback) => (Number.isFinite(Number(v)) && v !== null && v !== '' ? Math.min(max, Math.max(min, Math.round(Number(v) * 100) / 100)) : fallback);

/** Một tiếng: nguồn, âm lượng, cao độ, đoạn cắt. Giá trị lạ bị đưa về mức an toàn. */
export function normalizeSound(raw) {
  const out = { source: 'off' };
  if (raw?.source === 'preset' && Object.hasOwn(SOUND_PRESETS, raw.preset)) Object.assign(out, { source: 'preset', preset: raw.preset });
  if (raw?.source === 'file' && SOUND_FILE_RE.test(raw.file || '')) {
    Object.assign(out, { source: 'file', file: raw.file, start: num(raw.start, 0, 60, 0), end: num(raw.end, 0, 60, 0) });
    if (out.end && out.end <= out.start) out.end = 0;
  }
  if (out.source === 'off') return out;
  out.volume = num(raw.volume, 0, 2, 1);
  out.pitch = num(raw.pitch, 0.5, 2, 1);
  out.vibrate = raw.vibrate === true;
  return out;
}

export function normalizeSounds(raw) {
  const sounds = {};
  for (const [key, entry] of Object.entries(raw?.sounds || {})) if (isSoundKey(key)) sounds[key] = normalizeSound(entry);
  return { version: 1, updatedAt: raw?.updatedAt || null, sounds };
}

/** Tiếng mặc định của một tình huống. Lá và thuyền trưởng mặc định không có tiếng riêng (null). */
export const defaultSound = (key) => (EVENT_BY_ID.has(key) ? normalizeSound(EVENT_BY_ID.get(key).def) : null);

/* ---------- Bản đang dùng trên trang ---------- */
let current = normalizeSounds(null);
let fileUrl = (file) => `/assets/games/loan-bien/audio/${file}`;
const buffers = new Map();
let ctx = null;

/** Mức chung theo Cài đặt của người chơi: bật tiếng, âm lượng 0 tới 1, rung. */
const master = { on: true, volume: 1, vibrate: true };
export const setMaster = (patch) => Object.assign(master, patch);

export function setSounds(sounds) { current = sounds; }
/** Studio dùng để nghe cả file nháp. */
export function setSoundUrl(fn) { fileUrl = fn; }
export const soundFor = (key) => current.sounds[key] || defaultSound(key);

export async function fetchSounds(base = '') {
  const res = await fetch(`${base}/games/loan-bien/design/sounds.json`, { cache: 'no-store' });
  if (!res.ok) throw new Error(`Không tải được danh sách âm thanh (${res.status})`);
  return normalizeSounds(await res.json());
}

function audioContext() {
  const Ctor = globalThis.AudioContext || globalThis.webkitAudioContext;
  if (!Ctor) return null;
  ctx = ctx || new Ctor();
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
}

/** Tải và giải mã một file, giữ lại cho các lần phát sau. */
export function loadSoundFile(file) {
  const url = fileUrl(file);
  if (!buffers.has(url)) {
    const job = fetch(url)
      .then((r) => { if (!r.ok) throw new Error(`Không tải được ${file}`); return r.arrayBuffer(); })
      .then((bytes) => audioContext().decodeAudioData(bytes));
    buffers.set(url, job);
    job.catch(() => buffers.delete(url));
  }
  return buffers.get(url);
}

/** Tải trước file của các tình huống chung để lần phát đầu không bị trễ. */
export function preloadSounds() {
  for (const { id } of SOUND_EVENTS) {
    const s = soundFor(id);
    if (s.source === 'file') loadSoundFile(s.file).catch(() => {});
  }
}

let noise = null;
function noiseBuffer(ac) {
  if (noise) return noise;
  noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
  const data = noise.getChannelData(0);
  for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
  return noise;
}

function playLayer(ac, layer, { volume, pitch }, now) {
  const at = now + (layer.at || 0);
  const gain = ac.createGain();
  gain.connect(ac.destination);
  const peak = Math.max(0.0011, layer.peak * volume);
  gain.gain.setValueAtTime(peak, at);
  gain.gain.exponentialRampToValueAtTime(0.001, at + layer.decay);
  const glideTo = (param) => {
    param.setValueAtTime(layer.from * pitch, at);
    param.exponentialRampToValueAtTime(layer.to * pitch, at + layer.glide);
  };
  let src;
  if (layer.wave === 'noise') {
    src = ac.createBufferSource();
    src.buffer = noiseBuffer(ac);
    const filter = ac.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = 0.8;
    glideTo(filter.frequency);
    src.connect(filter);
    filter.connect(gain);
  } else {
    src = ac.createOscillator();
    src.type = layer.wave;
    glideTo(src.frequency);
    src.connect(gain);
  }
  src.start(at);
  src.stop(at + layer.decay + 0.01);
  return src;
}

const LATE_MS = 700;
/** Phát một tiếng cụ thể. Trả về hàm dừng. File tải quá lâu thì bỏ qua, không phát trễ. */
export function playEntry(entry, { late = false } = {}) {
  if (!entry || entry.source === 'off' || entry.volume === 0) return () => {};
  if (entry.vibrate && master.vibrate) globalThis.navigator?.vibrate?.(35);
  const volume = master.on ? entry.volume * master.volume : 0;
  if (!volume) return () => {};
  const ac = audioContext();
  if (!ac) return () => {};
  let sources = [];
  let stopped = false;
  if (entry.source === 'preset') {
    sources = SOUND_PRESETS[entry.preset].layers.map((layer) => playLayer(ac, layer, { ...entry, volume }, ac.currentTime));
  } else {
    const asked = Date.now();
    loadSoundFile(entry.file).then((buffer) => {
      if (stopped || (!late && Date.now() - asked > LATE_MS)) return;
      const src = ac.createBufferSource();
      const gain = ac.createGain();
      src.buffer = buffer;
      src.playbackRate.value = entry.pitch;
      gain.gain.value = volume;
      src.connect(gain);
      gain.connect(ac.destination);
      const start = Math.min(entry.start, buffer.duration);
      src.start(0, start, (entry.end ? Math.min(entry.end, buffer.duration) : buffer.duration) - start);
      sources = [src];
    }).catch((err) => console.warn('Không phát được âm thanh:', err.message));
  }
  return () => {
    stopped = true;
    for (const s of sources) try { s.stop(); } catch { /* đã dừng */ }
  };
}

/** Phát theo tình huống. Nếu lá hoặc thuyền trưởng không có tiếng riêng thì dùng `fallback`. */
export function playSound(key, fallback) {
  try {
    playEntry(soundFor(key) || (fallback && soundFor(fallback)));
  } catch { /* âm thanh lỗi không được làm hỏng ván đấu */ }
}
