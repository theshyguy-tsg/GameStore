/**
 * Loạn Biển — Các màn diễn trên ghế: vá tàu (hồi máu), mìn trôi, tàu chìm, thuyền trưởng ra lệnh.
 * Chỉ vẽ, không biết luật. Hình dựng bằng tools/render3d/fx.mjs. Kịch bản gọi từ combatFx.js.
 */
import { add, easeOut, embers, flash, frame, isEco, play, ring, sparks, splinters, streaks } from './fx-stage.js?v=20270131w';
import { foam } from './fx-props.js?v=20270131w';

const TAU = Math.PI * 2;
const clamp = (t) => Math.max(0, Math.min(1, t));
const smooth = (t) => { const k = clamp(t); return k * k * (3 - 2 * k); };
const lerp = (a, b, t) => a + (b - a) * t;

/** Vũng nước tối mở ra trên mặt bàn, để vật nổi có chỗ mà nổi. */
function pool(c, x, y, r, alpha, squash = 0.34) {
  c.save();
  c.translate(x, y); c.scale(1, squash);
  const g = c.createRadialGradient(0, 0, 0, 0, 0, r);
  g.addColorStop(0, `rgba(2,16,24,${0.94 * alpha})`); g.addColorStop(0.55, `rgba(5,36,50,${0.84 * alpha})`); g.addColorStop(0.82, `rgba(14,74,92,${0.5 * alpha})`); g.addColorStop(1, 'rgba(20,92,110,0)');
  c.fillStyle = g; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill();
  c.restore();
}
/** Chỉ vẽ phần trên mặt nước, mép gợn sóng. */
function above(c, x, y, half, s, paint) {
  c.save();
  c.beginPath(); c.moveTo(x - half, y - half * 4);
  for (let i = 0; i <= 24; i += 1) c.lineTo(x - half + (i / 24) * half * 2, y + Math.sin(i * 0.9 + s * 4) * half * 0.02);
  c.lineTo(x + half, y - half * 4); c.closePath(); c.clip();
  paint();
  c.restore();
}

/** Hồi máu: ván gỗ bay tới đóng vào vạch máu, hơi xanh bốc quanh mạn tàu. `slots`: chỗ của từng vạch vừa hồi. */
export function mend({ x, y, w, h, slots }) {
  play('aura', { x, y, size: w * 1.75, ms: 980 });
  play('aura', { x, y, size: w * 1.75, ms: 800, glow: true, alpha: 0.5 });
  flash({ x, y, r: w * 1.1, ms: 420, color: '60,230,160', alpha: 0.55 });
  embers({ x, y: y + h * 0.2, r: w * 0.6, n: 14, delay: 80, tone: 'verdant', rise: 70 });
  slots.forEach((slot, i) => {
    const side = i % 2 ? 1 : -1;
    const from = { x: slot.x + side * w * 0.9, y: slot.y - h * 1.1 };
    const FLY = 430;
    add({
      ms: 760, delay: i * 130, exact: true,
      draw(c, t) {
        const k = clamp((t * 760) / FLY);
        const e = k * k;
        const hit = clamp((t * 760 - FLY) / 330);
        c.globalAlpha = Math.min(1, t * 8) * (1 - smooth((hit - 0.35) / 0.65));
        c.translate(lerp(from.x, slot.x, e), lerp(from.y, slot.y, e) - Math.sin(k * Math.PI) * h * 0.35);
        c.rotate(side * 5.2 * (1 - k));
        const size = lerp(w * 0.62, slot.w * 1.25, e) * (1 + 0.35 * Math.sin(Math.min(1, hit * 2.2) * Math.PI));
        frame(c, 'plank', 0, size, size * 0.667);
      },
    });
    sparks({ x: slot.x, y: slot.y, n: 12, speed: 250, ms: 420, delay: i * 130 + FLY, hot: '255,244,200', cold: '90,235,165' });
    ring({ x: slot.x, y: slot.y, r: w * 0.5, ms: 380, delay: i * 130 + FLY, width: 4, color: '130,255,195' });
  });
}

/** Mìn biển trôi từ tàu này sang tàu kia, để lại vệt nước. */
export function mineDrift(a, b, { ms, size, onLand }) {
  const len = Math.hypot(b.x - a.x, b.y - a.y);
  const bow = Math.min(70, len * 0.16) * (b.x < a.x ? -1 : 1);
  const at = (t) => { const e = smooth(t); return { x: lerp(a.x, b.x, e) - ((b.y - a.y) / (len || 1)) * Math.sin(e * Math.PI) * bow, y: lerp(a.y, b.y, e) + ((b.x - a.x) / (len || 1)) * Math.sin(e * Math.PI) * bow }; };
  const dock = 0.84; // tới nơi rồi còn bập bềnh một nhịp
  let landed = false;
  let next = 0;
  play('splash', { x: a.x, y: a.y - size * 0.25, size: size * 1.5, ms: 700 });
  add({
    ms, exact: true,
    draw(c, t) {
      const s = (t * ms) / 1000;
      const go = clamp(t / dock);
      const show = Math.min(1, t * 9) * (1 - smooth((t - 0.93) / 0.07));
      const steps = isEco() ? 9 : 16;
      for (let i = 0; i <= steps; i += 1) { // vệt nước khép lại dần sau đuôi
        const back = i / steps;
        const q = at(Math.max(0, go - (1 - back) * 0.42));
        pool(c, q.x, q.y + size * 0.26, size * (0.34 + 0.42 * back), show * back * 0.5);
      }
      const p = at(go);
      const bob = Math.sin(s * 7) * size * 0.045;
      const line = p.y + size * 0.24;
      pool(c, p.x, line, size * 0.86, show);
      c.globalAlpha = show;
      above(c, p.x, line, size, s, () => {
        c.translate(p.x, p.y + bob);
        c.rotate(Math.sin(s * 4.6) * 0.13);
        frame(c, 'mine', 0, size, size);
        emberTip(c, size, s);
      });
      foam(c, p.x, line, size * 0.42, s, 0.95 * show);
      if (t > next) { next = t + 0.045; sparks({ x: p.x + size * 0.02, y: p.y + bob - size * 0.40, n: 3, speed: 120, dir: -Math.PI / 2, spread: 2.4, ms: 300 }); }
      if (go >= 1 && !landed) { landed = true; ring({ x: p.x, y: line, r: size * 1.1, squash: 0.34, ms: 700, color: '170,222,224', width: 5 }); onLand?.(); }
    },
  });
}

/**
 * Vật treo quanh tàu trong lúc chờ người đó rút bài: lồng giam, thùng mìn, lưỡi câu, vùng nước động.
 * `at()` trả về khung ảnh thuyền trưởng ngay lúc vẽ, nên bàn vẽ lại hay đổi cỡ vẫn bám theo. Gọi `release()` khi có kết quả.
 */
export function stake({ at, kind }) {
  const born = performance.now();
  let out = 0;
  add({
    ms: 45000, exact: true,
    draw(c) {
      const now = performance.now();
      const gone = out ? (now - out) / 240 : 0;
      const r = at();
      if (gone >= 1) return false;
      if (!r) return true;
      const s = now / 1000;
      const k = clamp((now - born) / 300);
      const x = r.left + r.width / 2;
      const y = r.top + r.height / 2;
      const w = r.width;
      c.globalAlpha = Math.min(1, k * 2) * (1 - gone);
      if (kind === 'cage') {
        const size = Math.max(w * 1.5, 96);
        c.translate(x, y - (1 - k * k) * (r.height * 1.6 + 60));
        c.rotate(Math.sin(s * 2.2) * 0.012);
        c.shadowColor = 'rgba(0,0,0,0.6)'; c.shadowBlur = 14; c.shadowOffsetY = 8;
        frame(c, 'cage', 0, size, size);
      } else if (kind === 'mine') {
        const size = Math.max(50, w * 0.66);
        const my = y + r.height * 0.42;
        const show = c.globalAlpha;
        const line = my + size * 0.24;
        pool(c, x, line, size * 0.95, show);
        above(c, x, line, size, s, () => { c.translate(x, my + Math.sin(s * 5) * size * 0.04); c.rotate(Math.sin(s * 3.4) * 0.12); frame(c, 'mine', 0, size, size); emberTip(c, size, s); });
        foam(c, x, line, size * 0.42, s, 0.95 * show);
        if (Math.random() < 0.22) sparks({ x, y: my - size * 0.42, n: 2, speed: 110, dir: -Math.PI / 2, spread: 2.4, ms: 280 });
      } else if (kind === 'hook') {
        const swing = Math.sin(s * 2.4) * 0.22;
        c.translate(x, y - r.height * 1.5 * (2 - k)); c.rotate(swing);
        c.strokeStyle = '#d9c7a0'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, r.height * 1.25); c.stroke();
        c.translate(0, r.height * 1.5); c.rotate(Math.PI / 2);
        frame(c, 'hook', 0, w * 0.72, w * 0.72);
      } else {
        const show = c.globalAlpha;
        const line = r.bottom - r.height * 0.06;
        pool(c, x, line, w * 0.98 * k, show * 0.9);
        foam(c, x, line, w * 0.62 * k, s, 0.9 * show);
        if (Math.random() < 0.035) play('splash', { x: x + (Math.random() - 0.5) * w, y: line - w * 0.16, size: w * 0.5, ms: 700, alpha: 0.8 });
      }
      return true;
    },
  });
  return { kind, release() { out ||= performance.now(); } };
}
/** Ngòi cháy trên đỉnh thùng mìn; gọi khi gốc toạ độ đang ở giữa thùng. */
function emberTip(c, size, s) {
  c.globalCompositeOperation = 'lighter';
  const R = size * (0.15 + 0.05 * Math.sin(s * 47));
  const g = c.createRadialGradient(size * 0.02, -size * 0.40, 0, size * 0.02, -size * 0.40, R);
  g.addColorStop(0, 'rgba(255,250,220,1)'); g.addColorStop(0.3, 'rgba(255,170,50,0.8)'); g.addColorStop(1, 'rgba(255,90,10,0)');
  c.fillStyle = g; c.fillRect(-size, -size, size * 2, size * 2);
}

/** Mìn chớp rồi nổ. Trả về số mili giây phải chờ trước khi vụ nổ bung ra. */
export function mineFuse({ x, y, size }) {
  const MS = 190;
  add({
    ms: MS, exact: true,
    draw(c, t) {
      c.translate(x, y);
      const k = size * (0.92 + 0.26 * t * t);
      frame(c, 'mine', 0, k, k);
      c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.25 + 0.75 * t;
      frame(c, 'mine', 0, k, k);
    },
  });
  return MS;
}
/** Cột nước dựng lên sau tiếng nổ dưới nước. */
export function seaBurst({ x, y, size }) {
  play('splash', { x, y: y - size * 0.32, size: size * 1.9, ms: 1050, delay: 90 });
  for (const s of [-1, 1]) play('splash', { x: x + s * size * 0.55, y: y - size * 0.05, size, ms: 900, delay: 170 });
  ring({ x, y: y + size * 0.3, r: size * 1.3, squash: 0.34, ms: 900, delay: 90, color: '170,222,224', width: 7 });
}

/** Tàu chìm: con tàu gãy đôi giữa vũng nước xoáy, hai nửa chúi vào nhau rồi chìm, để lại ván trôi. */
export function shipSink({ x, y, size }) {
  const MS = 2300;
  const line = y + size * 0.26;
  const W = size; const H = size * 0.875;
  const jag = [-0.5, -0.32, -0.18, -0.05, 0.08, 0.2, 0.34, 0.5].map((k, i) => ({ y: k * H, x: (i % 2 ? 0.022 : -0.022) * W + 0.01 * W }));
  const float = Array.from({ length: isEco() ? 4 : 8 }, (_, i) => ({ a: (i / 8) * TAU + Math.random(), d: 0.30 + Math.random() * 0.5, s: 0.13 + Math.random() * 0.09, r: Math.random() * 6, f: 2 + Math.random() * 2, img: i % 3 ? 'splinter' : 'plank', i }));
  splinters({ x, y, n: 11, speed: 380, dir: -Math.PI / 2, delay: 330 });
  play('splash', { x, y: line - size * 0.34, size: size * 1.15, ms: 950, delay: 420 });
  play('splash', { x: x - size * 0.3, y: line - size * 0.16, size: size * 0.6, ms: 900, delay: 900 });
  play('splash', { x: x + size * 0.3, y: line - size * 0.16, size: size * 0.6, ms: 900, delay: 1050 });
  play('mist', { x, y: line - size * 0.12, size: size * 1.2, ms: 1500, delay: 1100, rise: size * 0.18, grow: 0.5, alpha: 0.7 });
  ring({ x, y: line, r: size * 0.95, squash: 0.32, ms: 900, delay: 1500, color: '170,222,224', width: 6 });
  add({
    ms: MS, exact: true,
    draw(c, t) {
      const s = (t * MS) / 1000;
      const open = smooth(t / 0.13) * (1 - smooth((t - 0.84) / 0.16));
      const crack = smooth((t - 0.15) / 0.22);
      const down = smooth((t - 0.26) / 0.50) ** 1.25;
      pool(c, x, line + size * 0.02, size * 0.86, open);
      c.save(); // nước xoáy vào giữa
      c.translate(x, line + size * 0.02); c.scale(1, 0.32); c.rotate(s * 2.4); c.lineCap = 'round';
      for (let k = 0; k < 3; k += 1) {
        c.beginPath();
        for (let i = 0; i <= 26; i += 1) { const a = (k / 3) * TAU + (i / 26) * 3.6; const R = size * (0.70 - 0.021 * i); c[i ? 'lineTo' : 'moveTo'](Math.cos(a) * R, Math.sin(a) * R); }
        c.strokeStyle = `rgba(170,228,232,${0.26 * open * (0.4 + 0.6 * down)})`; c.lineWidth = size * 0.022; c.stroke();
      }
      c.restore();
      const shake = t > 0.13 && t < 0.3 ? Math.sin(t * 260) * size * 0.012 : 0;
      c.globalAlpha = Math.min(1, t * 14);
      above(c, x, line, size * 1.1, s, () => {
        for (const side of [-1, 1]) {
          c.save();
          c.translate(x + shake + side * size * 0.05 * crack, y - H * 0.13 + size * 0.95 * down);
          c.translate(side * W * 0.26, H * 0.3); c.rotate(-side * (0.42 * crack + 0.34 * down)); c.translate(-side * W * 0.26, -H * 0.3); // hai đầu ngóc lên, chỗ gãy chúi xuống
          c.beginPath(); c.moveTo(side * W, -H);
          for (const q of jag) c.lineTo(q.x, q.y * (Math.abs(q.y) >= H * 0.5 ? 2 : 1));
          c.lineTo(side * W, H); c.closePath(); c.clip();
          frame(c, 'wreck', 0, W, H);
          c.restore();
        }
      });
      foam(c, x, line, size * (0.40 - 0.12 * down), s, 0.95 * open);
      for (const p of float) { // ván trôi quanh chỗ chìm
        const k = clamp((t - 0.3) / 0.2) * (1 - smooth((t - 0.86) / 0.14));
        if (!k) continue;
        c.save();
        c.globalAlpha = k;
        c.translate(x + Math.cos(p.a + s * 0.35) * p.d * size, line + Math.sin(p.a + s * 0.35) * p.d * size * 0.30 + Math.sin(s * p.f + p.r) * 2);
        c.rotate(p.r + Math.sin(s * p.f) * 0.25); c.scale(1, 0.6);
        frame(c, p.img, p.i, p.s * size, p.s * size * (p.img === 'plank' ? 0.667 : 1));
        c.restore();
      }
    },
  });
}

/** Thuyền trưởng ra lệnh: vành bánh lái dập vào quanh ảnh, quay mạnh rồi hãm lại, hắt sáng vàng. */
export function captainCall({ x, y, w }) {
  const MS = 1250;
  const size = w * 1.95;
  flash({ x, y, r: w * 1.3, ms: 460, delay: 130, color: '255,206,110', alpha: 0.6 });
  streaks({ x, y, r: w * 1.35, n: 14, delay: 130 });
  ring({ x, y, r: w * 1.2, ms: 480, delay: 130, width: 6, color: '255,222,140' });
  embers({ x, y, r: w * 0.85, n: 12, delay: 180, rise: 54 });
  add({
    ms: MS, exact: true,
    draw(c, t) {
      const land = clamp(t / 0.14);
      const away = smooth((t - 0.78) / 0.22);
      const k = size * (1.55 - 0.55 * easeOut(land)) * (1 + 0.16 * away);
      c.translate(x, y);
      c.globalAlpha = Math.min(1, t * 10) * (1 - away);
      c.rotate(-1.2 + 5.4 * easeOut(clamp(t / 0.8)));
      frame(c, 'helm', 0, k, k);
      c.globalCompositeOperation = 'lighter';
      c.globalAlpha *= 0.55 * clamp(1 - Math.abs(t - 0.16) / 0.16) + 0.06;
      frame(c, 'helm', 0, k, k);
    },
  });
}
