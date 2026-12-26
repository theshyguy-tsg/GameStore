/**
 * Khung xem trước Bàn chơi (chạy trong iframe): chính là game, nối với máy chủ giả (fake-server.js) và một phòng mẫu
 * do luật thật sinh ra (/api/design/sample-play). Game đổi thiết kế thì khung này đổi theo, không có gì phải chụp lại.
 */
import { BASE } from '../lib/core.js';
import { loadGameStyles } from './game-styles.js';
import { setTheme as setGameTheme } from '../game/games/loan-bien/theme/theme-tokens.js';

const server = window.fakeServer;
const themeCss = document.createElement('style');
const own = document.createElement('style');
own.textContent = `
  .stage-spot { position: fixed; z-index: 99999; box-sizing: border-box; border: 3px solid #38bdf8; border-radius: 6px; box-shadow: 0 0 0 2px rgb(5 10 16 / 0.7), inset 0 0 0 2px rgb(5 10 16 / 0.5); pointer-events: none; }
  * { scrollbar-width: none !important; }
  #tb-toast-host { display: none !important; }`;
const app = document.getElementById('app');

const loadSample = async (players) => {
  const res = await fetch.real(`${BASE}/api/design/sample-play?players=${players}`).then((r) => r.json());
  if (!res.ok) throw new Error(res.error);
  return res;
};

let now = { scene: 'turn', players: 7 };
let samples = new Map();

/** Cảnh nào dùng phòng mẫu nào. Bảng kéo xuống là lượt của mình với tấm biển đang mở. */
const ROOM = { board: 'turn' };
/** Đồng hồ trong phòng mẫu luôn còn hơn nửa thời gian, để vòng đếm giờ trông như đang chơi. */
function fresh() {
  const scene = ROOM[now.scene] || now.scene;
  const msg = structuredClone(server.sample.scenes[scene]);
  const t = Date.now();
  msg.now = t;
  if (msg.turnDeadlineAt || scene === 'turn') msg.turnDeadlineAt = t + 24_000;
  if (msg.responseDeadlineAt || scene === 'response') msg.responseDeadlineAt = t + 24_000;
  if (msg.opening) msg.opening.leftMs = msg.opening.totalMs;
  return msg;
}
const push = (msg) => server.socket?.push(msg);
let shown = '';
let clock = null;
function play() {
  const key = `${ROOM[now.scene] || now.scene}:${now.players}`;
  if (shown && key !== shown) push({ type: 'left_room' });
  shown = key;
  push(fresh());
  const sign = document.querySelector('.mt-sign');
  if (sign && sign.classList.contains('is-open') !== (now.scene === 'board')) sign.click();
  clearInterval(clock);
  if (key.startsWith('turn') || key.startsWith('response')) clock = setInterval(() => push(fresh()), 12_000);
}

/** Mọi đường dẫn ảnh mà một phần tử đang vẽ, kể cả nền, viền và hai lớp phụ ::before ::after. */
function* paintedBy(el) {
  if (el.localName === 'img') yield el.currentSrc || el.src;
  for (const pseudo of [null, '::before', '::after']) {
    const css = getComputedStyle(el, pseudo);
    if (pseudo && css.content === 'none') continue;
    yield `${css.backgroundImage} ${css.borderImageSource} ${css.maskImage}`;
  }
}
const visible = (el) => { const r = el.getBoundingClientRect(); return r.width > 1 && r.height > 1 && r.bottom > 0 && r.right > 0 && r.top < innerHeight && r.left < innerWidth && el.checkVisibility({ opacityProperty: true, visibilityProperty: true }); };

window.tableStage = {
  async show(next) {
    now = { ...now, ...next };
    if (!samples.has(now.players)) samples.set(now.players, await loadSample(now.players));
    server.sample = samples.get(now.players);
    play();
  },
  /** `css` ghi đè biến màu và ảnh trong CSS, `theme` cho các ảnh mà mã game tự gắn vào thẻ <img>. */
  setTheme(css, theme) {
    themeCss.textContent = css;
    server.theme = theme;
    setGameTheme(theme);
    if (shown) push(fresh());
  },
  /** Khoanh những chỗ đang vẽ bằng ảnh có địa chỉ này. Trả về số chỗ thấy được. Gọi không kèm gì thì bỏ khoanh. */
  spot(url) {
    for (const mark of document.querySelectorAll('.stage-spot')) mark.remove();
    if (!url) return 0;
    const spots = [...app.querySelectorAll('*')].filter((el) => visible(el) && [...paintedBy(el)].some((s) => s.includes(url)));
    for (const el of spots) {
      const r = el.getBoundingClientRect();
      const mark = document.createElement('i');
      mark.className = 'stage-spot';
      mark.style.cssText = `left:${Math.max(3, r.left)}px;top:${Math.max(3, r.top)}px;width:${Math.min(innerWidth - 6, r.width)}px;height:${Math.min(innerHeight - 6, r.height)}px`;
      document.body.append(mark);
    }
    return spots.length;
  },
};

server.sample = await loadSample(now.players);
samples.set(now.players, server.sample);
await loadGameStyles(themeCss, own);
document.querySelector('link[href*="/theme.tokens.css"]')?.remove(); // bản đang chạy và bản nháp đều đi qua setTheme
await import('../game/app.js');
// Game mở đường nối sau khi hỏi xong tài khoản. Gửi phòng mẫu trước lúc đó là mất tin, khung kẹt ở sảnh
while (!document.querySelector('#app > *') || server.socket?.readyState !== 1 || !server.socket.onmessage) await new Promise((r) => { setTimeout(r, 40); });
window.stageReady = true;
