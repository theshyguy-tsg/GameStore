/** Bảng API: quyền của từng đường, máy khách chỉ gọi đường có thật, tài liệu khớp code. */
process.env.TUBAN_DB = ':memory:';
const assert = (await import('node:assert/strict')).default;
const { createServer } = await import('node:http');
const { readFileSync, readdirSync, unlinkSync } = await import('node:fs');
const { loadCatalog } = await import('./dataLoader.js');
const { RoomManager } = await import('./roomManager.js');
const { createApi, listRoutes, PARTS } = await import('./api/router.js');
const { LOBBY, IN_ROOM } = await import('./api/socket.js');
const { apiDocs, FILE } = await import('../../scripts/api-docs.mjs');

const catalog = loadCatalog();
const api = createApi({ rooms: new RoomManager(catalog), catalog, gameModules: [] });
const server = createServer((req, res) => api(req, res, new URL(req.url, 'http://localhost')));
await new Promise((done) => server.listen(0, '127.0.0.1', done));
const base = `http://127.0.0.1:${server.address().port}`;
const call = async (method, path, { token, body, text } = {}) => {
  const r = await fetch(base + path, { method, headers: token ? { Authorization: `Bearer ${token}` } : {}, body: method === 'GET' ? undefined : text ?? JSON.stringify(body || {}) });
  return { status: r.status, json: await r.json() };
};
const routes = listRoutes(); // trùng đường thì dừng ngay ở đây

// Khai báo đủ và đúng
for (const r of routes) {
  assert.ok(['all', 'user', 'admin'].includes(r.who), `${r.path} chưa ghi ai được gọi`);
  assert.ok(r.about && typeof r.run === 'function', `${r.path} thiếu mô tả hoặc việc`);
  if (r.part === 'ops') assert.equal(r.who, 'admin', `${r.path} phải là đường của chủ game`);
}

// Quyền: mỗi đường cần đăng nhập phải chặn người lạ và mã phiên giả, đường của chủ game phải chặn người chơi thường
const guest = (await call('POST', '/api/auth/guest', { body: { displayName: 'Thử API' } })).json;
assert.ok(guest.ok && guest.token);
for (const r of routes.filter((x) => x.who !== 'all')) {
  const path = r.path.replace(/:\w+/g, 'abc');
  for (const token of [undefined, 'ma-gia']) assert.equal((await call(r.method, path, { token })).status, 401, `${r.method} ${path} không chặn người lạ`);
  if (r.who === 'admin') assert.equal((await call(r.method, path, { token: guest.token })).status, 403, `${r.method} ${path} không chặn người chơi thường`);
}

// Dạng câu trả lời
assert.equal((await call('GET', '/api/khong-co')).status, 404);
assert.equal((await call('POST', '/api/friends/request', { token: guest.token, text: '{hỏng' })).status, 400);
const broken = await call('POST', '/api/friends/request', { token: guest.token, body: { username: 'khong-co-ai' } });
assert.ok(broken.status === 400 && broken.json.ok === false && broken.json.error);

// Gọi dồn dập bị chặn, người khác không bị vạ lây
const other = (await call('POST', '/api/auth/guest', { body: { displayName: 'Người khác' } })).json.token;
const [max] = routes.find((r) => r.path === '/api/gift/redeem').limit;
for (let i = 0; i < max; i++) assert.notEqual((await call('POST', '/api/gift/redeem', { token: guest.token, body: { code: 'SAI' } })).status, 429);
assert.equal((await call('POST', '/api/gift/redeem', { token: guest.token, body: { code: 'SAI' } })).status, 429);
assert.notEqual((await call('POST', '/api/gift/redeem', { token: other, body: { code: 'SAI' } })).status, 429);

// Ảnh riêng: khách bị từ chối, tài khoản Google tải lên được, tệp giả bị chặn
const { hubStore } = await import('./db/hubStore.js');
const { isR2Enabled } = await import('./storage/r2Storage.js');
if (!isR2Enabled()) {
  const photo = readFileSync(new URL('../../web-preview/assets/games/loan-bien/roles/role_marshal.webp', import.meta.url));
  const send = (data) => call('POST', '/api/profile/avatar', { token: other, body: { dataUrl: `data:image/webp;base64,${data.toString('base64')}` } });
  assert.equal((await send(photo)).status, 403);
  hubStore.db.users.find((u) => u.id === hubStore.getUserByToken(other).user.id).authProvider = 'google';
  assert.equal((await send(Buffer.from('không phải ảnh'))).status, 400);
  const { status, json } = await send(photo);
  assert.ok(status === 200 && json.account.profile.customAvatarUrl === json.avatarUrl && json.account.profile.avatarId === `custom:${json.avatarUrl}`, json.error);
  unlinkSync(new URL(`../../web-preview${json.avatarUrl}`, import.meta.url)); // dọn ảnh thử
}

// Máy khách chỉ dùng đường và loại tin có thật
const web = new URL('../../web-preview/', import.meta.url);
const files = readdirSync(web, { recursive: true }).map(String).filter((f) => f.endsWith('.js') && !f.includes('assets') && !f.includes('node_modules'));
const code = files.map((f) => readFileSync(new URL(f.replaceAll('\\', '/'), web), 'utf8')).join('\n');
const paths = new Set([...code.matchAll(/['"`](\/api\/[\w/-]*)/g)].map((m) => m[1]));
for (const p of paths) assert.ok(routes.some((r) => r.path === p || (p.endsWith('/') && r.path.startsWith(`${p}:`))), `Máy khách gọi ${p} nhưng máy chủ không có`);
const types = new Set([...code.matchAll(/(?:wsSend|\.send|\bsend)\(\{\s*type:\s*'(\w+)'/g)].map((m) => m[1]));
for (const t of types) assert.ok(t === 'ping' || LOBBY[t] || IN_ROOM[t], `Máy khách gửi "${t}" nhưng máy chủ không có`);
const engine = ['./roomManager.js', './voice.js', './social/calls.js', './games/loan-bien.js', './games/co-caro/index.js', './games/tac-ke/index.js', './games/ban-tau/index.js'].map((f) => readFileSync(new URL(f, import.meta.url), 'utf8')).join('\n');
for (const t of Object.keys(IN_ROOM)) assert.ok(engine.includes(`'${t}'`), `Bảng tin ghi "${t}" nhưng máy chủ không xử lý`);
assert.deepEqual(Object.keys(LOBBY).filter((t) => IN_ROOM[t]), [], 'một loại tin nằm ở hai bảng');

assert.equal(readFileSync(FILE, 'utf8').replaceAll('\r\n', '\n'), await apiDocs(), 'docs/API.md đã cũ, chạy: node scripts/api-docs.mjs');

console.log(`API: ${PARTS.length} phần, ${routes.length} đường, máy khách dùng ${paths.size} đường và ${types.size} loại tin. Đạt.`);
server.close();
process.exit(0);
