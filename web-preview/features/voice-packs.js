/**
 * Sóng giọng nói theo gói họa tiết, vẽ trên hàng ghế của người đang nói. Dùng ở voice-wave.js.
 * Nhận { c, W, H, L (âm lượng 0 tới 1), s (giây), dt, bits, ink: [màu 1, màu 2], dull (không nghe được, vẽ xám), eco, calm }.
 */
import { packArt } from './pack-scenes.js?v=20270131w';

const TAU = Math.PI * 2;
const rnd = (a, b) => a + Math.random() * (b - a);
/** Độ cao của từng nhịp theo vị trí: giữa cao, hai đầu thấp, mỗi nhịp đập khác nhau. */
const beat = (i, u, s) => (0.35 + 0.65 * Math.abs(Math.sin(i * 1.7 + s * (3.6 + (i % 4) * 0.7)) * Math.sin(i * 0.41 - s * 1.5))) * (0.5 + 0.5 * Math.sin(Math.min(1, u * 1.15) * Math.PI) ** 0.6);
/** Hạt nhỏ bay lên quanh sóng khi nói to. */
function dust({ c, W, H, L, dt, bits, dull, calm, eco }, color, art, size = 9) {
  if (calm || dull) { bits.length = 0; return; }
  if (Math.random() < L * dt * (eco ? 9 : 20)) bits.push({ x: rnd(0.25, 1) * W, y: H * rnd(0.55, 0.95), vx: rnd(-12, 12), vy: -rnd(20, 46), age: 0, life: rnd(0.7, 1.4), p: rnd(0, TAU), r: rnd(0.6, 1.2) });
  for (let i = bits.length - 1; i >= 0; i -= 1) {
    const b = bits[i]; b.age += dt; if (b.age > b.life) { bits.splice(i, 1); continue; }
    b.x += b.vx * dt; b.y += b.vy * dt; c.globalAlpha = Math.sin((b.age / b.life) * Math.PI);
    const img = art && packArt(art);
    if (img?.naturalWidth) { const d = size * b.r; c.save(); c.translate(b.x, b.y); c.rotate(b.p + b.age * 2); c.drawImage(img, -d / 2, -d / 2, d, d); c.restore(); } else { c.fillStyle = color; c.beginPath(); c.arc(b.x, b.y, 1.5 * b.r, 0, TAU); c.fill(); }
  }
  c.globalAlpha = 1;
}

/** Dây đèn Noel: nói càng to thì càng nhiều bóng sáng, dây đung đưa theo tiếng. */
function garland(o) {
  const { c, W, H, L, s, dull } = o; const span = Math.max(90, W / Math.round(W / 130)); const y = (x) => { const u = (x % span) / span; return H * (0.20 - 0.05 * L) + H * (0.30 + 0.16 * L * Math.sin(s * 5 + x * 0.012)) * 4 * u * (1 - u); };
  c.lineCap = 'round';
  for (const [color, len, w] of [['#0f3a28', 7, 2], ['#1f6b47', 6, 1.6], ['#57a36f', 4, 1.1]]) { c.strokeStyle = dull ? '#4a525e' : color; c.lineWidth = w; c.beginPath(); for (let x = 0; x < W; x += 3.2) { const a = Math.sin(x * 12.9) * 3; const q = y(x); c.moveTo(x, q); c.lineTo(x + Math.cos(a) * len, q + Math.sin(a) * len); } c.stroke(); }
  const colors = dull ? ['#8d97a5'] : ['#ff5a4d', '#ffd061', '#4fe0a0', '#6cc6ff']; const gap = 26; const n = Math.floor(W / gap);
  for (let i = 0; i < n; i += 1) {
    const x = (i + 0.5) * gap; const q = y(x) + 6; const far = Math.abs(i / n - 0.62) * 1.7; const on = Math.max(0.12, Math.min(1, (L * 1.5 - far) * 3 + 0.4 * L * Math.sin(s * 9 + i * 2)));
    const col = colors[i % colors.length]; c.save(); c.translate(x, q); c.rotate(Math.sin(s * 4 + i) * 0.35 * L);
    if (on > 0.2) { const g = c.createRadialGradient(0, 7, 0, 0, 7, 20); g.addColorStop(0, `${col}b0`); g.addColorStop(1, `${col}00`); c.globalAlpha = on; c.globalCompositeOperation = 'lighter'; c.fillStyle = g; c.fillRect(-20, -13, 40, 40); c.globalCompositeOperation = 'source-over'; }
    c.globalAlpha = 1; c.fillStyle = '#c59a4a'; c.fillRect(-2, -1, 4, 4); c.fillStyle = col; c.globalAlpha = 0.4 + 0.6 * on; c.beginPath(); c.moveTo(-3, 3); c.bezierCurveTo(-7, 8, -4, 14, 0, 17); c.bezierCurveTo(4, 14, 7, 8, 3, 3); c.fill(); c.globalAlpha = on; c.fillStyle = '#fff8e2'; c.beginPath(); c.ellipse(-1.5, 8, 1.2, 3, 0.2, 0, TAU); c.fill(); c.restore();
  }
  c.globalAlpha = 1; dust(o, '#ffffff');
}
/** Vằn hổ: lông cam trải nền, vằn đen vươn từ hai mép vào giữa theo tiếng nói. */
function claw(o) {
  const { c, W, H, L, s, dull, ink } = o; const g = c.createLinearGradient(0, 0, W, 0); const [a, b] = dull ? ['#6d7683', '#4b5461'] : ink; g.addColorStop(0, `${b}00`); g.addColorStop(0.3, `${b}88`); g.addColorStop(1, a);
  c.globalAlpha = 0.34 + 0.6 * L; c.fillStyle = g; c.fillRect(0, 0, W, H);
  c.globalAlpha = 0.22 + 0.3 * L; c.strokeStyle = dull ? '#9aa4b2' : '#ffd898'; c.lineWidth = 1; c.beginPath(); for (let i = 0; i < W / 5; i += 1) { const x = i * 5 + Math.sin(i * 7) * 3; const y = (Math.sin(i * 3.7) * 0.5 + 0.5) * H; c.moveTo(x, y); c.quadraticCurveTo(x + 3, y + 5, x + 1, y + 10); } c.stroke();
  const n = Math.round(W / 30); c.globalAlpha = 0.55 + 0.45 * L; c.fillStyle = dull ? '#2c323b' : '#1c1418';
  for (let i = 0; i < n; i += 1) for (const top of [0, 1]) { const u = (i + 0.5 * top) / n; const x = u * W; const h = H * (0.10 + 0.52 * L * beat(i + top * 7, u, s)); const w = 7 + 6 * L; const lean = (top ? -1 : 1) * (6 + 9 * L); const y0 = top ? -2 : H + 2; const y1 = top ? h : H - h; c.beginPath(); c.moveTo(x - w, y0); c.bezierCurveTo(x - w * 0.6 + lean * 0.4, (y0 + y1) / 2, x + lean * 0.6, y1 + (top ? -6 : 6), x + lean, y1); c.bezierCurveTo(x + lean * 0.5 + 3, (y0 + y1) / 2, x + w * 0.7, (y0 * 2 + y1) / 3, x + w, y0); c.fill(); }
  c.globalAlpha = 1; dust(o, '#ffd898', 'ho_a', 16);
}
/** Cánh sen: hàng cánh hoa mọc từ mặt nước, nở cao theo tiếng nói. */
function petals(o) {
  const { c, W, H, L, s, dull, ink } = o; const [a, b] = dull ? ['#aab3bf', '#6d7683'] : ink;
  for (let row = 2; row >= 0; row -= 1) {
    const gap = 19 - row * 2; const n = Math.ceil(W / gap) + 1;
    for (let i = 0; i < n; i += 1) {
      const x = (i + row * 0.5) * gap; const u = x / W; const h = H * (0.13 + (0.70 - row * 0.05) * L * beat(i + row * 5, u, s)) * (1 - row * 0.02); const w = gap * (0.55 + 0.12 * L); const lean = Math.sin(s * 1.6 + i * 0.8 + row) * 3; const y = H + 3;
      const g = c.createLinearGradient(0, y, 0, y - h); g.addColorStop(0, b); g.addColorStop(0.55, a); g.addColorStop(1, '#fff3f2'); c.globalAlpha = [0.95, 0.6, 0.38][row] * (0.5 + 0.5 * Math.min(1, L * 2 + 0.25)); c.fillStyle = g;
      c.beginPath(); c.moveTo(x, y); c.bezierCurveTo(x - w, y - h * 0.35, x - w * 0.55 + lean, y - h * 0.8, x + lean, y - h); c.bezierCurveTo(x + w * 0.55 + lean, y - h * 0.8, x + w, y - h * 0.35, x, y); c.fill();
      if (!row && h > 9) { c.strokeStyle = `${b}99`; c.lineWidth = 0.8; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x, y - h * 0.5, x + lean * 0.9, y - h * 0.88); c.stroke(); }
    }
  }
  c.globalAlpha = 1; dust(o, '#ffe08a', 'sen_a', 13);
}
/** Mây và trăng: mây cuộn dâng lên, vầng trăng tròn dần khi nói to. */
function moon(o) {
  const { c, W, H, L, s, dull, ink } = o; const [a, b] = dull ? ['#b8c0cc', '#6d7683'] : ink;
  const R = H * 0.27; const mx = W * 0.86; const my = H * (0.62 - 0.22 * L); const g = c.createRadialGradient(mx, my, R * 0.6, mx, my, R * 2.6); g.addColorStop(0, `rgba(255,236,190,${0.10 + 0.40 * L})`); g.addColorStop(1, 'rgba(255,236,190,0)'); if (!dull) { c.fillStyle = g; c.fillRect(mx - R * 3, my - R * 3, R * 6, R * 6); }
  c.save(); c.beginPath(); c.arc(mx, my, R, 0, TAU); c.clip(); c.globalAlpha = 0.55 + 0.45 * L; c.fillStyle = dull ? '#aab3bf' : '#fff0c9'; c.fillRect(mx - R, my - R, R * 2, R * 2); c.fillStyle = 'rgba(208,176,140,0.42)'; for (const [x, y, r] of [[-0.3, -0.2, 0.22], [0.25, 0.28, 0.17], [0.32, -0.34, 0.12]]) { c.beginPath(); c.arc(mx + x * R, my + y * R, r * R, 0, TAU); c.fill(); }
  c.globalAlpha = 0.82; c.fillStyle = '#1d1d48'; c.beginPath(); c.arc(mx - R * (0.55 + 2 * Math.min(1, L * 1.5)), my - R * 0.15, R * 1.02, 0, TAU); c.fill(); c.restore();
  for (let i = 0; i < 16; i += 1) { const x = ((i * 97) % 100) / 100 * W; const y = ((i * 53) % 60) / 100 * H; c.globalAlpha = (0.2 + 0.7 * L) * Math.abs(Math.sin(s * (1 + (i % 3) * 0.6) + i)); c.fillStyle = '#fff4d0'; const r = 1 + (i % 3) * 0.6; c.beginPath(); c.moveTo(x, y - r * 2.4); c.quadraticCurveTo(x, y, x + r * 2.4, y); c.quadraticCurveTo(x, y, x, y + r * 2.4); c.quadraticCurveTo(x, y, x - r * 2.4, y); c.quadraticCurveTo(x, y, x, y - r * 2.4); c.fill(); }
  for (let row = 1; row >= 0; row -= 1) {
    const gap = 27 + row * 9; const run = (s * (9 + row * 7) * (row ? -1 : 1)) % gap;
    for (let i = -1; i < W / gap + 2; i += 1) {
      const x = i * gap + run; const u = Math.max(0, Math.min(1, x / W)); const id = i - Math.floor((s * (9 + row * 7) * (row ? -1 : 1)) / gap); const r = gap * (0.62 + 0.16 * Math.sin(id * 2.3)); const y = H * (1.02 - row * 0.05) - H * 0.46 * L * beat(Math.abs(id) % 17, u, s * 0.6);
      const f = c.createLinearGradient(0, y - r, 0, y + r); f.addColorStop(0, row ? a : '#ffffff'); f.addColorStop(0.45, a); f.addColorStop(1, b); c.globalAlpha = (row ? 0.45 : 0.85) * (0.55 + 0.45 * Math.min(1, L * 2 + 0.2)); c.fillStyle = f; c.beginPath(); c.arc(x, y, r, 0, TAU); c.rect(x - gap / 2 - 1, y, gap + 2, H); c.fill();
      if (!row) { c.strokeStyle = `${b}cc`; c.lineWidth = 1.3; c.beginPath(); for (let k = 0; k <= 14; k += 1) { const q = (k / 14) * 4.6 - 2.6; const e = r * (0.78 - 0.045 * k); c[k ? 'lineTo' : 'moveTo'](x + Math.cos(q) * e, y + Math.sin(q) * e); } c.stroke(); }
    }
  }
  c.globalAlpha = 1; dust(o, '#fff4d0');
}
/** Chuỗi ngọc trai: ba chuỗi hạt lượn theo tiếng, hạt to nhỏ và ánh hồng xanh. */
function pearl(o) {
  const { c, W, H, L, s, dull, ink } = o; const [a, b] = dull ? ['#c3cad4', '#8d97a5'] : ink;
  for (let row = 2; row >= 0; row -= 1) {
    const step = 10.5 - row * 1.6; const R = 4.7 - row * 1.1;
    const y = (x) => { const u = x / W; return H * (0.80 - 0.13 * row) - H * L * (0.26 - 0.03 * row) + H * (0.03 + 0.24 * L) * (0.4 + 0.6 * Math.min(1, u * 2)) * Math.sin(u * (9 + row * 3) + s * (2.4 + row * 0.6) * (row % 2 ? -1 : 1) + row * 2); };
    c.globalAlpha = 0.5; c.strokeStyle = b; c.lineWidth = 1; c.beginPath(); for (let x = 0; x <= W; x += 8) c[x ? 'lineTo' : 'moveTo'](x, y(x)); c.stroke();
    for (let i = 0; i < W / step; i += 1) {
      const x = i * step + (row % 2 ? step / 2 : 0); const q = y(x); const big = i % 7 === 3 && !row; const r = R * (big ? 1.7 : 1) * (1 + 0.18 * L * Math.sin(s * 8 + i));
      const g = c.createRadialGradient(x - r * 0.35, q - r * 0.4, r * 0.1, x, q, r); g.addColorStop(0, '#ffffff'); g.addColorStop(0.45, big ? '#ffd9cf' : '#f3ecf2'); g.addColorStop(0.8, i % 2 ? a : b); g.addColorStop(1, '#4d5672'); c.globalAlpha = [1, 0.7, 0.45][row] * (0.55 + 0.45 * Math.min(1, L * 2 + 0.25)); c.fillStyle = g; c.beginPath(); c.arc(x, q, r, 0, TAU); c.fill();
    }
  }
  c.globalAlpha = 1; dust(o, '#c9fff6', 'rong_b', 8);
}
/** Sóng của mười gói đời hai: hai lớp sóng theo màu gói, đồ của gói bắn lên khi nói to, nhân vật cưỡi trên ngọn sóng. `shape`: dáng ngọn sóng. */
const motif = (id, shape) => (o) => {
  const { c, W, H, L, s, dull, ink } = o; const [a, b] = dull ? ['#aab3bf', '#6d7683'] : ink;
  const top = (x, row) => { const u = x / W; const k = beat(Math.round(x / 34) + row * 5, u, s); const base = H * (0.92 - row * 0.07); const smooth = 0.5 + 0.5 * Math.sin(u * (11 + row * 3) + s * (2.6 + row) * (row ? -1 : 1)); return base - H * (0.06 + 0.66 * L * (shape === 'soft' ? smooth : 0.35 * smooth + 0.65 * k)) * (0.35 + 0.65 * Math.min(1, u * 1.8)); };
  for (let row = 1; row >= 0; row -= 1) {
    const g = c.createLinearGradient(0, H * 0.2, 0, H); g.addColorStop(0, row ? b : a); g.addColorStop(1, `${b}${row ? '55' : 'cc'}`); c.fillStyle = g; c.globalAlpha = (row ? 0.55 : 0.85) * (0.45 + 0.55 * Math.min(1, L * 2 + 0.2));
    if (shape === 'bar') { const gap = 10; for (let x = 0; x < W; x += gap) { const y = H - H * (0.05 + 0.8 * L * beat(x / gap + row * 9, x / W, s * 1.4)); c.beginPath(); c.roundRect(x + row * 3, y, gap - 4, H - y + 4, 2); c.fill(); } continue; }
    if (shape === 'flame') { const gap = 22; for (let x = -gap; x < W + gap; x += gap) { const h = H * (0.1 + 0.85 * L * beat(x / gap + row * 7, Math.max(0, x / W), s * 1.2)); const w = gap * 0.75; const lean = Math.sin(s * 3 + x) * 5; c.beginPath(); c.moveTo(x - w, H + 2); c.bezierCurveTo(x - w * 0.8, H - h * 0.5, x + lean - 3, H - h * 0.6, x + lean, H - h); c.bezierCurveTo(x + lean + w * 0.5, H - h * 0.6, x + w, H - h * 0.4, x + w, H + 2); c.fill(); } continue; }
    if (shape === 'puff') { const gap = 26 + row * 8; for (let x = -gap; x < W + gap; x += gap) { const y = top(Math.max(0, x), row) + gap * 0.4; c.beginPath(); c.arc(x, y, gap * 0.68, 0, TAU); c.rect(x - gap / 2 - 1, y, gap + 2, H); c.fill(); } continue; }
    c.beginPath(); c.moveTo(0, H); for (let x = 0; x <= W + 6; x += 6) c.lineTo(x, top(x, row)); c.lineTo(W, H); c.closePath(); c.fill();
  }
  c.globalAlpha = 1; dust(o, a, `${id}_a`, 19); if (dull) return;
  const img = packArt(`${id}_c`); const d = H * 0.92; const x = W * 0.86; if (!img?.naturalWidth || W < 150) return;
  c.globalAlpha = Math.min(1, 0.35 + L * 2.2); c.save(); c.translate(x, H * (0.86 - 0.34 * L)); c.rotate(Math.sin(s * 5) * 0.16 * L); c.drawImage(img, -d / 2, -d / 2, d, d); c.restore(); c.globalAlpha = 1;
};
const SHAPE = { holy: 'flame', meovutru: 'soft', bingo: 'beat', lan: 'bar', cavoi: 'puff', neon: 'bar', nam: 'soft', keo: 'puff', cuphep: 'soft', soi: 'flame', sonmai: 'soft', huyetnguyet: 'flame', thuymac: 'beat', luongtu: 'bar', phale: 'soft', thanhhoa: 'puff', dongho: 'bar', trungco: 'beat', vuctham: 'puff', duongpho: 'bar' };
export const PACK_WAVES = { garland, claw, petals, moon, pearl, ...Object.fromEntries(Object.entries(SHAPE).map(([id, shape]) => [id, motif(id, shape)])) };
