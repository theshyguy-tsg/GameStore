/**
 * Khuôn dữ liệu của cửa hàng. Máy chủ game (đọc) và Studio (ghi) cùng dùng file này,
 * nên món nào Studio lưu được thì game chắc chắn đọc được.
 *
 * Một món: { id, slot, nameVi, descriptionVi, rarity, status, price: { gold, gem }, previewImage, cssVars, assetOverrides, characterId?, free?, fx? }
 *   status: 'draft' chỉ thấy trong Studio, 'soon' hiện "Sắp bán", 'live' mua được. Món isDefault luôn miễn phí.
 *   free: ai cũng có sẵn, không cần mua, khác với món mặc định là món dùng khi chưa chọn gì.
 *   gacha: false thì món chỉ bán trên kệ, không nằm trong máy quay thưởng.
 *   fx: món chuyển động { kind, sprite?, move? }. `kind` là kiểu vẽ có trong mã (FX_KINDS); kiểu 'sprite' thả hình tải lên nên thêm hiệu ứng mới không phải sửa mã.
 */
export const STATUSES = ['draft', 'soon', 'live'];
const CSS_KEY = /^--[a-z0-9-]+$/;
const ASSET_PATH = /^\/assets\/[\w\-./]+$/;
/** Giá trị CSS cho phép: màu, số, hoặc url tới ảnh trong /assets. Chặn chèn mã qua file danh mục. */
const CSS_VALUE = /^(#[0-9a-f]{3,8}|[\w\s.,%()-]{1,120}|url\('\/assets\/[\w\-./?=]+'\))$/i;

/** Kiểu vẽ của từng loại món chuyển động. Cảnh sảnh vẽ ở web-preview/features/hall-fx.js, sóng nói ở features/voice-wave.js. */
export const FX_KINDS = {
  hall_scene: { season: 'Theo mùa', noel: 'Noel có dây đèn', snow: 'Tuyết rơi', bubble: 'Bong bóng', firefly: 'Đom đóm', meteor: 'Sao băng', blossom: 'Hoa mai, hoa đào', thong: 'Đêm Thông Đỏ', ho: 'Hổ Giấy', sen: 'Sen Đêm', trang: 'Trăng Cuội', rong: 'Long Cung', long: 'Rồng Bay', sprite: 'Hình tự tải lên', holy: 'Hồ Ly Tây Hồ', meovutru: 'Mèo Phi Hành', bingo: 'Hội Bí Ngô', lan: 'Múa Lân', cavoi: 'Cá Voi Mây', neon: 'Robot Neon', nam: 'Rừng Nấm', keo: 'Tiệm Kẹo Gấu', cuphep: 'Cú Pháp Sư', soi: 'Sói Lam Hỏa', sonmai: 'Hạc Vàng Sơn Mài', huyetnguyet: 'Huyết Nguyệt Thánh Điện', thuymac: 'Bạch Hổ Thủy Mặc', luongtu: 'Điệp Viên Lượng Tử', phale: 'Bướm Pha Lê Ánh Trăng', thanhhoa: 'Thanh Long Sứ Cổ', dongho: 'Thợ Đồng Hồ Thời Gian', trungco: 'Hiệp Sĩ Vàng Cổ Điển', vuctham: 'Thủy Quái Vực Thẳm', duongpho: 'Vua Đường Phố' },
  voice_wave: { sea: 'Sóng biển', ribbon: 'Dải sáng', bars: 'Cột nhạc', garland: 'Dây đèn Noel', claw: 'Vằn hổ', petals: 'Cánh sen', moon: 'Mây và trăng', pearl: 'Chuỗi ngọc trai', holy: 'Lửa hồ ly', meovutru: 'Tín hiệu vũ trụ', bingo: 'Tiếng cười bí ngô', lan: 'Nhịp trống', cavoi: 'Sóng mây', neon: 'Nhịp điện tử', nam: 'Tiếng rừng', keo: 'Kem chảy', cuphep: 'Thần chú', soi: 'Lửa sói', sonmai: 'Ánh khảm trai', huyetnguyet: 'Huyết nguyệt', thuymac: 'Sóng thủy mặc', luongtu: 'Tần số lượng tử', phale: 'Dải kính màu', thanhhoa: 'Vân sứ thanh hoa', dongho: 'Nhịp bánh răng', trungco: 'Kèn đồng cổ điển', vuctham: 'Lân tinh vực sâu', duongpho: 'Nhịp đường phố' },
};
export const FX_MOVES = { fall: 'Rơi xuống', rise: 'Bay lên', drift: 'Trôi lơ lửng' };
const cleanFx = (fx) => (fx?.kind ? { kind: String(fx.kind), ...(fx.sprite ? { sprite: String(fx.sprite) } : {}), ...(fx.move ? { move: String(fx.move) } : {}) } : null);

export const statusOf = (item) => item.status || (item.available === false ? 'soon' : 'live');

/** Ô trang bị: skin nhân vật có một ô riêng cho mỗi thuyền trưởng. */
export const equipKey = (item) => (item.slot === 'character' ? `character:${item.characterId}` : item.slot);

export function normalizeItem(raw, gameId) {
  const { available, fx, free, ...item } = raw;
  return {
    ...item,
    gameId,
    status: statusOf(raw),
    isDefault: Boolean(raw.isDefault),
    price: { gold: Math.max(0, Math.floor(Number(raw.price?.gold) || 0)), gem: Math.max(0, Math.floor(Number(raw.price?.gem) || 0)) },
    cssVars: raw.cssVars || {},
    assetOverrides: raw.assetOverrides || {},
    ...(free && !raw.isDefault ? { free: true } : {}),
    ...(cleanFx(fx) ? { fx: cleanFx(fx) } : {}),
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
  if (item.status === 'live' && !item.isDefault && !item.free && !item.vip && !item.price?.gold && !item.price?.gem) errors.push('Món đang bán phải có giá.');
  if (!ASSET_PATH.test(item.previewImage || '')) errors.push('Chưa có ảnh xem trước.');
  for (const [k, v] of Object.entries(item.cssVars || {})) if (!CSS_KEY.test(k) || !CSS_VALUE.test(String(v))) errors.push(`Biến giao diện ${k} không hợp lệ.`);
  for (const v of Object.values(item.assetOverrides || {})) if (!ASSET_PATH.test(String(v))) errors.push('Đường dẫn ảnh thay thế phải nằm trong /assets.');
  const kinds = FX_KINDS[item.slot];
  if (kinds) {
    if (!kinds[item.fx?.kind]) errors.push('Chưa chọn kiểu hiệu ứng.');
    if (item.fx?.kind === 'sprite' && !ASSET_PATH.test(item.fx.sprite || '')) errors.push('Chưa tải hình của hạt.');
    if (item.fx?.move && !FX_MOVES[item.fx.move]) errors.push('Kiểu bay không hợp lệ.');
  }
  return errors;
}
