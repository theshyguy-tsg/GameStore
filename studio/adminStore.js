/**
 * Phần quản trị của Studio: cửa hàng, tin hòm thư và tình hình đang chơi.
 *
 * Cửa hàng và tin là file trong shared/data. Studio ghi file, game thấy file đổi thì đẩy cho mọi người chơi
 * qua WebSocket, nên cổng công khai 8080 không cần có đường ghi nào.
 * Người chơi, bàn và trận thì Studio chỉ ĐỌC file SQLite của game (mở ở chế độ chỉ đọc).
 */
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';
import { FX_KINDS, FX_MOVES, itemErrors, normalizeItem } from '../server/src/shop/catalogSchema.js';
import { cleanDoc, docOf } from '../server/src/content/hubSchema.js';
import { SKIN_SLOTS } from '../web-preview/games/loan-bien/skin-slots.js';
import { packImage, writeAtomic } from './designStore.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SHOP_DIR = path.join(ROOT, 'shared/data/shop');
const HUB_DIR = path.join(ROOT, 'shared/data/hub');
const INBOX_FILE = path.join(HUB_DIR, 'inbox.json');
const CHARACTERS_FILE = path.join(ROOT, 'shared/data/characters.json');
const ASSETS = path.join(ROOT, 'web-preview/assets');
const DB_FILE = process.env.TUBAN_DB || path.join(ROOT, 'server/data/tuban.sqlite');
/** Bảng ô nhập riêng của từng game. Game chưa có bảng thì chỉ sửa tên, giá, trạng thái và ảnh đại diện. */
const HALL_SLOTS = {
  avatar_frame: { images: [{ asset: 'frame', labelVi: 'Khung vuông, giữa khoét trong suốt', size: [256, 256], alpha: true }] },
  nameplate: { previewImage: '/assets/platform/hub/shelf/plate.webp', colors: [{ css: '--np', labelVi: 'Màu biển tên', value: '#8ea8c6' }], images: [{ css: '--np-img', labelVi: 'Họa tiết nền, không bắt buộc', size: [720, 128], optional: true }] },
  mini_profile: { colors: [{ css: '--mini-accent', labelVi: 'Màu nút', value: '#f3c86b' }, { css: '--mini-ink', labelVi: 'Màu tên', value: '#fff1cf' }], images: [{ css: '--img-mini-profile', labelVi: 'Tranh nền', size: [720, 456] }, { css: '--img-mini-frame', labelVi: 'Khung thẻ, giữa khoét trong suốt, không bắt buộc', size: [512, 512], alpha: true, optional: true }] },
  profile_effect: { images: [{ css: '--img-pop', preview: true, labelVi: 'Nhân vật nền trong suốt', size: [560, 560] }] },
  profile_cover: { images: [{ css: '--img-cover', labelVi: 'Ảnh bìa, chủ thể nằm bên phải', size: [1600, 500] }] },
  hall_scene: { fx: { kinds: FX_KINDS.hall_scene, moves: FX_MOVES, first: 'sprite' }, images: [{ preview: true, labelVi: 'Ảnh trên kệ', size: [420, 300] }, { fx: 'sprite', labelVi: 'Hình của một hạt, nền trong suốt', size: [160, 160], alpha: true, only: 'sprite' }] },
  voice_wave: { fx: { kinds: FX_KINDS.voice_wave, first: 'ribbon' }, previewImage: '/assets/platform/hub/shelf/wave_aurora.webp', colors: [{ css: '--vw-1', labelVi: 'Màu thứ nhất', value: '#5ff0c0' }, { css: '--vw-2', labelVi: 'Màu thứ hai', value: '#8f7bff' }] },
};
const SLOT_SPECS = { 'loan-bien': SKIN_SLOTS, 'tu-ban': HALL_SLOTS };

const readJson = (file) => JSON.parse(fs.readFileSync(file, 'utf8'));
const writeJson = (file, data) => writeAtomic(file, `${JSON.stringify(data, null, 2)}\n`);
const text = (v, max) => String(v ?? '').replace(/[<>]/g, '').replace(/\s+/g, ' ').trim().normalize('NFC').slice(0, max);

/* ---------- Cửa hàng ---------- */
function catalogFile(slug) {
  if (!/^[a-z0-9-]{2,40}$/.test(slug || '')) throw new Error('Mã game không hợp lệ.');
  return path.join(SHOP_DIR, `catalog.${slug}.json`);
}
const captains = () => readJson(CHARACTERS_FILE).map((c) => ({ id: c.id, name: c.name }));

function readCatalog(slug) {
  const file = catalogFile(slug);
  if (!fs.existsSync(file)) return { gameId: slug, gameNameVi: slug, version: 1, items: [] };
  const data = readJson(file);
  return { ...data, items: data.items.map((x) => normalizeItem(x, slug)) };
}

/** Số người đang giữ từng món, để không xóa đồ người ta đã mua. */
function ownersOf() {
  const out = {};
  withDb((db) => {
    for (const { data } of db.prepare('SELECT data FROM shop_users').all()) for (const id of JSON.parse(data).inventory || []) out[id] = (out[id] || 0) + 1;
  });
  return out;
}

export function getShop(slug) {
  const catalog = readCatalog(slug);
  const { slots, rarities, categories } = readJson(path.join(SHOP_DIR, 'currencies.json'));
  return { catalog, slots, rarities, categories: categories.filter((c) => (slug === 'tu-ban' ? c.only === slug : !c.only)), specs: SLOT_SPECS[slug] || {}, captains: slug === 'loan-bien' ? captains() : [], owners: ownersOf() };
}

const saveCatalog = (slug, catalog) => {
  const items = catalog.items.map(({ gameId, ...x }) => x);
  writeJson(catalogFile(slug), { ...catalog, version: (Number(catalog.version) || 0) + 1, items });
};

export function saveItem(slug, raw) {
  const catalog = readCatalog(slug);
  const at = catalog.items.findIndex((x) => x.id === raw?.id);
  const old = catalog.items[at];
  const item = normalizeItem({
    id: String(raw?.id || ''),
    slot: old?.slot || String(raw?.slot || ''),
    nameVi: text(raw?.nameVi, 60),
    descriptionVi: text(raw?.descriptionVi, 200),
    rarity: String(raw?.rarity || ''),
    status: old?.isDefault ? 'live' : String(raw?.status || ''),
    isDefault: Boolean(old?.isDefault),
    price: raw?.price,
    previewImage: String(raw?.previewImage || ''),
    ...(raw?.characterId ? { characterId: String(raw.characterId) } : {}),
    cssVars: raw?.cssVars,
    assetOverrides: raw?.assetOverrides,
    free: raw?.free === true,
    fx: raw?.fx,
  }, slug);
  const { slots, rarities } = readJson(path.join(SHOP_DIR, 'currencies.json'));
  const errors = itemErrors(item, { slots, rarities, characterIds: slug === 'loan-bien' ? new Set(captains().map((c) => c.id)) : null });
  if (item.status !== 'draft' && !item.isDefault) {
    for (const img of SLOT_SPECS[slug]?.[item.slot]?.images || []) {
      if (img.optional || img.preview || img.fx) continue; // ảnh trên kệ và hình hạt đã kiểm ở itemErrors
      const has = img.css ? item.cssVars[img.css] : item.assetOverrides[img.asset.replace('{captain}', item.characterId)];
      if (!has) errors.push(`Thiếu ảnh: ${img.labelVi}.`);
    }
  }
  if (errors.length) throw new Error(errors[0]);
  if (old && item.status === 'draft' && old.status !== 'draft' && ownersOf()[item.id]) throw new Error('Đã có người mua món này, không đưa về nháp được. Hãy chọn "Sắp bán" để ngừng bán.');
  // Trùng mã với game khác thì máy chủ sẽ từ chối cả danh mục, nên chặn ngay ở đây
  for (const f of fs.readdirSync(SHOP_DIR)) {
    if (f.startsWith('catalog.') && f !== `catalog.${slug}.json` && readJson(path.join(SHOP_DIR, f)).items.some((x) => x.id === item.id)) throw new Error('Mã này đã dùng ở game khác.');
  }
  if (old) catalog.items[at] = item;
  else catalog.items.push(item);
  saveCatalog(slug, catalog);
  return { saved: item.id };
}

export function deleteItem(slug, id) {
  const catalog = readCatalog(slug);
  const item = catalog.items.find((x) => x.id === id);
  if (!item) throw new Error('Không có món này.');
  if (item.isDefault) throw new Error('Không xóa được món mặc định.');
  if (ownersOf()[id]) throw new Error('Đã có người mua món này. Hãy chọn "Sắp bán" để ngừng bán.');
  catalog.items = catalog.items.filter((x) => x.id !== id);
  saveCatalog(slug, catalog);
}

const PACK_SKIN = `
import sys
from PIL import Image, ImageOps
src, dst, size, alpha = sys.argv[1], sys.argv[2], tuple(map(int, sys.argv[3].split(","))), sys.argv[4] == "1"
im = ImageOps.fit(ImageOps.exif_transpose(Image.open(src)).convert("RGBA"), size, Image.LANCZOS)
(im if alpha else im.convert("RGB")).save(dst, "WEBP", quality=88, method=6)
`;

/** Nén ảnh tải lên đúng cỡ của ô rồi trả về đường dẫn. Tên file mới mỗi lần, nên trình duyệt không giữ ảnh cũ. */
export function saveSkinImage(slug, { slot, index = 0, dataUrl }) {
  catalogFile(slug);
  const spec = SLOT_SPECS[slug]?.[slot]?.images?.[index] || { size: [480, 480], alpha: true };
  const name = `${String(slot).replace(/[^a-z_]/g, '')}_${Date.now().toString(36)}.webp`;
  const rel = slug === 'tu-ban' ? `platform/hub/${slot === 'mini_profile' ? 'mini' : 'cosmetics'}/${name}` : `games/${slug}/skins/${name}`;
  const out = path.join(ASSETS, rel);
  packImage(dataUrl, out, (src) => ['-c', PACK_SKIN, src, out, spec.size.join(','), spec.alpha ? '1' : '0']);
  return { url: `/assets/${rel}` };
}

/* ---------- Tin trong hòm thư ---------- */
export const getNews = () => ({ items: readJson(INBOX_FILE).items || [] });

export function saveNews(items) {
  if (!Array.isArray(items) || items.length > 50) throw new Error('Danh sách tin không hợp lệ.');
  const seen = new Set();
  const clean = items.map((x) => {
    const item = { id: text(x.id, 60), pinned: Boolean(x.pinned), icon: /^[a-z_]{2,20}$/.test(x.icon || '') ? x.icon : 'calendar', title: text(x.title, 80), preview: text(x.preview, 300), date: String(x.date || '') };
    if (!/^[a-z0-9_]{3,60}$/.test(item.id) || seen.has(item.id)) throw new Error('Mã tin bị trùng hoặc không hợp lệ.');
    if (!item.title || !item.preview) throw new Error('Tin cần có tiêu đề và nội dung.');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(item.date)) throw new Error('Ngày của tin không hợp lệ.');
    seen.add(item.id);
    return item;
  });
  writeJson(INBOX_FILE, { ...readJson(INBOX_FILE), items: clean });
  return getNews();
}

/* ---------- Nội dung sảnh: nhiệm vụ, bậc hạng, bộ khung giao diện, hướng dẫn ---------- */
const stampOf = (file) => fs.statSync(file, { throwIfNoEntry: false })?.mtimeMs ?? 0;

export function getDoc(name) {
  const doc = docOf(name);
  const file = path.join(HUB_DIR, doc.file);
  const have = fs.existsSync(file);
  if (!have && !doc.local) throw new Error('Game này chưa có nội dung ở mục này.');
  const { labelVi, noteVi, fields } = doc;
  return { doc: { name, labelVi, noteVi, fields }, data: have && !doc.local ? readJson(file) : cleanDoc(name, have ? readJson(file) : {}), stamp: stampOf(file) };
}

/** `stamp` là bản người dùng đang sửa; có ai lưu trước đó thì dừng, không đè lên. */
export function saveDoc(name, { data, stamp }) {
  const file = path.join(HUB_DIR, docOf(name).file);
  if (stampOf(file) !== stamp) throw new Error('Nội dung này vừa được sửa ở nơi khác. Hãy tải lại trang rồi sửa tiếp.');
  writeJson(file, cleanDoc(name, data));
  return getDoc(name);
}

/* ---------- Kiểm tra nhiệm vụ phía máy chủ (chỉ đọc) ---------- */
const vnDay = (at) => new Date(new Date(at).getTime() + 7 * 3600_000).toISOString().slice(0, 10);

/** Đối chiếu ba nơi phải luôn khớp: lượt nhận thưởng, sổ xu và số dư trong tài khoản. */
export function checkMissions() {
  const missions = cleanDoc('missions', readJson(path.join(HUB_DIR, 'missions.json')));
  const result = withDb((db) => {
    const rows = (table) => db.prepare(`SELECT data FROM ${table} ORDER BY seq`).all().map((r) => JSON.parse(r.data));
    const [users, profiles, daily, quests, achievements, ledger, matches] = ['users', 'profiles', 'daily_claims', 'quest_claims', 'user_achievements', 'wallet_ledger', 'matches'].map(rows);
    const nameOf = new Map(profiles.map((p) => [p.userId, p.displayName]));
    const who = (id) => nameOf.get(id) || 'Tài khoản đã xóa';
    const paid = new Map(); // "người|mã" -> các dòng sổ xu
    for (const l of ledger) if (l.refId) paid.set(`${l.userId}|${l.refId}`, [...(paid.get(`${l.userId}|${l.refId}`) || []), l]);

    /** Mỗi lượt nhận phải có đúng một dòng trong sổ, đúng số xu. */
    const compare = (claims, ref, label) => claims.flatMap((c) => {
      const lines = paid.get(`${c.userId}|${ref(c)}`) || [];
      if (lines.length !== 1) return [`${who(c.userId)}, ${label(c)}: ${lines.length ? `trả ${lines.length} lần` : 'chưa thấy trả xu'}`];
      return c.rewardCoins != null && lines[0].delta !== c.rewardCoins ? [`${who(c.userId)}, ${label(c)}: ghi ${c.rewardCoins} xu nhưng trả ${lines[0].delta}`] : [];
    });
    const last = new Map();
    for (const l of ledger) last.set(l.userId, l);
    const titles = new Map([...missions.quests, ...missions.achievements].map((x) => [x.id, x.title]));
    const known = new Set(titles.keys());
    const title = (id) => titles.get(id) || id;
    const today = vnDay(Date.now());

    const checks = [
      { label: 'Điểm danh khớp sổ xu', total: daily.length, errors: compare(daily, (c) => c.dateKey, (c) => `điểm danh ${c.dateKey}`) },
      { label: 'Nhiệm vụ ngày khớp sổ xu', total: quests.length, errors: compare(quests, (c) => `${c.dateKey}:${c.questId}`, (c) => `${title(c.questId)} ngày ${c.dateKey}`) },
      { label: 'Thành tựu khớp sổ xu', total: achievements.length, errors: compare(achievements, (c) => c.achievementId, (c) => title(c.achievementId)) },
      { label: 'Số dư ví khớp dòng cuối trong sổ', total: last.size, errors: users.flatMap((u) => (last.has(u.id) && last.get(u.id).balanceAfter !== (u.coins || 0) ? [`${who(u.id)}: ví có ${u.coins || 0} xu, sổ ghi ${last.get(u.id).balanceAfter}`] : [])) },
      { label: 'Không ai có số dư âm', total: users.length, errors: users.filter((u) => (u.coins || 0) < 0).map((u) => `${who(u.id)}: ${u.coins} xu`) },
      { label: 'Nhiệm vụ đã nhận vẫn còn trong danh sách', total: quests.length, soft: true, errors: [...new Set(quests.map((c) => c.questId).filter((id) => !known.has(id)))].map((id) => `${id} đã bị xóa khỏi danh sách`) },
    ];
    const playedToday = matches.filter((m) => vnDay(m.endedAt) === today);
    const people = (list, pick = (x) => x.userId) => new Set(list.map(pick).filter(Boolean)).size;
    const days = Array.from({ length: 7 }, (_, i) => vnDay(Date.now() - (6 - i) * 86_400_000));
    const sum = (list) => list.reduce((n, x) => n + (x.rewardCoins || 0), 0);
    return {
      today: { day: today, checkins: daily.filter((c) => c.dateKey === today).length, players: people(playedToday.flatMap((m) => m.players.filter((p) => !p.isBot))), coins: sum(daily.filter((c) => c.dateKey === today)) + sum(quests.filter((c) => c.dateKey === today)) },
      checks,
      quests: missions.quests.map((q) => ({ title: q.title, rewardCoins: q.rewardCoins, today: quests.filter((c) => c.questId === q.id && c.dateKey === today).length, all: quests.filter((c) => c.questId === q.id).length })),
      achievements: missions.achievements.map((a) => ({ title: a.title, rewardCoins: a.rewardCoins, unlocked: achievements.filter((x) => x.achievementId === a.id).length })),
      accounts: users.length,
      week: days.map((day) => ({ day, checkins: daily.filter((c) => c.dateKey === day).length, quests: quests.filter((c) => c.dateKey === day).length, coins: sum(daily.filter((c) => c.dateKey === day)) + sum(quests.filter((c) => c.dateKey === day)) })),
      recent: [...daily.map((c) => ({ who: who(c.userId), what: 'Điểm danh', coins: c.rewardCoins, at: c.claimedAt })), ...quests.map((c) => ({ who: who(c.userId), what: title(c.questId), coins: c.rewardCoins, at: c.claimedAt })), ...achievements.map((c) => ({ who: who(c.userId), what: `Thành tựu ${title(c.achievementId)}`, coins: paid.get(`${c.userId}|${c.achievementId}`)?.[0]?.delta ?? 0, at: c.unlockedAt }))]
        .sort((a, b) => String(b.at).localeCompare(String(a.at))).slice(0, 15),
    };
  });
  return result ? { report: result } : { empty: true };
}

/* ---------- Tình hình đang chơi (chỉ đọc) ---------- */
let conn = null;
export function withDb(fn) {
  if (!conn) {
    if (!fs.existsSync(DB_FILE)) return null;
    conn = new DatabaseSync(DB_FILE, { readOnly: true });
    conn.exec('PRAGMA busy_timeout = 2000');
  }
  try {
    return fn(conn);
  } catch (err) {
    try { conn.close(); } catch { /* đã đóng */ }
    conn = null;
    throw err;
  }
}

/** Đổi mỗi khi game ghi thêm dữ liệu. */
export const dataVersion = () => withDb((db) => db.prepare('PRAGMA data_version').get().data_version);

/** Không trả email, mã đăng nhập hay bài trên tay: trang này chỉ để theo dõi. */
export function getLive() {
  return withDb((db) => {
    const rows = (sql, ...args) => db.prepare(sql).all(...args).map((r) => JSON.parse(r.data));
    const count = (sql, ...args) => db.prepare(sql).get(...args).n;
    const names = new Map(rows('SELECT data FROM profiles').map((p) => [p.userId, p.displayName]));
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const itemNames = new Map(fs.readdirSync(SHOP_DIR).filter((f) => f.startsWith('catalog.')).flatMap((f) => readJson(path.join(SHOP_DIR, f)).items).map((x) => [x.id, x.nameVi]));
    return {
      totals: {
        accounts: count('SELECT COUNT(*) n FROM users'),
        friends: count("SELECT COUNT(*) n FROM friendships WHERE status = 'accepted'"),
        matches: count('SELECT COUNT(*) n FROM matches'),
        matchesToday: count('SELECT COUNT(*) n FROM matches WHERE endedAt >= ?', today.toISOString()),
        sold: count("SELECT COUNT(*) n FROM shop_ledger WHERE json_extract(data, '$.type') = 'purchase'"),
      },
      rooms: rows('SELECT data FROM rooms ORDER BY seq DESC').map((r) => ({
        code: r.code, gameId: r.gameId, status: r.status, isPrivate: Boolean(r.settings?.isPrivate), expansions: (r.enabledExpansions || []).length - 1,
        round: r.engine?.roundNumber ?? null, bots: r.players.filter((p) => p.isBot).length, spectators: r.spectatorCount || 0,
        people: r.players.filter((p) => !p.isBot).map((p) => ({ name: p.name, online: p.online })), updatedAt: r.updatedAt,
      })),
      matches: rows('SELECT data FROM matches ORDER BY seq DESC LIMIT 12').map((m) => ({ id: m.id, code: m.roomCode, gameId: m.gameId, result: m.winnerLabel, rounds: m.rounds, mvp: m.mvp?.name || '', endedAt: m.endedAt })),
      sales: rows("SELECT data FROM shop_ledger WHERE json_extract(data, '$.type') = 'purchase' ORDER BY seq DESC LIMIT 12").map((s) => ({ who: names.get(s.userId) || 'Người chơi', item: itemNames.get(s.skinId) || s.skinId, amount: -s.amount, currency: s.currency, at: s.createdAt })),
      players: rows('SELECT data FROM users').sort((a, b) => String(b.lastLoginAt).localeCompare(String(a.lastLoginAt))).slice(0, 30)
        .map((u) => ({ name: names.get(u.id) || u.username, username: u.username, guest: u.authProvider === 'guest', level: u.level || 1, coins: u.coins || 0, wins: u.wins || 0, games: u.gamesPlayed || 0, lastLoginAt: u.lastLoginAt })),
    };
  }) || { empty: true };
}
