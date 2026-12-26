/** Kiểm máy quay thưởng, mua trọn gói và lịch quà mùa lễ. node server/src/gachaTest.js */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'tuban-gacha-'));
process.env.TUBAN_DB = path.join(DIR, 'test.sqlite');
const { store } = await import('./db/store.js');
const { hubStore: hub } = await import('./db/hubStore.js');
const { shopService: shop } = await import('./shop/shopService.js');
const { createGacha } = await import('./shop/gacha.js');
let day = '2026-12-26';
const g = createGacha({ shop, today: () => day });
const guest = (name) => hub.findOrCreateGuest(name).account.user.id;
let op = 0; const opId = () => `thu-nghiem-${op += 1}`;

try {
  // Tỉ lệ gửi ra cộng đủ 100, bậc nào cũng có món
  for (const m of g.list()) { assert.equal(Math.round(m.odds.reduce((n, t) => n + t.percent, 0)), 100); for (const t of m.odds) assert.ok(t.id === 'xu' || t.items.length, `${m.id} ${t.id}`); }
  const me = guest('Người quay');
  hub.adjustCoins(me, -hub.getCoins(me), 'thử'); assert.throws(() => g.pull(me, 'kho_bau', 1, opId()), /chưa đủ xu/);
  hub.adjustCoins(me, 5_000_000, 'thử');
  // Gửi lại cùng mã lượt: không trừ xu, không quay thêm
  const id = opId(); const before = hub.getCoins(me); const one = g.pull(me, 'kho_bau', 1, id); const after = hub.getCoins(me); const again = g.pull(me, 'kho_bau', 1, id);
  assert.deepEqual(again.results, one.results); assert.equal(hub.getCoins(me), after); assert.equal(before - after, 300 - (one.results[0].gold || 0));
  // Quay nhiều: xu khớp từng lượt, bảo hiểm đúng hẹn, đồ mới không bao giờ trùng
  const count = { xu: 0, rare: 0, epic: 0, legendary: 0 }; let dry = one.results[0].tier === 'epic' || one.results[0].tier === 'legendary' ? 0 : 1; let dryTop = one.results[0].tier === 'legendary' ? 0 : 1; const got = new Set(shop._record(me).inventory);
  for (let i = 0; i < 1200; i += 1) {
    const a = hub.getCoins(me); const out = g.pull(me, 'kho_bau', 10, opId()); assert.equal(out.results.length, 10);
    assert.equal(hub.getCoins(me), a - 2700 + out.results.reduce((n, r) => n + (r.gold || 0) + (r.refund || 0), 0));
    for (const r of out.results) { count[r.tier] += 1; dry = ['epic', 'legendary'].includes(r.tier) ? 0 : dry + 1; dryTop = r.tier === 'legendary' ? 0 : dryTop + 1; assert.ok(dry < 10, 'quá 10 lượt không có Sử Thi'); assert.ok(dryTop < 50, 'quá 50 lượt không có Truyền Thuyết'); if (r.isNew) { assert.ok(!got.has(r.id)); got.add(r.id); } }
  }
  const all = Object.values(count).reduce((a, b) => a + b, 0); const pct = (k) => (count[k] / all) * 100;
  assert.ok(pct('xu') > 38 && pct('xu') < 46 && pct('legendary') > 2.6 && pct('legendary') < 6, JSON.stringify(count));
  assert.equal(g.list(me)[0].odds.flatMap((t) => t.items).every((x) => got.has(x)), true, 'quay đủ nhiều thì có hết');
  // Gói: chỉ trả tiền món chưa có, giảm đúng phần trăm, không mua được hai lần
  const you = guest('Người mua'); hub.adjustCoins(you, 20000, 'thử');
  const pack = shop.getCatalog('tu-ban').packs.find((p) => p.id === 'pack_sen'); const full = shop.packPrice(you, pack); assert.equal(full.items.length, 6); assert.equal(full.gold, Math.round(full.full * 0.8 / 10) * 10);
  shop.purchaseSkin(you, 'tb_plate_sen'); const part = shop.packPrice(you, pack); assert.equal(part.items.length, 5); const c0 = hub.getCoins(you); shop.purchasePack(you, 'pack_sen'); assert.equal(hub.getCoins(you), c0 - part.gold);
  assert.throws(() => shop.purchasePack(you, 'pack_sen'), /đủ món/); shop.equipSkin(you, 'tu-ban', 'profile_cover', 'tb_cover_sen'); assert.equal(shop.publicLoadout(you, 'tu-ban').profile_cover, 'tb_cover_sen');
  // Lịch quà: mỗi ngày một ô, đủ mười ô thì thôi, hết mùa thì đóng
  g.openGift(you); assert.throws(() => g.openGift(you), /Hôm nay/); const shown = g.seasonOf(you); assert.deepEqual([shown.opened, shown.canOpen], [1, false]);
  for (let d = 27; d <= 31; d += 1) { day = `2026-12-${d}`; g.openGift(you); } for (let d = 1; d <= 4; d += 1) { day = `2027-01-0${d}`; g.openGift(you); }
  assert.ok(['tb_plate_thong', 'tb_wave_thong', 'tb_frame_thong'].every((x) => shop._record(you).inventory.includes(x))); day = '2027-01-05'; assert.throws(() => g.openGift(you), /mở hết/); day = '2027-01-07'; assert.equal(g.seasonOf(you), null); assert.throws(() => g.openGift(you), /khép lại/);
  // Hai mươi gói đời hai và đời ba: đủ bảy món, đủ hình, không lẫn vào máy quay thưởng
{ const cat = shop.getCatalog('tu-ban'); const fs2 = await import('node:fs'); const news = cat.packs.filter((p) => p.items.some((id) => id.startsWith('tb_pop_'))); assert.equal(news.length, 20);
  for (const p of news) { assert.equal(p.items.length, 7); for (const id of p.items) { const x = cat.items.find((q) => q.id === id); assert.ok(x && x.status === 'live' && x.price.gold > 0, id); for (const f of [x.previewImage, ...Object.values(x.assetOverrides), ...Object.values(x.cssVars).map((c) => /url\('([^']+)'\)/.exec(c)?.[1]).filter(Boolean)]) assert.ok(fs2.existsSync(new URL(`../../web-preview${f}`, import.meta.url)), f); } const k = p.id.slice(5); for (const n of 'abc') assert.ok(fs2.existsSync(new URL(`../../web-preview/assets/platform/hub/packs/sp_${k}_${n}.webp`, import.meta.url)), k + n); }
  const inside = new Set(g.list('khong-ai').flatMap((m) => m.odds.flatMap((o) => o.items))); assert.ok(!news.some((p) => p.items.some((id) => inside.has(id)))); }
console.log('Máy quay thưởng: đạt', JSON.stringify(count));
} finally { store.close?.(); fs.rmSync(DIR, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 }); }
