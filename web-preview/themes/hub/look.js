/**
 * Đổi theme cho sảnh. Theme đang dùng nằm ở <html data-hub="…">, mọi CSS của theme viết dưới :root[data-hub='…'].
 *
 *  - Người chơi chọn trong Cài đặt; chưa chọn thì theo mặc định của chủ game (Studio, "Bộ khung giao diện"), không có nữa thì DEFAULT trong index.js.
 *  - Vào phòng chờ hay bàn chơi thì về theme gốc, vì mỗi trò có chất liệu riêng.
 *  - index.html đặt data-hub ngay từ đầu bằng đúng hai khóa localStorage dưới đây, nên không bị chớp theme cũ lúc mở trang.
 */
import { BASE, DEFAULT, LOOKS } from './index.js?v=20270131w';

const MINE = 'tb_hub_look';
const HOUSE = 'tb_hub_base'; // khóa cũ tb_hub_house còn ghi theme gỗ ở máy đã vào từ trước, nên không dùng nữa
const byId = (id) => LOOKS.find((l) => l.id === id);
const read = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const write = (k, v) => { try { if (v) localStorage.setItem(k, v); else localStorage.removeItem(k); } catch { /* trình duyệt chặn lưu trữ thì chỉ giữ trong trang này */ } };
let mine = read(MINE);
let house = read(HOUSE);
let inRoom = false;
let onChange = () => {};
let quiet = () => false;
const V = new URL(import.meta.url).searchParams.get('v') || '';

export const chosen = () => byId(mine) || byId(house) || byId(DEFAULT);
/** Theme đang thật sự hiện trên màn hình. */
export const look = () => (inRoom ? byId(BASE) : chosen());

function paint() {
  const now = look(); const root = document.documentElement;
  if (root.dataset.hub === now.id) return false;
  root.dataset.hub = now.id;
  if (!root.dataset.gameTheme) document.querySelector('meta[name="theme-color"]')?.setAttribute('content', now.themeColor);
  sky();
  return true;
}
/** `changed`: vẽ lại màn hình · `rest`: máy đang tiết kiệm pin thì không diễn sao băng. */
export function initLook({ changed, rest = quiet }) { onChange = changed; quiet = rest; paint(); sky(); }
export function chooseLook(id) { mine = byId(id) ? id : null; write(MINE, mine); if (paint()) onChange(); }
/** Mặc định của chủ game, do máy chủ gửi. */
export function setHouseLook(id) { house = byId(id) ? id : null; write(HOUSE, house); if (paint()) onChange(); }
/** Gọi trước mỗi lần vẽ. Không gọi onChange vì chính lần vẽ đó sẽ dùng theme mới. */
export function setPlace({ room }) { inRoom = Boolean(room); paint(); }

/** Icon chỉ theme mới có thì bộ gốc dùng hình gần nghĩa nhất. */
const STAND_IN = { shop: 'chest' };
export const iconUrl = (name) => { const l = look(); return l.icons && !l.iconsKeep?.includes(name) ? `${l.icons}/${name}.png?v=${V}` : `/assets/platform/icons/${STAND_IN[name] || name}.png?v=${V}`; };
export const markUrl = (key, base) => { const m = look().marks[key]; return m === undefined ? base : m && `${m}?v=${V}`; };
/** Logo của theme đang hiện. Theme chưa có logo riêng thì dùng bản vàng của theme mặc định. */
export const brandUrl = (small) => { const b = look().brand || byId(DEFAULT).brand; return `${small ? b.small : b.logo}?v=${V}`; };

/** Màu và cỡ do Studio duyệt chỉ áp cho theme có `studioVars`. */
export function setStudioVars(vars = {}) {
  let el = document.getElementById('hub-vars');
  if (!el) { el = document.createElement('style'); el.id = 'hub-vars'; document.head.append(el); }
  const css = Object.entries(vars).map(([k, v]) => `${k}:${v}`).join(';');
  el.textContent = LOOKS.filter((l) => l.studioVars).map((l) => `:root[data-hub='${l.id}']{${css}}`).join('\n');
}

/* ---------- Sao băng: một vệt ngắn, thưa, chỉ khi trang đang mở và máy không ở chế độ tiết kiệm ---------- */
let timer = null;
function sky() {
  clearTimeout(timer);
  if (!look().sky) return;
  const phone = document.documentElement.dataset.device === 'mobile';
  timer = setTimeout(() => {
    const { fx, perf } = document.documentElement.dataset;
    if (!(document.hidden || quiet() || fx === 'lite' || perf === 'eco' || matchMedia('(prefers-reduced-motion: reduce)').matches)) {
      const s = document.createElement('i'); s.className = 'hub-meteor'; s.style.setProperty('--x', `${20 + Math.random() * 70}vw`); s.style.setProperty('--y', `${4 + Math.random() * 26}vh`);
      s.addEventListener('animationend', () => s.remove()); document.body.append(s); setTimeout(() => s.remove(), 3000);
    }
    sky();
  }, (phone ? 22_000 : 9_000) + Math.random() * 9_000);
}
