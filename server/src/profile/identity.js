/**
 * Luật cho thông tin người chơi: tên hiển thị, mã @, lời giới thiệu, ảnh đại diện.
 * Mọi nơi ghi tên (mở tài khoản, sửa hồ sơ, vào bàn) đều đi qua đây, nên không có đường nào đặt được tên mà nơi khác cấm.
 */
import { OLD_FACES, PEOPLE } from './avatars.js';
import { loadCatalog } from '../dataLoader.js';
import { getContent } from '../content/hubContent.js';

export const NAME = { min: 2, max: 20 };
export const HANDLE = { min: 3, max: 20, waitDays: 14 };
export const BIO_MAX = 120;
const DAY = 86_400_000;

/** Bỏ ký tự điều khiển, ký tự ẩn, chữ trống trá hình; gộp khoảng trắng. */
const tidy = (v) => String(v ?? '').normalize('NFC').replace(/[\p{C}\u115F\u1160\u2800\u3164\uFFA0]/gu, (c) => (/\s/.test(c) ? ' ' : '')).replace(/\s+/gu, ' ').trim();
const length = (v) => [...v].length;
/** "Hệ Thống" và "h3 thong" không giống nhau, nhưng "Hệ  Thống.", "he_thong" và "Hệ Thống" là một. */
const fold = (v) => v.normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/gi, 'd').toLowerCase().replace(/[^a-z0-9]/g, '');

const RESERVED = new Set(['tuban', 'tubanteam', 'loanbien', 'hethong', 'system', 'nhaphathanh', 'mod', 'moderator', 'root', 'support', 'hotro', 'cskh', 'official', 'chinhthuc', 'bot', 'null', 'undefined']);
export const OWNER_EMAIL = 'congkhiem3009@gmail.com';
export const isAdminUser = (user) => Boolean(
  user && (String(user.email || '').toLowerCase() === OWNER_EMAIL || user.role === 'admin' || user.isAdmin === true),
);
const isReserved = (v) => { const f = fold(v); return RESERVED.has(f) || /admin|quantrivien/.test(f) || /^bot\d+$/.test(f) || /^máy\s*\d*$/iu.test(v); };
const LINK = /https?:|www\.|\.(com|net|org|vn|io|me|gg|xyz|site|info|link|top|shop)(?![\p{L}\p{N}])|@/iu;
const PHONE = /(?:\d[\s.-]?){9,}/;

/**
 * Từ cấm, sửa trong Studio > Quản trị > Tạo người chơi. Từ có dấu chỉ khớp khi viết đúng dấu, nên "Lon Ton" không bị oan.
 * Khớp nguyên từ; từ có * phía trước thì khớp cả khi viết liền. Chữ thay bằng số (f4ck) và viết rời từng chữ (đ ị t) vẫn nhận ra.
 */
const LEET = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't' };
function hasBlockedWord(value) {
  const low = value.normalize('NFC').toLowerCase();
  const words = low.split(/[^\p{L}\p{M}\p{N}]+/u).filter(Boolean);
  if (words.length > 1 && words.every((w) => length(w) === 1)) words.push(words.join(''));
  const plain = words.map((w) => (/\p{L}/u.test(w) ? w.replace(/[013457]/g, (d) => LEET[d]) : w));
  const said = [` ${words.join(' ')} `, ` ${plain.join(' ')} `];
  return getContent('accounts').blockedWords.split(',').map((w) => w.trim().normalize('NFC').toLowerCase()).filter(Boolean)
    .some((w) => (w.startsWith('*') ? plain.some((x) => fold(x).includes(fold(w))) : said.some((t) => t.includes(` ${w} `))));
}

/** Trả về { value } hoặc { error }. */
export function checkName(raw, { allowReserved = false } = {}) {
  if (typeof raw !== 'string') return { error: 'Hãy nhập tên hiển thị.' };
  const value = tidy(raw);
  if (length(value) < NAME.min || length(value) > NAME.max) return { error: `Tên hiển thị dài từ ${NAME.min} đến ${NAME.max} ký tự.` };
  if (LINK.test(value) || PHONE.test(value)) return { error: 'Tên không được chứa đường dẫn, email hay số điện thoại.' };
  if (!/^[\p{L}\p{M}\p{N} ._'-]+$/u.test(value) || /\p{M}{3}/u.test(value)) return { error: 'Tên chỉ gồm chữ, số, khoảng trắng và các dấu . _ - \'' };
  if (!/[\p{L}\p{N}]/u.test(value)) return { error: 'Tên phải có ít nhất một chữ hoặc số.' };
  if (!allowReserved && isReserved(value)) return { error: 'Tên này dành cho Tụ Bàn. Hãy chọn tên khác.' };
  if (hasBlockedWord(value)) return { error: 'Tên có từ không phù hợp. Hãy chọn tên khác.' };
  return { value };
}

/** Tên lấy từ nơi khác (Google, máy khách gửi lên): sửa cho hợp lệ, không sửa được thì dùng tên dự phòng. */
export function safeName(raw, fallback) {
  const cut = [...tidy(typeof raw === 'string' ? raw : '').replace(/[^\p{L}\p{M}\p{N} ._'-]/gu, '')].slice(0, NAME.max).join('');
  return checkName(cut).value || fallback;
}

export function checkHandle(raw, { allowReserved = false } = {}) {
  const value = String(typeof raw === 'string' ? raw : '').trim().replace(/^@+/, '').toLowerCase();
  if (!new RegExp(`^[a-z0-9_]{${HANDLE.min},${HANDLE.max}}$`).test(value)) return { error: `Tên đăng ký gồm chữ thường không dấu, số và dấu _, dài ${HANDLE.min} đến ${HANDLE.max} ký tự.` };
  if (!/[a-z]/.test(value)) return { error: 'Tên đăng ký phải có ít nhất một chữ cái.' };
  if (!allowReserved && (isReserved(value) || /^(guest|khach)/.test(value))) return { error: `@${value} dành cho Tụ Bàn. Hãy chọn tên khác.` };
  if (hasBlockedWord(value.replace(/_/g, ' '))) return { error: 'Tên đăng ký có từ không phù hợp. Hãy chọn tên khác.' };
  return { value };
}

/** "Nguyễn Văn Ân" -> "nguyen_van_an". Không ra được mã hợp lệ thì trả về ''. */
export function slugHandle(name) {
  const base = String(name || '').normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/gi, 'd').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, HANDLE.max).replace(/_+$/, '');
  return checkHandle(base).value || '';
}

/** Mã @ còn trống, gần với mã muốn đặt nhất. `taken(mã)` cho biết mã đã có người dùng chưa. */
export function freeHandles(wish, taken, count = 3) {
  const base = (slugHandle(wish) || 'nguoi_choi').slice(0, HANDLE.max - 4);
  const out = [];
  for (let i = 0; out.length < count && i < 60; i += 1) {
    const next = `${base}${/\d$/.test(base) ? '_' : ''}${i < 6 ? i + 2 : 10 + Math.floor(Math.random() * 990)}`;
    if (!out.includes(next) && checkHandle(next).value && !taken(next)) out.push(next);
  }
  return out;
}

/** Lần đổi đầu tiên được đổi ngay (tên máy đặt sẵn), sau đó mỗi lần cách nhau 14 ngày. Trả về mốc được đổi tiếp, 0 là đổi được. */
export function handleWaitUntil(history, userId) {
  const last = history.filter((h) => h.userId === userId).at(-1);
  const until = last ? new Date(last.changedAt).getTime() + HANDLE.waitDays * DAY : 0;
  return until > Date.now() ? until : 0;
}

export function checkBio(raw) {
  const value = tidy(raw);
  if (length(value) > BIO_MAX) return { error: `Lời giới thiệu dài tối đa ${BIO_MAX} ký tự.` };
  if (LINK.test(value) || PHONE.test(value)) return { error: 'Lời giới thiệu không được chứa đường dẫn, email hay số điện thoại.' };
  return { value };
}

const PRESETS = new Set([...PEOPLE.map((p) => p.id), ...OLD_FACES, ...loadCatalog().characters.map((c) => c.id)]);
/** Ảnh có sẵn, hoặc đúng tấm ảnh chính người đó đã tải lên. */
export const canUseAvatar = (id, ownUrl) => PRESETS.has(id) || Boolean(ownUrl && id === `custom:${ownUrl}`);
