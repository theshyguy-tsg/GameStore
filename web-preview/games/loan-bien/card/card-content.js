/**
 * Loạn Biển — Nội dung lá đã duyệt: tên, mô tả, tranh của mọi lá, thuyền trưởng, vai trò, mặt lưng.
 *
 * Dữ liệu nằm ở design/card-content.json, do Card Studio ghi ra khi bấm Duyệt.
 * Luật chơi (số lá, chất, tầm bắn, máu) vẫn ở cards.json / characters.json, Studio không đụng tới.
 *
 * Dùng chung cho game, server và Studio. Luôn import KHÔNG kèm `?v=` để cả trang dùng chung một bản.
 */

/** Các ô chữ sửa được trong Studio. `source` là chỗ lấy chữ gốc khi chưa có bản duyệt. */
export const CONTENT_FIELDS = {
  play: [
    { key: 'nameVi', labelVi: 'Tên lá', max: 28 },
    { key: 'descriptionVi', labelVi: 'Mô tả', max: 220, multiline: true },
  ],
  captain: [
    { key: 'name', labelVi: 'Tên thuyền trưởng', max: 24 },
    { key: 'abilityVi', labelVi: 'Kỹ năng', max: 200, multiline: true },
  ],
  role: [
    { key: 'name', labelVi: 'Tên vai', max: 20 },
    { key: 'shortName', labelVi: 'Tên ngắn trên bàn', max: 12 },
    { key: 'badge', labelVi: 'Nhãn phe', max: 26 },
    { key: 'short', labelVi: 'Mục tiêu in trên lá', max: 110, multiline: true },
    { key: 'full', labelVi: 'Giải thích trong Cẩm nang', max: 400, multiline: true },
  ],
  back: [],
};

export const CONTENT_KINDS = Object.keys(CONTENT_FIELDS);
const ART_PATH = /^(cards\/art|characters|roles)\/[a-z0-9_]+\.webp$/;

/** Bỏ ký tự có thể phá HTML, gộp khoảng trắng, cắt theo độ dài tối đa. */
export function cleanText(value, max) {
  return String(value ?? '')
    .replace(/[<>`\u0000-\u001f]/g, ' ')
    .replace(/"/g, '”')
    .replace(/\s+/g, ' ')
    .trim()
    .normalize('NFC')
    .slice(0, max);
}

export function normalizeEntry(kind, raw) {
  const out = {};
  for (const f of CONTENT_FIELDS[kind]) {
    const text = cleanText(raw?.[f.key], f.max);
    if (text) out[f.key] = text;
  }
  if (ART_PATH.test(raw?.art || '')) out.art = raw.art;
  if (/^[a-z0-9]{1,16}$/.test(raw?.artRev || '')) out.artRev = raw.artRev;
  if (raw?.borrowed === true) out.borrowed = true;
  return out;
}

export function normalizeContent(raw) {
  const out = { version: 1, revision: Math.max(0, Math.floor(Number(raw?.revision) || 0)), updatedAt: raw?.updatedAt || null };
  for (const kind of CONTENT_KINDS) {
    out[kind] = {};
    for (const [id, entry] of Object.entries(raw?.[kind] || {})) {
      if (/^[a-z0-9_]{1,60}$/.test(id)) out[kind][id] = normalizeEntry(kind, entry);
    }
  }
  return out;
}

/** Ghi chữ đã duyệt lên danh sách lá và thuyền trưởng (sửa tại chỗ). */
export function applyContentText(catalog, content) {
  const overlay = (list, kind) => {
    for (const it of list || []) {
      for (const f of CONTENT_FIELDS[kind]) {
        const text = content[kind]?.[it.id]?.[f.key];
        if (text) it[f.key] = text;
      }
    }
  };
  overlay(catalog.cards, 'play');
  overlay(catalog.characters, 'captain');
  return catalog;
}

/* ---------- Bản đang dùng trên trang ---------- */
let current = normalizeContent(null);
let names = { play: new Map(), captain: new Map() };
let arts = { play: new Map(), captain: new Map() }; // tranh có sẵn ghi trong cards.json / characters.json

/** Nạp bản duyệt và áp vào `catalog` (nếu có). `content` phải đã qua normalizeContent. */
export function setCardContent(content, catalog = null) {
  current = content;
  if (!catalog) return;
  applyContentText(catalog, content);
  const artMap = (list) => new Map((list || []).filter((x) => ART_PATH.test(x.art || '')).map((x) => [x.id, x.art]));
  arts = { play: artMap(catalog.cards), captain: artMap(catalog.characters) };
  // Mặt khác của cùng một lá, khi lá trang bị đổi cách đánh (có katana thì Khai Hỏa! thành nhát chém)
  for (const c of catalog.cards || []) for (const [id, art] of Object.entries(c.faceArt || {})) if (ART_PATH.test(art)) arts.play.set(id, art);
  names = {
    play: new Map((catalog.cards || []).map((c) => [c.id, c.nameVi || c.name])),
    captain: new Map((catalog.characters || []).map((c) => [c.id, c.name])),
  };
}

export const contentRevision = () => current.revision;
export const cardName = (id) => names.play.get(id) || current.play[id]?.nameVi || id;
/** Tên không kèm phần trong ngoặc: "Pháo Đôi (Tầm 2)" thành "Pháo Đôi". */
export const cardShortName = (id) => cardName(id).replace(/\s*\(.*\)$/, '');
export const captainName = (id) => names.captain.get(id) || current.captain[id]?.name || id;
export const roleName = (id) => current.role[id]?.name || id;
export const roleShortName = (id) => current.role[id]?.shortName || roleName(id);

const ROLE_STYLE = { marshal: 'law', deputy: 'law', bandit: 'bandit', drifter: 'drifter' };
export const roleCard = (id) => ({ id, cls: ROLE_STYLE[id] || 'law', name: id, badge: '', short: '', full: '', ...current.role[id] });
export const roleCards = () => Object.keys(ROLE_STYLE).map(roleCard);

const DEFAULT_ART = { play: 'cards/art/quickdraw.webp', captain: 'roles/role_marshal.webp', role: 'roles/role_marshal.webp', back: 'cards/art/deck_back.webp' };

/** Đường dẫn tranh của một lá. `previewUrl` chỉ có trong Studio (tranh nháp). */
export function artPath(kind, id) {
  const entry = current[kind]?.[id];
  if (entry?.previewUrl) return entry.previewUrl;
  // Tranh đã duyệt trong Studio, rồi tới tranh riêng trong dữ liệu, cuối cùng mới tới tranh mượn tạm
  const own = entry?.art && !entry.borrowed ? entry.art : null;
  const file = own || arts[kind]?.get(id) || entry?.art || DEFAULT_ART[kind];
  return `/assets/games/loan-bien/${file}${entry?.artRev ? `?r=${entry.artRev}` : ''}`;
}

export async function fetchCardContent(base = '') {
  const res = await fetch(`${base}/games/loan-bien/card/design/card-content.json`, { cache: 'no-store' });
  if (!res.ok) throw new Error(`Không tải được nội dung lá (${res.status})`);
  return normalizeContent(await res.json());
}
