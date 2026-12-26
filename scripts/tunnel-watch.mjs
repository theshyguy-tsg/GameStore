/**
 * Canh đường hầm Cloudflare. Mạng trên máy chớp một nhịp là cloudflared mất cả bốn nhánh, rồi tự lùi dần 2, 4, 8… giây và mỗi lần thử treo tới 15 giây,
 * nên mạng đã khỏe mà tên miền còn đứng thêm cả phút. Ở đây: thấy mất hết nhánh mà mạng ra Cloudflare đã thông thì bật lại cloudflared ngay.
 */
import net from 'node:net';

export const METRICS = '127.0.0.1:20249';
const EDGE = [['region1.v2.argotunnel.com', 7844], ['region2.v2.argotunnel.com', 7844]];

/** Số nhánh đang nối, null khi cloudflared chưa trả lời. */
export const branches = () => fetch(`http://${METRICS}/ready`, { signal: AbortSignal.timeout(1500) }).then((r) => r.json()).then((j) => Number(j.readyConnections) || 0, () => null);
export const reach = (host, port, ms = 2500) => new Promise((done) => { const s = net.connect({ host, port, family: 4 }); const end = (ok) => { s.destroy(); done(ok); }; s.setTimeout(ms, () => end(false)).once('connect', () => end(true)).once('error', () => end(false)); });
const edgeOpen = async () => (await Promise.all(EDGE.map(([h, p]) => reach(h, p)))).some(Boolean);

/** Trả về hàm chạy mỗi nhịp. `patience`: để cloudflared tự lo chừng này đã; `rest`: hai lần bật lại cách nhau ít nhất chừng này. */
export function createWatch({ restart, say = () => {}, count = branches, open = edgeOpen, now = () => Date.now(), patience = 5000, rest = 30_000 }) {
  let downAt = 0; let good = 0; let kicked = -Infinity; let everUp = false; let busy = false;
  return async function beat() {
    if (busy) return; busy = true;
    try {
      const n = await count();
      if (n > 0) { if (downAt && everUp) say(`Đường hầm nối lại sau ${Math.round((now() - downAt) / 1000)} giây.`); everUp = true; downAt = 0; good = 0; return; }
      if (!downAt) { downAt = now(); good = 0; if (everUp) say('Đường hầm mất hết các nhánh.'); return; }
      if (now() - downAt < patience || now() - kicked < rest) return;
      good = (await open()) ? good + 1 : 0;
      if (good < 2) return; // thông hai nhịp liền mới tin
      if ((await count()) > 0) return;
      kicked = now(); good = 0; say('Mạng đã thông mà đường hầm chưa nối lại, bật lại ngay.'); restart();
    } finally { busy = false; }
  };
}
