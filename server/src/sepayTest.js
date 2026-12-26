/** Kiểm nhận tin SePay. node server/src/sepayTest.js. Không gọi ra mạng. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'tuban-sepay-'));
process.env.TUBAN_DB = path.join(DIR, 'test.sqlite');
const { store } = await import('./db/store.js');
const { hubStore: hub } = await import('./db/hubStore.js');
const { shopService: shop } = await import('./shop/shopService.js');
const { getContent } = await import('./content/hubContent.js');
const { cleanDoc } = await import('./content/hubSchema.js');
const { createVip } = await import('./shop/vip.js');
const { createSepay } = await import('./shop/sepay.js');

const KEY = 'khoa-thu-nghiem-0123456789abcdef';
let clock = Date.parse('2026-12-26T03:00:00Z');
let pay = { open: 'on', bankName: 'Ngân hàng thử', bin: '970436', account: '0011223344', holder: 'NGUOI THU', sepayKey: KEY, sepayToken: '' };
const content = (n) => (n === 'payment' ? pay : getContent(n)); const now = () => clock;
let calls = []; let remote = []; let status = 200;
const fetcher = async (url, init) => { calls.push({ url, init }); return { ok: status === 200, status, json: async () => ({ transactions: remote }) }; };
const vip = createVip({ hub, shop, now, content });
const make = () => createSepay({ hub, vip, content, now, fetcher, batch: (fn) => store.batch(fn) }); let sepay = make();
const gem = (id) => shop._walletOf(id, shop._record(id)).gem;
let n = 1000; const tin = (more) => ({ id: (n += 1), gateway: 'Vietcombank', transactionDate: '2026-12-26 10:00:00', accountNumber: '0011223344', subAccount: '', code: null, content: '', transferType: 'in', transferAmount: 20000, accumulated: 1, referenceCode: 'FT1', ...more });

try {
  const me = hub.findOrCreateGuest('Người nạp').account.user.id; hub.db.users.find((u) => u.id === me).email = 'thu@example.com';
  // Mã bí mật: đúng mới nghe; chưa cài mã thì không nghe ai
  assert.equal(sepay.trusted(`Apikey ${KEY}`), true); for (const bad of [undefined, '', 'Apikey', `Apikey ${KEY}x`, `Bearer ${KEY}`, KEY]) assert.equal(sepay.trusted(bad), false, String(bad)); pay = { ...pay, sepayKey: '' }; assert.equal(sepay.trusted('Apikey '), false); assert.equal(sepay.trusted('Apikey x'), false); assert.equal(vip.status(me).auto, false); pay = { ...pay, sepayKey: KEY }; assert.equal(vip.status(me).auto, true);
  assert.ok(!JSON.stringify([vip.status(me), vip.order(me, 'goi_20')]).includes(KEY), 'mã bí mật không ra máy người chơi');
  // Đủ tiền: cộng đúng một lần, kể cả gửi lại, kể cả khi máy chủ bật lại
  const a = vip.order(me, 'goi_20').order; const t = tin({ content: `MBVCB.123.${a.code.toLowerCase()} chuyen tien` });
  assert.equal(sepay.webhook(t), 'paid'); assert.equal(gem(me), 200); assert.equal(vip.levelOf(me), 1); assert.equal(sepay.webhook(t), 'dup'); sepay = make(); assert.equal(sepay.webhook(t), 'dup'); assert.equal(gem(me), 200); assert.throws(() => vip.approve(a.id), /đã cộng/);
  assert.equal(sepay.webhook(tin({ content: a.code })), 'again', 'chuyển hai lần cho một đơn thì để chủ game xử lý'); assert.equal(gem(me), 200);
  // Thiếu tiền, sai tài khoản, tiền ra: không cộng. Thừa tiền, ngân hàng chèn dấu cách, tài khoản ảo: cộng
  const b = vip.order(me, 'goi_50').order; assert.equal(sepay.webhook(tin({ content: b.code, transferAmount: 49999 })), 'short'); assert.equal(sepay.webhook(tin({ content: b.code, transferAmount: 50000, accountNumber: '999' })), 'account'); assert.equal(sepay.webhook(tin({ content: b.code, transferAmount: 50000, transferType: 'out' })), 'skip'); assert.equal(gem(me), 200);
  assert.equal(sepay.webhook(tin({ content: `${b.code.slice(0, 4)} ${b.code.slice(4)}`, transferAmount: 60000, accountNumber: '777', subAccount: '0011223344' })), 'paid'); assert.equal(gem(me), 200 + 520);
  // Chuyển khoản riêng của chủ game không bị lưu; mã gõ sai thì lưu để chủ game tìm
  const rows = hub.db.bankTx.length; assert.equal(sepay.webhook(tin({ content: 'me gui tien nha', transferAmount: 5000000 })), 'skip'); assert.equal(hub.db.bankTx.length, rows); assert.equal(sepay.webhook(tin({ content: 'TBKHONGCO nap' })), 'unknown'); assert.equal(hub.db.bankTx.length, rows + 1); assert.equal(sepay.webhook({}), 'skip');
  // Trả trễ sau khi đơn hết hạn hay đã hủy, tiền thật đã về nên vẫn cộng; đóng cổng cũng vậy
  const c = vip.order(me, 'goi_20').order; clock += 26 * 3_600_000; vip.status(me); assert.equal(hub.db.payOrders.find((o) => o.id === c.id).status, 'expired'); assert.equal(sepay.webhook(tin({ content: c.code })), 'paid');
  const d = vip.order(me, 'goi_20').order; vip.mark(me, d.id, 'cancel'); pay = { ...pay, open: 'off' }; assert.equal(sepay.webhook(tin({ content: d.code })), 'paid'); pay = { ...pay, open: 'on' }; assert.equal(gem(me), 200 + 520 + 400);
  // Trùng mã giao dịch nhưng khác số tiền (chế độ thử của SePay) thì không nuốt mất giao dịch thật
  const e = vip.order(me, 'goi_50').order; assert.equal(sepay.webhook(tin({ id: t.id, content: e.code, transferAmount: 50000 })), 'paid');
  // Hỏi bù: không có token hay không còn đơn chờ thì không gọi; có thì cộng đúng một lần, cùng mã giao dịch với webhook
  assert.equal(await sepay.catchUp({ force: true }), 0); pay = { ...pay, sepayToken: 'token-thu' }; assert.equal(await sepay.catchUp({ force: true }), 0); assert.equal(calls.length, 0);
  const f = vip.order(me, 'goi_100').order; const g0 = gem(me); remote = [{ id: '5001', transaction_date: '2026-12-27 12:00:00', account_number: '0011223344', sub_account: null, amount_in: '100000.00', amount_out: '0.00', transaction_content: f.code, reference_number: 'x', code: null }, { id: '5000', account_number: '0011223344', amount_in: '0.00', amount_out: '9000.00', transaction_content: f.code }];
  status = 429; assert.equal(await sepay.catchUp({ force: true }), 0); status = 200; assert.equal(await sepay.catchUp(), 0, 'chưa tới giờ hỏi lại'); clock += 60_000; assert.equal(await sepay.catchUp(), 1); assert.equal(gem(me), g0 + 1080); assert.match(calls.at(-1).url, /^https:\/\/my\.sepay\.vn\/userapi\/transactions\/list\?transaction_date_min=2026-12-27&/); assert.equal(calls.at(-1).init.headers.Authorization, 'Bearer token-thu');
  assert.equal(sepay.webhook(tin({ id: 5001, content: f.code, transferAmount: 100000 })), 'dup'); assert.equal(await sepay.catchUp({ force: true }), 0); assert.equal(gem(me), g0 + 1080);
  // Tài khoản không còn: ghi lại cho chủ game, không làm hỏng máy chủ
  const other = hub.findOrCreateGuest('Rời đi').account.user.id; hub.db.users.find((u) => u.id === other).email = 'b@example.com'; const h = vip.order(other, 'goi_20').order; hub.db.payOrders.find((o) => o.id === h.id).userId = 'khong-con'; assert.equal(sepay.webhook(tin({ content: h.code })), 'gone');
  // Ô nhập ở Studio
  assert.deepEqual(cleanDoc('payment', {}).sepayKey, ''); assert.throws(() => cleanDoc('payment', { sepayKey: 'ngan' }), /24 ký tự/); cleanDoc('payment', { sepayKey: KEY, sepayToken: 'ABC' });
  console.log('SePay: đạt');
} finally { store.close?.(); fs.rmSync(DIR, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 }); }
