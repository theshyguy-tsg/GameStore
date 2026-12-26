/** Kiểm đường truyền: tin nén qua WebSocket và người canh đường hầm. node server/src/netTest.js. Không gọi ra Internet. */
import assert from 'node:assert/strict';
import http from 'node:http';
import net from 'node:net';
import zlib from 'node:zlib';
import { attachWebSocket } from './wsServer.js';
import { createWatch } from '../../scripts/tunnel-watch.mjs';

const server = http.createServer(); let last = null; const got = [];
attachWebSocket(server, (c) => { last = c; c.on('message', (m) => { got.push(m); c.sendJson(JSON.parse(m)); }); c.on('binary', (b) => c.sendBinary(b)); });
await new Promise((r) => server.listen(0, '127.0.0.1', r)); const { port } = server.address();
const open = (path) => new Promise((done, fail) => { const w = new WebSocket(`ws://127.0.0.1:${port}${path}`); w.binaryType = 'arraybuffer'; w.onopen = () => done(w); w.onerror = () => fail(new Error('không nối được')); });
const ask = (w, v) => new Promise((done) => { w.onmessage = (e) => done(e.data); w.send(v); });
const big = JSON.stringify({ type: 'thu', chu: 'Đô Đốc và Hải Tặc, '.repeat(700) });
const wire = async (w, v) => { const from = last.socket.bytesWritten; const back = await ask(w, v); return [back, last.socket.bytesWritten - from]; };

// Xin nén thì nén, chữ tiếng Việt về nguyên vẹn; không xin thì đi bản thường
const z = await open('/ws?z=1'); assert.equal(z.extensions.includes('permessage-deflate'), true); const [a, small] = await wire(z, big); assert.equal(a, big); assert.ok(small < big.length / 5, `nén còn ${small}`);
assert.equal(await ask(z, '{"type":"ping"}'), '{"type":"ping"}'); for (let i = 0; i < 40; i += 1) assert.equal(await ask(z, big), big);
const voice = new Uint8Array(500).map((_, i) => i % 251); assert.deepEqual(new Uint8Array(await ask(z, voice)), voice, 'gói tiếng nói không bị hỏng');
const plain = await open('/ws'); assert.equal(plain.extensions, ''); const [b, full] = await wire(plain, big); assert.equal(b, big); assert.ok(full > big.length);
// Tin nén bung ra quá cỡ hoặc hỏng thì cắt người đó, máy chủ vẫn sống
const raw = (body) => new Promise((done) => { const s = net.connect(port, '127.0.0.1', () => s.write('GET /ws?z=1 HTTP/1.1\r\nHost: x\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==\r\nSec-WebSocket-Version: 13\r\nSec-WebSocket-Extensions: permessage-deflate\r\n\r\n')); s.once('data', () => { const h = Buffer.alloc(8); h[0] = 0xc1; h[1] = 0xfe; h.writeUInt16BE(body.length, 2); s.write(Buffer.concat([h, body])); }); s.on('close', () => done('đóng')).on('error', () => {}); });
const bomb = zlib.deflateRawSync(Buffer.alloc(8_000_000), { finishFlush: zlib.constants.Z_SYNC_FLUSH }).subarray(0, -4); assert.ok(bomb.length < 60_000); assert.equal(await raw(bomb), 'đóng'); assert.equal(await raw(Buffer.from('khong phai tin nen')), 'đóng'); assert.equal(await ask(z, '{"type":"con_song"}'), '{"type":"con_song"}');
z.close(); plain.close(); server.close(); server.closeAllConnections?.();

// Người canh đường hầm
let t = 0; let n = 4; let way = false; const kicks = []; const said = []; const beat = createWatch({ restart: () => kicks.push(t), say: (x) => said.push(x), count: async () => n, open: async () => way, now: () => t });
const run = async (secs) => { for (let i = 0; i < secs; i += 2) { t += 2000; await beat(); } };
await run(20); assert.equal(kicks.length, 0); n = 0; await run(30); assert.equal(kicks.length, 0, 'mạng còn đứt thì không bật lại cho phí'); way = true; await run(4); assert.equal(kicks.length, 1, 'mạng thông là bật lại trong 4 giây'); await run(24); assert.equal(kicks.length, 1, 'không bật lại dồn dập'); await run(12); assert.equal(kicks.length, 2); n = 4; await run(4); assert.match(said.at(-1), /nối lại sau \d+ giây/); const before = kicks.length; n = null; await run(4); n = 2; await run(20); assert.equal(kicks.length, before, 'chớp ngắn tự khỏi thì để yên');
console.log('Đường truyền: đạt');
process.exit(0);
