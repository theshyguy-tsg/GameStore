/**
 * Tụ Bàn — Data-Driven Cosmetic Skin Engine (Frontend)
 *
 * Hoạt động hoàn toàn không khóa cứng (zero-hardcode):
 *  - Áp dụng skin đang trang bị qua CSS Custom Properties (`cssVars`) & Asset Overrides (`assetOverrides`).
 *  - Hỗ trợ `previewSkin(containerEl, skin)` để xem thử trực tiếp trong Cửa Hàng mà không đụng bàn đấu thật.
 *  - Tự động hoàn nguyên sạch sẽ khi chuyển sang game khác hoặc về Sảnh Tụ Bàn.
 */

const activeCssKeys = new Set();
const activeAssetOverrides = new Map();

/**
 * Xóa toàn bộ CSS overrides & asset overrides của phiên skin trước đó.
 */
export function clearActiveSkins(targetEl = document.documentElement) {
  for (const key of activeCssKeys) {
    targetEl.style.removeProperty(key);
  }
  activeCssKeys.clear();
  activeAssetOverrides.clear();
}

/**
 * Áp dụng bộ skin đang trang bị cho một game cụ thể.
 * @param {string} gameSlug - 'loan-bien' | 'ma-soi' | ...
 * @param {Record<string, string>} equippedBySlot - { table: 'lb_table_...', card_frame: '...' }
 * @param {Array<object>} catalogItems - danh sách item từ /api/shop/catalog?game=...
 * @param {HTMLElement} [targetEl=document.documentElement]
 */
export function applyGameSkins(gameSlug, equippedBySlot = {}, catalogItems = [], targetEl = document.documentElement) {
  clearActiveSkins(targetEl);
  if (!equippedBySlot || !Array.isArray(catalogItems) || catalogItems.length === 0) return;

  const byId = new Map(catalogItems.map((it) => [it.id, it]));
  for (const skinId of Object.values(equippedBySlot)) {
    const item = byId.get(skinId);
    if (!item || item.gameId !== gameSlug) continue;

    if (item.cssVars && typeof item.cssVars === 'object') {
      for (const [k, v] of Object.entries(item.cssVars)) {
        if (k.startsWith('--') && typeof v === 'string') {
          targetEl.style.setProperty(k, v);
          activeCssKeys.add(k);
        }
      }
    }

    if (item.assetOverrides && typeof item.assetOverrides === 'object') {
      for (const [assetKey, url] of Object.entries(item.assetOverrides)) {
        if (typeof url === 'string' && url.startsWith('/assets/')) {
          activeAssetOverrides.set(assetKey, url);
        }
      }
    }
  }
}

/**
 * Xem thử 1 skin bất kỳ trong hộp Preview của Cửa Hàng (không ảnh hưởng toàn trang).
 */
export function previewSkinOnElement(containerEl, skinItem) {
  if (!containerEl || !skinItem) return () => {};
  const applied = [];
  if (skinItem.cssVars && typeof skinItem.cssVars === 'object') {
    for (const [k, v] of Object.entries(skinItem.cssVars)) {
      if (k.startsWith('--') && typeof v === 'string') {
        containerEl.style.setProperty(k, v);
        applied.push(k);
      }
    }
  }
  return () => {
    for (const k of applied) containerEl.style.removeProperty(k);
  };
}

/**
 * Trả về đường dẫn ảnh đã được skin override nếu có, nếu không dùng fallback mặc định.
 * Ví dụ: resolveSkinnedAsset('hp_plank_on', '/assets/games/loan-bien/hud/hp_plank_on.png')
 */
export function resolveSkinnedAsset(assetKey, fallbackUrl) {
  return activeAssetOverrides.get(assetKey) || fallbackUrl;
}

export default {
  clearActiveSkins,
  applyGameSkins,
  previewSkinOnElement,
  resolveSkinnedAsset,
};
