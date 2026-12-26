/**
 * Máy chủ giả cho khung xem trước Bàn chơi. Nạp trước mã game, thay ba thứ mà game dùng để nói chuyện với bên ngoài:
 * fetch, WebSocket và localStorage. Nhờ vậy game thật chạy được trong Studio mà không gọi tới tài khoản hay phòng nào.
 */
(() => {
  const realFetch = window.fetch.bind(window);
  const base = location.pathname.startsWith('/studio/') ? '/studio' : ''; // mở từ xa, xem lib/core.js
  const server = { sample: null, theme: null, socket: null };
  window.fakeServer = server;

  const store = new Map([['lb_token', 'xem-truoc']]);
  Object.defineProperty(window, 'localStorage', {
    value: {
      getItem: (k) => (store.has(k) ? store.get(k) : null),
      setItem: (k, v) => void store.set(k, String(v)),
      removeItem: (k) => void store.delete(k),
      clear: () => store.clear(),
    },
  });

  const API = {
    '/api/games': (s) => ({ games: s.games }),
    '/api/catalog': (s) => s.catalog,
    '/api/auth/config': () => ({ mode: 'off' }),
    '/api/auth/me': (s) => ({ account: s.account }),
    '/api/config/ui': (s) => ({ vars: s.ui, guides: [] }),
    '/api/shop/games': (s) => ({ games: Object.values(s.shop).map((x) => x.game) }),
    '/api/shop/catalog': (s, q) => ({ catalog: s.shop[q.get('game')].catalog }),
  };
  const json = (body) => new Response(JSON.stringify({ ok: true, ...body }), { headers: { 'Content-Type': 'application/json' } });
  const game = async (input, options) => {
    const url = new URL(typeof input === 'string' ? input : input.url, location.href);
    if (base && url.pathname.startsWith(`${base}/`)) url.pathname = url.pathname.slice(base.length);
    if (url.pathname.startsWith('/api/')) return json(API[url.pathname]?.(server.sample, url.searchParams) || {});
    if (url.pathname.endsWith('/design/theme.json') && server.theme) return json(server.theme);
    if (!url.pathname.startsWith('/game/') && !url.pathname.startsWith('/assets/')) url.pathname = `/game${url.pathname}`;
    if (url.pathname.startsWith('/game/')) url.pathname = base + url.pathname;
    return realFetch(url, { ...options, method: 'GET', body: undefined });
  };

  window.fetch = Object.assign(game, { real: realFetch });

  window.WebSocket = class FakeSocket {
    static CONNECTING = 0;
    static OPEN = 1;
    static CLOSING = 2;
    static CLOSED = 3;
    readyState = 0;
    constructor() {
      server.socket = this;
      setTimeout(() => { this.readyState = 1; this.onopen?.(); }, 0);
    }
    /** Người xem bấm gì thì bàn mẫu cũng đứng yên. Chỉ trả lời câu hỏi "còn đó không". */
    send(raw) { if (JSON.parse(raw).type === 'ping') this.push({ type: 'pong' }); }
    push(msg) { this.onmessage?.({ data: JSON.stringify(msg) }); }
    close() { this.readyState = 3; }
  };
})();
