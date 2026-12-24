/**
 * Chuyển cảnh giữa các màn lớn. Một nơi điều khiển, mỗi trò một file cảnh (catalog.js), màu và chữ ở themes/transitions.css.
 *
 *   play({ slug, moment, swap, box, title, sub, tint })
 *     1. che   cảnh phủ dần kín màn hình, hộp game bay vào giữa
 *     2. đổi   gọi `swap()` để vẽ màn mới ở phía sau, chờ ảnh của màn mới tải xong
 *     3. mở    cảnh rút đi, hộp game đáp xuống đúng chỗ của nó ở màn mới
 *   prepare(slug, moment)   dựng trước khi người chơi rê chuột hay chạm vào hộp
 *   isCovering()            đang che: app hoãn vẽ, để màn mới không ló ra trước lúc
 *
 * Chạm vào màn hình lúc đang chạy thì cảnh đi nhanh gấp ba. Máy bật giảm chuyển động hoặc không có WebGL thì chỉ mờ dần.
 */
import { isCalm } from '../motion/level.js?v=20270127a';
import { sceneOf } from './catalog.js?v=20270127a';
import { draw, mount, ready } from './stage.js?v=20270127a';

const FADE = { cover: 170, hold: 0, reveal: 220 };
const START_WAIT = 380; // cảnh chưa dựng xong thì chờ tối đa chừng này rồi dùng mờ dần
const IMAGE_WAIT = 700;

let live = null; // { phase }
export const isCovering = () => live?.phase === 'cover';
export const isPlaying = () => Boolean(live);

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const rgb = (hex) => { const n = parseInt(String(hex || '#d9a33c').slice(1), 16); return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]; };

export async function prepare(slug, moment = 'open') {
  if (isCalm()) return null;
  const scene = await sceneOf(slug, moment).catch(() => null);
  return scene && { scene, built: await ready(scene) };
}

/** Chờ ảnh đang nằm trong khung nhìn của màn mới, để lúc mở ra không thấy ảnh hiện dần. */
function imagesIn(root = document) {
  const seen = [...root.images].filter((i) => !i.complete && i.src && i.getBoundingClientRect().top < innerHeight && i.offsetWidth > 60);
  return Promise.race([Promise.all(seen.map((i) => i.decode().catch(() => {}))), wait(IMAGE_WAIT)]);
}

const centre = (r) => [r.left + r.width / 2, r.top + r.height / 2];
/** Hộp game bay từ kệ vào giữa màn, đứng đó lúc đổi màn, rồi đáp xuống chỗ mới (`land`). */
function flyBox(host, { src, from }, how = {}) {
  const img = Object.assign(new Image(), { src, alt: '', className: 'tr-box' });
  const w = Math.min(innerWidth * 0.5, innerHeight * 0.34, 300);
  const h = from ? (w * from.height) / from.width : w * 1.3;
  Object.assign(img.style, { width: `${w}px`, height: `${h}px`, left: `${(innerWidth - w) / 2}px`, top: `${innerHeight * 0.44 - h / 2}px` });
  host.append(img);
  const mid = [innerWidth / 2, innerHeight * 0.44];
  const at = from ? centre(from) : [mid[0], innerHeight * 1.2];
  const start = `translate(${at[0] - mid[0]}px, ${at[1] - mid[1]}px) scale(${from ? from.width / w : 0.6})`;
  const lift = how.lift ?? 0.08;
  img.animate([
    { transform: start, offset: 0 },
    { transform: `translate(${(at[0] - mid[0]) * 0.35}px, ${(at[1] - mid[1]) * 0.35 - innerHeight * lift}px) scale(1.02) rotate(${how.tilt ?? -5}deg)`, offset: 0.55, easing: 'cubic-bezier(0.4, 0, 0.4, 1)' },
    { transform: 'none', offset: 1 },
  ], { duration: how.ms, easing: 'cubic-bezier(0.3, 0, 0.3, 1)', fill: 'both' });
  return {
    land(target, ms) {
      const r = target?.getBoundingClientRect();
      const seen = r && r.width > 20 && r.bottom > 0 && r.top < innerHeight;
      if (seen) { target.style.visibility = 'hidden'; }
      const [x, y] = seen ? centre(r) : mid;
      const end = img.animate([{ transform: 'none', opacity: 1 }, { transform: seen ? `translate(${x - mid[0]}px, ${y - mid[1]}px) scale(${r.width / w}, ${r.height / h})` : 'scale(1.25)', opacity: seen ? 1 : 0 }], { duration: ms * 0.86, easing: 'cubic-bezier(0.5, 0, 0.15, 1)', fill: 'both' });
      return end.finished.catch(() => {}).then(() => { if (seen) target.style.visibility = ''; img.remove(); });
    },
  };
}

/**
 * `box`: { src, from: DOMRect, land: () => phần tử ảnh ở màn mới }. `title`: chữ hoặc { img, alt }.
 * Trả về khi cảnh đã xong. Đang có cảnh khác thì chỉ gọi `swap` ngay.
 */
export async function play({ slug, moment = 'open', swap, box = null, title = null, sub = '', tint = '' }) {
  if (live) return swap();
  live = { phase: 'cover', fast: 1 };
  const me = live;
  const host = Object.assign(document.createElement('div'), { className: 'tr-host' });
  host.setAttribute('aria-hidden', 'true');
  let quick = false;
  const hurry = () => { me.fast = 3; for (const a of host.getAnimations({ subtree: true })) a.playbackRate = 3; };
  try {
    const got = await Promise.race([prepare(slug, moment), wait(START_WAIT).then(() => null)]);
    const scene = got?.built ? got.scene : null;
    const times = scene || FADE;
    document.body.append(host);
    if (scene) mount(host); else { quick = true; host.classList.add('is-plain'); }
    host.addEventListener('pointerdown', hurry);
    if (title && scene) {
      const el = document.createElement('div');
      el.className = 'tr-title';
      if (title.img) el.append(Object.assign(new Image(), { src: title.img, alt: '' })); else el.append(Object.assign(document.createElement('b'), { textContent: title }));
      if (sub) el.append(Object.assign(document.createElement('small'), { textContent: sub }));
      el.style.animationDelay = `${times.cover * 0.55}ms`;
      host.append(el);
    }
    const flying = box?.src && scene ? flyBox(host, box, { ms: times.cover, ...scene.box }) : null;

    const color = rgb(tint);
    let time = 0;
    /** Chạy một chặng, `step` nhận tiến độ 0 → 1. */
    const run = (ms, step) => new Promise((done) => {
      let at = 0; let last = performance.now();
      const tick = (now) => {
        const dt = Math.min(48, now - last) * me.fast; last = now; at += dt; time += dt / 1000;
        step(Math.min(1, at / ms));
        if (at < ms) requestAnimationFrame(tick); else done();
      };
      requestAnimationFrame(tick);
    });
    const paint = (t, r) => (scene ? draw(got.built, { t, r, time, tint: color }) : (host.style.opacity = r ? 1 - r : t));
    await run(times.cover, (k) => paint(k, 0));

    me.phase = 'swap';
    await swap();
    if (!quick) {
      const settled = Promise.all([imagesIn(), run(times.hold, () => paint(1, 0))]);
      let more = true; settled.then(() => { more = false; });
      while (more) await run(40, () => paint(1, 0));
    }
    host.classList.add('is-leaving');
    me.phase = 'reveal';
    await Promise.all([run(times.reveal, (k) => paint(1, Math.max(0.0001, k))), flying?.land(box.land?.(), times.reveal / me.fast)]);
  } finally {
    host.remove();
    if (live === me) live = null;
    if (me.phase === 'cover') await swap(); // cảnh hỏng giữa chừng thì vẫn phải sang màn mới
  }
}
