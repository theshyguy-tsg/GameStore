/** Cửa hàng: đồ trang trí của từng game, ví và đồ đang dùng. Giá luôn lấy ở máy chủ. */
import { hubStore } from '../db/hubStore.js';
import { shopService } from '../shop/shopService.js';
import { fail } from './http.js';

export default {
  id: 'shop',
  nameVi: 'Cửa hàng',
  routes: {
    'GET /api/shop/games': { who: 'all', about: 'Những game có cửa hàng', run: () => ({ games: shopService.listGames() }) },
    'GET /api/shop/catalog': {
      who: 'all', about: 'Hàng của một game (game)',
      run({ query }) {
        const catalog = shopService.getCatalog(query.get('game') || 'loan-bien');
        if (!catalog) throw fail(404, 'Không tìm thấy cửa hàng cho game này.');
        return { catalog };
      },
    },
    'GET /api/shop/loadout': { who: 'user', about: 'Ví, đồ đã mua và đồ đang dùng (game)', run: ({ me, query }) => ({ loadout: shopService.getUserLoadout(me, query.get('game') || null) }) },
    'POST /api/shop/purchase': { who: 'user', about: 'Mua một món (skinId, currency)', run: ({ me, body }) => shopService.purchaseSkin(me, body.skinId, body.currency || 'gold') },
    'POST /api/shop/equip': { who: 'user', about: 'Dùng một món (gameId, slot, skinId)', run: ({ me, body }) => shopService.equipSkin(me, body.gameId, body.slot, body.skinId) },
    'GET /api/shop': { who: 'user', old: true, about: 'Khung và bảng tên', run: ({ me, account }) => ({ items: hubStore.getShopCatalog(me), coins: account.user.coins }) },
    'POST /api/shop/buy': {
      who: 'user', old: true, about: 'Mua khung hoặc bảng tên (itemId)',
      run({ me, body, rooms }) {
        const out = hubStore.purchaseShopItem(me, body.itemId);
        if (!out.error) rooms.syncPlayerProfile(me, hubStore.getAccount(me));
        return out;
      },
    },
  },
};
