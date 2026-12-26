/** Kiểm VIP và đơn nạp. node server/src/vipTest.js */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'tuban-vip-'));
process.env.TUBAN_DB = path.join(DIR, 'test.sqlite');
const { store } = await import('./db/store.js');
const { hubStore: hub } = await import('./db/hubStore.js');
const { shopService: shop, vip: liveVip } = await import('./shop/shopService.js');
const { getContent } = await import('./content/hubContent.js');
const { createVip } = await import('./shop/vip.js');
const { crc16, payText } = await import('./shop/vietqr.js');
const { rewardMatch } = await import('./progression.js');
const bank = { open: 'on', bankName: 'Ngân hàng thử', bin: '970436', account: '0011223344', holder: 'NGUOI THU' };
let clock = Date.parse('2026-12-26T03:00:00Z'); let pay = { ...bank };
const vip = createVip({ hub, shop, now: () => clock, content: (n) => (n === 'payment' ? pay : getContent(n)) });
const guest = (name) => hub.findOrCreateGuest(name).account.user.id;
const gem = (id) => shop._walletOf(id, shop._record(id)).gem;

try {
  // CRC theo giá trị chuẩn đã công bố của CRC-16/CCITT-FALSE
  assert.equal(crc16('123456789'), '29B1');
  const qr = payText({ bin: '970436', account: '0011223344', amount: 20000, memo: 'TBABCDEF' });
  assert.ok(qr.startsWith('00020101021238') && qr.includes('0006970436') && qr.includes('5303704') && qr.includes('540520000') && qr.includes('0808TBABCDEF')); assert.equal(crc16(qr.slice(0, -4)), qr.slice(-4));
  const me = guest('Người nạp'); assert.equal(vip.levelOf(me), 0); assert.deepEqual(vip.roster(), {});
  // Khách chưa đăng nhập Google, cổng đóng, gói lạ: không tạo được đơn
  assert.throws(() => vip.order(me, 'goi_20'), /Google/); hub.db.users.find((u) => u.id === me).email = 'thu@example.com';
  pay = { ...bank, open: 'off' }; assert.throws(() => vip.order(me, 'goi_20'), /chưa mở/); assert.equal(vip.status(me).open, false); pay = { ...bank }; assert.throws(() => vip.order(me, 'goi_la'), /Không tìm thấy gói/);
  const a = vip.order(me, 'goi_20'); assert.equal(a.pay.amount, 20000); assert.equal(a.pay.memo, a.order.code); assert.match(a.order.code, /^TB[A-Z2-9]{6}$/); assert.equal(vip.order(me, 'goi_20').order.id, a.order.id, 'bấm lại không đẻ thêm đơn');
  // Báo đã chuyển không cộng gì; người khác không đụng được đơn của mình
  const other = guest('Người lạ'); assert.throws(() => vip.mark(other, a.order.id, 'sent'), /Không tìm thấy/); vip.mark(me, a.order.id, 'sent'); assert.equal(gem(me), 0); assert.equal(vip.levelOf(me), 0);
  vip.approve(a.order.id); assert.equal(gem(me), 200); assert.equal(vip.levelOf(me), 1); assert.throws(() => vip.approve(a.order.id), /đã cộng/); assert.throws(() => vip.reject(a.order.id), /đã cộng/); assert.equal(gem(me), 200);
  // Đơn quá hạn, đơn bị từ chối, giới hạn ba đơn
  const b = vip.order(me, 'goi_50'); clock += 25 * 3600_000; assert.equal(vip.status(me).orders.find((o) => o.id === b.order.id).status, 'expired');
  for (const p of ['goi_20', 'goi_50', 'goi_100']) vip.order(me, p); assert.throws(() => vip.order(me, 'goi_200'), /ba đơn/); const c = vip.order(me, 'goi_100'); vip.mark(me, c.order.id, 'sent'); vip.reject(c.order.id, 'Chưa thấy tiền'); assert.equal(gem(me), 200);
  const d = vip.order(me, 'goi_200'); vip.approve(d.order.id); assert.equal(gem(me), 200 + 2240); assert.equal(vip.levelOf(me), 2);
  // Tặng VIP: cao hơn thì tính, gỡ thì về bậc theo điểm
  liveVip.grant(other, 6); assert.equal(liveVip.levelOf(other), 6); assert.deepEqual(vip.roster(), { [me]: 2, [other]: 6 }); liveVip.grant(me, 5); assert.equal(vip.levelOf(me), 5); liveVip.grant(me, 0); assert.equal(vip.levelOf(me), 2);
  // Quà của bậc: đủ bậc mới mặc được, không mua được
  shop.equipSkin(me, 'tu-ban', 'nameplate', 'tb_plate_long'); shop.equipSkin(me, 'tu-ban', 'avatar_frame', 'tb_frame_long'); assert.throws(() => shop.equipSkin(me, 'tu-ban', 'profile_cover', 'tb_cover_long'), /chưa sở hữu/); assert.throws(() => shop.purchaseSkin(me, 'tb_cover_long', 'gem'), /quà của VIP 4/); shop.equipSkin(other, 'tu-ban', 'hall_scene', 'tb_scene_long');
  // Xu mỗi ngày một lần
  const coins = hub.getCoins(other); liveVip.daily(other); assert.equal(hub.getCoins(other), coins + 450); assert.throws(() => liveVip.daily(other), /nhận quà VIP rồi/); assert.throws(() => liveVip.daily(guest('Không VIP')), /dành cho/);
  // Thêm xu sau trận, không thêm điểm hạng hay kinh nghiệm
  const play = (id) => { const u = hub.db.users.find((x) => x.id === id); const xp = u.xp || 0; const r = rewardMatch(hub, u, true, { id: `t-${id}`, gameId: 'loan_bien', ranked: false }); return [r.coins, (u.xp || 0) - xp]; }; const plain = play(guest('Thường')); const rich = play(other); assert.equal(rich[0], Math.round(plain[0] * 1.25)); assert.equal(rich[1], plain[1]);
  // Mua món và gói bằng kim cương
  const g0 = gem(me); shop.purchaseSkin(me, 'tb_plate_sen', 'gem'); assert.equal(gem(me), g0 - 35); const pk = shop.getCatalog('tu-ban').packs.find((p) => p.id === 'pack_sen'); const price = shop.packPrice(me, pk); assert.equal(price.gem, Math.round(price.gold / 20)); const g1 = gem(me); const c1 = hub.getCoins(me); shop.purchasePack(me, 'pack_sen', 'gem'); assert.equal(gem(me), g1 - price.gem); assert.equal(hub.getCoins(me), c1);
  console.log('VIP và đơn nạp: đạt');
} finally { store.close?.(); fs.rmSync(DIR, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 }); }
