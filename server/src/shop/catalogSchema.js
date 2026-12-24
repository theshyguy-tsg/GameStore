/**
 * Khuôn dữ liệu của cửa hàng. Máy chủ game (đọc) và Studio (ghi) cùng dùng file này,
 * nên món nào Studio lưu được thì game chắc chắn đọc được.
 *
 * Một món: { id, slot, nameVi, descriptionVi, rarity, status, price: { gold, gem }, previewImage, cssVars, assetOverrides, characterId? }
 *   status: 'draft' chỉ thấy trong Studio, 'soon' hiện "Sắp bán", 'live' mua được. Món isDefault luôn miễn phí.
 */
export const STATUSES = ['draft', 'soon', 'live'];
const CSS_KEY = /^--[a-z0-9-]+$/;
const ASSET_PATH = /^\/assets\/[\w\-./]+$/;
/** Giá trị CSS cho phép: màu, số, hoặc url tới ảnh trong /assets. Chặn chèn mã qua file danh mục. */
const CSS_VALUE = /^(#[0-9a-f]{3,8}|[\w\s.,%()-]{1,120}|url\('\/assets\/[\w\-./?=]+'\))$/i;

export const statusOf = (item) => item.status || (item.available === false ? 'soon' : 'live');

/** Ô trang bị: skin nhân vật có một ô riêng cho mỗi thuyền trưởng. */
export const equipKey = (item) => (item.slot === 'character' ? `character:${item.characterId}` : item.slot);

export function normalizeItem(raw, gameId) {
  const { available, ...item } = raw;
  return {
    ...item,
    gameId,
    status: statusOf(raw),
    isDefault: Boolean(raw.isDefault),
    price: { gold: Math.max(0, Math.floor(Number(raw.price?.gold) || 0)), gem: Math.max(0, Math.floor(Number(raw.price?.gem) || 0)) },
    cssVars: raw.cssVars || {},
    assetOverrides: raw.assetOverrides || {},
  };
}

/** Trả về danh sách lỗi (rỗng = hợp lệ). `slots`, `rarities` lấy từ currencies.json. */
export function itemErrors(item, { slots = {}, rarities = {}, characterIds = null } = {}) {
  const errors = [];
  if (!/^[a-z0-9_]{3,60}$/.test(item.id || '')) errors.push('Mã món chỉ gồm chữ thường không dấu, số và gạch dưới.');
  if (!String(item.nameVi || '').trim()) errors.push('Chưa có tên.');
  if (!slots[item.slot]) errors.push('Loại skin không hợp lệ.');
  if (!rarities[item.rarity]) errors.push('Độ hiếm không hợp lệ.');
  if (!STATUSES.includes(item.status)) errors.push('Trạng thái không hợp lệ.');
  if (item.slot === 'character' && (!item.characterId || (characterIds && !characterIds.has(item.characterId)))) errors.push('Chưa chọn thuyền trưởng cho skin nhân vật.');
  if (item.status === 'live' && !item.isDefault && !item.price?.gold && !item.price?.gem) errors.push('Món đang bán phải có giá.');
  if (!ASSET_PATH.test(item.previewImage || '')) errors.push('Chưa có ảnh xem trước.');
  for (const [k, v] of Object.entries(item.cssVars || {})) if (!CSS_KEY.test(k) || !CSS_VALUE.test(String(v))) errors.push(`Biến giao diện ${k} không hợp lệ.`);
  for (const v of Object.values(item.assetOverrides || {})) if (!ASSET_PATH.test(String(v))) errors.push('Đường dẫn ảnh thay thế phải nằm trong /assets.');
  return errors;
}
