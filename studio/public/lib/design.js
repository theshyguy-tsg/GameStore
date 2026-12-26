/**
 * Trạng thái thiết kế Loạn Biển: bản đang chạy trong game, bản nháp, danh sách chờ duyệt.
 * Mọi khu trong Studio đọc và sửa qua đây nên số chờ duyệt và nút Duyệt luôn khớp nhau.
 */
import { CARD_LAYOUT, normalizeLayout } from '../game/games/loan-bien/card/card-layout.js';
import { cardGroup } from '../game/games/loan-bien/card/card-template.js';
import { CONTENT_FIELDS, CONTENT_KINDS, applyContentText, roleCards, setCardContent } from '../game/games/loan-bien/card/card-content.js';
import { SOUND_EVENTS, SOUND_PRESETS, defaultSound, setSoundUrl, setSounds } from '../game/games/loan-bien/audio/sounds.js';
import { COLOR_FAMILIES, IMAGE_GROUPS, imageSlot, normalizeTheme, setTheme, themeToCss } from '../game/games/loan-bien/theme/theme-tokens.js';
import { Assets } from '../game/assets-registry.js';
import { BASE, api, clone, same, toast } from './core.js';

export { CARD_LAYOUT, COLOR_FAMILIES, CONTENT_FIELDS, IMAGE_GROUPS, SOUND_EVENTS, SOUND_PRESETS, cardGroup };
export const GROUP_LABEL = { lenh: 'Lệnh', phao: 'Pháo', trangbi: 'Trang bị', muu: 'Mưu' };
export const KIND_LABEL = { play: 'Lá bài', captain: 'Lá nhân vật', role: 'Lá vai trò', back: 'Mặt lưng' };
/** Đường dẫn trong Studio của từng loại lá. */
export const KIND_ROUTE = { play: 'la-bai', captain: 'la-nhan-vat', role: 'vai-tro', back: 'mat-lung' };

export const db = {
  live: null, // đúng những gì server Studio trả về
  layout: null, // bố cục đang chỉnh, gồm cả phần chưa kịp lưu
  items: { play: [], captain: [], role: [], back: [{ id: 'deck_back', name: 'Mặt lưng' }] },
  expansions: [],
  reviews: {},
  gamePort: 8080,
  gameRevision: null, // null khi chưa nối được với game
};
let base; // danh sách lá gốc, chưa áp chữ đã duyệt

const listeners = new Set();
/** Gọi `fn(type)` mỗi khi dữ liệu đổi. Trả về hàm hủy. */
export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
const emit = (type) => { for (const fn of [...listeners]) fn(type); };

/* ---------- Lá bài ---------- */
export const itemOf = (kind, id) => db.items[kind].find((x) => x.id === id);
export const itemName = (it) => it.nameVi || it.name;
export const draftOf = (kind, id) => db.live.drafts[kind][id];
export const layoutChanged = (kind) => Boolean(CARD_LAYOUT[kind]) && !same(db.layout[kind], db.live.layout[kind]);
/** Lá đang mượn tranh của lá khác vì chưa có tranh riêng. */
export const isBorrowed = (kind, id) => Boolean(db.live.content[kind][id]?.borrowed) && !itemOf(kind, id)?.art && !draftOf(kind, id)?.draftArt;
export const thumb = (kind, id) => ({
  play: () => Assets.lb.cardArt(id),
  captain: () => Assets.lb.character(id),
  role: () => Assets.lb.rolePortrait(id),
  back: () => Assets.lb.cardArt('deck_back'),
}[kind]());

const REVIEW_PREFIX = { play: 'card', back: 'card', captain: 'captain', role: 'role' };
const reviewFile = (kind, id) => `${REVIEW_PREFIX[kind]}_${id}.webp`;
export const reviewOf = (kind, id) => db.reviews[reviewFile(kind, id)];
export const isRejected = (kind, id) => reviewOf(kind, id)?.status === 'rejected';
export async function setReview(kind, id, status, note = '') {
  db.reviews = (await api('/api/design/review', { filename: reviewFile(kind, id), status, note })).reviews;
  emit('design');
}

/** Nội dung lá có ghép bản nháp, dùng để xem trước. */
export function previewContent() {
  const merged = clone(db.live.content);
  for (const kind of CONTENT_KINDS) {
    for (const [id, { draftArt, ...text }] of Object.entries(db.live.drafts[kind])) {
      Object.assign((merged[kind][id] ??= {}), text); // lá mới thêm chưa có bản duyệt nào
      if (draftArt) merged[kind][id].previewUrl = `${BASE}/draft-art/${kind}_${id}.webp?r=${draftArt}`;
    }
  }
  return merged;
}

/** Áp một bản nội dung lên danh sách lá trong Studio. */
export function useContent(content = previewContent()) {
  const catalog = applyContentText(clone(base), content);
  db.items.play = catalog.cards;
  db.items.captain = catalog.characters;
  setCardContent(content);
  db.items.role = roleCards();
}

/** Chữ đang chạy trong game của một lá. */
export function liveText(kind, id, field) {
  const live = applyContentText(clone(base), db.live.content);
  return { play: live.cards, captain: live.characters, role: [{ id, ...db.live.content.role[id] }] }[kind].find((x) => x.id === id)[field];
}

export function setTextDraft(kind, id, field, text) {
  const draft = { ...draftOf(kind, id) };
  if (text === liveText(kind, id, field)) delete draft[field];
  else draft[field] = text;
  const put = (live) => {
    if (Object.keys(draft).length) live.drafts[kind][id] = draft;
    else delete live.drafts[kind][id];
  };
  put(db.live);
  useContent();
  const fields = Object.fromEntries(CONTENT_FIELDS[kind].map((f) => [f.key, itemOf(kind, id)[f.key]]));
  queueSave(`text:${kind}:${id}`, 'draft', { kind, id, fields }, put);
  emit('design');
}

export function setLayout(layout) {
  db.layout = normalizeLayout(layout);
  if (!same(db.layout, db.live.draftLayout)) queueSave('layout', 'draft-layout', { layout: db.layout });
  emit('layout');
}

export async function replaceArt(kind, id, dataUrl) {
  await change('art', { kind, id, dataUrl });
}

/* ---------- Âm thanh ---------- */
const hasSoundDraft = (key) => Object.hasOwn(db.live.draftSounds, key);
/** Tiếng của một tình huống theo bản nháp. `entry` = null nghĩa là lá này dùng tiếng chung. */
export function soundState(key) {
  const own = hasSoundDraft(key) ? db.live.draftSounds[key] : db.live.sounds.sounds[key];
  return { entry: own || defaultSound(key), isDraft: hasSoundDraft(key) };
}
export function setSoundDraft(key, entry) {
  db.live.draftSounds[key] = entry;
  queueSave(`sound:${key}`, 'sound', { key, entry }, (live) => { live.draftSounds[key] = entry; });
  applyPreview();
  emit('design');
}
export async function uploadSound(name, dataUrl) {
  await flush();
  const res = await api('/api/design/sound-file', { name, dataUrl });
  takeDesign(res);
  return res.file;
}
export const deleteSound = (file) => change('delete-sound-file', { file });

/* ---------- Màu và ảnh bàn chơi ---------- */
export const colorOf = (family) => db.live.draftTheme.colors[family] || db.live.theme.colors[family] || COLOR_FAMILIES.find((f) => f.id === family).base;
export const isColorDraft = (family) => Object.hasOwn(db.live.draftTheme.colors, family);
export function setColorDraft(family, hex) {
  db.live.draftTheme.colors[family] = hex;
  queueSave(`color:${family}`, 'color', { family, hex }, (live) => { live.draftTheme.colors[family] = hex; });
  applyPreview();
  emit('design');
}
/** Màu và ảnh đang xem: bản trong game, hoặc bản trong game có ghép nháp. */
export function shownTheme(live = false) {
  const { theme, draftTheme } = db.live;
  return live ? theme : normalizeTheme({ colors: { ...theme.colors, ...draftTheme.colors }, images: { ...theme.images, ...draftTheme.images } });
}
export const isImageDraft = (slot) => Object.hasOwn(db.live.draftTheme.images, slot);
export function imageUrl(slot, { live = false } = {}) {
  const rev = shownTheme(live).images[slot];
  if (!rev && imageSlot(slot).from) return imageSlot(slot).from; // chưa có bản riêng, đang mượn của sảnh
  return `${rev ? BASE : ''}/assets/games/loan-bien/${slot}${rev ? `?r=${rev}` : ''}`;
}
export const replaceImage = (slot, dataUrl) => change('image', { slot, dataUrl });
/** CSS màu và ảnh cho khung xem trước. `live` = đúng bản đang chạy trong game. */
export const themeCss = ({ live = false } = {}) => themeToCss(shownTheme(live), db.live.colorTokens, (slot) => imageUrl(slot, { live }));

/* ---------- Danh sách chờ duyệt ---------- */
export function soundLabel(key) {
  const [kind, id] = key.split(':');
  return id ? `Tiếng của ${itemName(itemOf(kind, id))}` : `Tiếng: ${SOUND_EVENTS.find((e) => e.id === key).labelVi}`;
}

/** Mọi thay đổi chưa vào game. `area` khớp với mục trên thanh điều hướng. */
export function pendingChanges() {
  const { drafts, draftSounds, draftTheme } = db.live;
  const out = [];
  for (const kind of CONTENT_KINDS) {
    for (const [id, draft] of Object.entries(drafts[kind])) {
      const { draftArt, ...text } = draft;
      const what = [Object.keys(text).length && 'chữ', draftArt && 'tranh'].filter(Boolean).join(' và ');
      out.push({ type: 'items', value: { kind, id }, area: KIND_ROUTE[kind], label: itemName(itemOf(kind, id)), what: `Đổi ${what}`, thumb: thumb(kind, id), route: `${KIND_ROUTE[kind]}/${id}`, rejected: isRejected(kind, id) });
    }
    if (layoutChanged(kind)) out.push({ type: 'layoutKinds', value: kind, area: KIND_ROUTE[kind], label: `Bố cục ${KIND_LABEL[kind].toLocaleLowerCase('vi')}`, what: 'Áp dụng cho cả bộ', route: KIND_ROUTE[kind] });
  }
  for (const [id, hex] of Object.entries(draftTheme.colors)) out.push({ type: 'colors', value: id, area: 'ban-choi', label: `Màu ${COLOR_FAMILIES.find((f) => f.id === id).labelVi.toLocaleLowerCase('vi')}`, what: hex, swatch: hex, route: 'ban-choi' });
  for (const slot of Object.keys(draftTheme.images)) out.push({ type: 'images', value: slot, area: 'ban-choi', label: imageSlot(slot).labelVi, what: 'Đổi ảnh', thumb: imageUrl(slot), route: 'ban-choi' });
  for (const [key, entry] of Object.entries(draftSounds)) out.push({ type: 'sounds', value: key, area: 'am-thanh', label: soundLabel(key), what: soundSummary(entry || defaultSound(key)), route: `am-thanh/${encodeURIComponent(key)}`, sound: key });
  return out;
}

export function soundSummary(entry) {
  if (!entry) return 'Dùng tiếng chung';
  if (entry.source === 'off') return 'Im lặng';
  return entry.source === 'file' ? entry.file : SOUND_PRESETS[entry.preset].labelVi;
}

/** Gom các thay đổi thành đúng dạng mà API duyệt và bỏ nháp nhận. */
const selection = (changes) => {
  const out = {};
  for (const c of changes) (out[c.type] ||= []).push(c.value);
  return out;
};

/* ---------- Lưu nháp ----------
 * Tự lưu sau khi ngừng tay nửa giây. Các lần ghi chạy lần lượt để không đè nhau. */
const waiting = new Map();
let saveChain = Promise.resolve();
let saveTimer;
let saveFailed = false;
export const saveState = () => (saveFailed ? 'failed' : waiting.size ? 'saving' : 'saved');

function queueSave(key, action, body, reapply) {
  waiting.set(key, { action, body, reapply });
  saveFailed = false;
  emit('save');
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => flush().catch(() => {}), 500);
}

/** Nhận bản mới từ server, giữ lại phần vừa sửa thêm mà chưa kịp gửi. */
function takeDesign(res) {
  const layoutWaiting = waiting.has('layout');
  db.live = res;
  for (const job of waiting.values()) job.reapply?.(res);
  if (!layoutWaiting) db.layout = clone(res.draftLayout);
  useContent();
  applyPreview();
}

export function flush() {
  clearTimeout(saveTimer);
  const run = saveChain.then(async () => {
    while (waiting.size) {
      const [key, job] = waiting.entries().next().value;
      waiting.delete(key);
      try {
        takeDesign(await api(`/api/design/${job.action}`, job.body));
      } catch (e) {
        if (!waiting.has(key)) waiting.set(key, job);
        saveFailed = true;
        emit('save');
        toast(`Chưa lưu được nháp: ${e.message}`, true);
        throw e;
      }
    }
    saveFailed = false;
    emit('save');
  });
  saveChain = run.catch(() => {});
  return run;
}

async function change(action, body) {
  await flush();
  const res = await api(`/api/design/${action}`, body);
  takeDesign(res);
  emit('design');
  return res;
}

/** Áp bản nháp lên module âm thanh và ảnh của trang Studio. */
function applyPreview() {
  const { sounds, draftSounds, theme } = db.live;
  const merged = { ...sounds.sounds };
  for (const [key, entry] of Object.entries(draftSounds)) {
    if (entry) merged[key] = entry;
    else delete merged[key];
  }
  setSounds({ sounds: merged });
  setTheme(theme);
}

export const discard = (changes) => change('discard', selection(changes)).then(() => emit('discarded'))
  .catch((e) => toast(`Chưa bỏ được nháp: ${e.message}`, true));

let awaitingGame = 0;
export async function approve(changes) {
  try {
    await change('approve', selection(changes));
    emit('approved');
    for (const c of changes) if (c.type === 'items' && isRejected(c.value.kind, c.value.id)) await setReview(c.value.kind, c.value.id, 'reset');
    if (db.gameRevision === null) {
      toast('Đã duyệt. Game chưa chạy, lần mở tới sẽ dùng bản này.');
    } else if (db.gameRevision < db.live.content.revision) {
      toast('Đã duyệt, đang gửi sang game');
      clearTimeout(awaitingGame);
      awaitingGame = setTimeout(() => toast('Đã duyệt nhưng game chưa báo nhận. Hãy khởi động lại server game.', true), 4000);
    }
  } catch (e) {
    toast(`Chưa duyệt được: ${e.message}`, true);
  }
}

/* ---------- Kết nối tới game (chỉ nghe) ---------- */
function connectGame() {
  // Từ xa: Studio nằm chung tên miền với game nên nối thẳng về đó, và trang https thì bắt buộc wss. Trên máy này: game ở cổng riêng.
  const host = BASE ? window.location.host : `${window.location.hostname}:${db.gamePort}`;
  let ws;
  try { ws = new WebSocket(`${window.location.protocol === 'https:' ? 'wss' : 'ws'}://${host}/ws?watch=design`); } catch { setTimeout(connectGame, 10_000); return; } // chỉ là tin báo, hỏng thì Studio vẫn phải mở được
  ws.onmessage = (e) => {
    const msg = JSON.parse(e.data);
    if (msg.type !== 'design_updated') return;
    const isNews = db.gameRevision !== null && msg.revision > db.gameRevision;
    db.gameRevision = msg.revision;
    emit('link');
    if (!isNews) return;
    clearTimeout(awaitingGame);
    toast(msg.connections ? `Game đã nhận. ${msg.connections} máy đang mở được cập nhật.` : 'Game đã nhận bản mới.');
  };
  ws.onclose = () => {
    if (db.gameRevision !== null) { db.gameRevision = null; emit('link'); }
    setTimeout(connectGame, 3000);
  };
}

export async function loadDesign() {
  const { cards, characters, expansions, reviews, gamePort, ...live } = await api('/api/design');
  base = { cards, characters };
  Object.assign(db, { expansions, reviews, gamePort });
  setSoundUrl((file) => `${BASE}/studio-audio/${file}`);
  takeDesign(live);
  connectGame();
}

window.addEventListener('beforeunload', (e) => {
  if (!waiting.size) return;
  flush().catch(() => {});
  e.preventDefault();
});
