/**
 * Cảnh sảnh của các gói họa tiết.
 * Mỗi cảnh là một dòng trong THEMES: hai loại hạt bay, một nhân vật thỉnh thoảng đi ngang, và một lớp sáng riêng. Hình ở assets/platform/hub/packs/sp_*.webp.
 * Cùng giao kèo với các cảnh khác trong hall-fx.js: size(w, h) rồi draw(c, t, dt, wind).
 */
import { ASSET_VERSION } from '../assets-registry.js?v=20270131w';

const TAU = Math.PI * 2;
const rnd = (a, b) => a + Math.random() * (b - a);
const loaded = new Map();
export const packArt = (name) => { if (!loaded.has(name)) { const im = new Image(); im.src = `/assets/platform/hub/packs/sp_${name}.webp?v=${ASSET_VERSION}`; loaded.set(name, im); } return loaded.get(name); };

/** dir: 1 rơi, -1 bay lên, 0 trôi. n: số hạt trên màn máy tính. d: cỡ. flat: lật nghiêng như lá. swim: bơi ngang. */
const THEMES = {
  thong: { a: { art: 'thong_a', dir: 1, n: 12, d: [18, 30], v: [26, 44], spin: 0.7 }, b: { art: 'thong_b', dir: 1, n: 8, d: [14, 24], v: [30, 48], spin: 0.3 }, snow: 46, actor: { art: 'thong_c', d: 74, how: 'hop' } },
  ho: { a: { art: 'ho_a', dir: 1, n: 26, d: [18, 34], v: [24, 44], spin: 0.9, flat: true }, b: { art: 'ho_b', dir: -1, n: 6, d: [26, 42], v: [12, 22], sway: 9 }, actor: { art: 'ho_c', d: 150, how: 'peek' }, glow: '255,196,96' },
  sen: { a: { art: 'sen_a', dir: 1, n: 24, d: [14, 26], v: [16, 30], spin: 0.8, flat: true }, b: { art: 'sen_b', dir: 0, n: 4, d: [34, 54], v: [4, 9], low: true }, fly: 20, actor: { art: 'sen_c', d: 62, how: 'dart' }, glow: '226,255,150' },
  trang: { a: { art: 'trang_a', dir: -1, n: 13, d: [20, 42], v: [14, 28], sway: 12, lit: '255,190,90' }, b: { art: 'trang_b', dir: 0, n: 10, d: [9, 17], v: [2, 5], high: true, blink: true }, actor: { art: 'trang_c', d: 72, how: 'hop' }, glow: '255,236,190' },
  long: { a: { art: 'long_a', dir: 1, n: 26, d: [8, 17], v: [20, 40], spin: 1.2, flat: true }, b: { art: 'long_b', dir: -1, n: 7, d: [24, 42], v: [12, 24], sway: 10, lit: '255,190,90' }, actor: { art: 'long_c', d: 190, how: 'dart' }, glow: '255,220,140' },
  rong: { a: { art: 'rong_a', dir: 0, n: 9, d: [22, 44], v: [26, 54], swim: true }, b: { art: 'rong_b', dir: -1, n: 16, d: [6, 15], v: [18, 34], sway: 10 }, rays: true, actor: { art: 'rong_c', d: 60, how: 'sink' }, glow: '150,255,240' },
  // Mười gói đời hai, vẽ bằng tools/packs
  holy: { a: { art: 'holy_a', dir: -1, n: 24, d: [14, 28], v: [18, 38], lit: '255,120,180' }, b: { art: 'holy_b', dir: 0, n: 6, d: [26, 44], v: [12, 24], sway: 10, high: true }, actor: { art: 'holy_c', d: 150, how: 'hop' }, fly: 14, glow: '255,170,210' },
  meovutru: { a: { art: 'meovutru_a', dir: 1, n: 16, d: [12, 24], v: [18, 38], spin: 0.8 }, b: { art: 'meovutru_b', dir: 0, n: 6, d: [26, 44], v: [12, 24], sway: 10, high: true }, actor: { art: 'meovutru_c', d: 140, how: 'dart' }, fly: 14, glow: '190,230,255' },
  bingo: { a: { art: 'bingo_a', dir: 1, n: 20, d: [18, 32], v: [18, 38], spin: 1.1 }, b: { art: 'bingo_b', dir: 0, n: 6, d: [26, 44], v: [12, 24], sway: 10, high: true }, actor: { art: 'bingo_c', d: 160, how: 'peek' }, fly: 14, glow: '255,190,90' },
  lan: { a: { art: 'lan_a', dir: 1, n: 26, d: [14, 28], v: [18, 38], spin: 0.9, flat: true }, b: { art: 'lan_b', dir: -1, n: 6, d: [26, 44], v: [12, 24], sway: 10 }, actor: { art: 'lan_c', d: 150, how: 'hop' }, fly: 14, glow: '255,220,120' },
  cavoi: { a: { art: 'cavoi_a', dir: 0, n: 8, d: [50, 96], v: [24, 50], swim: true }, b: { art: 'cavoi_b', dir: 0, n: 6, d: [26, 44], v: [12, 24], sway: 10, high: true }, actor: { art: 'cavoi_c', d: 190, how: 'dart' }, fly: 14, glow: '255,255,255' },
  neon: { a: { art: 'neon_a', dir: -1, n: 14, d: [16, 30], v: [18, 38], sway: 8 }, b: { art: 'neon_b', dir: -1, n: 6, d: [26, 44], v: [12, 24], sway: 10 }, actor: { art: 'neon_c', d: 160, how: 'peek' }, fly: 14, glow: '120,240,255' },
  nam: { a: { art: 'nam_a', dir: 1, n: 24, d: [18, 34], v: [18, 38], spin: 0.8, flat: true }, b: { art: 'nam_b', dir: 1, n: 6, d: [26, 44], v: [12, 24], sway: 10 }, actor: { art: 'nam_c', d: 150, how: 'peek' }, fly: 14, glow: '230,255,150' },
  keo: { a: { art: 'keo_a', dir: 1, n: 24, d: [18, 34], v: [18, 38], spin: 1 }, b: { art: 'keo_b', dir: 1, n: 6, d: [26, 44], v: [12, 24], sway: 10 }, actor: { art: 'keo_c', d: 150, how: 'peek' }, fly: 14, glow: '255,255,255' },
  cuphep: { a: { art: 'cuphep_a', dir: -1, n: 18, d: [14, 28], v: [18, 38], blink: true, sway: 10 }, b: { art: 'cuphep_b', dir: 0, n: 6, d: [26, 44], v: [12, 24], sway: 10, high: true }, actor: { art: 'cuphep_c', d: 140, how: 'dart' }, fly: 14, glow: '190,245,255' },
  soi: { a: { art: 'soi_a', dir: -1, n: 24, d: [14, 28], v: [18, 38], lit: '70,170,255' }, b: { art: 'soi_b', dir: 1, n: 6, d: [26, 44], v: [12, 24], sway: 10 }, actor: { art: 'soi_c', d: 170, how: 'peek' }, fly: 14, glow: '140,220,255' },
  // Mười gói chất liệu độc lập (đời ba)
  sonmai: { a: { art: 'sonmai_a', dir: 1, n: 20, d: [16, 30], v: [16, 32], spin: 0.7, flat: true, lit: '255,204,110' }, b: { art: 'sonmai_b', dir: 0, n: 7, d: [24, 42], v: [10, 20], sway: 12, high: true }, actor: { art: 'sonmai_c', d: 165, how: 'dart' }, fly: 16, glow: '255,212,126' },
  huyetnguyet: { a: { art: 'huyetnguyet_a', dir: 1, n: 24, d: [16, 30], v: [20, 38], spin: 0.9, flat: true }, b: { art: 'huyetnguyet_b', dir: -1, n: 10, d: [18, 32], v: [16, 32], lit: '235,45,78' }, actor: { art: 'huyetnguyet_c', d: 160, how: 'peek' }, fly: 14, glow: '240,86,118' },
  thuymac: { a: { art: 'thuymac_a', dir: -1, n: 18, d: [18, 34], v: [14, 30], spin: 0.5, sway: 12 }, b: { art: 'thuymac_b', dir: 0, n: 6, d: [22, 36], v: [8, 18], sway: 10, high: true }, actor: { art: 'thuymac_c', d: 175, how: 'dart' }, fly: 14, glow: '245,220,150' },
  luongtu: { a: { art: 'luongtu_a', dir: -1, n: 18, d: [16, 30], v: [18, 38], blink: true, lit: '40,231,255' }, b: { art: 'luongtu_b', dir: 0, n: 8, d: [22, 36], v: [14, 26], spin: 0.6, high: true }, actor: { art: 'luongtu_c', d: 155, how: 'peek' }, fly: 16, glow: '92,236,255' },
  phale: { a: { art: 'phale_a', dir: 0, n: 12, d: [24, 42], v: [18, 36], swim: true, lit: '172,150,255' }, b: { art: 'phale_b', dir: -1, n: 10, d: [18, 32], v: [14, 26], blink: true }, actor: { art: 'phale_c', d: 165, how: 'dart' }, fly: 16, glow: '198,218,255' },
  thanhhoa: { a: { art: 'thanhhoa_a', dir: 0, n: 9, d: [26, 44], v: [12, 24], sway: 14, high: true }, b: { art: 'thanhhoa_b', dir: 1, n: 20, d: [16, 30], v: [16, 32], spin: 0.8, flat: true }, actor: { art: 'thanhhoa_c', d: 175, how: 'dart' }, fly: 14, glow: '150,208,255' },
  dongho: { a: { art: 'dongho_a', dir: 1, n: 16, d: [18, 34], v: [16, 30], spin: 1.1 }, b: { art: 'dongho_b', dir: -1, n: 10, d: [18, 32], v: [14, 28], lit: '255,182,76' }, actor: { art: 'dongho_c', d: 160, how: 'peek' }, fly: 14, glow: '255,204,116' },
  trungco: { a: { art: 'trungco_a', dir: -1, n: 12, d: [18, 32], v: [14, 28], spin: 0.5, lit: '238,186,92' }, b: { art: 'trungco_b', dir: 1, n: 22, d: [16, 30], v: [18, 36], spin: 0.8, flat: true }, actor: { art: 'trungco_c', d: 160, how: 'peek' }, fly: 14, glow: '245,205,128' },
  vuctham: { a: { art: 'vuctham_a', dir: -1, n: 12, d: [22, 40], v: [14, 28], sway: 14, lit: '44,235,255' }, b: { art: 'vuctham_b', dir: -1, n: 16, d: [14, 26], v: [18, 34], blink: true }, rays: true, actor: { art: 'vuctham_c', d: 170, how: 'sink' }, glow: '88,242,255' },
  duongpho: { a: { art: 'duongpho_a', dir: 1, n: 18, d: [18, 34], v: [24, 46], spin: 0.9, lit: '255,224,46' }, b: { art: 'duongpho_b', dir: -1, n: 12, d: [20, 34], v: [20, 40], spin: 1.2 }, actor: { art: 'duongpho_c', d: 165, how: 'hop' }, fly: 16, glow: '255,226,90' },
};

function packScene(theme, { amount, small, eco, demo }) {
  const k = small ? 0.72 : 1;
  let W = 0; let H = 0; let bits = []; let motes = []; let act = null; let next = demo ? 0.6 : rnd(3, 6);
  const count = (n) => Math.max(1, Math.round(n * amount * (small ? 0.55 : 1) * (demo ? 0.8 : 1)));
  function make(kind, edge) {
    const z = Math.random(); const d = (kind.d[0] + (kind.d[1] - kind.d[0]) * z) * k; const face = Math.random() < 0.5 ? -1 : 1;
    const y = kind.low ? rnd(0.86, 1) * H : kind.high ? rnd(0.03, 0.42) * H : edge && kind.dir ? (kind.dir > 0 ? -d - rnd(0, 80) : H + d + rnd(0, 80)) : rnd(0.04, 0.96) * H;
    return { kind, z, d, face, x: edge && kind.swim ? (face > 0 ? -d * 2 : W + d * 2) : rnd(-10, W + 10), y, v: rnd(...kind.v) * (0.7 + 0.6 * z), p: rnd(0, TAU), f: rnd(0.5, 1.2), sway: kind.sway ?? rnd(12, 30), a: 0.55 + 0.45 * z };
  }
  /** Nhân vật ghé qua: nhảy, ló đầu, bay vụt hay chìm xuống, mỗi 9 tới 16 giây một lần. */
  function actor(c, dt) {
    if (!theme.actor) return;
    const img = packArt(theme.actor.art);
    if (!act) { if ((next -= dt) > 0 || !img.naturalWidth) return; act = { t: 0, face: Math.random() < 0.5 ? -1 : 1, x: rnd(0.12, 0.88) * W, how: theme.actor.how }; act.life = { hop: 7, peek: 4.2, dart: 5, sink: 8 }[act.how]; }
    act.t += dt; const u = act.t / act.life; const d = theme.actor.d * k * (demo ? 0.8 : 1);
    if (u >= 1) { act = null; next = demo ? 1.5 : rnd(9, 16); return; }
    let { x } = act; let y = H - d * 0.42; let turn = 0; let sx = 1; let sy = 1;
    if (act.how === 'hop') { const n = u * 11; const j = Math.abs(Math.sin(n * Math.PI)); x = act.face > 0 ? -d + (W + d * 2) * u : W + d - (W + d * 2) * u; y -= j * d * 0.55; turn = Math.sin(n * Math.PI * 2) * 0.10; sy = 0.9 + 0.13 * j; sx = 1.08 - 0.1 * j; }
    if (act.how === 'peek') { const e = Math.min(1, Math.sin(u * Math.PI) * 2.2); y = H + d * 0.55 - e * d * 0.78; turn = Math.sin(act.t * 2.4) * 0.09 * e; }
    if (act.how === 'dart') { x = act.face > 0 ? -d + (W + d * 2) * u : W + d - (W + d * 2) * u; x += Math.sin(u * 9) * W * 0.06; y = H * (0.3 + 0.16 * Math.sin(u * 7 + act.x)); turn = Math.cos(u * 7) * 0.2; }
    if (act.how === 'sink') { y = -d + (H + d * 2) * u; x += Math.sin(act.t * 1.4) * 46; turn = Math.sin(act.t * 1.4) * 0.5; }
    c.globalAlpha = 1; c.save(); c.translate(x, y); c.rotate(turn); c.scale((act.how === 'hop' && theme.actor.art === 'trang_c' ? -act.face : act.face) * sx, sy); c.drawImage(img, -d / 2, -d / 2, d, d); c.restore();
  }
  return {
    size(w, h) {
      W = w; H = h; act = null;
      bits = [theme.b, theme.a].flatMap((kind) => Array.from({ length: count(kind.n) }, () => make(kind, false))).sort((a, b) => a.z - b.z);
      motes = Array.from({ length: count(theme.snow || theme.fly || 0) * (theme.snow || theme.fly ? 1 : 0) }, () => ({ x: rnd(0, W), y: rnd(0, H), r: rnd(1, 2.8), p: rnd(0, TAU), v: rnd(12, 34) }));
    },
    draw(c, t, dt, wind) {
      if (theme.rays && !eco) {
        c.save(); c.globalCompositeOperation = 'lighter';
        for (let i = 0; i < 4; i += 1) { const x = W * (0.12 + 0.26 * i + 0.03 * Math.sin(t * 0.2 + i)); const w = W * (0.05 + 0.02 * (i % 2)); const g = c.createLinearGradient(x, 0, x - H * 0.2, H * 0.85); g.addColorStop(0, `rgba(130,240,226,${0.09 + 0.04 * Math.sin(t * 0.4 + i * 2)})`); g.addColorStop(1, 'rgba(90,200,220,0)'); c.fillStyle = g; c.beginPath(); c.moveTo(x, 0); c.lineTo(x + w, 0); c.lineTo(x + w - H * 0.16, H * 0.85); c.lineTo(x - w - H * 0.22, H * 0.85); c.fill(); }
        c.restore();
      }
      for (const m of motes) {
        if (theme.snow) { m.y += m.v * dt; m.x += (wind * 30 + Math.cos(t + m.p) * 8) * dt; if (m.y > H + 4) { m.y = -4; m.x = rnd(0, W); } c.globalAlpha = 0.75; c.fillStyle = '#eef6ff'; } else { m.x += Math.sin(t * 0.7 + m.p) * 14 * dt; m.y += Math.cos(t * 0.5 + m.p * 2) * 11 * dt; c.globalAlpha = Math.max(0, Math.sin(t * 1.3 + m.p)) ** 2; c.fillStyle = `rgb(${theme.glow})`; }
        if (theme.fly) { const a = c.globalAlpha; c.globalAlpha = a * 0.22; c.beginPath(); c.arc(m.x, m.y, m.r * 4.5, 0, TAU); c.fill(); c.globalAlpha = a; }
        c.beginPath(); c.arc(m.x, m.y, m.r, 0, TAU); c.fill();
      }
      for (const b of bits) {
        const { kind } = b; const img = packArt(kind.art); if (!img.naturalWidth) continue;
        if (kind.swim) { b.x += b.face * b.v * dt; b.y += Math.sin(t * b.f * 1.6 + b.p) * 9 * dt; if (b.face > 0 ? b.x > W + b.d * 2 : b.x < -b.d * 2) Object.assign(b, make(kind, true)); } else {
          b.y += (kind.dir * b.v + (kind.dir ? 0 : Math.sin(t * b.f + b.p) * 4)) * dt; b.x += (wind * 26 * (0.4 + b.z) + Math.cos(t * b.f + b.p) * b.sway * (kind.dir ? 1 : 0.2)) * dt;
          if (kind.dir > 0 ? b.y > H + b.d : kind.dir < 0 && b.y < -b.d) Object.assign(b, make(kind, true));
          if (b.x < -50) b.x = W + 46; else if (b.x > W + 50) b.x = -46;
        }
        if (kind.lit && !eco) { const g = c.createRadialGradient(b.x, b.y, 0, b.x, b.y, b.d * 1.5); g.addColorStop(0, `rgba(${kind.lit},${0.30 + 0.08 * Math.sin(t * 5 + b.p)})`); g.addColorStop(1, `rgba(${kind.lit},0)`); c.globalAlpha = b.a; c.fillStyle = g; c.fillRect(b.x - b.d * 1.5, b.y - b.d * 1.5, b.d * 3, b.d * 3); }
        c.globalAlpha = kind.blink ? 0.35 + 0.65 * Math.abs(Math.sin(t * b.f + b.p)) : b.a;
        c.save(); c.translate(b.x, b.y);
        if (kind.swim) { c.rotate(Math.sin(t * b.f * 1.6 + b.p) * 0.12 * b.face); c.scale(b.face * (1 + 0.05 * Math.sin(t * 9 + b.p)), 1); } else { c.rotate(kind.spin ? b.p + t * kind.spin * (b.face) : Math.sin(t * b.f + b.p) * 0.14); if (kind.flat) c.scale(1, 0.4 + 0.6 * Math.abs(Math.cos(t * b.f * 1.3 + b.p))); }
        c.drawImage(img, -b.d / 2, -b.d / 2, b.d, b.d); c.restore();
      }
      actor(c, dt);
      c.globalAlpha = 1;
    },
  };
}
export const PACK_SCENES = Object.fromEntries(Object.entries(THEMES).map(([id, theme]) => [id, (o) => packScene(theme, o)]));
