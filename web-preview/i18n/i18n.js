/**
 * Tụ Bàn — Lightweight Internationalization (i18n) Layer
 * Allows swapping UI strings AND localized carved wordmark images (vi / en / ...)
 * without hardcoding any language into layout components.
 */

const DICTIONARIES = {
  vi: {
    'brand.name': 'TỤ BÀN',
    'brand.sub': 'KHO BOARD GAME',
    'nav.home': 'Sảnh',
    'nav.shop': 'Cửa Hàng',
    'nav.daily': 'Nhiệm vụ',
    'nav.rank': 'Xếp hạng',
    'nav.guide': 'Luật chơi',
    'nav.friends': 'Bạn bè',
    'shop.title': 'CỬA HÀNG TỤ BÀN',
    'shop.sub': 'SKIN RIÊNG CHO TỪNG DÒNG BOARD GAME',
    'shop.locked.badge': 'TẠM KHÓA · SẮP MỞ CỬA',
    'shop.locked.title': 'Kho Báu Skin Đang Được Niêm Phong',
    'shop.locked.desc': 'Cửa Hàng chung cho toàn bộ các dòng Board Game (Loạn Biển, Ma Sói, Bài Thú, Đảo Chính...) sẽ mở cửa ngay sau khi hoàn thiện trọn vẹn trải nghiệm bàn đấu Loạn Biển.',
    'hero.cta': 'TẠO BÀN NGAY',
    'hero.cta_mobile': 'TẠO BÀN CHƠI',
    'hero.rules': 'Luật chơi',
    'shelf.title': 'KHO GAME TỤ BÀN',
    'rooms.title': 'BÀN ĐANG MỞ',
    'world.title': 'KÊNH THẾ GIỚI',
  },
  en: {
    'brand.name': 'TU BAN',
    'brand.sub': 'BOARD GAME STORE',
    'nav.home': 'Lobby',
    'nav.shop': 'Shop',
    'nav.daily': 'Quests',
    'nav.rank': 'Rankings',
    'nav.guide': 'Rules',
    'nav.friends': 'Friends',
    'shop.title': 'TU BAN COSMETIC SHOP',
    'shop.sub': 'DEDICATED SKINS FOR EVERY BOARD GAME',
    'shop.locked.badge': 'SEALED · OPENING SOON',
    'shop.locked.title': 'The Cosmetic Vault Is Currently Sealed',
    'shop.locked.desc': 'Our shared multi-game skin store (Loạn Biển, Werewolf, Zodiac Beasts, Coup...) opens right after the Loạn Biển core tabletop release.',
    'hero.cta': 'CREATE TABLE',
    'hero.cta_mobile': 'CREATE TABLE',
    'hero.rules': 'Rules',
    'shelf.title': 'GAME LIBRARY',
    'rooms.title': 'OPEN TABLES',
    'world.title': 'WORLD CHAT',
  },
};

let currentLocale = localStorage.getItem('tb_locale') || 'vi';
if (!DICTIONARIES[currentLocale]) currentLocale = 'vi';

export function getLocale() {
  return currentLocale;
}

export function setLocale(locale) {
  if (!DICTIONARIES[locale]) return currentLocale;
  currentLocale = locale;
  localStorage.setItem('tb_locale', locale);
  document.documentElement.lang = locale;
  return currentLocale;
}

export function t(key, fallback = '') {
  return DICTIONARIES[currentLocale]?.[key] || DICTIONARIES.vi[key] || fallback || key;
}

export default { getLocale, setLocale, t };

/**
 * Chữ riêng của một trò: mỗi tiếng một file trong games/<slug>/text/. Trong mã chỉ viết khóa: t('acts.draw'), t('say.drew', { name, n }).
 * Thiếu khóa ở tiếng đang chọn thì lấy tiếng Việt. Khóa có số nhiều thì thêm bản `khóa.one` (tiếng Anh, Pháp, Ý cần; Việt, Nhật, Hàn thì không).
 * Kiểm tra thiếu khóa, sai chỗ điền và chữ còn viết cứng: node scripts/workflow/text.mjs
 */
export const packText = (packs) => (key, vars = null) => {
  const own = packs[currentLocale] || packs.vi;
  const one = vars && vars.n === 1 ? own[`${key}.one`] : null;
  const text = one ?? own[key] ?? packs.vi[key] ?? key;
  return vars ? text.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? '')) : text;
};
