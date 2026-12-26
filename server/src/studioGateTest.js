/** Cửa vào Studio từ xa: ai vào được, cookie ra sao, mất quyền thì đóng ngay, phần nhạy cảm không mở từ xa. */
process.env.TUBAN_DB = ':memory:';
delete process.env.ADMIN_EMAILS;
const assert = (await import('node:assert/strict')).default;
const http = await import('node:http');
// Studio giả chọn cổng trống trước, rồi mới nạp phần gác cửa, vì phần đó đọc cổng ngay lúc nạp
const studio = http.createServer();
await new Promise((done) => studio.listen(0, '127.0.0.1', done));
const PORT = studio.address().port;
process.env.STUDIO_PORT = String(PORT);
const { hubStore } = await import('./db/hubStore.js');
const { OWNER_EMAIL } = await import('./profile/identity.js');
const { isAdminAccount } = await import('./security/rateLimit.js');
const { studioGate } = await import('./studioGate.js');
const { handleAdmin } = await import('../../studio/adminRoutes.js');
const pitch = await import('../../studio/public/lib/pitch-model.js').catch(() => null); // chỉ máy của chủ game có file này

const seen = [];
studio.on('request', async (req, res) => {
  seen.push(req);
  const readBodyJson = () => new Promise((done) => { let raw = ''; req.on('data', (c) => { raw += c; }).on('end', () => done(JSON.parse(raw || '{}'))); });
  if (req.url.includes('/content/')) { await handleAdmin(req, res, new URL(req.url, 'http://x'), { readBodyJson }); return; }
  let raw = ''; for await (const c of req) raw += c;
  res.setHeader('Content-Type', 'text/plain'); res.end(`studio ${req.method} ${req.url} ${raw}`);
});
const game = http.createServer((req, res) => { res.setHeader('Access-Control-Allow-Origin', '*'); if (!studioGate(req, res, new URL(req.url, 'http://x'))) res.end('game'); });
await new Promise((done) => game.listen(0, '127.0.0.1', done));
const base = `http://127.0.0.1:${game.address().port}`;
const call = async (path, { method = 'GET', token, cookie, headers = {}, body } = {}) => {
  const r = await fetch(base + path, { method, body, redirect: 'manual', headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(cookie ? { Cookie: cookie } : {}), ...headers } });
  return { status: r.status, text: await r.text(), h: r.headers };
};
const person = (name, change) => { const { token, account } = hubStore.findOrCreateGuest(name, {}); const u = hubStore.db.users.find((x) => x.id === account.user.id); Object.assign(u, change); return { token, u }; };

const owner = person('Chủ', { authProvider: 'google', verifiedAt: new Date().toISOString(), email: OWNER_EMAIL });
const guest = person('Khách', {});
const typed = person('Gõ email', { authProvider: 'google', verifiedAt: null, email: OWNER_EMAIL });
const other = person('Người khác', { authProvider: 'google', verifiedAt: new Date().toISOString(), email: 'ai-do@example.com' });

// Chỉ Google đã xác thực và đúng địa chỉ mới là quản trị viên
assert.equal(isAdminAccount({ user: owner.u }), true);
for (const who of [guest, typed, other]) {
  assert.equal(isAdminAccount({ user: who.u }), false);
  const r = await call('/studio/vao', { method: 'POST', token: who.token });
  assert.equal(r.status, 403); assert.equal(r.h.get('set-cookie'), null);
}
// Không có cookie thì không chạm được tới Studio, kể cả khi cầm mã phiên của chủ
for (const path of ['/studio/', '/studio/api/admin/players', '/studio/app.js', '/studio/..%2fapi/admin/players']) assert.equal((await call(path, { token: owner.token })).status, 401, path);
assert.match((await call('/studio/', { headers: { Accept: 'text/html' } })).text, /Cần mở từ trong game/);
assert.equal((await call('/studio/api/x', { cookie: 'tb_studio=sai' })).status, 401);
assert.equal(seen.length, 0, 'yêu cầu lạ lọt tới Studio');
assert.equal((await call('/studiox')).text, 'game');

const open = await call('/studio/vao', { method: 'POST', token: owner.token, headers: { 'X-Forwarded-Proto': 'https' } });
assert.equal(open.status, 200);
const set = open.h.get('set-cookie');
for (const word of ['HttpOnly', 'SameSite=Strict', 'Secure', 'Path=/studio']) assert.ok(set.includes(word), `cookie thiếu ${word}`);
assert.ok(!set.includes(owner.token), 'cookie lộ mã phiên');
const cookie = set.split(';')[0];

const page = await call('/studio/api/x?a=1', { cookie });
assert.equal(page.text, 'studio GET /api/x?a=1 ');
assert.equal(page.h.get('access-control-allow-origin'), null);
assert.equal(page.h.get('cache-control'), 'no-store');
const got = seen.at(-1).headers;
assert.equal(got.host, `localhost:${PORT}`); assert.equal(got['x-tuban-xa'], '1'); assert.equal(got.cookie, undefined); assert.equal(got.authorization, undefined);
assert.equal((await call('/studio/api/x', { method: 'POST', cookie, body: '{"a":1}' })).text, 'studio POST /api/x {"a":1}');
// Trang khác mượn cookie để ghi hộ thì bị chặn
assert.equal((await call('/studio/api/x', { method: 'POST', cookie, body: '{}', headers: { Origin: 'https://trang-la.example' } })).status, 403);
assert.equal((await call('/studio/api/x', { method: 'DELETE', cookie })).status, 405);

// Tài khoản nhận tiền và mã đăng nhập: xem hay sửa từ xa đều không được
for (const doc of ['payment', 'login']) {
  for (const method of ['GET', 'POST']) { const r = await call(`/studio/api/admin/content/${doc}`, { method, cookie, body: method === 'POST' ? '{}' : undefined }); assert.equal(r.status, 400); assert.match(r.text, /chỉ mở trên máy chủ/); }
}
assert.equal((await call('/studio/api/admin/content/missions', { cookie })).status, 200);

// Mất quyền hay đăng xuất là hết vào được ngay
owner.u.email = 'da-doi@example.com';
assert.equal((await call('/studio/api/x', { cookie })).status, 401);
owner.u.email = OWNER_EMAIL;
const again = (await call('/studio/vao', { method: 'POST', token: owner.token })).h.get('set-cookie').split(';')[0];
assert.equal((await call('/studio/api/x', { cookie: again })).status, 200);
hubStore.revokeToken(owner.token);
assert.equal((await call('/studio/api/x', { cookie: again })).status, 401);
const next = hubStore.findOrCreateGuest('Chủ 2', {}); Object.assign(hubStore.db.users.find((x) => x.id === next.account.user.id), { authProvider: 'google', verifiedAt: '2026-01-01', email: OWNER_EMAIL });
const third = (await call('/studio/vao', { method: 'POST', token: next.token })).h.get('set-cookie').split(';')[0];
await call('/studio/ra', { method: 'POST', cookie: third });
assert.equal((await call('/studio/api/x', { cookie: third })).status, 401);
// Studio tắt: báo rõ, không treo
const fourth = (await call('/studio/vao', { method: 'POST', token: next.token })).h.get('set-cookie').split(';')[0];
studio.closeAllConnections(); await new Promise((done) => studio.close(done));
assert.equal((await call('/studio/', { cookie: fourth })).status, 502);

// Bài toán gọi vốn: cộng trừ khớp nhau, phương án tốt không được kém phương án thận trọng
if (pitch) {
  const { run, valuesOf, CASES, FIELDS } = pitch;
  for (const [id] of CASES) {
    const a = valuesOf(id); const r = run(a, { start: 20 });
    assert.equal(r.rows.length, 36);
    const spent = r.years.reduce((n, y) => n + y.profit, 0);
    assert.ok(Math.abs(a.next * 1e6 + spent - r.rows.at(-1).cash) < 1, `${id}: tiền cuối kỳ lệch`);
    assert.ok(r.rows.slice(0, 6).every((x) => x.revenue === 0 && x.ads === 0), 'có doanh thu trước khi có giấy phép');
  }
  assert.equal(run(valuesOf('base')).post, null);
  assert.equal(run({ ...valuesOf('base'), ask: 5, share: 1 }).post, 500);
  const last = CASES.map(([id]) => run(valuesOf(id), { start: 20 }).rows.at(-1).profit);
  assert.ok(last[0] < last[1] && last[1] < last[2]);
  for (const f of FIELDS) for (const v of f.set || [f.all]) assert.ok(v >= f.min && v <= f.max, `${f.key} ngoài khoảng`);
}

console.log('✓ studioGateTest: cửa vào Studio và bài toán gọi vốn');
process.exit(0);
