/**
 * Loạn Biển — Các màn diễn lớn: móc câu cướp bài, lồng sắt nhốt tù, Kraken quất xúc tu, luồng khí katana.
 * Chỉ vẽ, không biết luật. Hình vẽ bằng `python tools/fx/sheets.py`. Kịch bản gọi từ combatFx.js.
 */
import { add, blend, burst, easeOut, flash, frame, freeze, imageOf, isEco, play, ring, sparks, splinters, streaks } from './fx-stage.js?v=20270131w';
import { FREEZE_MS, SHEETS } from './fx-config.js?v=20270131w';

const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (t) => Math.max(0, Math.min(1, t));
const smooth = (t) => { const k = clamp(t); return k * k * (3 - 2 * k); };
const back = (t) => { const k = clamp(t) - 1; return 1 + 2.1 * k ** 3 + 1.1 * k ** 2; };
const TAU = Math.PI * 2;

/* ---------- Móc câu ---------- */
/** Xích sắt chạy theo đường cong bậc hai: mắt ngửa, mắt nghiêng xen kẽ. */
function chain(c, a, m, b) {
  const len = Math.hypot(b.x - a.x, b.y - a.y);
  const n = Math.min(90, Math.max(2, Math.round(len / 9)));
  const at = (s) => ({ x: (1 - s) ** 2 * a.x + 2 * (1 - s) * s * m.x + s * s * b.x, y: (1 - s) ** 2 * a.y + 2 * (1 - s) * s * m.y + s * s * b.y });
  for (const side of [1, 0]) for (let i = side; i < n; i += 2) {
    const p = at((i + 0.5) / n); const q = at((i + 1) / n);
    c.save();
    c.translate(p.x, p.y);
    c.rotate(Math.atan2(q.y - p.y, q.x - p.x));
    if (side) { // mắt nằm nghiêng
      c.lineCap = 'round'; c.lineWidth = 5; c.strokeStyle = '#0d0c10'; c.beginPath(); c.moveTo(-6, 0); c.lineTo(6, 0); c.stroke();
      c.lineWidth = 2.6; c.strokeStyle = '#4b4e59'; c.stroke();
    } else {
      c.beginPath(); c.ellipse(0, 0, 7.4, 4.6, 0, 0, TAU); c.lineWidth = 4.4; c.strokeStyle = '#0d0c10'; c.stroke();
      c.lineWidth = 2.3; c.strokeStyle = '#62667a'; c.stroke();
      c.beginPath(); c.ellipse(0, -0.5, 7.4, 4.6, 0, Math.PI * 1.1, Math.PI * 1.7); c.lineWidth = 1.3; c.strokeStyle = '#e8dcc2'; c.stroke();
      c.beginPath(); c.ellipse(0, 0.4, 7.4, 4.6, 0, 0.25, 1.2); c.strokeStyle = 'rgba(255,128,40,0.75)'; c.stroke();
    }
    c.restore();
  }
}

/** Ném móc từ `a` tới `b`, móc trúng rồi kéo về. `onMove(x, y)` báo chỗ của lá bài đang mắc trên móc. */
export function hookPull(a, b, { ms, delay = 0, size = 74, onCatch, onMove, onDone }) {
  const angle = Math.atan2(b.y - a.y, b.x - a.x);
  const lift = Math.min(90, Math.hypot(b.x - a.x, b.y - a.y) * 0.18);
  const THROW = 0.34;
  const GRIP = 0.46;
  let caught = false;
  add({
    ms, delay, exact: true,
    end: onDone,
    draw(c, t) {
      let k = t < THROW ? easeOut(t / THROW) : t < GRIP ? 1 : 1 - smooth((t - GRIP) / (1 - GRIP));
      const flying = t < THROW;
      if (!flying && !caught) { caught = true; streaks({ x: b.x, y: b.y, r: size * 1.7, n: 14 }); flash({ x: b.x, y: b.y, r: size * 1.6, ms: 260 }); sparks({ x: b.x, y: b.y, n: 20, speed: 460 }); ring({ x: b.x, y: b.y, r: size * 1.1, ms: 380, width: 6 }); freeze(FREEZE_MS); onCatch?.(); }
      const tug = t >= THROW && t < GRIP ? Math.sin((t - THROW) * 90) * 4 : 0;
      const p = { x: lerp(a.x, b.x, k) + Math.cos(angle) * tug, y: lerp(a.y, b.y, k) - (flying ? lift * 4 * k * (1 - k) : 0) + Math.sin(angle) * tug };
      // Dây thừng: trùng khi ném, căng khi kéo
      const sag = flying ? 26 * (1 - k * 0.6) : 5 * k;
      const m = { x: (a.x + p.x) / 2, y: (a.y + p.y) / 2 + sag };
      const tail = { x: p.x - Math.cos(angle) * size * 0.4, y: p.y - Math.sin(angle) * size * 0.4 };
      chain(c, a, m, tail);
      if (flying) { // vệt lửa ma sát sau móc
        const o = { x: lerp(a.x, b.x, Math.max(0, k - 0.3)), y: lerp(a.y, b.y, Math.max(0, k - 0.3)) - lift * 4 * Math.max(0, k - 0.3) * (1.3 - k) };
        const g = c.createLinearGradient(o.x, o.y, p.x, p.y);
        g.addColorStop(0, 'rgba(255,120,30,0)'); g.addColorStop(1, 'rgba(255,206,120,0.75)');
        c.save(); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round'; c.strokeStyle = g;
        for (const w of [size * 0.34, size * 0.1]) { c.lineWidth = w; c.beginPath(); c.moveTo(o.x, o.y); c.lineTo(p.x, p.y); c.stroke(); }
        c.restore();
      }
      c.translate(p.x, p.y);
      c.rotate(angle + (flying ? (1 - k) * 5 : 0));
      c.shadowColor = 'rgba(0,0,0,0.5)'; c.shadowBlur = 8; c.shadowOffsetY = 6;
      frame(c, 'hook', 0, size, size);
      if (!flying) onMove?.(p.x, p.y, k);
      k = 0;
    },
  });
}

/* ---------- Rìu phá hoại ---------- */
/**
 * Lá Phá Hoại: thùng hàng của đối thủ nện xuống trước ghế, rìu xoay từ `a` bay tới, vung lên rồi giáng thẳng vào thùng.
 * Thùng nứt làm hai, nửa nào đổ về phía nửa ấy, ván và dây thừng văng ra. `onHit`: lúc lưỡi rìu cắm vào, để lá bài chẻ đôi.
 */
export function axeChop(a, b, { ms, delay = 0, size = 96, onLand, onHit }) {
  const from = b.x >= a.x ? 1 : -1; // rìu bổ từ phía người ra đòn
  const BOX = 0.12; const FLY = 0.36; const RAISE = 0.44; const STRIKE = 0.5; const REST = 0.66;
  const box = size * 1.12; const boxH = (box * 320) / 352; const crate = { x: b.x, y: b.y + size * 0.12 };
  const top = { x: crate.x - from * size * 0.42, y: crate.y - boxH * 0.92 };
  const seeds = Array.from({ length: 9 }, () => ({ vx: (Math.random() - 0.5) * 420, vy: -160 - Math.random() * 260, r: Math.random() * TAU, w: (Math.random() - 0.5) * 16, s: 0.55 + Math.random() * 0.6, rope: Math.random() < 0.34 }));
  let landed = false; let hit = false;
  /** Một nửa thùng, mép vỡ hình răng cưa. `side` -1 nửa trái, 1 nửa phải. */
  const half = (c, side, t) => {
    const k = smooth((t - STRIKE) / 0.34); const img = imageOf('crate'); if (!img) return;
    c.save(); c.translate(crate.x + side * k * size * 0.40, crate.y + k * k * size * 0.16); c.rotate(side * k * 0.62); c.globalAlpha = 1 - smooth((t - 0.78) / 0.2);
    c.beginPath(); const jag = [0, 0.05, -0.04, 0.06, -0.03, 0.04, 0]; jag.forEach((j, i) => c.lineTo(j * box, -boxH * 0.56 + (i / 6) * boxH * 1.12)); c.lineTo(side * box * 0.62, boxH * 0.56); c.lineTo(side * box * 0.62, -boxH * 0.56); c.closePath(); c.clip();
    c.drawImage(img, -box / 2, -boxH / 2, box, boxH);
    if (k > 0.02) { c.strokeStyle = 'rgba(255,226,170,0.9)'; c.lineWidth = 3; c.beginPath(); jag.forEach((j, i) => c.lineTo(j * box, -boxH * 0.5 + (i / 6) * boxH)); c.stroke(); } // thớ gỗ mới lộ ra
    c.restore();
  };
  add({
    ms, delay, exact: true,
    draw(c, t) {
      if (t < STRIKE) { // thùng rơi xuống, nảy nhẹ
        const k = clamp(t / BOX); const fall = 1 - k * k; const squash = t > BOX && t < BOX + 0.06 ? 0.9 : 1;
        c.save(); c.globalAlpha = Math.min(1, k * 2.4); c.translate(crate.x, crate.y - fall * size * 1.1 + ((1 - squash) * boxH) / 2); c.scale(2 - squash, squash); c.shadowColor = 'rgba(0,0,0,0.55)'; c.shadowBlur = 10; c.shadowOffsetY = 7; frame(c, 'crate', 0, box, boxH); c.restore();
        if (k >= 1 && !landed) { landed = true; play('smoke', { x: crate.x, y: crate.y + boxH * 0.42, size: size * 1.1, ms: 520, alpha: 0.5 }); onLand?.(); }
      } else {
        if (!hit) {
          hit = true; const p = { x: crate.x, y: crate.y - boxH * 0.14 }; flash({ ...p, r: size * 1.5, ms: 240 }); streaks({ ...p, r: size * 1.8, n: 16 }); sparks({ ...p, n: 18, speed: 460 }); ring({ ...p, r: size * 1.15, ms: 360, width: 6 });
          splinters({ ...p, n: isEco() ? 5 : 12, speed: 360, size: size * 0.36 }); play('smoke', { ...p, size: size * 1.7, ms: 780, alpha: 0.6, grow: 0.5 }); freeze(FREEZE_MS); onHit?.();
        }
        half(c, -1, t); half(c, 1, t);
        const s = ((t - STRIKE) * ms) / 1000; // mảnh ván và khúc dây văng theo đường cong
        for (const q of seeds) {
          c.save(); c.globalAlpha = 1 - smooth((t - 0.8) / 0.2); c.translate(crate.x + q.vx * s, crate.y - boxH * 0.1 + q.vy * s + 620 * s * s); c.rotate(q.r + q.w * s);
          if (q.rope) { c.lineCap = 'round'; for (const [w, col] of [[7, '#2a1a0c'], [4.4, '#c9a063']]) { c.strokeStyle = col; c.lineWidth = w * q.s; c.beginPath(); c.moveTo(-size * 0.14, 0); c.quadraticCurveTo(0, -size * 0.12, size * 0.15, size * 0.02); c.stroke(); } } else frame(c, 'plank', 0, size * 0.30 * q.s, size * 0.20 * q.s);
          c.restore();
        }
      }
      // Rìu: xoay tít khi bay, vung lên lấy đà, giáng xuống, cắm lại một nhịp rồi rơi
      if (t < BOX * 0.6) return;
      let x; let y; let turn; let alpha = 1; const S2 = size * 1.2;
      if (t < FLY) { const k = easeOut((t - BOX * 0.6) / (FLY - BOX * 0.6)); x = lerp(a.x, top.x, k); y = lerp(a.y, top.y, k) - Math.sin(k * Math.PI) * size * 0.7; turn = from * (-0.5 + (1 - k) * -11); alpha = Math.min(1, k * 5); } else if (t < RAISE) { const k = smooth((t - FLY) / (RAISE - FLY)); x = top.x - from * k * size * 0.16; y = top.y - k * size * 0.22; turn = from * (-0.5 - k * 0.75); } else if (t < STRIKE) { const k = ((t - RAISE) / (STRIKE - RAISE)) ** 2; x = lerp(top.x - from * size * 0.16, crate.x - from * size * 0.34, k); y = lerp(top.y - size * 0.22, crate.y - boxH * 0.36, k); turn = from * lerp(-1.25, 0.62, k); } else { const k = clamp((t - STRIKE) / (REST - STRIKE)); const fall = smooth((t - REST) / 0.26); x = crate.x - from * size * (0.34 + fall * 0.35); y = crate.y - boxH * 0.36 + fall * size * 0.8; turn = from * (0.62 + Math.sin(k * 26) * 0.07 * (1 - k) - fall * 0.9); alpha = 1 - fall; }
      if (t < FLY || (t > RAISE && t < STRIKE)) { // vệt lưỡi rìu
        c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = alpha * 0.55; c.translate(x, y); c.rotate(turn); c.scale(-from, 1); const g = c.createRadialGradient(0, 0, S2 * 0.2, 0, 0, S2 * 0.62); g.addColorStop(0, 'rgba(190,225,255,0)'); g.addColorStop(0.8, 'rgba(200,230,255,0.55)'); g.addColorStop(1, 'rgba(200,230,255,0)'); c.strokeStyle = g; c.lineWidth = S2 * 0.3; c.beginPath(); c.arc(0, 0, S2 * 0.44, 1.2, 3.3); c.stroke(); c.restore();
      }
      if (alpha <= 0) return;
      c.save(); c.globalAlpha = alpha; c.translate(x, y); c.rotate(turn); c.scale(-from, 1); c.shadowColor = 'rgba(0,0,0,0.5)'; c.shadowBlur = 8; c.shadowOffsetY = 6; frame(c, 'axe', 0, S2, S2); c.restore();
    },
  });
  return ms * STRIKE;
}

/* ---------- Lồng sắt ---------- */
/** `mode` drop: sập xuống nhốt lại · stay: giãy trong lồng, không ra được · free: bật khóa, lồng bay lên. */
/** `landed`: lồng đã nằm sẵn quanh tàu (stake ở fx-sea.js), chỉ diễn phần mở ra hoặc giữ lại. */
export function cage(box, { mode, ms, delay = 0, landed = false }) {
  const x = box.left + box.width / 2;
  const size = Math.max(box.width * 1.5, 96);
  const y = box.top + box.height * 0.5;
  let hit = landed;
  add({
    ms, delay, exact: true,
    draw(c, t) {
      let dy = 0; let rot = 0; let alpha = 1; let dx = 0;
      const LAND = landed ? 0 : mode === 'drop' ? 0.24 : 0.16;
      if (t < LAND) { dy = -(1 - (t / LAND) ** 2) * (box.height * 1.6 + 60); alpha = clamp(t / LAND * 3); }
      else if (!hit) {
        hit = true;
        ring({ x, y: y + size * 0.4, r: size * 0.7, squash: 0.3, ms: 420, color: '210,200,180', width: 6 });
        const floor = y + size * 0.42;
        for (const s of [-1, 1]) {
          sparks({ x: x + s * size * 0.3, y: floor, n: 13, speed: 430, dir: s < 0 ? -2.5 : -0.64, spread: 1.2 });
          play('smoke', { x: x + s * size * 0.42, y: floor - 8, size: size * 0.95, ms: 1150, rise: 20, alpha: 0.95, grow: 0.7, flip: s < 0 });
        }
        play('smoke', { x, y: floor, size: size * 1.1, ms: 1000, rise: 10, alpha: 0.8, grow: 0.6 });
        flash({ x, y: floor, r: size * 1.1, ms: 260 });
        if (mode === 'drop') { streaks({ x, y: floor, r: size * 1.1, n: 12 }); freeze(FREEZE_MS); }
      }
      const after = clamp((t - LAND) / 0.12);
      if (t >= LAND && !landed) dy = -Math.sin(after * Math.PI) * 12;
      if (mode === 'stay' && t > 0.32 && t < 0.72) { const k = (t - 0.32) / 0.4; dx = Math.sin(k * 44) * 6 * (1 - k); rot = Math.sin(k * 38) * 0.05 * (1 - k); }
      if (mode === 'free' && t > (landed ? 0.12 : 0.44)) { const k = smooth(landed ? (t - 0.12) / 0.72 : (t - 0.44) / 0.5); dy = -k * (box.height * 1.7 + 80); rot = k * 0.7; dx = k * size * 0.4; alpha = 1 - k; }
      if (mode !== 'free' && t > 0.84) alpha = 1 - (t - 0.84) / 0.16;
      if (mode === 'drop' && t < LAND) for (let i = 1; i <= 3; i += 1) { // bóng mờ kéo dọc khi rơi
        c.save(); c.globalAlpha = 0.16 * (4 - i) * clamp(alpha); c.translate(x, y + dy - i * 26); frame(c, 'cage', 0, size, size * 1.12); c.restore();
      }
      c.globalAlpha = clamp(alpha);
      c.translate(x + dx, y + dy);
      c.rotate(rot);
      c.shadowColor = 'rgba(0,0,0,0.6)'; c.shadowBlur = 14; c.shadowOffsetY = 8;
      frame(c, 'cage', 0, size, size);
    },
  });
}

/* ---------- Kraken ---------- */
/** Vẽ tấm hình vòi theo một dãy điểm { x, y } bằng cách cắt lát; khúc cong gắt thì lát dài thêm để không hở. */
function strip(c, pts, thick, flip) {
  const img = imageOf('tentacle');
  if (!img) return;
  const n = pts.length - 1;
  const w = img.naturalWidth;
  const h = img.naturalHeight;
  let last = null;
  for (let i = 0; i < n; i += 1) {
    const p = pts[i]; const q = pts[i + 1];
    const a = Math.atan2(q.y - p.y, q.x - p.x);
    const turn = last === null ? 0 : Math.abs(Math.atan2(Math.sin(a - last), Math.cos(a - last)));
    last = a;
    const seg = Math.hypot(q.x - p.x, q.y - p.y);
    const over = 0.7 + thick * (1 - i / n) * 0.5 * Math.min(1, turn);
    const cut = (w * 0.985) / n; // bề rộng một lát trên hình
    const more = Math.min(over * (cut / Math.max(1, seg)), i * cut, w - (i + 1) * cut); // lấy thêm đúng phần hình chồng ra, nếu không sẽ thành vân ngang
    c.save();
    c.translate(p.x, p.y);
    c.rotate(a);
    if (flip) c.scale(1, -1);
    const out = more * (seg / cut);
    c.drawImage(img, i * cut - more, 0, cut + more * 2, h, -out, -thick / 2, seg + out * 2, thick);
    c.restore();
  }
}

/** Vòi quất: uốn theo đường cong bậc hai b0 → b1 → b2. */
function drawTentacle(c, b0, b1, b2, thick, wave = 0, phase = 0) {
  const n = isEco() ? 30 : 64;
  const pts = Array.from({ length: n + 1 }, (_, i) => {
    const s = i / n; const q = 1 - s;
    const a = Math.atan2(2 * q * (b1.y - b0.y) + 2 * s * (b2.y - b1.y), 2 * q * (b1.x - b0.x) + 2 * s * (b2.x - b1.x));
    const off = Math.sin(s * 7 + phase) * wave * s;
    return { x: q * q * b0.x + 2 * q * s * b1.x + s * s * b2.x - Math.sin(a) * off, y: q * q * b0.y + 2 * q * s * b1.y + s * s * b2.y + Math.cos(a) * off };
  });
  strip(c, pts, thick * 1.3, b2.x < b0.x); // giác bám luôn ở phía dưới
}

/** Vòi nhô lên khỏi nước rồi cuộn ngọn. `lean`: ngả ngay từ gốc, `curl`: tổng góc cuộn (âm là cuộn sang trái), giác bám nằm phía trong vòng cuộn. */
function drawCurl(c, x, y, { len, thick, lean, curl, phase, stir }) {
  const n = isEco() ? 26 : 42;
  const way = Math.sign(curl);
  let a = -Math.PI / 2 + lean;
  const pts = [{ x, y }];
  for (let i = 0; i < n; i += 1) {
    const t = i / n;
    a += (-way * 1.5 * Math.sin(Math.min(1, t * 2.1) * Math.PI) + curl * 3.4 * t ** 2.4 + stir * Math.cos(phase - t * 5) * (0.35 + t)) / n;
    const step = (len / n) * (1.18 - 0.62 * t);
    const p = pts[i];
    pts.push({ x: p.x + Math.cos(a) * step, y: p.y + Math.sin(a) * step });
  }
  strip(c, pts, thick, way < 0);
}

/** Tâm hai mắt trên tấm hình, tính theo bề rộng và bề cao từ giữa ảnh (sheets.py in ra số này khi vẽ lại). */
const EYES = [[-0.106, 0.017], [0.115, 0.012]];
/** Sáu vòi quanh đầu: chỗ đứng (theo cỡ con quái), dài, dày, ngả, cuộn, trước hay sau đầu, trồi lên trễ bao nhiêu ms. */
const ARMS = [
  { at: -0.43, deep: -0.04, len: 1.16, thick: 0.29, lean: -0.16, curl: 6.2, back: true, late: 160 },
  { at: 0.45, deep: -0.04, len: 1.26, thick: 0.30, lean: 0.12, curl: -6.4, back: true, late: 320 },
  { at: -0.68, deep: 0.03, len: 0.72, thick: 0.22, lean: -0.16, curl: -5.8, back: true, late: 520 },
  { at: 0.70, deep: 0.03, len: 0.66, thick: 0.21, lean: 0.18, curl: 5.8, back: true, late: 440 },
  { at: -0.52, deep: 0.12, len: 0.46, thick: 0.17, lean: 0.10, curl: -5.2, back: false, late: 700 },
  { at: 0.54, deep: 0.13, len: 0.42, thick: 0.16, lean: -0.12, curl: 5.0, back: false, late: 780 },
];
let beast = null; // con Kraken đang ở giữa bàn: { x, y, size, born, leaveAt, hurtAt }
export const krakenUp = () => Boolean(beast && !beast.leaveAt);
/** Con quái trồi lên thật lớn rồi thu lại vừa khoảng trống giữa bàn (`rest`), để thấy được máu và trang bị của mọi người. */
const SHOW_MS = 1900; // giữ cỡ lớn bấy lâu
const calmDown = (me, now = performance.now()) => 1 - (1 - me.rest) * smooth((now - me.born - SHOW_MS) / 650);
const lift = (me, k) => me.size * 0.28 * (1 - k); // thu nhỏ thì nâng mặt nước lên để vẫn ở giữa bàn, không tụt xuống ghế của mình
export const krakenAt = () => { if (!beast) return null; const k = calmDown(beast); return { x: beast.x, y: beast.y + beast.size * 0.4 * (1 - k) - lift(beast, k), size: beast.size * k }; };
addEventListener('resize', () => krakenClear()); // xoay máy: chỗ cũ không còn là giữa bàn, lần cập nhật sau sẽ gọi lại đúng chỗ

/** Bọt sóng ôm quanh một thứ đang nhô khỏi mặt nước: hạt bọt to nhỏ trôi quanh, phía trước dày hơn phía sau. */
export function foam(c, x, y, r, s, alpha) {
  const n = Math.round((isEco() ? 14 : 26) * Math.min(3.4, 0.6 + r / 46));
  c.save();
  c.translate(x, y);
  for (let k = 0; k < n; k += 1) {
    const seed = Math.sin(k * 91.7) * 43758.5; const u = seed - Math.floor(seed);
    const a = (k / n) * TAU + s * (0.10 + 0.12 * u) * (k % 3 ? 1 : -1);
    const front = 0.5 + 0.5 * Math.sin(a);
    const R = r * (0.92 + 0.22 * u + 0.05 * Math.sin(s * 2 + k));
    const b = Math.min(r, 46) * (0.05 + 0.10 * u) * (0.6 + 0.6 * front) + 1;
    c.globalAlpha = alpha * (0.22 + 0.62 * front) * (0.55 + 0.45 * Math.sin(s * 1.6 + k * 2.3) ** 2);
    c.fillStyle = k % 4 ? '#dff4f1' : '#8fcfd6';
    c.beginPath(); c.ellipse(Math.cos(a) * R, Math.sin(a) * R * 0.3, b * 1.9, b * 0.62, 0, 0, TAU); c.fill();
  }
  c.restore();
}

export function krakenRise({ x, y, size, rest = 1, delay = 0 }) {
  if (beast && !beast.leaveAt) return;
  const me = { x, y, size, rest, born: performance.now() + delay, leaveAt: 0, hurtAt: 0, mistAt: 0 };
  beast = me;
  document.documentElement.classList.add('is-kraken');
  const line = y + size * 0.4; // mặt nước
  const arms = isEco() ? ARMS.slice(0, 4) : ARMS;
  flash({ x, y: line, r: size * 1.4, ms: 700, delay, color: '120,200,205', alpha: 0.45 });
  for (const s of [-1, 0, 1]) play('mist', { x: x + s * size * 0.45, y: line - size * 0.1, size: size * 1.15, ms: 1900, delay: delay + 120 + Math.abs(s) * 160, rise: size * 0.25, grow: 0.5 });
  play('splash', { x, y: line - size * 0.42, size: size * 1.7, ms: 1000, delay: delay + 60 });
  for (const a of arms) play('splash', { x: x + a.at * size, y: line + a.deep * size - size * 0.2, size: size * (0.45 + a.thick), ms: 900, delay: delay + a.late });
  for (let i = 0; i < 3; i += 1) ring({ x, y: line, r: size * (0.8 + i * 0.25), squash: 0.3, ms: 900, delay: delay + i * 260, color: '170,222,224', width: 6 });
  add({
    ms: 90000, delay, exact: true,
    end: () => gone(me),
    draw(c) {
      if (beast !== me) return false; // đã dọn: xoay máy hoặc sang ván khác
      const now = performance.now();
      const age = now - me.born;
      const up = back(age / 1300);
      const down = me.leaveAt ? smooth((now - me.leaveAt) / 1000) : 0;
      if (down >= 1) { gone(me); return false; }
      const show = up * (1 - down);
      const hurt = clamp(1 - (now - me.hurtAt) / 700);
      const s = now / 1000;
      const k = calmDown(me, now);
      if (!isEco() && k === 1 && show > 0.8 && now - me.mistAt > 520) { // sương và sóng liếm quanh chân
        me.mistAt = now;
        const w = Math.random() * 2 - 1;
        play('mist', { x: x + w * size * 0.8, y: line + size * 0.04, size: size * 0.6, ms: 1700, rise: size * 0.14, grow: 0.5, alpha: 0.55, rot: Math.random() * 6 });
        if (Math.random() < 0.5) { const a = arms[Math.floor(Math.random() * arms.length)]; play('splash', { x: x + a.at * size, y: line + a.deep * size - size * 0.08, size: size * 0.34, ms: 800, alpha: 0.8 }); }
      }
      c.save();
      c.translate(x, line - lift(me, k)); c.scale(k, k); c.translate(-x, -line);
      // vũng nước tối quanh thân
      c.save();
      c.translate(x, line + size * 0.03); c.scale(1, 0.3);
      const g = c.createRadialGradient(0, 0, 0, 0, 0, size * 1.28);
      g.addColorStop(0, `rgba(2,14,20,${0.94 * show})`); g.addColorStop(0.55, `rgba(5,30,40,${0.82 * show})`); g.addColorStop(0.82, `rgba(12,58,70,${0.45 * show})`); g.addColorStop(1, 'rgba(16,70,82,0)');
      c.fillStyle = g; c.beginPath(); c.arc(0, 0, size * 1.28, 0, TAU); c.fill();
      c.restore();
      /** Chỉ vẽ phần trên mặt nước, mép cắt gợn theo sóng. */
      const above = (at, paint) => {
        c.save();
        c.beginPath(); c.moveTo(x - size * 3, at - size * 3);
        for (let i = 0; i <= 40; i += 1) c.lineTo(x + (i / 20 - 1) * size * 1.5, at + Math.sin(i * 1.1 + s * 3) * size * 0.012);
        c.lineTo(x + size * 3, at - size * 3); c.closePath(); c.clip();
        paint();
        c.restore();
      };
      const arm = (a, i) => {
        const rise = back((age - a.late) / 1150) * (1 - smooth(down * 1.25));
        if (rise <= 0.02) return;
        const foot = { x: x + a.at * size, y: line + a.deep * size };
        above(foot.y, () => drawCurl(c, foot.x, foot.y + size * 0.16, { len: size * a.len * (0.35 + 0.65 * rise), thick: size * a.thick * (0.55 + 0.45 * rise), lean: a.lean, curl: a.curl * (1.25 - 0.25 * rise), phase: s * 1.9 + i * 1.7, stir: 0.95 + hurt * 2.2 }));
        foam(c, foot.x, foot.y, size * a.thick * 0.44, s + i, 0.85 * rise);
      };
      arms.forEach((a, i) => a.back && arm(a, i));
      // đầu
      const w = size * 1.18; const h = w * 0.875;
      above(line + size * 0.06, () => {
        c.translate(x + (hurt ? Math.sin(now / 24) * 9 * hurt : 0), line - h * 0.36 * show + h * 0.62 * (1 - show) + Math.sin(s * 1.7) * size * 0.014);
        c.rotate(Math.sin(s * 1.2) * 0.022);
        frame(c, 'kraken', 0, w, h);
        c.globalCompositeOperation = 'lighter'; // mắt rực, thở theo nhịp
        for (const [ex, ey] of EYES) {
          const R = size * (0.10 + 0.018 * Math.sin(s * 3.1) + 0.12 * clamp(1 - Math.abs(age - 1050) / 500) + 0.05 * hurt);
          const e = c.createRadialGradient(ex * w, ey * h, 0, ex * w, ey * h, R);
          e.addColorStop(0, 'rgba(255,196,84,0.55)'); e.addColorStop(0.35, 'rgba(255,120,24,0.28)'); e.addColorStop(1, 'rgba(255,80,10,0)');
          c.fillStyle = e; c.fillRect(ex * w - R, ey * h - R, R * 2, R * 2);
        }
        if (hurt) { c.globalAlpha = hurt * 0.35; frame(c, 'kraken', 0, w, h); }
      });
      // nước dâng che dần chân, để không thấy vết cắt
      c.save();
      c.translate(x, line + size * 0.05); c.scale(1, 0.34);
      const veil = c.createRadialGradient(0, 0, 0, 0, 0, size * 0.62);
      veil.addColorStop(0, `rgba(3,20,28,${0.95 * show})`); veil.addColorStop(0.6, `rgba(5,32,42,${0.8 * show})`); veil.addColorStop(1, 'rgba(8,46,58,0)');
      c.fillStyle = veil; c.beginPath(); c.arc(0, 0, size * 0.62, 0, TAU); c.fill();
      c.restore();
      foam(c, x, line + size * 0.03, size * 0.50, s, 0.95 * show);
      arms.forEach((a, i) => !a.back && arm(a, i));
      c.restore();
      return true;
    },
  });
}
function gone(who) {
  if (beast !== who) return;
  beast = null;
  document.documentElement.classList.remove('is-kraken');
}
export function krakenHurt() { if (beast) beast.hurtAt = performance.now(); }
export function krakenLeave() {
  if (!beast || beast.leaveAt) return;
  beast.leaveAt = performance.now();
  play('splash', { x: beast.x, y: beast.y, size: beast.size * 1.3, ms: 900, delay: 240 });
}
export function krakenClear() { beast = null; document.documentElement.classList.remove('is-kraken'); }

/** Xúc tu vung lên từ `from` rồi quất xuống `to`. Chạm đích ở `strike` phần thời gian. */
export function whip(from, to, { ms, delay = 0, strike = 0.5, onHit }) {
  const side = to.x < from.x ? -1 : 1;
  const reach = Math.hypot(to.x - from.x, to.y - from.y);
  const thick = Math.max(56, Math.min(104, reach * 0.24));
  const cocked = { x: from.x - side * reach * 0.12, y: Math.max(20, from.y - reach * 0.7 - 60) };
  let hit = false;
  add({
    ms, delay, exact: true,
    draw(c, t) {
      const rise = smooth(t / (strike * 0.62));
      const swing = clamp((t - strike * 0.7) / (strike * 0.3)) ** 2.2;
      const leave = smooth((t - strike - 0.16) / (1 - strike - 0.16));
      if (t >= strike && !hit) { hit = true; onHit?.(); }
      const shake = t > strike ? Math.sin((t - strike) * 70) * 7 * (1 - clamp((t - strike) / 0.2)) : 0;
      // ngọn đi theo vòng cung từ trên cao xuống đích
      const tip = { x: lerp(cocked.x, to.x, swing) + Math.sin(swing * Math.PI) * side * reach * 0.1, y: lerp(cocked.y, to.y, swing) - Math.sin(swing * Math.PI) * reach * 0.16 + shake };
      const grow = rise * (1 - leave);
      const end = { x: lerp(from.x, tip.x, grow), y: lerp(from.y, tip.y, grow) };
      const bend = { x: lerp(from.x - side * reach * 0.16, (from.x + to.x) / 2, swing), y: lerp(from.y - reach * 0.5, Math.min(from.y, to.y) - reach * 0.34, swing) };
      const mid = { x: lerp(from.x, bend.x, grow), y: lerp(from.y, bend.y, grow) };
      if (grow < 0.04) return;
      if (swing > 0.02 && t < strike + 0.12) { // luồng nước xé theo ngọn roi
        const fade = t < strike ? 1 : 1 - (t - strike) / 0.12;
        c.save(); c.globalCompositeOperation = 'lighter';
        const road = (g) => ({ x: lerp(cocked.x, to.x, g) + Math.sin(g * Math.PI) * side * reach * 0.1, y: lerp(cocked.y, to.y, g) - Math.sin(g * Math.PI) * reach * 0.16 });
        const N = 16;
        for (const [w, col, al] of [[0.62, '36,140,190', 0.3], [0.2, '170,238,255', 0.5]]) { // thuôn dần về phía đuôi
          const up = []; const low = [];
          for (let i = 0; i <= N; i += 1) {
            const p = road(swing * (0.3 + 0.7 * (i / N))); const q = road(swing * (0.3 + 0.7 * (i / N)) + 0.01);
            const an = Math.atan2(q.y - p.y, q.x - p.x) + Math.PI / 2; const half = thick * w * 0.5 * (i / N) ** 1.6;
            up.push([p.x + Math.cos(an) * half, p.y + Math.sin(an) * half]); low.unshift([p.x - Math.cos(an) * half, p.y - Math.sin(an) * half]);
          }
          const s = road(swing * 0.3); const e = road(swing);
          const g = c.createLinearGradient(s.x, s.y, e.x, e.y); g.addColorStop(0, `rgba(${col},0)`); g.addColorStop(1, `rgba(${col},${al * fade})`);
          c.beginPath(); [...up, ...low].forEach(([px, py], i) => c[i ? 'lineTo' : 'moveTo'](px, py)); c.closePath(); c.fillStyle = g; c.fill();
        }
        c.restore();
      }
      c.shadowColor = 'rgba(0,0,0,0.45)'; c.shadowBlur = isEco() ? 0 : 10; c.shadowOffsetY = 12;
      drawTentacle(c, from, mid, end, thick * (0.5 + 0.5 * grow), 9 * (1 - swing), t * 9);
    },
  });
}

/* ---------- Luồng khí katana ---------- */
/** Vung kiếm ở mạn tàu `a`, luồng khí hình trăng khuyết xé tới `b`. */
export function slashWave(a, b, { ms, delay = 0, size = 90 }) {
  const angle = Math.atan2(b.y - a.y, b.x - a.x);
  play('cut', { x: a.x + Math.cos(angle) * size * 0.2, y: a.y + Math.sin(angle) * size * 0.2, size: size * 2.3, ms: 300, delay, rot: angle + 1.25, glow: true });
  flash({ x: a.x, y: a.y, r: size * 1.5, ms: 260, delay, color: '110,210,255' });
  sparks({ x: a.x, y: a.y, n: 12, speed: 420, dir: angle, spread: 1.1, delay, hot: '255,255,255', cold: '90,200,255' });
  let shed = 0;
  add({
    ms, delay: delay + 90, exact: true,
    draw(c, t) {
      const at = (k) => ({ x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k) });
      const k = t ** 1.2;
      const p = at(k);
      if (t - shed > 0.2) { shed = t; play('mist', { x: p.x, y: p.y, size: size * 1.2, ms: 620, alpha: 0.5, rot: Math.random() * 6, grow: 0.4 }); }
      const glow = c.createRadialGradient(p.x, p.y, 0, p.x, p.y, size * 1.5);
      glow.addColorStop(0, 'rgba(70,180,255,0.42)'); glow.addColorStop(1, 'rgba(40,140,255,0)');
      c.globalCompositeOperation = 'lighter'; c.fillStyle = glow; c.fillRect(p.x - size * 1.5, p.y - size * 1.5, size * 3, size * 3);
      const S = size * (1.7 + 0.8 * k);
      const step = (t * 14) % (SHEETS.slash.count - 1);
      for (let i = 3; i >= 0; i -= 1) {
        const q = at(Math.max(0, k - i * 0.055));
        c.save(); c.translate(q.x, q.y); c.rotate(angle); c.translate(-S * 0.22, 0); // lưỡi trăng nằm đúng đầu đường bay
        c.globalCompositeOperation = i ? 'lighter' : 'source-over'; c.globalAlpha = (i ? 0.3 - i * 0.07 : 1) * Math.min(1, t * 7);
        blend(c, 'slash', step, S * (1 - i * 0.05), S * (1 - i * 0.05));
        c.restore();
      }
    },
  });
}
/** Trúng: hai nhát chéo nhau nối tiếp rồi khí bung ra. */
export function slashCut({ x, y, size, angle = -0.7 }) {
  burst({ x, y, k: 0.62, tone: 'tide', dir: null });
  play('cut', { x, y, size: size * 4.4, ms: 420, rot: angle });
  play('cut', { x, y, size: size * 4.4, ms: 420, rot: angle, glow: true, alpha: 0.7 });
  play('cut', { x, y, size: size * 3.6, ms: 420, delay: 120, rot: angle + 1.35 });
}

/* ---------- Giọt bắn từ chữ nổi ---------- */
const LIQUID = {
  tide: { dark: '#0a4468', body: '#4fc3f0', light: '#e9fcff' },
  blood: { dark: '#42060a', body: '#d4252c', light: '#ffc9bd' },
  verdant: { dark: '#063d2a', body: '#2fd295', light: '#e2fff2' },
};
/** Giọt nước: đuôi nhọn ngược hướng bay, bụng tròn, đốm sáng. */
const dropArt = new Map(); // tông -> hình giọt vẽ sẵn: ruột sâu, rìa sẫm, bóng gắt phía đèn, ánh hắt ở đáy
function dropOf(tone) {
  if (dropArt.has(tone)) return dropArt.get(tone);
  const k = document.createElement('canvas');
  k.width = 132; k.height = 72;
  const c = k.getContext('2d');
  const body = () => { c.beginPath(); c.arc(96, 36, 27, -Math.PI / 2, Math.PI / 2); c.quadraticCurveTo(66, 60, 6, 36); c.quadraticCurveTo(66, 12, 96, 9); c.closePath(); };
  body(); c.fillStyle = tone.dark; c.fill();
  c.save(); body(); c.clip();
  let g = c.createRadialGradient(88, 26, 2, 94, 38, 40); g.addColorStop(0, tone.body); g.addColorStop(0.62, tone.body); g.addColorStop(1, tone.dark); c.fillStyle = g; c.fillRect(0, 0, 132, 72);
  g = c.createRadialGradient(106, 54, 0, 106, 54, 22); g.addColorStop(0, tone.light); g.addColorStop(1, 'rgba(255,255,255,0)'); c.globalAlpha = 0.5; c.fillStyle = g; c.fillRect(0, 0, 132, 72);
  c.restore();
  c.fillStyle = 'rgba(255,255,255,0.95)'; c.beginPath(); c.ellipse(88, 23, 11, 5, -0.25, 0, TAU); c.fill(); c.beginPath(); c.ellipse(70, 28, 3.4, 2, -0.3, 0, TAU); c.fill();
  dropArt.set(tone, k);
  return k;
}
export function drip(c, x, y, r, angle, tone, alpha) {
  const k = r * 1.28 / 27;
  c.save();
  c.globalAlpha *= alpha;
  c.translate(x, y);
  c.rotate(angle);
  if (Math.cos(angle) < 0) c.scale(1, -1); // bóng sáng luôn ở phía trên
  c.scale(k, k);
  c.drawImage(dropOf(tone), -96, -36);
  c.restore();
}

/** Trúng đòn chảy máu: khối máu bung ra từ chỗ trúng, rồi một vệt dính lại trên khung ảnh, chảy xuống và khô dần. `at()` trả về khung ảnh. */
export function bleed({ x, y, size, at, dir = 0, amount = 1, seed = 0 }) {
  const big = 1 + 0.16 * Math.min(3, amount - 1);
  play('blood', { x, y, size: size * 2.15 * big, ms: 640, rot: Math.cos(dir) * 0.16, flip: seed % 2 === 1 });
  if (!isEco()) play('blood', { x: x + Math.cos(dir) * size * 0.2, y: y + Math.sin(dir) * size * 0.2, size: size * 1.35 * big, ms: 520, delay: 70, rot: dir + 1.9, alpha: 0.9 });
  const n = Math.abs(seed) % 6;
  add({
    ms: 2300, delay: 90, exact: true,
    draw(c, t) {
      const r = at();
      if (!r) return false;
      const run = clamp(t / 0.34); // chảy từ trên xuống
      const k = r.width * 1.05 * big;
      c.beginPath(); c.roundRect(r.left + 2, r.top + 2, r.width - 4, r.height - 4, 6); c.clip();
      c.beginPath(); c.rect(r.left, r.top, r.width, k * (0.52 + 0.55 * run)); c.clip();
      c.globalAlpha = 0.94 * clamp((1 - t) / 0.3) * clamp(t * 16);
      c.translate(r.left + r.width * (0.40 + 0.05 * (n % 5)), r.top + k * 0.47);
      const pop = 1 + 0.22 * (1 - clamp(t / 0.05));
      c.scale(pop, pop);
      frame(c, 'stain', n, k, k);
    },
  });
}
/** Chữ nổi bật ra: một vòng giọt văng rồi rơi, sau đó vài giọt nhỏ chảy từ chân chữ. `w`: bề rộng chữ. */
export function textDrops({ x, y, w, kind = 'tide', delay = 0, rise = 0, ms = 1700 }) {
  const tone = LIQUID[kind];
  const n = isEco() ? 8 : 16;
  const out = Array.from({ length: n }, (_, i) => {
    const a = -Math.PI * (0.04 + 0.92 * ((i + Math.random() * 0.8) / n));
    const v = 150 + Math.random() * 190;
    return { x: Math.cos(a) * w * 0.42, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: 2.6 + Math.random() * 3.6, at: Math.random() * 0.05 };
  });
  const slow = Array.from({ length: isEco() ? 2 : 5 }, (_, i) => ({ x: (i / 4 - 0.5) * w * 0.8 + (Math.random() - 0.5) * 10, r: 2.4 + Math.random() * 1.8, at: 0.42 + i * 0.13 + Math.random() * 0.08 }));
  add({
    ms, delay, exact: true,
    draw(c, t) {
      const s = (t * ms) / 1000;
      for (const p of out) {
        const q = s - p.at;
        if (q < 0) continue;
        const vy = p.vy + 760 * q;
        drip(c, x + p.x + p.vx * q, y + p.vy * q + 380 * q * q, p.r * (1 - 0.25 * clamp(q)), Math.atan2(vy, p.vx), tone, clamp((0.95 - q) / 0.3));
      }
      for (const p of slow) { // đọng lại ở chân chữ, nặng dần rồi rơi
        const q = s - p.at;
        if (q < 0) continue;
        const hang = clamp(q / 0.28);
        const fall = Math.max(0, q - 0.28);
        drip(c, x + p.x, y + 16 - rise * clamp(p.at / (ms / 1000)) + 3 * hang + 420 * fall * fall, p.r * (0.4 + 0.6 * hang), Math.PI / 2, tone, clamp((0.55 - fall) / 0.2));
      }
    },
  });
}
