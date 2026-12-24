/**
 * Sóng nói: ai mở mic thì khung người đó có mặt biển xanh gợn nhẹ, nói to tới đâu sóng dâng, bọt vỡ và hạt sáng bắn tới đó.
 *  - Phòng chờ: sóng chạy suốt cả hàng ghế, nằm dưới chữ và trên nền thẻ, không đụng khung tên mua ở cửa hàng.
 *  - Trong trận: sóng ôm quanh khung ảnh thuyền trưởng.
 * Vàng: chưa nghe được người này. Xám: mình đã tắt tiếng họ.
 * Vân nước và bọt là hình liền mạch (tools/fx/voice_sea.py). Mỗi khung giữ một <canvas class="vw">; phòng chờ vẽ lại thì gắn cái mới,
 * nhịp sóng và hạt nằm ngoài canvas nên không giật.
 */
import { sure } from '../components/image-guard.js?v=20270127a';
import { isCalm, isEco } from '../motion/level.js?v=20270127a';

const TONE = { talk: null, wait: '#e2a93c', mute: '#8d97a5' }; // null: giữ màu gốc của nước
const GLOW = { talk: '92,255,186', wait: '255,212,120', mute: '190,198,210' };
const EDGE = 22; // phần sóng tràn ra ngoài khung ảnh trong trận
const TILE = '/assets/platform/voice/';
const TAU = Math.PI * 2;
const rnd = (a, b) => a + Math.random() * (b - a);

let art = null; // { talk: { sea, foam }, ... } đã nhuộm theo từng tình trạng
let spark = null;
function load(ver) {
  if (art) return;
  art = {};
  const files = ['sea_tile', 'foam_tile'].map((n) => sure(`${TILE}${n}.webp?v=${ver}`));
  const ready = () => {
    if (!files.every((f) => f.complete && f.naturalWidth)) return;
    for (const [tone, colour] of Object.entries(TONE)) {
      art[tone] = files.map((img) => {
        const c = document.createElement('canvas');
        c.width = img.naturalWidth; c.height = img.naturalHeight;
        const g = c.getContext('2d');
        g.drawImage(img, 0, 0);
        if (colour) { g.globalCompositeOperation = 'color'; g.fillStyle = colour; g.fillRect(0, 0, c.width, c.height); g.globalCompositeOperation = 'destination-in'; g.drawImage(img, 0, 0); }
        return c;
      });
    }
  };
  files.forEach((f) => f.addEventListener('load', ready));
  ready();
  spark = Object.fromEntries(Object.entries(GLOW).map(([tone, rgb]) => { // hạt sáng: lõi trắng, quầng theo màu nước
    const c = document.createElement('canvas');
    c.width = c.height = 32;
    const g = c.getContext('2d');
    const r = g.createRadialGradient(16, 16, 0, 16, 16, 16);
    r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.18, `rgba(${rgb},0.95)`); r.addColorStop(0.5, `rgba(${rgb},0.28)`); r.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = r; g.fillRect(0, 0, 32, 32);
    return [tone, c];
  }));
}

export function createVoiceWave({ level }) {
  const live = new Map(); // mã người -> { el, canvas, tone, now, bits }
  let frameId = 0;
  let drawnAt = 0;
  let last = 0;

  /** `people`: [{ id, tone }] đang mở mic. Gọi sau mỗi lần vẽ lại màn hoặc danh sách đổi. */
  function sync(people) {
    if (people.length) load(new URL(import.meta.url).searchParams.get('v') || '1');
    const want = new Map(people.map((p) => [p.id, p.tone]));
    for (const el of document.querySelectorAll('[data-voice-id]')) {
      const id = el.dataset.voiceId;
      const tone = want.get(id);
      const old = el.querySelector(':scope > canvas.vw');
      if (!tone) { old?.remove(); continue; }
      let canvas = old;
      if (!canvas) {
        canvas = document.createElement('canvas');
        canvas.className = 'vw';
        canvas.setAttribute('aria-hidden', 'true');
        el.prepend(canvas);
      }
      const was = live.get(id);
      live.set(id, { el, canvas, tone, now: was?.now || 0, bits: was?.bits || [], ring: el.classList.contains('cap-seat') });
    }
    for (const id of [...live.keys()]) if (!want.has(id) || !live.get(id).canvas.isConnected) live.delete(id);
    if (live.size && !frameId) frameId = requestAnimationFrame(tick);
  }

  /** Âm lượng thật (0 tới 1, thang loga như tai nghe) thành độ cao sóng. */
  const heightOf = (v) => (v > 0 ? Math.max(0.12, Math.min(1, (Math.log10(v) + 2.55) / 1.75)) : 0);

  function tick(t) {
    frameId = 0;
    let busy = false;
    for (const [id, w] of live) {
      if (!w.canvas.isConnected) { live.delete(id); continue; }
      const goal = w.tone === 'talk' ? heightOf(level(id)) : 0;
      w.now += (goal - w.now) * (goal > w.now ? 0.30 : 0.07); // dâng nhanh, rút chậm
      if (w.now > 0.015 || w.bits.length) busy = true;
    }
    if (!live.size) return;
    frameId = requestAnimationFrame(tick);
    if (!busy && t - drawnAt < 40) return; // không ai nói thì chỉ gợn nhẹ, 25 hình một giây là đủ
    const dt = Math.min(0.05, (t - (last || t)) / 1000);
    drawnAt = t;
    last = t;
    const s = isCalm() ? 0 : t / 1000;
    for (const w of live.values()) (w.ring ? drawRing : drawSea)(w, s, dt);
  }

  function fit(canvas, w, h) {
    const k = Math.min(isEco() ? 1.5 : 2, window.devicePixelRatio || 1);
    if (canvas.width !== Math.round(w * k) || canvas.height !== Math.round(h * k)) { canvas.width = Math.round(w * k); canvas.height = Math.round(h * k); }
    const c = canvas.getContext('2d');
    c.setTransform(k, 0, 0, k, 0, 0);
    c.clearRect(0, 0, w, h);
    return c;
  }
  /** Trải vân nước kín một vùng, trôi theo `dx`. */
  function spread(c, tile, x0, y0, w, h, dx, high) {
    const tw = tile.width * (high / tile.height);
    for (let x = x0 - (((dx % tw) + tw) % tw); x < x0 + w; x += tw) for (let y = y0; y < y0 + h; y += high) c.drawImage(tile, x, y, tw + 0.6, high);
  }

  /** Hạt: giọt văng khỏi ngọn sóng, hạt sáng bay lên, bong bóng nổi trong nước. */
  function stepBits(c, bits, tone, dt, seaAt) {
    for (let i = bits.length - 1; i >= 0; i -= 1) {
      const p = bits[i];
      p.age += dt;
      if (p.age >= p.life) { bits.splice(i, 1); continue; }
      const k = p.age / p.life;
      p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.kind === 'drop') {
        p.vy += 260 * dt;
        c.globalAlpha = Math.min(0.92, (1 - k) * 2.2);
        c.fillStyle = p.r > 1.3 ? '#bff5de' : '#ecfff6';
        const a = Math.atan2(p.vy, p.vx);
        c.beginPath(); c.ellipse(p.x, p.y, p.r * 1.5, p.r * 0.8, a, 0, TAU); c.fill();
      } else if (p.kind === 'spark') {
        p.vx += Math.sin(p.age * 5 + p.seed) * 26 * dt;
        c.globalAlpha = Math.sin(Math.min(1, k * 1.15) * Math.PI) * (0.62 + 0.38 * Math.sin(p.age * 17 + p.seed));
        c.globalCompositeOperation = 'lighter';
        const d = p.r * 7;
        c.drawImage(spark[tone], p.x - d / 2, p.y - d / 2, d, d);
        c.globalCompositeOperation = 'source-over';
      } else { // bong bóng: tới mặt nước thì vỡ
        if (seaAt && p.y < seaAt(p.x) + p.r) { bits.splice(i, 1); continue; }
        c.globalAlpha = 0.55 * Math.sin(k * Math.PI);
        c.strokeStyle = '#d8fff0'; c.lineWidth = 0.9;
        c.beginPath(); c.arc(p.x + Math.sin(p.age * 6 + p.seed) * 1.6, p.y, p.r, 0, TAU); c.stroke();
      }
    }
    c.globalAlpha = 1;
  }
  const more = (n) => { const k = n * (isEco() ? 0.55 : 1); return Math.floor(k) + (Math.random() < k % 1 ? 1 : 0); };

  /** Mặt biển chạy ngang cả hàng ghế: ba lớp nước xa gần, ngọn sóng phủ bọt. */
  function drawSea({ canvas, tone, now: L, bits }, s, dt) {
    const w = canvas.clientWidth; const h = canvas.clientHeight;
    if (!w || !h || !art?.[tone]) return;
    const c = fit(canvas, w, h);
    const [sea, foam] = art[tone];
    const rgb = GLOW[tone];
    const step = isEco() ? 8 : 5;
    const surface = (k) => {
      const base = h * (0.90 - 0.055 * k - L * (0.27 - 0.03 * k));
      const amp = h * (0.024 + L * (0.23 - 0.045 * k));
      const dir = k === 1 ? -1 : 1;
      return (x) => {
        const u = x / w;
        const calm = 0.42 + 0.58 * Math.min(1, Math.max(0, (u - 0.12) / 0.4)); // phía chữ sóng thấp hơn để đọc được tên
        const swell = 0.45 + 0.55 * Math.sin(u * 5.2 + dir * s * (0.9 + 0.25 * k) + k * 2.1) ** 2;
        const a = u * (15 + 5 * k) - dir * s * (2.6 + k * 0.6) + k;
        const wave = Math.sin(a + 0.45 * Math.sin(a)); // ngọn nhọn, bụng thoải như sóng thật
        return base + h * L * 0.14 * (1 - calm) - amp * calm * swell * (0.70 * wave + 0.30 * Math.sin(u * (33 + 9 * k) + dir * s * 4.1));
      };
    };
    let front = null;
    for (let k = 2; k >= 0; k -= 1) {
      const y = surface(k);
      if (!k) front = y;
      c.save();
      c.beginPath();
      c.moveTo(0, h);
      for (let x = 0; x <= w + step; x += step) c.lineTo(x, y(x));
      c.lineTo(w, h); c.closePath();
      c.clip();
      c.globalAlpha = [0.50 + 0.46 * L, 0.26 + 0.34 * L, 0.16 + 0.26 * L][k];
      spread(c, sea, 0, h * (0.02 + 0.05 * k) + Math.sin(s * 0.8 + k) * 3, w, h, (k === 1 ? -1 : 1) * s * (26 + 16 * (2 - k)) + k * 190, h * (1.35 - 0.2 * k));
      // càng sâu càng tối, sát mặt nước ửng sáng
      const g = c.createLinearGradient(0, h * (0.55 - 0.42 * L), 0, h);
      g.addColorStop(0, `rgba(${rgb},${0.10 + 0.26 * L})`); g.addColorStop(0.45, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(1,18,16,${0.55 - 0.15 * L})`);
      c.globalAlpha = 1; c.fillStyle = g; c.fillRect(0, 0, w, h);
      c.restore();
      if (k === 2 && L < 0.05) continue;
      // bọt ôm theo ngọn sóng, dày ở chỗ sóng dựng
      const high = (k ? 9 : 13) + 17 * L * (1 - k * 0.3);
      const run = ((s * (34 + 10 * k) * (k === 1 ? -1 : 1)) % foam.width + foam.width) % foam.width;
      for (let x = 0; x < w; x += step) {
        const top = y(x);
        const steep = Math.min(1, Math.max(0, (y(x - step * 2) - y(x + step * 2)) / (h * 0.10) * (k === 1 ? -1 : 1) * 0.5 + 0.5));
        c.globalAlpha = (0.24 + 0.72 * L) * [1, 0.5, 0.3][k] * (0.45 + 0.55 * steep);
        c.save();
        c.transform(1, (y(x + step) - top) / step, 0, 1, x, top - 2.5); // xô nghiêng theo dốc sóng để các lát liền nhau
        c.drawImage(foam, (run + x) % (foam.width - step), 0, step, foam.height, 0, 0, step, high); // khít đúng điểm ảnh, chồng lên nhau sẽ thành sọc
        c.restore();
      }
      c.globalAlpha = 1;
    }
    // ngọn trước sáng rực khi nói
    c.beginPath();
    for (let x = 0; x <= w + step; x += step) c[x ? 'lineTo' : 'moveTo'](x, front(x));
    c.strokeStyle = `rgba(236,255,246,${0.30 + 0.6 * L})`;
    c.lineWidth = 0.9 + 0.9 * L;
    if (L > 0.05) { c.shadowColor = `rgba(${rgb},0.95)`; c.shadowBlur = 14 * L; }
    c.stroke();
    c.shadowBlur = 0;
    if (isCalm()) return;
    if (tone === 'talk') {
      for (let i = more(L * 58 * dt * (w / 560)); i > 0; i -= 1) { const x = rnd(0.14, 1) * w; bits.push({ kind: 'drop', x, y: front(x) - 2, vx: rnd(-46, 46), vy: -rnd(40, 70 + 95 * L), r: rnd(0.7, 1.9), age: 0, life: rnd(0.4, 0.85) }); }
      for (let i = more((2.4 + L * 40) * dt * (w / 560)); i > 0; i -= 1) { const x = rnd(0.02, 1) * w; bits.push({ kind: 'spark', x, y: front(x) + rnd(-4, h * 0.16), vx: rnd(-10, 14), vy: -rnd(8, 20 + 34 * L), r: rnd(0.9, 2.3), seed: rnd(0, 6), age: 0, life: rnd(0.8, 1.9) }); }
      for (let i = more((1.5 + L * 16) * dt * (w / 560)); i > 0; i -= 1) { const x = rnd(0, 1) * w; bits.push({ kind: 'bubble', x, y: h + 2, vx: 0, vy: -rnd(14, 34), r: rnd(0.9, 2.8), seed: rnd(0, 6), age: 0, life: rnd(1.2, 2.4) }); }
    }
    stepBits(c, bits, tone, dt, front);
  }

  /** Sóng ôm quanh khung ảnh trong trận. Khung ảnh nằm trên nên chỉ thấy phần tràn ra ngoài. */
  function drawRing({ el, canvas, tone, now: L, bits }, s, dt) {
    const plate = el.querySelector('.cap-plate');
    if (!plate || !art?.[tone]) return;
    const pw = plate.offsetWidth; const ph = plate.offsetHeight;
    const w = pw + EDGE * 2; const h = ph + EDGE * 2;
    Object.assign(canvas.style, { left: `${plate.offsetLeft - EDGE}px`, top: `${plate.offsetTop - EDGE}px`, width: `${w}px`, height: `${h}px` });
    const c = fit(canvas, w, h);
    const [sea] = art[tone];
    const rgb = GLOW[tone];
    const R = 10;
    const n = isEco() ? 90 : 140;
    const long = 2 * (pw + ph);
    /** Điểm trên viền khung và hướng ra ngoài, đi hết một vòng, góc bo tròn. */
    const rim = (u, out) => {
      let d = (((u % 1) + 1) % 1) * long;
      let x; let y; let nx = 0; let ny = 0;
      if (d < pw) { x = d; y = 0; ny = -1; } else if ((d -= pw) < ph) { x = pw; y = d; nx = 1; } else if ((d -= ph) < pw) { x = pw - d; y = ph; ny = 1; } else { x = 0; y = ph - (d - pw); nx = -1; }
      const cx = Math.max(R, Math.min(pw - R, x)); const cy = Math.max(R, Math.min(ph - R, y));
      const len = Math.hypot(x - cx, y - cy);
      if (len) { nx = (x - cx) / len; ny = (y - cy) / len; }
      return [EDGE + cx + nx * (R + out), EDGE + cy + ny * (R + out), nx, ny];
    };
    const swell = (u, k) => {
      const a = u * TAU;
      const p = a * (8 + k * 2) + s * (2.9 + k * 0.7) * (k % 2 ? -1 : 1);
      return 2.4 + k * 1.6 + L * (3 + (0.5 + 0.5 * (0.65 * Math.sin(p + 0.45 * Math.sin(p)) + 0.35 * Math.sin(a * (5 + k) - s * 2.1 + k))) * (EDGE - 9 - k));
    };
    for (let k = 2; k >= 0; k -= 1) {
      c.save();
      c.beginPath();
      for (let i = 0; i <= n; i += 1) { const [x, y] = rim(i / n, swell(i / n, k)); c[i ? 'lineTo' : 'moveTo'](x, y); }
      c.closePath();
      if (!k) {
        c.strokeStyle = `rgba(232,255,244,${0.40 + 0.55 * L})`;
        c.lineWidth = 2 + 1.6 * L;
        if (L > 0.05) { c.shadowColor = `rgba(${rgb},0.95)`; c.shadowBlur = 13 * L; }
        c.stroke();
        c.shadowBlur = 0;
      }
      c.clip();
      c.globalAlpha = [0.62 + 0.36 * L, 0.34 + 0.3 * L, 0.22 + 0.24 * L][k];
      spread(c, sea, 0, 0, w, h, (k === 1 ? -1 : 1) * s * 22 + k * 130, h * 0.92);
      c.restore();
    }
    // bọt lấm tấm dọc mép sóng
    c.fillStyle = '#effff8';
    for (let i = 0; i < n; i += 1) {
      const u = i / n; const q = Math.sin(i * 78.2) * 4375.5; const r = q - Math.floor(q);
      const [x, y] = rim(u + s * 0.004, swell(u + s * 0.004, 0) - 1.4 - r * 3.4);
      c.globalAlpha = (0.20 + 0.70 * L) * (0.35 + 0.65 * r);
      c.beginPath(); c.arc(x, y, 0.5 + r * (0.8 + 1.1 * L), 0, TAU); c.fill();
    }
    c.globalAlpha = 1;
    if (isCalm()) return;
    if (tone === 'talk') {
      for (let i = more(L * 34 * dt); i > 0; i -= 1) { const u = Math.random(); const [x, y, nx, ny] = rim(u, swell(u, 0)); const v = rnd(18, 34 + 34 * L); bits.push({ kind: 'drop', x, y, vx: nx * v + rnd(-14, 14), vy: ny * v - rnd(10, 40), r: rnd(0.7, 1.5), age: 0, life: rnd(0.3, 0.55) }); }
      for (let i = more((1.6 + L * 30) * dt); i > 0; i -= 1) { const u = Math.random(); const [x, y, nx, ny] = rim(u, swell(u, 0) - 3); bits.push({ kind: 'spark', x, y, vx: nx * rnd(3, 16), vy: ny * rnd(3, 16) - 6, r: rnd(0.8, 1.7), seed: rnd(0, 6), age: 0, life: rnd(0.6, 1.3) }); }
    }
    stepBits(c, bits, tone, dt, null);
  }

  return { sync };
}
