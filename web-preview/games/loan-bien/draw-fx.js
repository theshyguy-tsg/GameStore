/**
 * Loạn Biển — Diễn cảnh rút bài: lá nhấc khỏi chồng, lật ngửa giữa đường, khoe mặt một nhịp rồi rơi vào tay.
 * Lá lấy từ bảng chọn (draw-panel.js) thì bay từ đúng chỗ của nó trên bảng: `rememberFrom` ghi lại trước khi gửi nước đi.
 */
import { isCalm, isEco } from '../../motion/level.js?v=20270128a';
import { renderCardBack } from './card/card-template.js?v=20270128a';
import { fxHome, motes, ring } from './fx/fx-stage.js?v=20270128a';

let origin = { at: 0, byUid: new Map(), rest: [] };
/** Ghi chỗ đang nằm của các lá trên bảng. `el`: lá úp vừa chạm, không biết mã nên dùng cho lá lạ đầu tiên về tay. */
export function rememberFrom(el) {
  const board = el.closest('.dp');
  if (!board) return;
  const boxOf = (n) => n.querySelector('.dp-face')?.getBoundingClientRect() || n.getBoundingClientRect();
  origin = {
    at: Date.now(),
    byUid: new Map([...board.querySelectorAll('.dp-slot[data-uid]')].filter((n) => n.dataset.uid).map((n) => [n.dataset.uid, boxOf(n)])),
    rest: el.classList.contains('dp-back') ? [el.getBoundingClientRect()] : [],
  };
}
/** Lá này bay từ đâu: { box, shown }. Có trên bảng thì từ đúng chỗ đó và đã ngửa sẵn, không có thì úp mặt từ chồng rút. */
export function takeFrom(uid, deck) {
  if (Date.now() - origin.at > 4000) return { box: deck, shown: false };
  const known = origin.byUid.get(uid);
  return known ? { box: known, shown: true } : { box: origin.rest.shift() || deck, shown: false };
}

/**
 * Lá mới về tay mình. `body` là lớp trong của lá đang nằm trong tay, `from` là khung nơi lá xuất phát.
 * Lá đi từ bảng thì đã ngửa sẵn, chỉ lướt về tay; lá từ chồng rút thì úp, tới giữa đường mới lật.
 */
export function drawToHand(body, from, { delay = 0, shown = false, onStart } = {}) {
  const r = body.parentElement.getBoundingClientRect();
  const w = body.offsetWidth || 100;
  const h = body.offsetHeight || w * 4 / 3;
  const dx = from.left + from.width / 2 - r.left - w / 2;
  const dy = from.top + from.height / 2 - r.top - h / 2;
  const s = Math.min(1.5, from.width / w);
  const eco = isEco();
  const ms = shown ? 560 : eco ? 620 : 900;
  if (onStart) setTimeout(onStart, delay);
  const at = (x, y, k, flip, tilt) => `perspective(900px) translate(${x}px, ${y}px) scale(${k}) rotateY(${flip}deg) rotate(${tilt}deg)`;
  let back = null;
  if (!shown) {
    back = document.createElement('div');
    back.className = 'hc-back';
    back.innerHTML = renderCardBack();
    body.append(back);
    body.classList.add('is-dealing');
  }
  const flip = shown ? 0 : 180;
  const up = Math.min(150, innerHeight * 0.17); // khoe mặt lá ngay trên khay rồi mới rơi vào tay
  const frames = [
    { transform: at(dx, dy, s, flip, shown ? 0 : -6), opacity: 0 },
    { transform: at(dx, dy - 12, s * 1.06, flip, shown ? 0 : -6), opacity: 1, offset: 0.08, easing: 'cubic-bezier(0.35, 0, 0.3, 1)' },
    ...(shown ? [] : [{ transform: at(dx * 0.42, dy * 0.5 - up * 0.45, 1.12, 96, 5), opacity: 1, offset: 0.42, easing: 'cubic-bezier(0.2, 0.6, 0.3, 1)' }]),
    { transform: at(dx * 0.05, -up * (shown ? 0.35 : 0.62), shown ? 1.06 : 1.2, 0, 2), opacity: 1, offset: 0.66 },
    { transform: at(0, -up * (shown ? 0.3 : 0.58), shown ? 1.05 : 1.2, 0, 1), opacity: 1, offset: shown ? 0.7 : 0.76, easing: 'cubic-bezier(0.5, 0, 0.75, 0.4)' },
    { transform: 'perspective(900px) translate(0, calc(var(--fan-y) * 1)) scale(1) rotateY(0deg) rotate(var(--fan-deg))', opacity: 1 },
  ];
  const run = body.animate(frames, { duration: ms, delay, fill: 'backwards' });
  run.onfinish = run.oncancel = () => { back?.remove(); body.classList.remove('is-dealing'); };
  if (!eco) setTimeout(() => { if (body.isConnected) motes({ x: r.left + w / 2, y: r.top + 6, n: 7, w: w * 0.9, h: 46, ms: 620, colors: ['255,226,140', '255,244,206'] }); }, delay + ms * 0.96);
  return ms;
}

/** Lá của người khác: bay úp từ chồng rút tới tàu họ, số lá trên ghế nảy lên khi lá tới nơi. */
export function drawToSeat({ from, to, chip, delay = 0, onStart }) {
  if (!from?.width || !to?.width || document.hidden) return;
  setTimeout(() => {
    onStart?.();
    const w = Math.max(46, Math.min(84, to.width * 0.62));
    const a = { x: from.left + from.width / 2, y: from.top + from.height / 2 };
    const b = { x: to.left + to.width / 2, y: to.top + to.height * 0.46 };
    const el = document.createElement('div');
    el.className = 'lb-fly-card';
    el.style.cssText = `left:${-w / 2}px;top:${-w * 0.667}px;width:${w}px;height:${w * 4 / 3}px`;
    el.innerHTML = `<div class="fly-body"><div class="fly-back">${renderCardBack()}</div></div>`;
    fxHome().appendChild(el);
    const lean = Math.max(-26, Math.min(26, (b.x - a.x) * 0.06));
    const arc = Math.min(70, 26 + Math.hypot(b.x - a.x, b.y - a.y) * 0.12);
    const at = (x, y, k, t, tip = 0) => `translate3d(${x}px, ${y}px, 0) scale(${k}) rotateX(${tip}deg) rotate(${t}deg)`;
    el.animate([
      { transform: at(a.x, a.y, from.width / w * 0.92, -5, 34), opacity: 0 },
      { transform: at(a.x, a.y - 18, from.width / w, -5, 20), opacity: 1, offset: 0.12, easing: 'cubic-bezier(0.35, 0, 0.35, 1)' },
      { transform: at((a.x + b.x) / 2, (a.y + b.y) / 2 - arc, 1.12, lean, 0), opacity: 1, offset: 0.52, easing: 'cubic-bezier(0.3, 0, 0.4, 1)' },
      { transform: at(b.x, b.y, 0.86, 0, 0), opacity: 1, offset: 0.88 },
      { transform: at(b.x, b.y + 5, 0.6, 0, 0), opacity: 0 },
    ], { duration: 820, fill: 'forwards' }).onfinish = () => el.remove();
    setTimeout(() => {
      chip?.animate?.([{ transform: 'scale(1)' }, { transform: 'scale(1.42)', filter: 'brightness(1.5)', offset: 0.35 }, { transform: 'scale(1)' }], { duration: 380, easing: 'cubic-bezier(0.2, 1.3, 0.4, 1)' });
      if (!isEco()) ring({ x: b.x, y: b.y, r: to.width * 0.5, ms: 340, width: 3, color: '255,226,150' });
    }, 700);
  }, delay);
}
export { isCalm };
