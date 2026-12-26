/**
 * Trêu nhau trong bàn: mỗi món một màn diễn riêng, bay từ ảnh người trêu tới ảnh người bị trêu.
 * Hình ở assets/platform/pokes (dựng bằng tools/render3d/ui.mjs). Vẽ trên canvas chung của hiệu ứng trận nên dùng được cả ở phòng chờ lẫn trong trận.
 * Thêm một món: thêm hình `poke_<mã>` (hoặc ghi tên hình khác ở `art`), một dòng ở POKES, một hàm ở SCENES, mã món ở POKES của
 * server/src/roomManager.js và một tiếng `poke_<mã>` ở audio/sounds.js.
 */
import { add, burst, easeOut, embers, extraImage, flash, frame, isCalm, isEco, play, preloadFx, ring, sparks, streaks } from '../games/loan-bien/fx/fx-stage.js?v=20270131w';
import { drip } from '../games/loan-bien/fx/fx-props.js?v=20270131w';

export const POKES = [
  { id: 'tomato', label: 'Ném cà chua', line: 'ném cà chua vào' },
  { id: 'egg', label: 'Ném trứng', line: 'ném trứng vào' },
  { id: 'shell', label: 'Ném vỏ trứng', line: 'ném vỏ trứng vào', art: 'bit_shell' },
  { id: 'cannon', label: 'Ném bom', line: 'ném bom vào' },
  { id: 'slipper', label: 'Phi dép', line: 'phi dép vào' },
  { id: 'fish', label: 'Ném xương cá', line: 'ném xương cá vào' },
  { id: 'rum', label: 'Cụng ly rum', line: 'cụng ly rum với' },
  { id: 'rose', label: 'Tặng hoa', line: 'tặng hoa cho' },
  { id: 'cheer', label: 'Cổ vũ', line: 'cổ vũ cho' },
];

/** Tên hình của một món. */
export const pokeImage = (id) => POKES.find((p) => p.id === id)?.art || `poke_${id}`;

const LIQUID = {
  tomato: { dark: '#4a0a05', body: '#d8260f', light: '#ffb59c' },
  white: { dark: '#6f7466', body: '#f3f3e8', light: '#ffffff' },
  yolk: { dark: '#7a3a00', body: '#ffb31f', light: '#fff0b8' },
  rum: { dark: '#4b2204', body: '#e09a35', light: '#fff0c4' },
};
const PAPER = ['#f3c86b', '#e5404a', '#34d399', '#38bdf8', '#f6e7c1', '#c084f5'];
const clamp = (t) => Math.max(0, Math.min(1, t));
const rnd = (a, b) => a + Math.random() * (b - a);
const many = (n, make) => Array.from({ length: isEco() ? Math.ceil(n * 0.6) : n }, (_, i) => make(i));
/** Nảy mềm: phóng quá đà rồi về đúng cỡ. */
const pop = (t) => { const k = clamp(t) - 1; return 1 + 2.6 * k ** 3 + 1.6 * k ** 2; };

export function createPokeFx({ url, fxUrl }) {
  const art = (name) => extraImage(url(name));
  /** Ảnh của một người, ở phòng chờ hoặc trong trận. */
  const spot = (id) => {
    const key = CSS.escape(id);
    const el = document.querySelector(`[data-wr-seat="${key}"] .tb-wr-av-wrap, .cap-seat[data-seat="${key}"] .cap-plate, .cr-label[data-voice-id="${key}"] .cr-face`);
    const r = el?.getBoundingClientRect();
    return r?.width ? { el: el.closest('[data-wr-seat], .cap-seat, .cr-label'), x: r.left + r.width / 2, y: r.top + r.height / 2, w: Math.min(110, Math.max(46, r.width)) } : null;
  };
  const jolt = (el, power, delay) => setTimeout(() => el?.animate?.([
    { transform: 'none' }, { transform: `translateX(${-power}px) rotate(-0.7deg)` }, { transform: `translateX(${power}px) rotate(0.7deg)` }, { transform: `translateX(${-power * 0.5}px)` }, { transform: 'none' },
  ], { duration: 420, easing: 'ease-out', composite: 'add' }), delay);

  /** Vật bay theo vòng cung, vừa bay vừa xoay, để lại vệt. */
  function toss(name, a, b, { ms, size, spin, lift = null, trail = null, delay = 0 }) {
    const id = art(name);
    const up = lift ?? Math.min(170, 60 + Math.hypot(b.x - a.x, b.y - a.y) * 0.28);
    const at = (t) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t - Math.sin(t * Math.PI) * up });
    let next = 0;
    add({
      ms, delay, exact: true,
      draw(c, t) {
        const p = at(t);
        for (let k = 3; k > 0; k -= 1) { // bóng mờ kéo sau
          const q = at(Math.max(0, t - k * 0.035));
          c.save(); c.globalAlpha = 0.13 * (4 - k) * Math.min(1, t * 6); c.translate(q.x, q.y); c.rotate(spin * (t - k * 0.035)); frame(c, id, 0, size, size); c.restore();
        }
        c.translate(p.x, p.y);
        c.rotate(spin * t);
        const s = size * (0.7 + 0.3 * Math.min(1, t * 5));
        frame(c, id, 0, s, s);
        if (trail && t > next) { next = t + 0.05; trail(p, t); }
      },
    });
  }
  /** Giọt văng quanh chỗ trúng, rơi theo trọng lực. */
  function spray(x, y, tone, { n = 16, speed = 260, delay = 0, r = 4 } = {}) {
    const list = many(n, (i) => { const a = -Math.PI * (0.02 + 0.96 * ((i + Math.random()) / n)); const v = speed * rnd(0.45, 1.1); return { vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: r * rnd(0.5, 1.25) }; });
    add({
      ms: 1000, delay, exact: true,
      draw(c, t) { for (const p of list) drip(c, x + p.vx * t, y + p.vy * t + 420 * t * t, p.r, Math.atan2(p.vy + 840 * t, p.vx), tone, clamp((1 - t) / 0.3)); },
    });
  }
  /** Vết dập dính trên ảnh, chảy dần xuống rồi trôi mất. */
  function splat(name, at, { size, delay, ms = 2700, tones, turn }) {
    const id = art(name);
    const runs = many(5, (i) => ({ x: (i / 4 - 0.5) * size * 0.62 + rnd(-4, 4), y: size * rnd(0.08, 0.26), len: size * rnd(0.22, 0.6), w: size * rnd(0.03, 0.055), lag: rnd(0.02, 0.22), tone: tones[i % tones.length] }));
    add({
      ms, delay, exact: true,
      draw(c, t) {
        const s = pop(t / 0.075);
        const slide = size * 0.13 * clamp((t - 0.25) / 0.75) ** 1.6;
        c.translate(at.x, at.y + slide);
        c.globalAlpha = clamp((1 - t) / 0.16);
        for (const q of runs) { // vệt chảy, đầu vệt là một giọt
          const k = clamp((t - q.lag) / 0.6);
          if (!k) continue;
          const len = q.len * easeOut(k);
          c.lineCap = 'round';
          c.strokeStyle = q.tone.dark; c.lineWidth = q.w * 1.7; c.beginPath(); c.moveTo(q.x, q.y); c.lineTo(q.x, q.y + len); c.stroke();
          c.strokeStyle = q.tone.body; c.lineWidth = q.w; c.beginPath(); c.moveTo(q.x, q.y); c.lineTo(q.x, q.y + len); c.stroke();
          drip(c, q.x, q.y + len, q.w * 1.15, Math.PI / 2, q.tone, 1);
        }
        c.rotate(turn);
        frame(c, id, 0, size * s * (1 + 0.05 * clamp(t)), size * s);
      },
    });
  }
  /** Mảnh rơi lả tả: vỏ trứng, cánh hoa. */
  function flutter(name, x, y, { n, size, spread, up = 120, ms = 1500, delay = 0, fall = 190, sway = 0 }) {
    const id = art(name);
    const list = many(n, () => ({ vx: rnd(-spread, spread), vy: -rnd(up * 0.4, up), r: rnd(0, 6.3), w: rnd(-6, 6), s: size * rnd(0.65, 1.15), f: rnd(4, 7), p: rnd(0, 6) }));
    add({
      ms, delay, exact: true,
      draw(c, t) {
        const s = (t * ms) / 1000;
        for (const q of list) {
          c.save();
          c.globalAlpha = clamp((1 - t) / 0.25);
          c.translate(x + q.vx * s + Math.sin(s * q.f + q.p) * sway, y + q.vy * s + fall * s * s);
          c.rotate(q.r + q.w * s);
          c.scale(1, 0.35 + 0.65 * Math.abs(Math.cos(s * q.f + q.p))); // lật qua lật lại
          frame(c, id, 0, q.s, q.s);
          c.restore();
        }
      },
    });
  }

  const SCENES = {
    tomato(a, b) {
      const fly = 620;
      toss('poke_tomato', a, b, { ms: fly, size: b.w * 0.78, spin: 9, trail: (p) => spray(p.x, p.y, LIQUID.tomato, { n: 1, speed: 40, r: 2.4 }) });
      splat('splat_tomato', b, { size: b.w * 1.5, delay: fly, tones: [LIQUID.tomato], turn: rnd(-0.6, 0.6) });
      spray(b.x, b.y, LIQUID.tomato, { n: 20, speed: 330, delay: fly, r: b.w * 0.06 });
      flash({ x: b.x, y: b.y, r: b.w, ms: 200, delay: fly, color: '255,90,50', alpha: 0.6 });
      jolt(b.el, 7, fly);
    },
    egg(a, b) {
      const fly = 660;
      toss('poke_egg', a, b, { ms: fly, size: b.w * 0.7, spin: -11 });
      splat('splat_egg', b, { size: b.w * 1.5, delay: fly, tones: [LIQUID.white, LIQUID.white, LIQUID.yolk], turn: rnd(-0.4, 0.4) });
      flutter('bit_shell', b.x, b.y, { n: 6, size: b.w * 0.34, spread: 190, up: 230, delay: fly, fall: 420 });
      spray(b.x, b.y, LIQUID.white, { n: 10, speed: 260, delay: fly, r: b.w * 0.05 });
      spray(b.x, b.y, LIQUID.yolk, { n: 6, speed: 220, delay: fly, r: b.w * 0.05 });
      jolt(b.el, 5, fly);
    },
    shell(a, b) { // cả nắm vỏ, bay lệch nhau, chạm là vỡ vụn
      for (let i = 0; i < 5; i += 1) {
        const fly = 520 + i * 40; const delay = i * 95; const to = { ...b, x: b.x + rnd(-0.3, 0.3) * b.w, y: b.y + rnd(-0.3, 0.3) * b.w };
        toss('bit_shell', a, to, { ms: fly, size: b.w * rnd(0.36, 0.5), spin: rnd(8, 15) * (i % 2 ? -1 : 1), lift: rnd(40, 150), delay });
        flutter('bit_shell', to.x, to.y, { n: 4, size: b.w * 0.2, spread: 210, up: 210, delay: fly + delay, fall: 430, ms: 1100 });
        flash({ x: to.x, y: to.y, r: b.w * 0.5, ms: 140, delay: fly + delay, color: '255,250,230', alpha: 0.7 });
        jolt(b.el, 3, fly + delay);
      }
    },
    slipper(a, b) { // xoay tít, bốp một phát, dép bật ra còn người bị ném thì hoa mắt
      const fly = 480; const id = art('poke_slipper'); const s = b.w * 0.95; const side = b.x < a.x ? -1 : 1; const orb = many(5, (i) => (i / 5) * Math.PI * 2);
      toss('poke_slipper', a, b, { ms: fly, size: s, spin: side * 21 });
      flash({ x: b.x, y: b.y, r: b.w * 1.3, ms: 230, delay: fly, color: '255,244,200', alpha: 0.95 });
      streaks({ x: b.x, y: b.y, r: b.w * 1.15, n: 14, delay: fly }); ring({ x: b.x, y: b.y, r: b.w * 1.1, ms: 420, delay: fly, width: 7, color: '255,226,150' });
      add({
        ms: 1100, delay: fly, exact: true,
        draw(c, t) { const k = t * 1.1; c.globalAlpha = clamp((1 - t) / 0.3); c.translate(b.x + side * 150 * k, b.y - 190 * k + 520 * k * k); c.rotate(side * (0.4 + 9 * k)); frame(c, id, 0, s, s); },
      });
      add({ // sao quay quanh đầu
        ms: 1900, delay: fly + 80, exact: true,
        draw(c, t) {
          c.globalAlpha = Math.min(1, t * 8) * clamp((1 - t) / 0.2);
          for (const o of orb) {
            const k = o + t * 13; const back = Math.sin(k) < 0; const r = b.w * 0.115 * (back ? 0.72 : 1);
            c.save(); c.translate(b.x + Math.cos(k) * b.w * 0.62, b.y - b.w * 0.5 + Math.sin(k) * b.w * 0.17); c.rotate(k * 2); c.beginPath();
            for (let i = 0; i < 10; i += 1) { const q = i % 2 ? r * 0.46 : r; const g = (i * Math.PI) / 5 - Math.PI / 2; c.lineTo(Math.cos(g) * q, Math.sin(g) * q); }
            c.closePath(); c.lineJoin = 'round'; c.lineWidth = r * 0.5; c.strokeStyle = '#4a2a06'; c.stroke(); c.fillStyle = back ? '#c98a24' : '#ffd75e'; c.fill(); c.restore();
          }
        },
      });
      jolt(b.el, 13, fly);
    },
    fish(a, b) { // dính trên mặt, đung đưa, bốc mùi
      const fly = 640; const id = art('poke_fish'); const s = b.w * 1.15;
      toss('poke_fish', a, b, { ms: fly, size: s, spin: -Math.PI * 4 });
      add({
        ms: 2500, delay: fly, exact: true,
        draw(c, t) {
          const drop = clamp((t - 0.8) / 0.2);
          c.globalAlpha = 1 - drop; c.translate(b.x, b.y - b.w * 0.06 + 160 * drop * drop); c.rotate(Math.sin(t * 17) * 0.32 * (1 - t) + drop * 1.2);
          const k = s * pop(t / 0.09); frame(c, id, 0, k, k);
        },
      });
      const puffs = many(9, (i) => ({ x: rnd(-0.5, 0.5) * b.w, at: i * 0.075, r: b.w * rnd(0.17, 0.3), f: rnd(4, 8), p: rnd(0, 6) }));
      add({
        ms: 2700, delay: fly + 60, exact: true,
        draw(c, t) {
          for (const q of puffs) {
            const k = (t - q.at) / 0.42; if (k <= 0 || k >= 1) continue;
            const x = b.x + q.x + Math.sin(k * q.f + q.p) * 9; const y = b.y - b.w * (0.15 + 1.05 * k); const r = q.r * (0.5 + 0.9 * k);
            const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(176,206,72,${0.62 * Math.sin(k * Math.PI)})`); g.addColorStop(0.6, `rgba(120,158,44,${0.34 * Math.sin(k * Math.PI)})`); g.addColorStop(1, 'rgba(96,130,34,0)');
            c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
          }
          for (let i = 0; i < 3; i += 1) { // ba con ruồi
            const k = t * 15 + i * 2.1; const x = b.x + Math.cos(k) * b.w * (0.6 + 0.1 * i); const y = b.y - b.w * 0.25 + Math.sin(k * 1.4) * b.w * 0.34;
            c.save(); c.globalAlpha = Math.min(1, t * 7) * clamp((1 - t) / 0.2); c.translate(x, y); c.fillStyle = 'rgba(225,238,255,0.75)'; c.beginPath(); c.ellipse(-2.4, -2.2, 3, 1.7, -0.6, 0, 7); c.ellipse(2.4, -2.2, 3, 1.7, 0.6, 0, 7); c.fill(); c.fillStyle = '#17131a'; c.beginPath(); c.ellipse(0, 0, 2, 2.7, 0, 0, 7); c.fill(); c.restore();
          }
        },
      });
      jolt(b.el, 6, fly);
    },
    cannon(a, b) {
      const fly = 700; const hiss = 620; const size = b.w * 0.86; const id = art('poke_cannon');
      const fuse = (p, turn, s) => { const r = s * 0.5; const k = -1.06 + turn; sparks({ x: p.x + Math.cos(k) * r, y: p.y + Math.sin(k) * r, n: 3, speed: 90, ms: 260 }); };
      toss('poke_cannon', a, b, { ms: fly, size, spin: Math.PI * 2, trail: (p, t) => fuse(p, Math.PI * 2 * t, size) });
      let next = 0;
      add({ // nằm rung, phồng lên trước khi nổ
        ms: hiss, delay: fly, exact: true,
        draw(c, t) {
          if (t > next) { next = t + 0.09; fuse(b, 0, size); }
          c.translate(b.x + Math.sin(t * 90) * 3 * t, b.y - Math.abs(Math.sin(t * Math.PI * 2)) * 10 * (1 - t));
          const s = size * (1 + 0.22 * t * t);
          frame(c, id, 0, s, s);
          c.globalCompositeOperation = 'lighter'; c.globalAlpha = t * t * 0.6 * (0.5 + 0.5 * Math.sin(t * 60)); frame(c, id, 0, s, s);
        },
      });
      setTimeout(() => {
        burst({ x: b.x, y: b.y, k: b.w / 74 });
        play('smoke', { x: b.x, y: b.y - 8, size: b.w * 2.4, ms: 1500, rise: 46, alpha: 0.9, grow: 0.5 });
        embers({ x: b.x, y: b.y, r: b.w * 0.9, n: 16, rise: 80 });
      }, fly + hiss);
      jolt(b.el, 11, fly + hiss);
    },
    rum(a, b) {
      const id = art('poke_rum'); const s = b.w * 0.98; const hit = 0.40; const ms = 1500; const gap = s * 0.40;
      add({
        ms, exact: true,
        draw(c, t) {
          const come = clamp(t / hit); const k = come ** 2.4; const back = clamp((t - hit) / 0.16); const out = clamp((1 - t) / 0.18);
          for (const side of [-1, 1]) {
            c.save();
            c.globalAlpha = Math.min(1, t * 9) * out;
            c.translate(b.x + side * (gap + (1 - k) * s * 1.15 + Math.sin(back * Math.PI) * 9), b.y - s * 0.10 - Math.sin(come * Math.PI) * s * 0.26);
            c.scale(-side, 1); // quai quay ra ngoài
            c.rotate(-0.42 * (1 - k) + 0.20 * k - 0.12 * Math.sin(back * Math.PI));
            frame(c, id, 0, s, s);
            c.restore();
          }
        },
      });
      const at = ms * hit; const y = b.y - s * 0.32;
      flash({ x: b.x, y, r: b.w * 1.1, ms: 300, delay: at, color: '255,214,120', alpha: 0.9 });
      streaks({ x: b.x, y, r: b.w * 0.95, n: 12, delay: at });
      spray(b.x, y, LIQUID.rum, { n: 16, speed: 300, delay: at, r: b.w * 0.06 });
      spray(b.x, y, LIQUID.white, { n: 10, speed: 230, delay: at, r: b.w * 0.07 });
      jolt(b.el, 4, at);
    },
    rose(a, b) {
      const fly = 900; const id = art('poke_rose'); const s = b.w * 1.05;
      toss('poke_rose', a, b, { ms: fly, size: s, spin: Math.PI * 2, trail: (p) => flutter('bit_petal', p.x, p.y, { n: 1, size: b.w * 0.16, spread: 26, up: 10, ms: 1300, fall: 60, sway: 9 }) });
      add({
        ms: 1500, delay: fly, exact: true,
        draw(c, t) {
          c.globalAlpha = clamp((1 - t) / 0.2);
          c.translate(b.x, b.y - 8 * easeOut(t));
          c.rotate(Math.sin(t * 9) * 0.09 * (1 - t));
          const k = s * (1 + 0.16 * Math.sin(clamp(t / 0.22) * Math.PI));
          frame(c, id, 0, k, k);
        },
      });
      flash({ x: b.x, y: b.y, r: b.w * 1.6, ms: 700, delay: fly, color: '255,120,150', alpha: 0.6 });
      ring({ x: b.x, y: b.y, r: b.w * 1.15, ms: 700, delay: fly, width: 6, color: '255,150,175' });
      flutter('bit_petal', b.x, b.y - b.w * 0.2, { n: 16, size: b.w * 0.24, spread: 110, up: 130, ms: 2300, delay: fly, fall: 62, sway: 16 });
    },
    cheer(a, b) {
      const id = art('poke_cheer'); const s = a.w * 1.1; const face = b.x < a.x ? -1 : 1; const ms = 1700;
      const aim = Math.atan2(b.y - a.y, Math.abs(b.x - a.x) + 1);
      add({ // loa đồng ở chỗ người cổ vũ, giật theo từng tiếng hô
        ms, exact: true,
        draw(c, t) {
          const beat = Math.max(0, Math.sin(t * Math.PI * 6)) ** 2;
          c.globalAlpha = Math.min(1, t * 9) * clamp((1 - t) / 0.16);
          c.translate(a.x, a.y);
          c.scale(face, 1);
          c.rotate(aim * 0.7 + 0.22 - beat * 0.12);
          const k = s * pop(t / 0.14) * (1 + beat * 0.12);
          frame(c, id, 0, k, k);
        },
      });
      for (let i = 0; i < 3; i += 1) ring({ x: a.x + face * s * 0.35, y: a.y - 4, r: a.w * (1 + i * 0.35), ms: 520, delay: 120 + i * 280, width: 5, color: '255,220,130' });
      const paper = many(46, (i) => ({ x: rnd(-1, 1) * b.w * 1.7, v: rnd(90, 190), at: rnd(0, 0.35), w: rnd(4, 8), h: rnd(7, 13), f: rnd(5, 10), p: rnd(0, 6), sway: rnd(6, 20), c: PAPER[i % PAPER.length] }));
      add({
        ms: 2400, delay: 260, exact: true,
        draw(c, t) {
          for (const q of paper) {
            const k = t - q.at * 0.6;
            if (k < 0) continue;
            const y = k * 2.4 * q.v;
            c.save();
            c.globalAlpha = clamp((1 - t) / 0.25);
            c.translate(b.x + q.x + Math.sin(k * 2.4 * q.f + q.p) * q.sway, b.y - b.w * 1.5 + y);
            c.rotate(k * q.f);
            c.scale(1, Math.cos(k * 2.4 * q.f + q.p));
            c.fillStyle = q.c; c.fillRect(-q.w / 2, -q.h / 2, q.w, q.h);
            c.fillStyle = 'rgba(255,255,255,0.25)'; c.fillRect(-q.w / 2, -q.h / 2, q.w, q.h * 0.35);
            c.restore();
          }
        },
      });
      flash({ x: b.x, y: b.y, r: b.w * 1.5, ms: 900, delay: 260, color: '255,214,110', alpha: 0.5 });
      setTimeout(() => b.el?.animate?.([{ transform: 'none' }, { transform: 'translateY(-5px)' }, { transform: 'none' }], { duration: 260, iterations: 3, easing: 'ease-out', composite: 'add' }), 300);
    },
  };

  return {
    preload() { preloadFx(fxUrl); for (const n of ['poke_tomato', 'poke_egg', 'poke_rum', 'poke_rose', 'poke_cannon', 'poke_cheer', 'poke_slipper', 'poke_fish', 'splat_tomato', 'splat_egg', 'bit_shell', 'bit_petal']) art(n); },
    /** Diễn một lần trêu. Người trêu không có chỗ trên màn (người xem) thì vật bay xuống từ mép trên. */
    show({ actionId, fromId, targetId }) {
      const b = spot(targetId);
      if (!b || !SCENES[actionId] || document.hidden) return;
      if (isCalm()) { const id = art(pokeImage(actionId)); add({ ms: 1300, exact: true, draw(c, t) { c.globalAlpha = Math.min(1, t * 6, (1 - t) * 4); c.translate(b.x, b.y); frame(c, id, 0, b.w, b.w); } }); return; }
      const a = spot(fromId) || { el: null, x: b.x + (b.x > innerWidth / 2 ? -1 : 1) * 160, y: -30, w: b.w };
      SCENES[actionId](a, b);
    },
  };
}
