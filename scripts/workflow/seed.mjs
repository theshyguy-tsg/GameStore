/** Hai tài khoản giả đã kết bạn, đủ xu và kim cương để thử mua. Chỉ chạy với kho dữ liệu thử (TUBAN_DB). */
import fs from 'node:fs';

if (!/[\\/]\.work[\\/]test[\\/]/.test(process.env.TUBAN_DB || '')) { console.error('Chỉ tạo tài khoản thử trong .work/test.'); process.exit(1); }
const { hubStore } = await import('../../server/src/db/hubStore.js'); const { store } = await import('../../server/src/db/store.js'); const { shopService } = await import('../../server/src/shop/shopService.js');
const out = [];
for (const [name, avatarId] of [['Thử Một', 'av_navy_01'], ['Thử Hai', 'av_navy_03']]) {
  const s = hubStore.findOrCreateGuest(name, { avatarId }); const u = hubStore.db.users.find((x) => x.id === s.account.user.id); u.authProvider = 'google'; u.coins = 50_000; out.push({ id: u.id, name, token: s.token });
}
hubStore.db.friendships.push({ id: `f${Date.now()}`, fromUserId: out[0].id, toUserId: out[1].id, status: 'accepted', createdAt: new Date().toISOString() });
for (const p of out) shopService.adjustGem(p.id, 5000, 'Kim cương thử', 'thu');
store.saveAll(); fs.writeFileSync(process.argv[2], JSON.stringify(out, null, 1)); process.exit(0);
