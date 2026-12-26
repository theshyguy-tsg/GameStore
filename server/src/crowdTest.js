/**
 * Đông người: 1000 người ở sảnh, 150 bàn. Kiểm máy chủ còn nhẹ và mỗi người vẫn thấy đúng thứ của mình.
 * node server/src/crowdTest.js        node server/src/crowdTest.js do     chỉ in số đo
 */
process.env.TUBAN_DB = ':memory:';
const assert = (await import('node:assert/strict')).default;
const { loadCatalog } = await import('./dataLoader.js');
const { RoomManager } = await import('./roomManager.js');
const { hubStore } = await import('./db/hubStore.js');
const ONLY = process.argv[2] === 'do'; const N = 1000; const ROOMS = 150;
const { db } = hubStore; const rooms = new RoomManager(loadCatalog()); let bytes = 0; let tins = 0;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const ids = Array.from({ length: N }, (_, i) => `u_${i}`);
for (const [i, id] of ids.entries()) { db.users.push({ id, username: `nguoi${i}`, authProvider: 'google', coins: 0, ranks: {}, play: {} }); db.profiles.push({ userId: id, displayName: `Người ${i}`, avatarId: 'av_navy_01' }); }
for (let i = 0; i < N; i += 1) for (const k of [1, 7, 31]) db.friendships.push({ id: `f${i}_${k}`, fromUserId: ids[i], toUserId: ids[(i + k) % N], status: 'accepted' });
const client = (id) => { const c = { userId: id, last: {}, sendJson(m) { const s = JSON.stringify(m); bytes += s.length; tins += 1; this.last[m.type] = s; }, sendText(s, type) { bytes += s.length; tins += 1; this.last[type] = s; }, sendBinary() {}, ping() {}, terminate() {} }; return c; };
const got = (c, type) => (c.last[type] ? JSON.parse(c.last[type]) : null);
async function measure(name, fn) { await sleep(1900); bytes = 0; tins = 0; const t = performance.now(); await fn(); const now = performance.now() - t; await sleep(1900); const out = { name, ms: +now.toFixed(1), MB: +(bytes / 1048576).toFixed(2), tins }; console.log(`${name.padEnd(34)} ${String(out.ms).padStart(8)} ms   ${String(out.MB).padStart(8)} MB   ${tins} tin`); return out; }
const all = ids.map(client); const t0 = performance.now(); for (const c of all) rooms.registerClient(c); console.log(`${N} người vào lần lượt: ${(performance.now() - t0).toFixed(0)} ms, ${(bytes / 1048576).toFixed(0)} MB`);
const t1 = performance.now(); bytes = 0; const codes = []; for (let i = 0; i < ROOMS; i += 1) codes.push(rooms.createRoom(all[i], { userId: ids[i], gameId: i % 3 ? 'loan_bien' : 'co_caro', isPrivate: i % 10 === 9 }).code); console.log(`${ROOMS} bàn mở lần lượt: ${(performance.now() - t1).toFixed(0)} ms, ${(bytes / 1048576).toFixed(0)} MB`);
const extra = client('u_moi'); db.users.push({ id: 'u_moi', username: 'moi', coins: 0 }); db.profiles.push({ userId: 'u_moi', displayName: 'Mới' });
const come = await measure('một người mới vào sảnh', () => rooms.registerClient(extra));
const join = await measure('một người vào bàn', () => rooms.joinRoom(all[500], codes[1], { userId: ids[500] }));
const burst = await measure('20 người vào bàn cùng lúc', () => { for (let i = 0; i < 20; i += 1) rooms.joinRoom(all[600 + i], codes[1 + 3 * (i % 40) + 1], { userId: ids[600 + i] }); });
if (ONLY) process.exit(0);
assert.ok(come.MB < 1 && come.ms < 60, `người mới vào: ${come.MB} MB, ${come.ms} ms`);
assert.ok(join.MB < 9 && burst.MB < 14 && burst.ms < 700, `vào bàn: ${join.MB} MB, 20 người: ${burst.MB} MB trong ${burst.ms} ms`);
/* Mỗi người thấy đúng thứ của mình */
const own = got(all[0], 'rooms_list_update'); assert.equal(own.rooms[0].viewerSeat, 'active', 'bàn của mình đứng đầu'); assert.equal(own.rooms.length, 20); assert.equal(own.total, ROOMS);
const pal = got(all[999], 'rooms_list_update'); assert.ok(pal.rooms.some((r) => r.friend), 'bàn có bạn bè được đẩy lên');
assert.ok(!JSON.stringify(got(extra, 'presence_update')).includes('u_5'), 'không gửi danh sách ai đang có mặt');
assert.ok(got(extra, 'rooms_list_update').rooms.every((r) => !r.isPrivate || !r.code), 'bàn riêng tư không lộ mã');
/* Lọc, tìm, xem thêm */
const f = (o) => rooms.hall.find('u_moi', o);
assert.ok(f({ game: 'co_caro' }).rooms.every((r) => r.gameId === 'co_caro')); assert.equal(f({ game: 'co_caro' }).found, 50); assert.ok(f({ kind: 'open' }).rooms.every((r) => r.viewerSeat === 'join'));
const pages = [0, 50, 100].flatMap((offset) => f({ offset, limit: 50 }).rooms.map((r) => r.publicId)); assert.equal(new Set(pages).size, ROOMS, 'xem hết các trang thì đủ, không trùng');
assert.equal(f({ q: 'nguoi 14' }).found, 11, 'tìm không dấu theo tên chủ bàn'); assert.equal(f({ q: codes[3] }).rooms[0].code, codes[3]); assert.equal(f({ q: codes[9] }).found, 0, 'mã bàn riêng tư không tìm ra'); assert.equal(f({ limit: 9999 }).rooms.length, 50);
console.log('Đông người: đạt'); process.exit(0);
