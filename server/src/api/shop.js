/** Cửa hàng: đồ trang trí của từng game, ví và đồ đang dùng. Giá luôn lấy ở máy chủ. */
import { hubStore } from '../db/hubStore.js';
import { HALL_SHOP, gacha, sepay, shopService, vip } from '../shop/shopService.js';
import { getContent } from '../content/hubContent.js';
import { fail } from './http.js';

/** Ngày theo giờ Việt Nam, dạng 2027-01-31. */
const today = () => new Date(Date.now() + 7 * 3600_000).toISOString().slice(0, 10);

export default {
  id: 'shop',
  nameVi: 'Cửa hàng',
  routes: {
    'GET /api/shop/games': { who: 'all', about: 'Những game có cửa hàng', run: () => ({ games: shopService.listGames() }) },
    'GET /api/shop/front': {
      who: 'all', about: 'Trang đầu cửa hàng: sự kiện đang diễn ra và món mới lên kệ',
      run() { const { events, fresh } = getContent('shopfront'); const d = today(); return { events: events.filter((e) => (!e.from || e.from <= d) && (!e.to || e.to >= d)), fresh }; },
    },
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
    'POST /api/shop/pack': { who: 'user', about: 'Mua trọn gói, chỉ tính những món chưa có (packId, currency)', run: ({ me, body }) => shopService.purchasePack(me, body.packId, body.currency || 'gold') },
    'GET /api/vip': { who: 'all', about: 'Các bậc VIP, gói nạp, bậc và đơn nạp của mình', run: ({ me }) => ({ vip: vip.status(me) }) },
    'GET /api/vip/roster': { who: 'all', about: 'Ai đang có VIP bậc mấy và đang mặc khung, biển tên nào, để hiện cạnh tên ở mọi màn', run: () => ({ roster: vip.roster(), looks: hubStore.looksRoster() }) },
    'POST /api/vip/order': { who: 'user', limit: [12, 3600, 'Bạn tạo đơn quá nhanh, chờ một lát nhé.'], about: 'Tạo đơn nạp (packId), trả về mã chuyển khoản', run: ({ me, body }) => vip.order(me, body.packId) },
    'GET /api/vip/order': { who: 'user', about: 'Xem lại một đơn của mình (id)', run: ({ me, query }) => vip.show(me, query.get('id')) },
    'POST /api/vip/mark': { who: 'user', about: 'Báo đã chuyển khoản hoặc hủy đơn (id, act: sent hoặc cancel)', run: ({ me, body }) => vip.mark(me, body.id, body.act) },
    'POST /api/pay/sepay': {
      who: 'all', limit: [240, 60], about: 'SePay báo tiền về. Phải kèm mã bí mật trong Authorization, không dành cho máy người chơi',
      run({ req, body }) { if (!sepay.trusted(req.headers.authorization)) throw fail(401, 'Sai mã.'); sepay.webhook(body); return { success: true }; },
    },
    'POST /api/vip/daily': { who: 'user', about: 'Nhận xu VIP của hôm nay', run: ({ me }) => vip.daily(me) },
    'GET /api/gacha': { who: 'all', about: 'Các máy quay thưởng: giá, tỉ lệ công khai, số lượt còn lại tới bảo hiểm; kèm lịch quà mùa lễ', run: ({ me }) => ({ machines: gacha.list(me), season: gacha.seasonOf(me) }) },
    'POST /api/gacha/pull': { who: 'user', about: 'Quay (machine, times 1 hoặc 10, opId chống trừ xu hai lần)', run: ({ me, body }) => gacha.pull(me, body.machine, body.times, body.opId) },
    'POST /api/season/open': { who: 'user', about: 'Mở ô quà hôm nay của mùa lễ', run: ({ me }) => gacha.openGift(me) },
    'POST /api/shop/equip': {
      who: 'user', about: 'Dùng một món (gameId, slot, skinId)',
      run({ me, body, rooms }) {
        const out = shopService.equipSkin(me, body.gameId, body.slot, body.skinId);
        if (out.gameId === HALL_SHOP) rooms.syncPlayerProfile(me, hubStore.getAccount(me)); // người cùng phòng thấy ngay
        return out;
      },
    },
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
