/** Dải báo mất kết nối ở đáy màn hình: nói rõ do mạng của máy hay do đường tới máy chủ, đã chờ bao lâu, và cho thử lại ngay. Kiểu dáng: themes/features.css (.net-bar). */
const SHOW_MS = 1300; // nối lại nhanh hơn chừng này thì không cần báo
const SAY = {
  plain: 'Mất kết nối, đang nối lại. Chỗ của bạn vẫn giữ.',
  mine: 'Máy bạn mất mạng. Có mạng lại là vào tiếp ngay.',
  server: 'Máy chủ chập chờn, không do máy bạn. Đang nối lại.',
  restart: 'Máy chủ đang khởi động lại, bàn của bạn vẫn được giữ.',
  weak: 'Mạng yếu, đang chờ máy chủ trả lời.',
  back: 'Đã nối lại.',
};
export function createNetBar({ retry }) {
  const bar = document.querySelector('.net-bar'); const text = bar.querySelector('span'); const go = bar.querySelector('button');
  let since = 0; let shown = false; let timer = null; let hide = null; let why = 'plain'; let looks = 0;
  const paint = (mode, words) => { bar.dataset.mode = mode; if (text.textContent !== words) text.textContent = words; };
  const off = () => { delete bar.dataset.mode; };
  /** Trang /cdn-cgi/trace do Cloudflare trả lời, không đi qua đường hầm: tới được đó mà không tới được game thì lỗi không ở máy người chơi. */
  async function look() {
    if (navigator.onLine === false) { why = 'mine'; return; }
    try { const r = await fetch('/cdn-cgi/trace', { cache: 'no-store', signal: AbortSignal.timeout(4000) }); const t = await r.text(); if (since && why !== 'restart') why = r.ok && /^fl=/m.test(t) ? 'server' : 'plain'; } catch { if (since && why !== 'restart') why = 'mine'; }
  }
  function tick() {
    const ms = Date.now() - since; if (ms < SHOW_MS) return;
    if (navigator.onLine === false) why = 'mine';
    if (ms > 2000 + looks * 10_000) { looks += 1; void look(); }
    shown = true; const s = Math.floor(ms / 1000); go.hidden = s < 6;
    paint('down', s < 8 ? SAY[why] : `${SAY[why]} (${s} giây)`);
  }
  go.addEventListener('click', () => { go.blur(); retry(); });
  return {
    down() { if (since) return; clearTimeout(hide); since = Date.now(); shown = false; looks = 0; go.hidden = true; off(); clearInterval(timer); timer = setInterval(tick, 500); },
    up() { clearInterval(timer); const was = shown; since = 0; shown = false; why = 'plain'; go.hidden = true; if (!was) return off(); paint('back', SAY.back); hide = setTimeout(off, 1800); return undefined; },
    weak(on) { if (since) return; if (on) paint('weak', SAY.weak); else if (bar.dataset.mode === 'weak') off(); },
    restarting() { why = 'restart'; },
  };
}
