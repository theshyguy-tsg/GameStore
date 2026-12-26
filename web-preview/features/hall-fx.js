/**
 * Nền sống của sảnh và phòng chờ. Mỗi cảnh là một món `hall_scene` trong cửa hàng của sảnh (shared/data/shop/catalog.tu-ban.json);
 * người chơi chọn ở Cửa hàng hoặc ở Cài đặt, mục Nền sảnh.
 *  - Món ghi `fx.kind`, mỗi kiểu là một hàm trong SCENES tự lo hạt của mình. Kiểu 'sprite' thả hình tải lên từ Studio, nên thêm cảnh mới không phải sửa mã.
 *  - Hình hạt vẽ sẵn một lần vào canvas nhỏ rồi chỉ dán lại, nên mỗi khung hình rất nhẹ.
 *  - Vào trận, sang tab khác hay chọn Tắt thì dừng hẳn và trả bộ nhớ. Điện thoại chạy 30 hình một giây cho đỡ pin.
 */
import { isSaving } from '../motion/saver.js?v=20270131w';
import { PACK_SCENES } from './pack-scenes.js?v=20270131w';
import { isEco, systemCalm } from '../motion/level.js?v=20270131w';

/** Chưa chọn gì thì theo mùa: tháng Chạp tới đầu tháng Giêng là Noel, còn lại là biển. */
export const seasonScene = (d = new Date()) => (d.getMonth() === 11 || (d.getMonth() === 0 && d.getDate() <= 6) ? 'noel' : 'bubble');
const AMOUNT = { low: 0.5, mid: 1, high: 1.75 };
const SPEED = { slow: 0.6, mid: 1, fast: 1.6 };

const TAU = Math.PI * 2;
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = (list) => list[Math.floor(Math.random() * list.length)];
const clamp = (v) => Math.max(0, Math.min(1, v));
function sprite(size, paint) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d');
  g.translate(size / 2, size / 2);
  paint(g, size / 2);
  return c;
}
/** Hình vẽ sẵn dùng chung cho nền thật và ô xem trước. */
const baked = new Map();
const bake = (key, make) => { if (!baked.has(key)) baked.set(key, make()); return baked.get(key); };
const glowSprite = (key, stops, size = 64) => bake(key, () => sprite(size, (g, r) => {
  const grad = g.createRadialGradient(0, 0, 0, 0, 0, r);
  stops.forEach(([at, color]) => grad.addColorStop(at, color));
  g.fillStyle = grad; g.fillRect(-r, -r, r * 2, r * 2);
}));
const put = (c, img, x, y, d) => c.drawImage(img, x - d / 2, y - d / 2, d, d);

/* ---------- Noel ---------- */
/** Bông tuyết sáu cánh, mỗi kiểu một dáng nhánh. Ba lớp nét: quầng lạnh, thân băng, gân sáng. */
const flake = (kind) => bake(`flake${kind}`, () => sprite(128, (g, R) => {
  const r = R * 0.80;
  const shape = [
    { twigs: [[0.36, 0.26], [0.58, 0.34], [0.80, 0.18]], tip: 0.10, hex: 0.17 },
    { twigs: [[0.50, 0.42], [0.76, 0.24]], tip: 0.15, hex: 0.27 },
    { twigs: [[0.30, 0.14], [0.46, 0.22], [0.62, 0.30], [0.78, 0.20]], tip: 0, hex: 0.12 },
    { twigs: [[0.42, 0.20], [0.86, 0.16]], tip: 0.20, hex: 0.34 },
  ][kind];
  const path = () => {
    g.beginPath();
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * TAU; const c = Math.cos(a); const s = Math.sin(a);
      const at = (d, o = 0) => [c * d - s * o, s * d + c * o];
      g.moveTo(0, 0); g.lineTo(...at(r));
      for (const [d, l] of shape.twigs) for (const o of [-1, 1]) { g.moveTo(...at(r * d)); g.lineTo(...at(r * (d + l * 0.62), o * r * l * 0.78)); }
      if (shape.tip) { g.moveTo(...at(r)); g.lineTo(...at(r * (1 - shape.tip), r * shape.tip * 0.7)); g.moveTo(...at(r)); g.lineTo(...at(r * (1 - shape.tip), -r * shape.tip * 0.7)); }
      const n = ((i + 1) / 6) * TAU;
      g.moveTo(c * r * shape.hex, s * r * shape.hex); g.lineTo(Math.cos(n) * r * shape.hex, Math.sin(n) * r * shape.hex);
    }
  };
  g.lineCap = 'round'; g.lineJoin = 'round';
  g.shadowColor = 'rgba(140,205,255,0.9)'; g.shadowBlur = 12; g.strokeStyle = 'rgba(150,208,250,0.55)'; g.lineWidth = 7; path(); g.stroke();
  g.shadowBlur = 0;
  const ice = g.createLinearGradient(-r, -r, r, r); ice.addColorStop(0, '#ffffff'); ice.addColorStop(0.5, '#d3ecff'); ice.addColorStop(1, '#8fc4ee');
  g.strokeStyle = ice; g.lineWidth = 4.2; path(); g.stroke();
  g.strokeStyle = 'rgba(255,255,255,0.95)'; g.lineWidth = 1.4; path(); g.stroke();
}));
const BULBS = [['#ff5a4d', '#7d0f12'], ['#ffd061', '#8a5207'], ['#4fe0a0', '#0b5a3b'], ['#6cc6ff', '#0d4a7d']];
const bulb = (i) => bake(`bulb${i}`, () => sprite(64, (g) => {
  const [hot, deep] = BULBS[i];
  g.fillStyle = '#6b4a18'; g.fillRect(-5, -25, 10, 9); g.fillStyle = '#f0cc7a'; g.fillRect(-4, -24, 3, 7); // đui đồng
  g.beginPath(); g.moveTo(-6, -16); g.bezierCurveTo(-17, -6, -13, 13, 0, 25); g.bezierCurveTo(13, 13, 17, -6, 6, -16); g.closePath();
  const b = g.createRadialGradient(-3, -2, 1, 0, 2, 25); b.addColorStop(0, '#fffbe6'); b.addColorStop(0.28, hot); b.addColorStop(1, deep);
  g.fillStyle = b; g.fill(); g.strokeStyle = 'rgba(20,8,4,0.7)'; g.lineWidth = 1.4; g.stroke();
  g.fillStyle = 'rgba(255,255,255,0.75)'; g.beginPath(); g.ellipse(-5, -4, 2.2, 5.5, 0.35, 0, TAU); g.fill();
}));
function noel({ amount, small, rope: withRope = true }) {
  const soft = glowSprite('snow', [[0, 'rgba(255,255,255,1)'], [0.35, 'rgba(236,246,255,0.85)'], [0.7, 'rgba(190,222,250,0.22)'], [1, 'rgba(180,215,250,0)']]);
  const halo = BULBS.map(([hot], i) => glowSprite(`halo${i}`, [[0, `${hot}cc`], [0.3, `${hot}55`], [1, `${hot}00`]], 96));
  let bits = []; let W = 0; let H = 0; let rope = null; let lights = [];
  const make = (top) => {
    const k = Math.random();
    const kind = k < 0.60 ? 'far' : k < 0.86 ? 'crystal' : 'near';
    const r = kind === 'far' ? rnd(1.4, 3.2) : kind === 'crystal' ? rnd(small ? 5 : 6.5, small ? 9 : 14) : rnd(9, 20);
    return { kind, r, x: rnd(-20, W + 20), y: top ? -r * 2 - rnd(0, 40) : rnd(-10, H), v: kind === 'far' ? rnd(14, 30) : kind === 'crystal' ? rnd(24, 44) : rnd(48, 80), sway: rnd(6, 22), f: rnd(0.4, 1.1), p: rnd(0, TAU), spin: rnd(-0.9, 0.9), tilt: rnd(0.8, 2.2), img: Math.floor(rnd(0, 4)), a: kind === 'far' ? rnd(0.35, 0.75) : kind === 'crystal' ? rnd(0.7, 1) : rnd(0.12, 0.26) };
  };
  /** Dây thông treo mép trên: lá kim vẽ sẵn, chỉ bóng đèn là thở theo nhịp. */
  function hang() {
    const span = small ? 128 : 210; const sag = small ? 7 : 20; const n = Math.max(2, Math.round(W / span)); const step = W / n; const dpr = Math.min(2, window.devicePixelRatio || 1);
    rope = document.createElement('canvas'); rope.width = Math.round(W * dpr); rope.height = Math.round((sag + 26) * dpr);
    const g = rope.getContext('2d'); g.scale(dpr, dpr); g.lineCap = 'round'; lights = [];
    const yAt = (x) => { const u = (x % step) / step; return 1 + sag * 4 * u * (1 - u); };
    const needles = [['#0c3323', 1], ['#17573a', 0.9], ['#2c8a5b', 0.7], ['#7cc79a', 0.35]];
    for (const [color, k] of needles) {
      g.strokeStyle = color; g.lineWidth = small ? 1.1 : 1.35; g.beginPath();
      for (let x = 0; x < W; x += (small ? 1.5 : 1.7) / k) { const y = yAt(x); const a = rnd(0, TAU); const l = rnd(4, small ? 7 : 11) * (0.7 + 0.3 * k); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l * 0.85); }
      g.stroke();
    }
    g.fillStyle = 'rgba(255,255,255,0.8)'; for (let x = 0; x < W; x += rnd(5, 16)) { g.beginPath(); g.arc(x, yAt(x) - rnd(1, 5), rnd(0.6, 1.7), 0, TAU); g.fill(); } // tuyết đọng
    const gap = small ? 32 : 42; for (let i = 0, x = gap / 2; x < W; i += 1, x += gap) lights.push({ x, y: yAt(x) + (small ? 6 : 12), i: i % 4, p: rnd(0, TAU), f: rnd(0.7, 1.6) });
  }
  return {
    size(w, h) { W = w; H = h; const n = Math.round(Math.min(small ? 46 : 130, Math.max(12, (w * h) / (small ? 7600 : 11500))) * amount); bits = Array.from({ length: n }, () => make(false)).sort((a, b) => a.r - b.r); if (withRope) hang(); },
    draw(c, t, dt, wind) {
      for (const b of bits) {
        const deep = b.kind === 'far' ? 0.5 : b.kind === 'near' ? 1.7 : 1;
        b.y += b.v * dt; b.x += (wind * 34 * deep + Math.cos(t * b.f + b.p) * b.sway) * dt;
        if (b.y > H + b.r * 2) Object.assign(b, make(true));
        if (b.x < -30) b.x = W + 26; else if (b.x > W + 30) b.x = -26;
        c.globalAlpha = b.a;
        if (b.kind !== 'crystal') { put(c, soft, b.x, b.y, b.r * 2); continue; }
        c.save(); c.translate(b.x, b.y); c.rotate(b.p + t * b.spin); c.scale(1, 0.45 + 0.55 * Math.abs(Math.cos(t * b.tilt + b.p))); // lật nghiêng khi rơi
        put(c, flake(b.img), 0, 0, b.r * 2.5); c.restore();
      }
      c.globalAlpha = 1;
      if (!rope) return;
      c.drawImage(rope, 0, 0, W, rope.height / Math.min(2, window.devicePixelRatio || 1));
      for (const l of lights) {
        const on = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * l.f + l.p)) ** 1.5; const d = small ? 13 : 22;
        c.save(); c.translate(l.x, l.y - d * 0.4); c.rotate(Math.sin(t * 1.1 + l.p) * 0.07 + wind * 0.06);
        c.globalCompositeOperation = 'lighter'; c.globalAlpha = on * 0.8; put(c, halo[l.i], 0, d * 0.48, d * 3.4);
        c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; put(c, bulb(l.i), 0, d * 0.42, d);
        c.globalCompositeOperation = 'lighter'; c.globalAlpha = on * 0.5; put(c, bulb(l.i), 0, d * 0.42, d); c.restore();
      }
      c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    },
  };
}

/* ---------- Bong bóng nước ---------- */
/** Màng bong bóng: ruột trong, viền dày dần, ánh ngũ sắc, hai vệt phản chiếu cửa sổ trời. */
const bubbleSprite = (kind) => bake(`bub${kind}`, () => sprite(160, (g, R) => {
  const r = R * 0.90;
  const body = g.createRadialGradient(-r * 0.12, -r * 0.16, r * 0.25, 0, 0, r);
  body.addColorStop(0, 'rgba(150,226,240,0.02)'); body.addColorStop(0.62, 'rgba(120,212,236,0.07)'); body.addColorStop(0.86, 'rgba(150,232,246,0.26)'); body.addColorStop(0.955, 'rgba(226,252,255,0.80)'); body.addColorStop(1, 'rgba(120,210,235,0)');
  g.fillStyle = body; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill();
  const film = g.createConicGradient?.(kind * 1.7, 0, 0) || g.createLinearGradient(-r, -r, r, r); // màng mỏng ánh ngũ sắc
  [[0, '120,235,255'], [0.2, '190,170,255'], [0.38, '255,176,214'], [0.55, '255,226,160'], [0.72, '150,255,206'], [1, '120,235,255']].forEach(([at, rgb]) => film.addColorStop(at, `rgba(${rgb},0.55)`));
  g.save(); g.lineWidth = r * 0.13; g.strokeStyle = film; g.globalAlpha = 0.75; g.beginPath(); g.arc(0, 0, r * 0.86, 0, TAU); g.stroke(); g.restore();
  g.lineCap = 'round';
  g.strokeStyle = 'rgba(255,255,255,0.92)'; g.lineWidth = r * 0.085; g.beginPath(); g.arc(0, 0, r * 0.68, Math.PI * 1.08, Math.PI * 1.40); g.stroke();
  g.fillStyle = 'rgba(255,255,255,0.95)'; g.beginPath(); g.ellipse(-r * 0.20, -r * 0.60, r * 0.075, r * 0.05, 0.3, 0, TAU); g.fill();
  g.strokeStyle = 'rgba(214,250,255,0.55)'; g.lineWidth = r * 0.05; g.beginPath(); g.arc(0, 0, r * 0.72, Math.PI * 0.14, Math.PI * 0.40); g.stroke();
}));
function bubble({ amount, small, eco }) {
  const mote = glowSprite('plankton', [[0, 'rgba(220,255,246,1)'], [0.25, 'rgba(110,240,214,0.8)'], [1, 'rgba(60,200,190,0)']], 32);
  let W = 0; let H = 0; let bits = []; let dust = []; let pops = []; let rays = null; let vents = [];
  const make = (low, vent = null) => {
    const k = Math.random();
    const r = vent ? rnd(2, 5.5) : k < 0.55 ? rnd(3, 7) : k < 0.88 ? rnd(8, small ? 14 : 18) : rnd(small ? 16 : 22, small ? 26 : 42);
    return { r, x: vent ? vent.x + rnd(-9, 9) : rnd(0, W), y: low ? H + r + rnd(0, vent ? 20 : 70) : rnd(0, H), v: 18 + Math.sqrt(r) * rnd(9, 13), p: rnd(0, TAU), f: rnd(0.8, 1.7), sway: rnd(5, 15), img: Math.floor(rnd(0, 3)), top: rnd(-0.05, 0.32) * H, a: rnd(0.62, 0.95) };
  };
  return {
    size(w, h) {
      W = w; H = h; pops = [];
      vents = Array.from({ length: small ? 2 : 3 }, (_, i) => ({ x: W * (0.14 + 0.36 * i) + rnd(-40, 40), next: rnd(0, 3) }));
      bits = Array.from({ length: Math.round(Math.min(small ? 17 : 38, Math.max(6, (w * h) / (small ? 21000 : 33000))) * amount) }, () => make(false)).sort((a, b) => a.r - b.r);
      dust = Array.from({ length: Math.round((small ? 14 : 34) * amount) }, () => ({ x: rnd(0, W), y: rnd(0, H), r: rnd(1.5, 4), p: rnd(0, TAU), v: rnd(3, 9) }));
      rays = eco ? null : Array.from({ length: 5 }, (_, i) => ({ x: (i + rnd(0.1, 0.9)) / 5, w: rnd(0.05, 0.12), f: rnd(0.12, 0.3), p: rnd(0, TAU) }));
    },
    draw(c, t, dt, wind) {
      if (rays) { // nắng xiên qua mặt nước
        c.save(); c.globalCompositeOperation = 'lighter';
        for (const q of rays) {
          const x = (q.x + 0.03 * Math.sin(t * q.f + q.p)) * W; const w = q.w * W; const a = 0.055 + 0.045 * Math.sin(t * q.f * 1.7 + q.p);
          const g = c.createLinearGradient(x, 0, x - H * 0.18, H * 0.82); g.addColorStop(0, `rgba(130,226,236,${a})`); g.addColorStop(1, 'rgba(90,200,220,0)');
          c.fillStyle = g; c.beginPath(); c.moveTo(x - w * 0.3, 0); c.lineTo(x + w * 0.5, 0); c.lineTo(x + w - H * 0.18, H * 0.82); c.lineTo(x - w - H * 0.18, H * 0.82); c.closePath(); c.fill();
        }
        c.restore();
      }
      for (const d of dust) { d.y -= d.v * dt; d.x += Math.sin(t * 0.6 + d.p) * 5 * dt; if (d.y < -5) { d.y = H + 5; d.x = rnd(0, W); } c.globalAlpha = 0.25 + 0.35 * Math.sin(t * 1.3 + d.p) ** 2; put(c, mote, d.x, d.y, d.r * 2); }
      for (const v of vents) if ((v.next -= dt) < 0) { v.next = rnd(4, 9) / amount; for (let i = Math.round(rnd(4, 9)); i > 0; i -= 1) bits.push({ ...make(true, v), once: true }); } // cụm nhỏ sủi từ đáy
      for (let i = bits.length - 1; i >= 0; i -= 1) {
        const b = bits[i];
        b.y -= b.v * dt * (0.85 + 0.15 * Math.sin(t * b.f * 2 + b.p)); b.x += (Math.cos(t * b.f + b.p) * b.sway + wind * 16) * dt;
        if (b.y < b.top || b.y < -b.r) { // vỡ
          if (b.r > 7) pops.push({ x: b.x, y: b.y, r: b.r, age: 0, bits: Array.from({ length: eco ? 4 : 7 }, () => ({ a: rnd(0, TAU), v: rnd(20, 60) })) });
          if (b.once) bits.splice(i, 1); else Object.assign(b, make(true));
          continue;
        }
        const wob = 0.045 * Math.sin(t * b.f * 4.2 + b.p); const born = clamp((H + b.r - b.y) / 50);
        c.globalAlpha = b.a * born;
        c.save(); c.translate(b.x, b.y); c.rotate(Math.sin(t * b.f * 0.7 + b.p) * 0.3); c.scale(1 + wob, 1 - wob); put(c, bubbleSprite(b.img), 0, 0, b.r * 2.2); c.restore();
      }
      for (let i = pops.length - 1; i >= 0; i -= 1) {
        const p = pops[i]; p.age += dt; const k = p.age / 0.42;
        if (k >= 1) { pops.splice(i, 1); continue; }
        c.globalAlpha = (1 - k) * 0.8; c.strokeStyle = '#d8fbff'; c.lineWidth = 1.6 * (1 - k); c.beginPath(); c.arc(p.x, p.y, p.r * (1 + k * 0.55), 0, TAU); c.stroke();
        c.fillStyle = '#e9feff'; for (const d of p.bits) { c.beginPath(); c.arc(p.x + Math.cos(d.a) * (p.r + d.v * p.age), p.y + Math.sin(d.a) * (p.r + d.v * p.age) + 90 * p.age * p.age, 1.5 * (1 - k) + 0.3, 0, TAU); c.fill(); }
      }
      c.globalAlpha = 1;
    },
  };
}

/* ---------- Đom đóm ---------- */
function firefly({ amount, small, eco }) {
  const halo = glowSprite('ff-halo', [[0, 'rgba(236,255,150,0.95)'], [0.10, 'rgba(206,250,92,0.75)'], [0.32, 'rgba(142,214,52,0.24)'], [1, 'rgba(90,170,40,0)']], 128);
  const amber = glowSprite('ff-amber', [[0, 'rgba(255,246,190,0.95)'], [0.10, 'rgba(255,214,92,0.75)'], [0.32, 'rgba(240,160,40,0.22)'], [1, 'rgba(200,110,20,0)']], 128);
  const core = glowSprite('ff-core', [[0, 'rgba(255,255,236,1)'], [0.4, 'rgba(250,255,190,0.95)'], [1, 'rgba(230,255,120,0)']], 32);
  const mist = glowSprite('ff-mist', [[0, 'rgba(120,190,110,0.16)'], [0.6, 'rgba(70,140,90,0.06)'], [1, 'rgba(50,110,80,0)']], 128);
  let W = 0; let H = 0; let bugs = []; let fog = []; let call = 3; let wave = null;
  const make = () => { const z = Math.random(); return { x: rnd(0, W), y: H * (0.10 + 0.88 * Math.sqrt(Math.random())), z, a: rnd(0, TAU), turn: 0, v: 10 + z * 22, p: rnd(0, TAU), on: 0, next: rnd(0, 4), hold: 0, tail: [], warm: Math.random() < 0.28 }; };
  return {
    size(w, h) {
      W = w; H = h; bugs = Array.from({ length: Math.round(Math.min(small ? 20 : 46, Math.max(8, (w * h) / (small ? 17000 : 27000))) * amount) }, make).sort((a, b) => a.z - b.z);
      fog = eco ? [] : Array.from({ length: 6 }, (_, i) => ({ x: (i / 5) * W, y: H * rnd(0.80, 1.02), d: rnd(0.5, 0.9) * Math.min(W, 900), p: rnd(0, TAU) }));
    },
    draw(c, t, dt, wind) {
      for (const m of fog) { c.globalAlpha = 0.7 + 0.3 * Math.sin(t * 0.25 + m.p); c.drawImage(mist, m.x + Math.sin(t * 0.08 + m.p) * 60 - m.d / 2, m.y - m.d * 0.22, m.d, m.d * 0.44); }
      if ((call -= dt) < 0) { call = rnd(7, 13); wave = { x: rnd(0, W), y: rnd(H * 0.3, H), r: 0 }; } // một con gọi, cả đàn đáp lại lan dần
      if (wave) { wave.r += 260 * dt; if (wave.r > Math.hypot(W, H)) wave = null; }
      c.globalCompositeOperation = 'lighter';
      for (const b of bugs) {
        b.turn += rnd(-7, 7) * dt; b.turn *= 1 - 1.6 * dt; b.a += b.turn * dt * 2.4;
        const edge = 40; if (b.x < edge) b.a += Math.sin(-b.a) * 2.2 * dt; else if (b.x > W - edge) b.a += Math.sin(Math.PI - b.a) * 2.2 * dt; if (b.y < H * 0.08) b.a += Math.sin(Math.PI / 2 - b.a) * 2.4 * dt; else if (b.y > H - 20) b.a += Math.sin(-Math.PI / 2 - b.a) * 2.4 * dt;
        b.x += (Math.cos(b.a) * b.v + wind * 14) * dt; b.y += (Math.sin(b.a) * b.v * 0.72 + Math.sin(t * 1.7 + b.p) * 7) * dt;
        if (b.x < -30) b.x = W + 24; else if (b.x > W + 30) b.x = -24; if (b.y < -30 || b.y > H + 30) Object.assign(b, make());
        if (wave && b.next > 0 && Math.abs(Math.hypot(b.x - wave.x, b.y - wave.y) - wave.r) < 26) b.next = 0;
        if ((b.next -= dt) < 0) { b.hold = rnd(0.5, 1.1); b.next = b.hold + rnd(1.4, 4.6); }
        b.hold -= dt; b.on += ((b.hold > 0 ? 1 : 0.07) - b.on) * Math.min(1, dt * (b.hold > 0 ? 9 : 3)); // sáng nhanh, tắt chậm
        const r = (small ? 1.5 : 1.9) + b.z * (small ? 2 : 3);
        if (!eco && b.z > 0.45) { b.tail.unshift(b.x, b.y); b.tail.length = Math.min(b.tail.length, 20); if (b.on > 0.25) for (let i = 2; i < b.tail.length; i += 2) { c.globalAlpha = b.on * 0.22 * (1 - i / b.tail.length); put(c, core, b.tail[i], b.tail[i + 1], r * 1.9 * (1 - i / 26)); } }
        c.globalAlpha = b.on * (0.55 + 0.45 * b.z); put(c, b.warm ? amber : halo, b.x, b.y, r * (14 + 5 * b.on));
        c.globalAlpha = 0.18 + 0.82 * b.on; put(c, core, b.x, b.y, r * 2.1);
        if (b.z > 0.72) { // con ở gần thấy cả cánh và thân
          c.globalCompositeOperation = 'source-over'; c.save(); c.translate(b.x, b.y - r * 0.9); c.rotate(b.a + Math.PI / 2); c.globalAlpha = 0.55; c.fillStyle = '#1c160c'; c.beginPath(); c.ellipse(0, -r * 0.5, r * 0.42, r * 0.95, 0, 0, TAU); c.fill();
          const flap = 0.5 + 0.5 * Math.sin(t * 46 + b.p); c.globalAlpha = 0.20 + 0.14 * b.on; c.fillStyle = '#eaffc8'; for (const s of [-1, 1]) { c.save(); c.rotate(s * (0.7 + 0.45 * flap)); c.beginPath(); c.ellipse(0, -r * 1.35, r * 0.42, r * 1.25, 0, 0, TAU); c.fill(); c.restore(); }
          c.restore(); c.globalCompositeOperation = 'lighter';
        }
      }
      c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
    },
  };
}
/* ---------- Sao băng ---------- */
function meteor({ amount, small, eco, demo }) {
  const star = glowSprite('mt-star', [[0, 'rgba(255,255,255,1)'], [0.25, 'rgba(206,226,255,0.8)'], [1, 'rgba(120,160,240,0)']], 32);
  let W = 0; let H = 0; let stars = []; let runs = []; let next = demo ? 0.1 : 1;
  return {
    size(w, h) { W = w; H = h; runs = []; stars = Array.from({ length: Math.round(Math.min(small ? 46 : 110, (w * h) / 9000) * amount) }, () => ({ x: rnd(0, W), y: H * Math.random() ** 1.5, r: rnd(0.8, 2.3), p: rnd(0, TAU), f: rnd(0.5, 2) })); },
    draw(c, t, dt) {
      c.globalCompositeOperation = 'lighter';
      for (const s of stars) { c.globalAlpha = 0.22 + 0.6 * (0.5 + 0.5 * Math.sin(t * s.f + s.p)) ** 2; put(c, star, s.x, s.y, s.r * 4); }
      if ((next -= dt) < 0) { next = (demo ? rnd(0.5, 1.4) : rnd(1.4, 4.6)) / amount; for (let i = Math.random() < 0.18 ? 3 : 1; i > 0; i -= 1) runs.push({ x: rnd(0.2, 1.15) * W, y: rnd(-0.1, 0.35) * H, v: rnd(620, 1050) * (small ? 0.65 : 1), a: rnd(2.45, 2.62), age: -i * 0.18, life: rnd(0.7, 1.1), len: rnd(110, 230) * (small ? 0.65 : 1) }); }
      for (let i = runs.length - 1; i >= 0; i -= 1) {
        const m = runs[i]; m.age += dt; if (m.age < 0) continue; if (m.age > m.life) { runs.splice(i, 1); continue; }
        const k = m.age / m.life; const x = m.x + Math.cos(m.a) * m.v * m.age; const y = m.y + Math.sin(m.a) * m.v * m.age; const on = Math.sin(Math.min(1, k * 1.1) * Math.PI);
        const tx = x - Math.cos(m.a) * m.len; const ty = y - Math.sin(m.a) * m.len; const g = c.createLinearGradient(x, y, tx, ty); g.addColorStop(0, 'rgba(255,255,255,0.95)'); g.addColorStop(0.2, 'rgba(170,205,255,0.55)'); g.addColorStop(1, 'rgba(110,140,255,0)');
        c.globalAlpha = on; c.strokeStyle = g; c.lineWidth = eco ? 1.8 : 2.4; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, y); c.lineTo(tx, ty); c.stroke(); put(c, star, x, y, 22);
      }
      c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
    },
  };
}

/* ---------- Hạt bay dùng chung: hoa xuân và hình tải lên từ Studio ---------- */
const PETAL = [['#fff3a6', '#f7c52b', '#c98a0a'], ['#ffe3ec', '#f79ab8', '#cf5a84']];
const petal = (kind) => bake(`petal${kind}`, () => sprite(96, (g, R) => {
  const [lite, mid, deep] = PETAL[kind % 2]; const r = R * 0.8; const whole = kind > 1;
  const leaf = () => { g.beginPath(); g.moveTo(0, r * 0.10); g.bezierCurveTo(-r * 0.62, -r * 0.18, -r * 0.46, -r * 0.98, -r * 0.10, -r * 0.92); g.quadraticCurveTo(0, -r * 0.80, r * 0.10, -r * 0.92); g.bezierCurveTo(r * 0.46, -r * 0.98, r * 0.62, -r * 0.18, 0, r * 0.10); const f = g.createLinearGradient(0, r * 0.1, 0, -r); f.addColorStop(0, deep); f.addColorStop(0.35, mid); f.addColorStop(1, lite); g.fillStyle = f; g.fill(); g.strokeStyle = 'rgba(120,60,10,0.22)'; g.lineWidth = 1; g.stroke(); };
  if (!whole) { g.translate(0, r * 0.45); leaf(); return; }
  for (let i = 0; i < 5; i += 1) { g.save(); g.rotate((i / 5) * TAU); leaf(); g.restore(); }
  for (let i = 0; i < 12; i += 1) { const a = (i / 12) * TAU; g.strokeStyle = deep; g.lineWidth = 1.2; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * r * 0.3, Math.sin(a) * r * 0.3); g.stroke(); g.fillStyle = '#fff6c9'; g.beginPath(); g.arc(Math.cos(a) * r * 0.32, Math.sin(a) * r * 0.32, 2, 0, TAU); g.fill(); }
}));
const loaded = new Map();
function photo(url) { if (!loaded.has(url)) { const im = new Image(); im.src = url; loaded.set(url, im); } return loaded.get(url); }
/** `art()`: hình của một hạt. `move`: fall rơi xuống, rise bay lên, drift trôi lơ lửng. */
function flying({ amount, small, art, move = 'fall', big = 1, demo }) {
  let W = 0; let H = 0; let bits = []; const dir = { fall: 1, rise: -1, drift: 0 }[move] ?? 1;
  const make = (edge) => { const z = Math.random(); const d = (small ? 13 : 17) * big * (0.6 + z * 1.1); return { d, z, x: rnd(-20, W + 20), y: edge && dir ? (dir > 0 ? -d - rnd(0, 60) : H + d + rnd(0, 60)) : rnd(0, H), v: rnd(22, 40) * (0.6 + z), sway: rnd(14, 36), f: rnd(0.5, 1.2), p: rnd(0, TAU), spin: rnd(-0.8, 0.8), tilt: rnd(0.7, 1.7), a: 0.45 + 0.5 * z, img: art() }; };
  return {
    size(w, h) { W = w; H = h; bits = Array.from({ length: Math.round(Math.min(small ? 26 : 62, Math.max(demo ? 22 : 10, (w * h) / (small ? 14000 : 22000))) * amount) }, () => make(false)).sort((a, b) => a.z - b.z); },
    draw(c, t, dt, wind) {
      for (const b of bits) {
        const img = b.img; if (img instanceof HTMLImageElement && !img.naturalWidth) continue;
        b.y += (dir * b.v + (dir ? 0 : Math.sin(t * b.f * 0.6 + b.p) * 12)) * dt; b.x += (wind * 40 * (0.5 + b.z) + Math.cos(t * b.f + b.p) * b.sway) * dt;
        if (dir > 0 ? b.y > H + b.d : dir < 0 && b.y < -b.d) Object.assign(b, make(true));
        if (b.x < -40) b.x = W + 36; else if (b.x > W + 40) b.x = -36;
        c.globalAlpha = b.a; c.save(); c.translate(b.x, b.y); c.rotate(b.p + t * b.spin); c.scale(1, 0.35 + 0.65 * Math.abs(Math.cos(t * b.tilt + b.p))); put(c, img, 0, 0, b.d * 1.6); c.restore();
      }
      c.globalAlpha = 1;
    },
  };
}
const SCENES = {
  noel, bubble, firefly, meteor, ...PACK_SCENES,
  snow: (o) => noel({ ...o, rope: false }),
  blossom: (o) => flying({ ...o, art: () => petal(pick([0, 0, 0, 1, 1, 1, 2, 3])) }),
  sprite: (o) => flying({ ...o, big: 1.5, art: () => photo(o.fx.sprite), move: o.fx.move }),
};
/** Món trong cửa hàng thành cảnh vẽ được: 'season' tra theo tháng, mã cảnh đời cũ thì chính nó là kiểu vẽ. */
export function sceneFx(id, item) {
  const fx = item?.fx || { kind: id };
  return fx.kind === 'season' ? { kind: seasonScene() } : fx;
}

/** `busy()`: đang trong trận nên không vẽ. `itemOf(mã)`: món trong cửa hàng. `trying()`: mã cảnh đang xem thử, thay tạm cảnh của mình. */
export function createHallFx({ canvas, busy, itemOf = () => null, trying = () => null }) {
  const c = canvas?.getContext('2d', { alpha: true });
  const cfg = { kind: 'off', amount: 'mid', speed: 'mid', mine: false };
  let scene = null; let W = 0; let H = 0; let raf = 0; let last = 0; let t = 0; let wind = 0; let aim = 0; let slow = 0; let trim = 1; let nap = 0;
  const phone = () => Math.min(window.innerWidth, window.innerHeight) <= 500 || window.innerWidth <= 768;
  /** Máy giảm chuyển động thì mặc định không chạy, trừ khi người chơi tự tay chọn cảnh. */
  let built = '';
  const idNow = () => trying() || cfg.kind;
  const now = () => sceneFx(idNow(), itemOf(idNow()));
  const wanted = () => c && SCENES[now().kind] && (trying() || cfg.mine || !systemCalm() || document.documentElement.dataset.fx === 'full');

  function rest() { stop(); if (scene) { scene = null; canvas.width = canvas.height = 1; } }
  function build() {
    if (document.getElementById('boot')) { rest(); return watch(); } // màn mở đầu còn che thì khỏi vẽ, nhường máy cho nó
    if (!wanted() || busy() || isSaving()) return rest();
    built = idNow();
    const small = phone();
    const k = Math.min(window.devicePixelRatio || 1, isEco() ? 1.25 : 1.75);
    W = window.innerWidth; H = window.visualViewport?.height || window.innerHeight;
    canvas.width = Math.round(W * k); canvas.height = Math.round(H * k); c.setTransform(k, 0, 0, k, 0, 0);
    const fx = now();
    scene = SCENES[fx.kind]({ amount: AMOUNT[cfg.amount] * trim, small, eco: isEco(), fx });
    scene.size(W, H);
    if (!raf) { last = 0; raf = requestAnimationFrame(tick); }
  }
  /** Điện thoại: không ai chạm nửa phút thì cảnh đứng yên cho máy nguội, chạm lại là chạy tiếp. */
  const IDLE = 30000; let touched = performance.now();
  const wake = () => { touched = performance.now(); if (scene && !raf && !document.hidden) { last = 0; raf = requestAnimationFrame(tick); } };
  for (const e of ['pointerdown', 'scroll', 'keydown']) window.addEventListener(e, wake, { passive: true, capture: true });
  /** `raf` dương là đang chờ vẽ, âm là đang ngủ giữa hai hình. */
  function stop() { if (raf < 0) clearTimeout(-raf); else cancelAnimationFrame(raf); raf = 0; }
  function tick(at) {
    raf = 0;
    if (document.hidden || !scene) return;
    if (busy() || isSaving()) { rest(); return watch(); }
    if (built !== idNow()) { raf = requestAnimationFrame(tick); return build(); }
    if (phone() && performance.now() - touched > IDLE) return;
    // Điện thoại chỉ cần 30 hình một giây: ngủ giữa hai hình, để màn 120Hz không phải thức theo từng nhịp quét
    if (phone() || isEco()) raf = -setTimeout(() => { raf = requestAnimationFrame(tick); }, 24); else raf = requestAnimationFrame(tick);
    const gap = last ? at - last : 33; // hình đầu tiên phải lớn hơn ngưỡng của điện thoại ở dòng dưới, không thì không bao giờ vẽ
    if (gap < (phone() || isEco() ? 31 : 15.4)) return; // điện thoại 30 hình một giây, máy tính 60
    last = at;
    const dt = Math.min(0.05, gap / 1000) * SPEED[cfg.speed];
    slow = gap > 48 && gap < 400 ? slow + 1 : Math.max(0, slow - 0.5);
    if (slow > 50 && trim > 0.4) { trim *= 0.65; slow = 0; return build(); } // máy đuối thì bớt hạt
    t += dt; wind += (aim - wind) * Math.min(1, dt * 2);
    c.clearRect(0, 0, W, H);
    scene.draw(c, t, dt, wind + Math.sin(t * 0.21) * 0.35);
  }
  /** Hết trận thì tự chạy lại. */
  function watch() { clearTimeout(nap); nap = setTimeout(() => { if (document.hidden) return; if (busy() || isSaving()) watch(); else build(); }, 1200); }

  let sized = 0;
  window.addEventListener('resize', () => { clearTimeout(sized); sized = setTimeout(() => { if (Math.abs(window.innerWidth - W) > 2 || Math.abs((window.visualViewport?.height || window.innerHeight) - H) > 90) build(); }, 180); }, { passive: true });
  window.addEventListener('pointermove', (e) => { aim = (e.clientX / Math.max(1, W) - 0.5) * 1.3; }, { passive: true });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { stop(); } else if (scene) { last = 0; raf ||= requestAnimationFrame(tick); } else watch(); });

  /* Ô xem trước trong Cài đặt: chạy khi bảng đang mở, đóng bảng là dừng. */
  /** Ô nào được động: ô to đang xem thử, ô đang chọn, ô đang rê chuột. Còn lại vẽ một hình rồi đứng yên, vì hơn chục cảnh chạy cùng lúc làm điện thoại giật. */
  const lively = (el) => el.classList.contains('tr-scene') || Boolean(el.closest('.sp-big, .sp-stage, .pc-band, [aria-pressed="true"]')) || (!phone() && Boolean(el.closest('button:hover')));
  const shown = new Map(); let show = 0; let shot = 0; let st = 0;
  function preview() {
    show = 0;
    const over = document.querySelector('.sp-over'); const cells = (over || document).querySelectorAll('canvas[data-hall]'); // đang mở khung xem thử thì kệ phía sau nghỉ
    if (!cells.length || document.hidden) { shown.clear(); return; }
    for (const el of shown.keys()) if (!el.isConnected) shown.delete(el);
    const todo = [...cells].filter((el) => !shown.has(el) || lively(el)); // ô mới thì vẽ một lần cho có hình
    if (!todo.length) { watchHover(); return; }
    show = requestAnimationFrame(preview);
    const at = performance.now(); if (at - shot < 33) return;
    const dt = Math.min(0.05, (at - shot) / 1000); shot = at; st += dt * SPEED[cfg.speed];
    let made = 0;
    for (const el of todo) {
      const live = lively(el); if (!live && made >= 2) continue; // mỗi nhịp dựng tối đa hai ô tĩnh
      const id = el.dataset.hall; const fx = sceneFx(id, itemOf(id)); const w = el.clientWidth; const h = el.clientHeight; if (!SCENES[fx.kind] || !w) continue;
      const k = Math.min(2, window.devicePixelRatio || 1); const g = el.getContext('2d');
      let s = shown.get(el);
      if (!s || s.w !== w || s.h !== h) { s = { w, h, k: w > 420 ? 1.05 : w > 200 ? 1.3 : 1.9, run: SCENES[fx.kind]({ amount: 0.9, small: true, eco: false, fx, demo: true }) }; s.run.size(w * s.k, h * s.k); shown.set(el, s); if (!live) { made += 1; for (let i = 0; i < 24; i += 1) s.run.draw(el.getContext('2d'), st + i * 0.1, 0.1, 0.15); } }
      if (el.width !== Math.round(w * k)) { el.width = Math.round(w * k); el.height = Math.round(h * k); }
      g.setTransform(k / s.k, 0, 0, k / s.k, 0, 0); g.clearRect(0, 0, w * s.k, h * s.k); s.run.draw(g, st, dt * SPEED[cfg.speed], 0.15);
    }
  }
  let hovering = false;
  function watchHover() { if (hovering || phone()) return; hovering = true; document.addEventListener('pointerover', (e) => { if (!show && e.target.closest?.('button')?.querySelector('canvas[data-hall]')) show = requestAnimationFrame(preview); }, { passive: true }); }
  return {
    set(patch) { Object.assign(cfg, patch); trim = 1; build(); if (!scene && wanted()) watch(); },
    /** Vừa mở hay đóng xem thử. */
    look() { if (built !== idNow() || !scene) this.set({}); },
    preview: () => { if (!show) show = requestAnimationFrame(preview); },
    stats: () => ({ ...cfg, running: Boolean(raf && scene), trim }),
  };
}
