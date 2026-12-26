/**
 * Loạn Biển — Máy vẽ hiệu ứng: một tấm canvas phủ lên bàn, chỉ chạy khi còn hiệu ứng, vẽ theo độ nét thật của màn hình.
 * Không biết gì về luật chơi. Kịch bản nằm ở combatFx.js, hình và thông số ở fx-config.js.
 */
import { frameGap } from '../../../motion/saver.js?v=20270131w';
import { sure } from '../../../components/image-guard.js?v=20270131w';
import { isCalm, isEco } from '../../../motion/level.js?v=20270131w';
import { FREEZE_MS, SHEETS, SLOW, TONES } from './fx-config.js?v=20270131w';

const images = new Map();
export const imageOf = (name) => { const i = images.get(name); return i?.complete && i.naturalWidth ? i : null; };
let canvas = null;
let ctx = null;
let scale = 1;
let items = [];
let ticking = 0;
let last = 0;
let lag = 0; // tổng thời gian đã khựng hình
let stopUntil = 0;
/** Đồng hồ của máy vẽ: đứng lại khi khựng hình. */
const clock = () => performance.now() - lag;
/** Khựng cả màn hiệu ứng một nhịp ngắn lúc trúng đòn, cho đòn có sức nặng. */
export function freeze(ms) { if (!isEco() && !isCalm()) stopUntil = performance.now() + ms; }

export { isCalm, isEco };

/** Tải sẵn hình lúc vào trận để phát bắn đầu tiên không bị trống. */
export function preloadFx(urlOf) {
  for (const [name, s] of Object.entries(SHEETS)) {
    if (images.has(name)) continue;
    images.set(name, sure(urlOf(s.file)));
  }
}

/** Hình có sẵn khác (biểu tượng khiên của lá bài). */
export function extraImage(url) {
  if (!images.has(url)) {
    images.set(url, sure(url));
  }
  return url;
}

function fit() {
  scale = Math.min(window.devicePixelRatio || 1, isEco() ? 1.5 : 2);
  const w = Math.round(window.innerWidth * scale);
  const h = Math.round(window.innerHeight * scale);
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
}

addEventListener('resize', () => { if (canvas?.isConnected) fit(); }); // xoay máy giữa lúc đang diễn mà không đo lại thì hình bị kéo méo

/**
 * Nơi chứa mọi thứ đang bay: trong trận là một lớp nằm TRÊN ghế và chồng bài nhưng DƯỚI mọi bảng (thứ tự lớp ở match.css), nên mở hướng dẫn,
 * chat hay bảng chọn thì đòn đánh không đè lên. Ngoài trận thì phủ cả trang.
 */
export function fxHome() {
  const arena = document.querySelector('.tb-expanded-arena');
  if (!arena) return document.body;
  let home = arena.querySelector(':scope > .lb-fx-home');
  if (!home) {
    home = document.createElement('div');
    home.className = 'lb-fx-home';
    arena.append(home);
  }
  return home;
}

function wake() {
  const home = fxHome();
  if (canvas?.isConnected && canvas.parentNode !== home) home.appendChild(canvas);
  if (!canvas?.isConnected) {
    canvas = document.createElement('canvas');
    canvas.className = 'lb-fx-stage';
    canvas.setAttribute('aria-hidden', 'true');
    home.appendChild(canvas);
    ctx = canvas.getContext('2d');
  }
  if (ticking) return;
  fit();
  last = performance.now();
  ticking = requestAnimationFrame(tick);
}

function tick(real) {
  if (real - last < frameGap()) { ticking = requestAnimationFrame(tick); return; } // máy 120Hz không cần vẽ gấp đôi
  const step = Math.max(0, real - last);
  last = real;
  const still = real < stopUntil;
  if (still) lag += step;
  const dt = still ? 0 : Math.min(48, step) / 1000;
  const now = real - lag;
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
  const live = items;
  items = [];
  for (const it of live) {
    const t = (now - it.from) / it.ms;
    if (t < 0) { items.push(it); continue; }
    if (t < 1) {
      ctx.save();
      const over = it.draw(ctx, t, it.exact ? dt : dt / SLOW) === false; // tự xin kết thúc sớm
      ctx.restore();
      if (!over) items.push(it);
    } else it.end?.();
  }
  ticking = items.length ? requestAnimationFrame(tick) : 0;
  if (!ticking) ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
}

/* ---------- Món "Hiệu ứng khai hỏa" của người bắn ---------- */
let skin = null;
const canTint = typeof CanvasRenderingContext2D !== 'undefined' && 'filter' in CanvasRenderingContext2D.prototype; // Safari cũ không nhuộm được, vẫn còn hạt bắn tung
/** Mọi hiệu ứng tạo ra trong `fn` mang màu của món này. `look`: { tint, art } hoặc null. */
export function withSkin(look, fn) { const old = skin; skin = look; try { return fn(); } finally { skin = old; } }
/** Hình riêng của món văng tung từ điểm trúng đích rồi rơi xuống: kẹo gậy, mảnh băng, cánh sen, đầu lâu, đồng vàng. */
export function scatter(url, { x, y, n = 14, r = 60, delay = 0 }) {
  extraImage(url); const many = isEco() ? Math.ceil(n / 2) : n;
  const bits = Array.from({ length: many }, (_, i) => { const a = -Math.PI / 2 + (i / many - 0.5) * 4.6 + (Math.random() - 0.5) * 0.5; const v = 170 + Math.random() * 300; return { vx: Math.cos(a) * v, vy: Math.sin(a) * v - 90, d: r * (0.26 + Math.random() * 0.26), spin: (Math.random() - 0.5) * 11, at: Math.random() * 6 }; });
  add({ ms: 1150, delay, draw(c, t) { const img = imageOf(url); if (!img) return; c.filter = 'none'; const s = t * 1.5; for (const b of bits) { c.save(); c.globalAlpha = Math.min(1, (1 - t) * 3); c.translate(x + b.vx * s * 0.72, y + b.vy * s * 0.72 + 430 * s * s * 0.5); c.rotate(b.at + b.spin * s); const d = b.d * Math.min(1, 0.3 + t * 7); c.drawImage(img, -d / 2, -d / 2, d, d); c.restore(); } } });
}

/** Thêm một hiệu ứng. `draw(ctx, t, dt)` với t chạy từ 0 tới 1. `exact`: đúng số mili giây đã cho, không kéo dài theo SLOW. */
export function add({ ms, delay = 0, draw, end, exact = false }) {
  const tint = skin?.tint && canTint ? skin.tint : null; // nhớ màu của người bắn ngay lúc tạo, vì hình còn vẽ tiếp sau khi withSkin đã xong
  items.push({ from: clock() + delay, ms: exact ? ms : ms * SLOW, draw: tint ? (c, t, dt) => { c.filter = tint; return draw(c, t, dt); } : draw, end, exact });
  wake();
}

export function clearFx() {
  items = [];
}

/** Số mili giây còn lại của hiệu ứng ngắn đang chạy trên canvas (bỏ qua vật treo dài hạn như lồng/mìn chờ rút bài). */
export function activeFxRemainingMs() {
  if (!items.length || document.hidden) return 0;
  const now = clock();
  const stopLeft = Math.max(0, stopUntil - performance.now());
  let maxLeft = 0;
  for (const it of items) {
    if (it.ms >= 30000) continue; // stake chờ rút bài
    const left = it.from + it.ms - now;
    if (left > maxLeft) maxLeft = left;
  }
  return maxLeft > 0 ? Math.ceil(maxLeft + stopLeft) : 0;
}

export const easeOut = (t) => 1 - (1 - t) ** 3;
const rnd = (a, b) => a + Math.random() * (b - a);

/** Vẽ một khung hình quanh gốc toạ độ hiện tại. */
export function frame(c, name, index, w, h) {
  const img = images.get(name);
  if (!img?.complete || !img.naturalWidth) return;
  const s = SHEETS[name];
  if (!s) return void c.drawImage(img, -w / 2, -h / 2, w, h);
  const i = Math.max(0, Math.min(s.count - 1, index));
  const k = img.naturalWidth / (s.cols * s.w); // bộ ảnh nhẹ cho điện thoại nhỏ bằng nửa bản gốc, lưới khung vẫn như cũ
  c.drawImage(img, (i % s.cols) * s.w * k, Math.floor(i / s.cols) * s.h * k, s.w * k, s.h * k, -w / 2, -h / 2, w, h);
}

/** Vẽ khung hình ở vị trí lẻ (3.4 = giữa khung 3 và 4) bằng cách hoà hai khung, nên chuyển động mượt ở 90/120 FPS. */
export function blend(c, name, pos, w, h) {
  const i = Math.floor(pos);
  const k = pos - i;
  const a = c.globalAlpha;
  c.globalAlpha = a * (1 - k * k);
  frame(c, name, i, w, h);
  if (k > 0.04 && i + 1 < SHEETS[name].count) { c.globalAlpha = a * k * (2 - k); frame(c, name, i + 1, w, h); }
  c.globalAlpha = a;
}

/** Chạy hết một tấm khung hình tại chỗ. */
export function play(name, { x, y, size, ms, delay = 0, rot = 0, flip = false, alpha = 1, rise = 0, grow = 0, glow = false }) {
  const s = SHEETS[name];
  add({
    ms, delay,
    draw(c, t) {
      c.translate(x, y - rise * easeOut(t));
      c.rotate(rot);
      if (flip) c.scale(1, -1);
      c.globalAlpha = alpha;
      if (glow) c.globalCompositeOperation = 'lighter';
      const k = size * (1 + grow * t);
      blend(c, name, t * (s.count - 1), k, k * s.h / s.w);
    },
  });
}

/** Quầng sáng tắt dần, làm cả vùng quanh phát nổ hắt sáng. */
export function flash({ x, y, r, ms = 220, delay = 0, color = '255,190,92', alpha = 0.75 }) {
  add({
    ms, delay,
    draw(c, t) {
      c.globalCompositeOperation = 'lighter';
      const g = c.createRadialGradient(x, y, 0, x, y, r);
      const a = alpha * (1 - t) ** 1.6;
      g.addColorStop(0, `rgba(${color},${a})`);
      g.addColorStop(0.4, `rgba(${color},${a * 0.36})`);
      g.addColorStop(1, `rgba(${color},0)`);
      c.fillStyle = g;
      c.fillRect(x - r, y - r, r * 2, r * 2);
    },
  });
}

/** Vòng chấn động: dải sáng mềm, không phải nét vẽ. */
export function ring({ x, y, r, ms = 420, delay = 0, color = '255,224,160', width = 5, squash = 1 }) {
  add({
    ms, delay,
    draw(c, t) {
      const R = Math.max(2, r * (0.22 + 0.9 * easeOut(t)));
      const w = Math.min(0.3, (width * 3.2 * (1 - t * 0.6)) / R);
      const a = (1 - t) ** 2;
      c.globalCompositeOperation = 'lighter';
      c.translate(x, y);
      c.scale(1, squash);
      const g = c.createRadialGradient(0, 0, 0, 0, 0, R);
      g.addColorStop(1 - w * 2.6, `rgba(${color},0)`);
      g.addColorStop(1 - w, `rgba(${color},${0.6 * a})`);
      g.addColorStop(1 - w * 0.55, `rgba(${color},${0.28 * a})`);
      g.addColorStop(1, `rgba(${color},0)`);
      c.fillStyle = g;
      c.beginPath();
      c.arc(0, 0, R, 0, 7);
      c.fill();
    },
  });
}

/** Tia xung lực toả ra từ chỗ trúng: vệt nhọn hai đầu, dài ngắn lộn xộn, chỉ loé một nhịp. */
export function streaks({ x, y, r, n = 14, ms = 230, delay = 0, tone = 'hot', dir = null }) {
  const T = TONES[tone];
  const list = Array.from({ length: isEco() ? Math.ceil(n * 0.6) : n }, (_, i) => ({ a: dir === null ? (i / n) * 6.283 + rnd(-0.2, 0.2) : dir + rnd(-0.75, 0.75), k: rnd(0.55, 1.25), w: rnd(0.02, 0.055) }));
  add({
    ms, delay,
    draw(c, t) {
      c.globalCompositeOperation = 'lighter';
      c.translate(x, y);
      const out = easeOut(t);
      for (const p of list) {
        const far = r * p.k * (0.35 + 0.95 * out);
        const near = far * (0.12 + 0.82 * out);
        const wide = r * p.w * (1 - t);
        c.save();
        c.rotate(p.a);
        c.beginPath();
        c.moveTo(near, 0);
        c.quadraticCurveTo(near + (far - near) * 0.3, -wide, far, 0);
        c.quadraticCurveTo(near + (far - near) * 0.3, wide, near, 0);
        c.fillStyle = `rgba(${t < 0.35 ? '255,255,255' : T.edge},${1 - t * 0.7})`;
        c.fill();
        c.restore();
      }
    },
  });
}

/** Tàn lửa (hoặc hạt nước sáng) lửng lơ bay lên sau vụ nổ. */
export function embers({ x, y, r, n = 12, ms = 1500, delay = 0, tone = 'hot', rise = 90 }) {
  const T = TONES[tone];
  const list = Array.from({ length: isEco() ? Math.ceil(n * 0.5) : n }, () => ({ a: rnd(0, 6.3), d: r * rnd(0.2, 1), s: rnd(1.1, 2.7), lag: rnd(0, 0.25), up: rise * rnd(0.5, 1.2), f: rnd(4, 9), sway: rnd(4, 13) }));
  add({
    ms, delay,
    draw(c, t) {
      c.globalCompositeOperation = 'lighter';
      for (const p of list) {
        const k = (t - p.lag) / (1 - p.lag);
        if (k <= 0) continue;
        const out = easeOut(Math.min(1, k * 2.4));
        const px = x + Math.cos(p.a) * p.d * out + Math.sin(k * p.f) * p.sway;
        const py = y + Math.sin(p.a) * p.d * out - p.up * k * k;
        const a = (1 - k) * (0.65 + 0.35 * Math.sin(k * 40 + p.a)); // lập loè
        const R = p.s * 3.6;
        const g = c.createRadialGradient(px, py, 0, px, py, R);
        g.addColorStop(0, `rgba(${T.hot},${a})`);
        g.addColorStop(0.28, `rgba(${T.cold},${a * 0.8})`);
        g.addColorStop(1, `rgba(${T.cold},0)`);
        c.fillStyle = g;
        c.fillRect(px - R, py - R, R * 2, R * 2);
      }
    },
  });
}

/** Năng lượng gom lại ở mạn tàu trước khi bắn: báo cho cả bàn biết đòn sắp ra. */
export function gather({ x, y, r, ms, delay = 0, tone = 'hot' }) {
  const T = TONES[tone];
  const list = Array.from({ length: isEco() ? 7 : 13 }, () => ({ a: rnd(0, 6.3), k: rnd(0.65, 1.2), lag: rnd(0, 0.35) }));
  add({
    ms, delay, exact: true,
    draw(c, t) {
      c.globalCompositeOperation = 'lighter';
      c.translate(x, y);
      const R = r * (0.3 + 0.5 * t);
      const g = c.createRadialGradient(0, 0, 0, 0, 0, R);
      g.addColorStop(0, `rgba(255,255,255,${0.85 * t * t})`);
      g.addColorStop(0.3, `rgba(${T.glow},${0.6 * t})`);
      g.addColorStop(1, `rgba(${T.glow},0)`);
      c.fillStyle = g;
      c.fillRect(-R, -R, R * 2, R * 2);
      c.lineCap = 'round';
      for (const p of list) {
        const k = Math.min(1, Math.max(0, (t - p.lag) / (1 - p.lag)));
        if (!k || k === 1) continue;
        const d = r * p.k * (1 - k * k);
        c.lineWidth = 2.2 * k;
        c.strokeStyle = `rgba(${T.edge},${k})`;
        c.beginPath();
        c.moveTo(Math.cos(p.a) * d, Math.sin(p.a) * d);
        c.lineTo(Math.cos(p.a) * (d + r * 0.3 * k), Math.sin(p.a) * (d + r * 0.3 * k));
        c.stroke();
      }
    },
  });
}

/** Trúng đòn, đủ lớp: loé trắng, khựng, tia xung lực, nổ, chấn động, tàn lửa, khói tàn. `k`: cỡ (1 là đại bác). */
export function burst({ x, y, k = 1, tone = 'hot', dir = null }) {
  const T = TONES[tone];
  flash({ x, y, r: 120 * k, ms: 110, color: '255,255,255', alpha: 1 });
  flash({ x, y, r: 270 * k, ms: 420, color: T.glow, alpha: 0.7 });
  play(T.blast, { x, y, size: 270 * k, ms: 620, rot: rnd(0, 6) });
  play(T.blast, { x, y, size: 210 * k, ms: 440, rot: rnd(0, 6), glow: true, alpha: 0.6 });
  if (k > 0.7) for (const s of [-1, 1]) play(T.blast, { x: x + s * 46 * k, y: y + rnd(-34, 24) * k, size: 150 * k, ms: 520, delay: 90 + (s + 1) * 40, rot: rnd(0, 6) });
  streaks({ x, y, r: 150 * k, n: k > 0.7 ? 18 : 13, tone });
  ring({ x, y, r: 128 * k, ms: 400, width: 8 * k + 1, color: T.edge });
  sparks({ x, y, n: Math.round(26 * k) + 6, speed: 620 * k + 120, dir, spread: dir === null ? 6.3 : 2.9, ms: 700, hot: T.hot, cold: T.cold });
  embers({ x, y, r: 90 * k, n: Math.round(16 * k) + 4, tone });
  play(T.smoke, { x, y, size: 200 * k, ms: 1500, delay: 190, rise: 52, alpha: 0.85, grow: 0.5, rot: rnd(0, 6) });
  play(T.smoke, { x: x + 22 * k, y: y + 10, size: 150 * k, ms: 1250, delay: 260, rise: 34, alpha: 0.6, grow: 0.6, rot: rnd(0, 6) });
  freeze(FREEZE_MS);
}

/** Tia lửa kim loại bắn tung, rơi theo trọng lực và nguội dần. */
export function sparks({ x, y, n = 16, speed = 420, dir = null, spread = Math.PI * 2, ms = 520, delay = 0, hot = '255,236,170', cold = '255,120,30' }) {
  const list = Array.from({ length: isEco() ? Math.ceil(n * 0.6) : n }, () => {
    const a = (dir ?? 0) + rnd(-spread / 2, spread / 2);
    const v = speed * rnd(0.25, 1);
    return { x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: rnd(0.5, 1), w: rnd(1.1, 2.6) };
  });
  add({
    ms, delay,
    draw(c, t, dt) {
      c.globalCompositeOperation = 'lighter';
      c.lineCap = 'round';
      for (const p of list) {
        const k = t / p.life;
        if (k >= 1) continue;
        p.vx *= 1 - 2.6 * dt;
        p.vy = p.vy * (1 - 2.6 * dt) + 640 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        c.strokeStyle = `rgba(${k < 0.4 ? hot : cold},${1 - k})`;
        c.lineWidth = p.w * (1 - k * 0.6);
        c.beginPath();
        c.moveTo(p.x, p.y);
        c.lineTo(p.x - p.vx * 0.032, p.y - p.vy * 0.032);
        c.stroke();
      }
    },
  });
}

/** Mảnh gỗ thân tàu văng ra. */
export function splinters({ x, y, n = 7, speed = 300, dir = -Math.PI / 2, ms = 820, delay = 0, size = 34 }) {
  const list = Array.from({ length: isEco() ? Math.ceil(n * 0.6) : n }, () => {
    const a = dir + rnd(-1.5, 1.5);
    const v = speed * rnd(0.45, 1);
    return { x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 110, r: rnd(0, 7), w: rnd(-14, 14), k: rnd(0.55, 1.2), i: Math.floor(rnd(0, SHEETS.splinter.count)) };
  });
  add({
    ms, delay,
    draw(c, t, dt) {
      c.globalAlpha = Math.min(1, (1 - t) * 2.6);
      for (const p of list) {
        p.vy += 900 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.r += p.w * dt;
        c.save();
        c.translate(p.x, p.y);
        c.rotate(p.r);
        frame(c, 'splinter', p.i, size * p.k, size * p.k);
        c.restore();
      }
    },
  });
}

/** Hạt sáng bay lên khi hồi máu. */
export function motes({ x, y, n = 16, w = 90, h = 110, ms = 1100, delay = 0, colors = ['110,240,170', '255,226,140'] }) {
  const list = Array.from({ length: isEco() ? Math.ceil(n * 0.6) : n }, (_, i) => ({ x: x + rnd(-w / 2, w / 2), y: y + rnd(0, h * 0.4), s: rnd(3, 7.5), lag: rnd(0, 0.45), sway: rnd(4, 14), f: rnd(3, 7), c: colors[i % colors.length] }));
  add({
    ms, delay,
    draw(c, t) {
      c.globalCompositeOperation = 'lighter';
      for (const p of list) {
        const k = (t - p.lag) / (1 - p.lag);
        if (k <= 0) continue;
        const px = p.x + Math.sin(k * p.f) * p.sway;
        const py = p.y - h * easeOut(k);
        const a = Math.sin(Math.PI * Math.min(1, k * 1.02));
        const g = c.createRadialGradient(px, py, 0, px, py, p.s * 2.4);
        g.addColorStop(0, `rgba(255,255,240,${a})`);
        g.addColorStop(0.25, `rgba(${p.c},${a * 0.85})`);
        g.addColorStop(1, `rgba(${p.c},0)`);
        c.fillStyle = g;
        c.fillRect(px - p.s * 2.4, py - p.s * 2.4, p.s * 4.8, p.s * 4.8);
      }
    },
  });
}

/** Một hình đứng yên bật lên rồi tan, dùng cho khiên đỡ đạn. */
export function stamp(url, { x, y, size, ms = 700, delay = 0 }) {
  add({
    ms, delay,
    draw(c, t) {
      const pop = t < 0.16 ? 0.6 + (t / 0.16) * 0.52 : t < 0.3 ? 1.12 - ((t - 0.16) / 0.14) * 0.12 : 1;
      c.translate(x, y);
      c.scale(pop, pop);
      c.globalAlpha = Math.min(1, (1 - t) * 3.4);
      c.shadowColor = 'rgba(120,205,255,0.9)';
      c.shadowBlur = 22 * scale;
      frame(c, url, 0, size, size);
    },
  });
}

/** Đạn bay từ `a` tới `b`. Bom gang bay vòng cung và xoay, đạn súng đi thẳng. Tới nơi thì gọi `land`. */
export function shoot(kind, a, b, { ms, delay = 0, size, land }) {
  const ball = kind === 'ball';
  const arc = ball ? Math.min(150, Math.hypot(b.x - a.x, b.y - a.y) * 0.3) : 0;
  const at = (t) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t - arc * 4 * t * (1 - t) });
  let puff = 0;
  add({
    ms, delay, end: land, exact: true,
    draw(c, t) {
      const k = ball ? t : t ** 1.15;
      const p = at(k);
      const q = at(Math.min(1, k + 0.02));
      if (t - puff > (ball ? 0.085 : 0.16) * (isEco() ? 1.8 : 1)) {
        puff = t;
        play('smoke', { x: p.x, y: p.y, size: size * (ball ? 1.25 : 0.5), ms: ball ? 620 : 420, rot: rnd(0, 6), alpha: ball ? 0.7 : 0.42, rise: 10, grow: 0.5 });
      }
      if (ball) { // bóng đổ trên mặt nỉ
        c.save();
        c.translate(p.x, a.y + (b.y - a.y) * k + 16);
        c.scale(1, 0.36);
        c.fillStyle = 'rgba(0,0,0,0.34)';
        c.beginPath();
        c.arc(0, 0, size * 0.42, 0, 7);
        c.fill();
        c.restore();
      }
      if (!ball) { // vệt đạn còn rực dọc đường bay
        const o = at(Math.max(0, k - 0.42));
        const line = c.createLinearGradient(o.x, o.y, p.x, p.y);
        line.addColorStop(0, 'rgba(255,120,30,0)');
        line.addColorStop(1, 'rgba(255,214,130,0.85)');
        c.save();
        c.globalCompositeOperation = 'lighter';
        c.lineCap = 'round';
        c.strokeStyle = line;
        for (const w of [size * 0.5, size * 0.16]) { c.lineWidth = w; c.beginPath(); c.moveTo(o.x, o.y); c.lineTo(p.x, p.y); c.stroke(); }
        c.restore();
      }
      const g = c.createRadialGradient(p.x, p.y, 0, p.x, p.y, size * 1.5);
      g.addColorStop(0, 'rgba(255,170,70,0.5)');
      g.addColorStop(1, 'rgba(255,120,30,0)');
      c.save();
      c.globalCompositeOperation = 'lighter';
      c.fillStyle = g;
      c.fillRect(p.x - size * 1.5, p.y - size * 1.5, size * 3, size * 3);
      c.restore();
      c.translate(p.x, p.y);
      if (ball) {
        c.rotate(t * 9);
        const near = 1 + 0.34 * Math.sin(Math.PI * t);
        frame(c, 'ball', 0, size * near, size * near);
      } else {
        c.rotate(Math.atan2(q.y - p.y, q.x - p.x));
        const long = size * 4 * Math.min(1, 0.35 + t * 2.4);
        c.translate(-long * 0.4, 0); // đầu đạn nằm đúng vị trí, đuôi lửa kéo phía sau
        frame(c, 'bullet', 0, long, size);
      }
    },
  });
}
