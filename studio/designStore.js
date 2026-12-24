/**
 * Kho thiết kế Loạn Biển của Studio: lá bài, âm thanh, màu và ảnh bàn chơi, ở hai bản nháp và đã duyệt.
 *
 * Nháp nằm ở studio/drafts/ (chỉ Studio thấy). Khi duyệt, Studio ghi vào web-preview:
 *   card/design/card-layout.json, card-content.json   lá bài
 *   design/sounds.json, design/theme.json             âm thanh, màu và ảnh
 * card-content.json luôn được ghi SAU CÙNG vì số `revision` trong đó là tín hiệu để game
 * đẩy bản mới tới người chơi qua WebSocket.
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { CARD_LAYOUT, CARD_LAYOUT_VERSION, layoutToCss, normalizeLayout } from '../web-preview/games/loan-bien/card/card-layout.js';
import { CONTENT_FIELDS, CONTENT_KINDS, cleanText, normalizeContent } from '../web-preview/games/loan-bien/card/card-content.js';
import { SOUND_FILE_RE, defaultSound, isSoundKey, normalizeSound, normalizeSounds } from '../web-preview/games/loan-bien/audio/sounds.js';
import { COLOR_FAMILIES, imageSlot, isFamily, normalizeTheme, themeToCss, tokensInCss } from '../web-preview/games/loan-bien/theme/theme-tokens.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const WEB_DIR = path.resolve(HERE, '../web-preview');
const DATA_DIR = path.resolve(HERE, '../shared/data');
const DESIGN_DIR = path.join(WEB_DIR, 'games/loan-bien/card/design');
const LAYOUT_FILE = path.join(DESIGN_DIR, 'card-layout.json');
const CONTENT_FILE = path.join(DESIGN_DIR, 'card-content.json');
const TOKENS_CSS = path.join(WEB_DIR, 'themes/games/loan-bien/card.tokens.css');
const ART_DIR = path.join(WEB_DIR, 'assets/games/loan-bien');
const SOUNDS_FILE = path.join(WEB_DIR, 'games/loan-bien/design/sounds.json');
const THEME_FILE = path.join(WEB_DIR, 'games/loan-bien/design/theme.json');
const THEME_DIR = path.join(WEB_DIR, 'themes/games/loan-bien');
const THEME_CSS = path.join(THEME_DIR, 'theme.tokens.css');
const AUDIO_DIR = path.join(ART_DIR, 'audio');

const DRAFT_DIR = path.join(HERE, 'drafts');
const DRAFT_FILE = path.join(DRAFT_DIR, 'cards.loan-bien.json');
const DRAFT_ART_DIR = path.join(DRAFT_DIR, 'art');
const BACKUP_DIR = path.join(DRAFT_DIR, 'previous-art');
const DRAFT_THEME_DIR = path.join(DRAFT_DIR, 'theme');
const DRAFT_AUDIO_DIR = path.join(DRAFT_DIR, 'audio');

/** Nơi lưu và cỡ ảnh của từng loại lá. `alpha` giữ nền trong suốt cho chân dung. */
const ART_SPEC = {
  play: { file: (id) => `cards/art/${id}.webp`, size: '512,512', alpha: false },
  captain: { file: (id) => `characters/${id}.webp`, size: '320,320', alpha: true },
  role: { file: (id) => `roles/role_${id}.webp`, size: '320,320', alpha: true },
  back: { file: () => 'cards/art/deck_back.webp', size: '540,720', alpha: true },
};
const MAX_ART_BYTES = 250 * 1024;
const MAX_AUDIO_BYTES = 600 * 1024;
const shortHash = (bytes) => crypto.createHash('sha1').update(bytes).digest('hex').slice(0, 10);

const readJson = (file) => JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));

export function writeAtomic(file, content) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(`${file}.tmp`, content);
  fs.renameSync(`${file}.tmp`, file);
}
const writeJson = (file, data) => writeAtomic(file, `${JSON.stringify(data, null, 2)}\n`);

const readLayout = () => normalizeLayout(fs.existsSync(LAYOUT_FILE) ? readJson(LAYOUT_FILE).layout : null);
const readContent = () => normalizeContent(readJson(CONTENT_FILE));

function readDraft() {
  const raw = fs.existsSync(DRAFT_FILE) ? readJson(DRAFT_FILE) : {};
  const draft = { layout: raw.layout ? normalizeLayout(raw.layout) : null };
  for (const kind of CONTENT_KINDS) draft[kind] = raw[kind] || {};
  // null nghĩa là "trả về mặc định"; bản nháp vẫn cần nhớ điều đó
  draft.sounds = {};
  for (const [key, entry] of Object.entries(raw.sounds || {})) if (isSoundKey(key)) draft.sounds[key] = entry && normalizeSound(entry);
  draft.colors = Object.fromEntries(Object.entries(raw.colors || {}).filter(([id]) => isFamily(id)));
  draft.images = Object.fromEntries(Object.entries(raw.images || {}).filter(([slot]) => imageSlot(slot)));
  return draft;
}

const readSounds = () => normalizeSounds(fs.existsSync(SOUNDS_FILE) ? readJson(SOUNDS_FILE) : null);
const readTheme = () => normalizeTheme(fs.existsSync(THEME_FILE) ? readJson(THEME_FILE) : null);
/** Mã màu mà CSS của Loạn Biển đang dùng, để biết cần ghi đè biến nào. */
const colorTokens = () => tokensInCss(fs.readdirSync(THEME_DIR).filter((f) => f.endsWith('.css') && f !== 'theme.tokens.css')
  .map((f) => fs.readFileSync(path.join(THEME_DIR, f), 'utf8')).join('\n'));
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/** Chữ gốc của lá khi chưa có bản duyệt nào. */
function baseText(kind, id) {
  if (kind === 'play') return readJson(path.join(DATA_DIR, 'cards.json')).find((c) => c.id === id);
  if (kind === 'captain') return readJson(path.join(DATA_DIR, 'characters.json')).find((c) => c.id === id);
  return {};
}

function assertItem(kind, id) {
  const known = CONTENT_KINDS.includes(kind) && Object.hasOwn(readContent()[kind], String(id));
  if (!known) throw new Error('Không có lá này trong bộ.');
}

export function getCatalog() {
  const expansions = readJson(path.join(DATA_DIR, 'expansions.json'));
  return {
    cards: readJson(path.join(DATA_DIR, 'cards.json')),
    characters: readJson(path.join(DATA_DIR, 'characters.json')),
    expansions: Array.isArray(expansions) ? expansions : expansions.expansions,
  };
}

/** File âm thanh trong kho, gồm cả file mới tải lên chưa được dùng trong game. */
function listSoundFiles() {
  const out = new Map();
  for (const [dir, published] of [[DRAFT_AUDIO_DIR, false], [AUDIO_DIR, true]]) {
    if (!fs.existsSync(dir)) continue;
    for (const file of fs.readdirSync(dir)) {
      if (SOUND_FILE_RE.test(file)) out.set(file, { file, kb: Math.ceil(fs.statSync(path.join(dir, file)).size / 1024), published });
    }
  }
  return [...out.values()].sort((a, b) => a.file.localeCompare(b.file));
}

export function getDesign() {
  const layout = readLayout();
  const draft = readDraft();
  return {
    layout,
    draftLayout: draft.layout || layout,
    content: readContent(),
    drafts: Object.fromEntries(CONTENT_KINDS.map((k) => [k, draft[k]])),
    sounds: readSounds(),
    draftSounds: draft.sounds,
    soundFiles: listSoundFiles(),
    theme: readTheme(),
    draftTheme: { colors: draft.colors, images: draft.images },
    colorTokens: colorTokens(),
  };
}

/** Lưu chữ nháp. Ô nào giống bản đang chạy thì không tính là thay đổi. */
export function saveDraftText(kind, id, fields) {
  assertItem(kind, id);
  const draft = readDraft();
  const live = { ...baseText(kind, id), ...readContent()[kind][id] };
  const entry = { ...draft[kind][id] };
  for (const f of CONTENT_FIELDS[kind]) {
    if (!(f.key in (fields || {}))) continue;
    const text = cleanText(fields[f.key], f.max);
    if (!text) throw new Error(`"${f.labelVi}" không được để trống.`);
    if (text === live[f.key]) delete entry[f.key];
    else entry[f.key] = text;
  }
  if (Object.keys(entry).length) draft[kind][id] = entry;
  else delete draft[kind][id];
  writeJson(DRAFT_FILE, draft);
}

export function saveDraftLayout(raw) {
  const draft = readDraft();
  const layout = normalizeLayout(raw);
  draft.layout = JSON.stringify(layout) === JSON.stringify(readLayout()) ? null : layout;
  writeJson(DRAFT_FILE, draft);
}

const PACK_ART = `
import sys
from PIL import Image, ImageFilter, ImageOps
src, dst, size, alpha = sys.argv[1], sys.argv[2], tuple(map(int, sys.argv[3].split(","))), sys.argv[4] == "1"
im = ImageOps.exif_transpose(Image.open(src)).convert("RGBA")
if not alpha:
    bg = Image.new("RGBA", im.size, (239, 230, 207, 255)); bg.alpha_composite(im); im = bg.convert("RGB")
im = ImageOps.fit(im, size, Image.LANCZOS).filter(ImageFilter.UnsharpMask(radius=0.7, percent=75, threshold=3))
im.save(dst, "WEBP", quality=88, method=6)
`;

/** Ghi ảnh tải lên ra file tạm, chạy Pillow, kiểm tra dung lượng rồi trả về nội dung ảnh đã nén. */
export function packImage(dataUrl, out, args) {
  const b64 = String(dataUrl || '').split(',')[1];
  if (!b64) throw new Error('Thiếu dữ liệu ảnh.');
  fs.mkdirSync(path.dirname(out), { recursive: true });
  const tmp = `${out}.upload`;
  fs.writeFileSync(tmp, Buffer.from(b64, 'base64'));
  try {
    execFileSync('python', args(tmp), { timeout: 15000, stdio: 'pipe' });
  } catch (err) {
    console.error('[pack-image]', String(err.stderr || err.message));
    throw new Error('Không đọc được ảnh này. Hãy dùng PNG, JPG hoặc WebP (Studio cần Python có Pillow).');
  } finally {
    fs.rmSync(tmp, { force: true });
  }
  const bytes = fs.readFileSync(out);
  if (bytes.length > MAX_ART_BYTES) {
    fs.rmSync(out);
    throw new Error('Ảnh vẫn nặng hơn 250 KB sau khi nén. Hãy thử ảnh ít chi tiết hơn.');
  }
  return bytes;
}

export function saveDraftArt(kind, id, dataUrl) {
  assertItem(kind, id);
  const out = path.join(DRAFT_ART_DIR, `${kind}_${id}.webp`);
  const bytes = packImage(dataUrl, out, (src) => ['-c', PACK_ART, src, out, ART_SPEC[kind].size, ART_SPEC[kind].alpha ? '1' : '0']);
  const draft = readDraft();
  draft[kind][id] = { ...draft[kind][id], draftArt: shortHash(bytes) };
  writeJson(DRAFT_FILE, draft);
}

/* ---------- Âm thanh ---------- */

/** Chọn tiếng cho một tình huống. `entry` = null là trả về mặc định. */
export function saveDraftSound(key, entry) {
  if (!isSoundKey(key)) throw new Error('Không có tình huống này.');
  const draft = readDraft();
  const next = entry ? normalizeSound(entry) : null;
  if (next?.source === 'file' && !soundFile(next.file)) throw new Error('File âm thanh này không còn trong kho.');
  const live = readSounds().sounds[key] || null;
  const isDefault = (e) => same(e || defaultSound(key), defaultSound(key));
  if (same(next, live) || (isDefault(next) && isDefault(live))) delete draft.sounds[key];
  else draft.sounds[key] = next;
  writeJson(DRAFT_FILE, draft);
}

/** Nhận dạng theo nội dung file, không tin phần mở rộng. */
function audioExt(b) {
  if (b.length < 64) return null;
  if (b.toString('latin1', 0, 3) === 'ID3' || (b[0] === 0xff && (b[1] & 0xe6) === 0xe2)) return 'mp3';
  if (b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WAVE') return 'wav';
  return b.toString('latin1', 4, 8) === 'ftyp' ? 'm4a' : null;
}

export function saveSoundFile(name, dataUrl) {
  const bytes = Buffer.from(String(dataUrl || '').split(',')[1] || '', 'base64');
  const ext = audioExt(bytes);
  if (!ext) throw new Error('Hãy dùng file MP3, M4A hoặc WAV. Các loại khác không phát được trên mọi điện thoại.');
  if (bytes.length > MAX_AUDIO_BYTES) throw new Error(`File nặng ${Math.ceil(bytes.length / 1024)} KB, tối đa 600 KB. Hãy cắt ngắn hoặc xuất MP3 nhẹ hơn.`);
  const stem = String(name || '').replace(/\.[^.]*$/, '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[đĐ]/g, 'd')
    .toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 40) || 'am_thanh';
  const file = `${stem}_${shortHash(bytes).slice(0, 6)}.${ext}`;
  if (!soundFile(file)) writeAtomic(path.join(DRAFT_AUDIO_DIR, file), bytes);
  return file;
}

/** Đường dẫn trên đĩa của một file âm thanh, dù còn nháp hay đã vào game. */
export function soundFile(name) {
  const file = path.basename(String(name));
  if (!SOUND_FILE_RE.test(file)) return null;
  return [AUDIO_DIR, DRAFT_AUDIO_DIR].map((d) => path.join(d, file)).find((f) => fs.existsSync(f)) || null;
}

/** Chỉ xóa được file không tình huống nào dùng. */
export function deleteSoundFile(name) {
  const file = soundFile(name);
  if (!file) throw new Error('Không có file này.');
  const used = [...Object.values(readSounds().sounds), ...Object.values(readDraft().sounds)].some((e) => e?.file === path.basename(file));
  if (used) throw new Error('File đang được dùng. Hãy đổi tiếng của tình huống đó trước.');
  fs.rmSync(file);
}

/* ---------- Màu và ảnh bàn chơi ---------- */

export function saveDraftColor(family, hex) {
  if (!isFamily(family)) throw new Error('Không có nhóm màu này.');
  if (hex !== null && !/^#[0-9a-f]{6}$/i.test(hex)) throw new Error('Mã màu không hợp lệ.');
  const { base } = COLOR_FAMILIES.find((f) => f.id === family);
  const next = (hex || base).toLowerCase();
  const draft = readDraft();
  if (next === (readTheme().colors[family] || base)) delete draft.colors[family];
  else draft.colors[family] = next;
  writeJson(DRAFT_FILE, draft);
}

const PACK_THEME = `
import sys
from PIL import Image, ImageOps
src, dst, ref = sys.argv[1:4]
old = Image.open(ref); alpha = "A" in old.getbands()
im = ImageOps.exif_transpose(Image.open(src)).convert("RGBA")
if not alpha:
    bg = Image.new("RGBA", im.size, (20, 14, 9, 255)); bg.alpha_composite(im); im = bg.convert("RGB")
im = ImageOps.fit(im, old.size, Image.LANCZOS)
if ref.endswith(".png"): im.save(dst, "PNG", optimize=True)
else: im.save(dst, "WEBP", quality=88, method=6)
`;
/** Ảnh game đang dùng cho một chỗ. Chỗ đang mượn ảnh của sảnh thì là file của sảnh cho tới khi có bản riêng. */
function imageNow(slot) {
  const own = path.join(ART_DIR, slot);
  const { from } = imageSlot(slot);
  return from && !fs.existsSync(own) ? path.join(WEB_DIR, from) : own;
}
const draftImageName = (slot) => slot.replaceAll('/', '__');

/** Ảnh mới được đưa về đúng cỡ, định dạng và nền trong của ảnh đang dùng nên bố cục bàn không lệch. */
export function saveDraftImage(slot, dataUrl) {
  if (!imageSlot(slot)) throw new Error('Không có ảnh này trong bàn chơi.');
  const out = path.join(DRAFT_THEME_DIR, draftImageName(slot));
  const bytes = packImage(dataUrl, out, (src) => ['-c', PACK_THEME, src, out, imageNow(slot)]);
  const draft = readDraft();
  draft.images[slot] = shortHash(bytes);
  writeJson(DRAFT_FILE, draft);
}

/** File nháp của một ảnh, chỉ khi `rev` đúng là bản nháp hiện tại. Nhờ vậy ảnh nháp dùng chung một địa chỉ với ảnh trong game. */
export function draftImageFile(slot, rev) {
  if (!rev || !imageSlot(slot) || readDraft().images[slot] !== rev) return null;
  const file = path.join(DRAFT_THEME_DIR, draftImageName(slot));
  return fs.existsSync(file) ? file : null;
}

function dropDraftImage(draft, slot) {
  delete draft.images[slot];
  fs.rmSync(path.join(DRAFT_THEME_DIR, draftImageName(slot)), { force: true });
}

function backUp(file, name) {
  if (!fs.existsSync(file)) return;
  fs.mkdirSync(BACKUP_DIR, { recursive: true });
  fs.copyFileSync(file, path.join(BACKUP_DIR, `${name}_${Date.now()}${path.extname(file)}`));
}

export function draftArtFile(name) {
  const file = path.join(DRAFT_ART_DIR, path.basename(name));
  return /^(play|captain|role|back)_[a-z0-9_]+\.webp$/.test(path.basename(name)) && fs.existsSync(file) ? file : null;
}

function dropDraftArt(kind, id) {
  fs.rmSync(path.join(DRAFT_ART_DIR, `${kind}_${id}.webp`), { force: true });
}

export function discardDraft({ items = [], layoutKinds = [], sounds = [], colors = [], images = [] }) {
  const draft = readDraft();
  for (const key of sounds) delete draft.sounds[key];
  for (const id of colors) delete draft.colors[id];
  for (const slot of images) if (imageSlot(slot)) dropDraftImage(draft, slot);
  for (const { kind, id } of items) {
    assertItem(kind, id);
    delete draft[kind][id];
    dropDraftArt(kind, id);
  }
  if (draft.layout) {
    const live = readLayout();
    for (const kind of layoutKinds) if (CARD_LAYOUT[kind]) draft.layout[kind] = live[kind];
    if (JSON.stringify(draft.layout) === JSON.stringify(live)) draft.layout = null;
  }
  writeJson(DRAFT_FILE, draft);
}

function approveSounds(draft, keys) {
  const picked = keys.filter((k) => Object.hasOwn(draft.sounds, k));
  if (!picked.length) return 0;
  const { sounds } = readSounds();
  for (const key of picked) {
    const entry = draft.sounds[key];
    if (entry) sounds[key] = entry;
    else delete sounds[key];
    if (entry?.source === 'file' && !fs.existsSync(path.join(AUDIO_DIR, entry.file))) {
      writeAtomic(path.join(AUDIO_DIR, entry.file), fs.readFileSync(path.join(DRAFT_AUDIO_DIR, entry.file)));
      fs.rmSync(path.join(DRAFT_AUDIO_DIR, entry.file));
    }
    delete draft.sounds[key];
  }
  writeJson(SOUNDS_FILE, { version: 1, updatedAt: new Date().toISOString(), sounds });
  return picked.length;
}

function approveTheme(draft, colors, images) {
  const theme = readTheme();
  const families = colors.filter((id) => Object.hasOwn(draft.colors, id));
  const slots = images.filter((slot) => Object.hasOwn(draft.images, slot));
  if (!families.length && !slots.length) return 0;
  for (const id of families) {
    theme.colors[id] = draft.colors[id];
    delete draft.colors[id];
  }
  for (const slot of slots) {
    const dest = path.join(ART_DIR, slot);
    backUp(dest, draftImageName(slot).replace(/\.\w+$/, ''));
    writeAtomic(dest, fs.readFileSync(path.join(DRAFT_THEME_DIR, draftImageName(slot))));
    theme.images[slot] = draft.images[slot];
    dropDraftImage(draft, slot);
  }
  const next = normalizeTheme({ ...theme, updatedAt: new Date().toISOString() });
  writeAtomic(THEME_CSS, `/* Do Studio sinh ra từ games/loan-bien/design/theme.json. Không sửa tay. */\n${themeToCss(next, colorTokens())}`);
  writeJson(THEME_FILE, next);
  return families.length + slots.length;
}

/** Duyệt: chuyển các mục từ nháp sang bản chính thức. Trả về số `revision` mới. */
export function approve({ items = [], layoutKinds = [], sounds = [], colors = [], images = [] }) {
  const draft = readDraft();
  const content = readContent();
  let changed = approveSounds(draft, sounds) + approveTheme(draft, colors, images);

  for (const { kind, id } of items) {
    assertItem(kind, id);
    const entry = draft[kind][id];
    if (!entry) continue;
    const { draftArt, ...text } = entry;
    const live = { ...content[kind][id], ...text };
    if (draftArt) {
      const rel = ART_SPEC[kind].file(id);
      const dest = path.join(ART_DIR, rel);
      backUp(dest, `${kind}_${id}`);
      writeAtomic(dest, fs.readFileSync(path.join(DRAFT_ART_DIR, `${kind}_${id}.webp`)));
      dropDraftArt(kind, id);
      live.art = rel;
      live.artRev = draftArt;
      delete live.borrowed;
    }
    content[kind][id] = live;
    delete draft[kind][id];
    changed += 1;
  }

  const layout = readLayout();
  const kinds = draft.layout ? layoutKinds.filter((k) => CARD_LAYOUT[k] && JSON.stringify(draft.layout[k]) !== JSON.stringify(layout[k])) : [];
  if (kinds.length) {
    for (const kind of kinds) layout[kind] = draft.layout[kind];
    writeAtomic(TOKENS_CSS, `/* Do Card Studio sinh ra từ games/loan-bien/card/design/card-layout.json. Không sửa tay. */\n${layoutToCss(layout)}`);
    writeJson(LAYOUT_FILE, { version: CARD_LAYOUT_VERSION, updatedAt: new Date().toISOString(), layout });
    if (JSON.stringify(draft.layout) === JSON.stringify(layout)) draft.layout = null;
    changed += kinds.length;
  }
  if (!changed) throw new Error('Không có thay đổi nào để duyệt.');

  content.revision += 1;
  content.updatedAt = new Date().toISOString();
  writeJson(CONTENT_FILE, content);
  writeJson(DRAFT_FILE, draft);
  return content.revision;
}
