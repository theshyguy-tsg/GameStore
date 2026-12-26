/**
 * Loạn Biển — Event-Driven Tabletop, Clockwise 6-o'Clock Perspective & Responsive Orbit Engine
 *
 * Core Guarantees:
 *  1. Event Handler Bus (`tableEvents`): decouples real-time WS events (`player_avatar_updated`,
 *     `turn_changed`, `perspective_rotated`, `stage_resized`, `seat_inspected`) from full DOM rebuilds.
 *  2. Chiều kim đồng hồ: máy chủ giữ thứ tự ghế, mỗi người thấy mình ở phía dưới (hướng 6 giờ), người kế tiếp ở bên trái.
 *     Kim giữa bàn chỉ vào người đang phải đi và chỉ quay theo chiều kim đồng hồ khi sang lượt. Khán giả xoay được góc nhìn.
 *  3. `ResizeObserver` đo mặt bàn thật rồi xếp ghế thành vòng quanh chồng bài, cỡ ghế lớn nhất mà không chạm nhau.
 */

import { resolveSquareFrame } from '../../components/avatar-frame.js?v=20270131w';

class EventBus {
  constructor() {
    this._listeners = new Map();
  }

  on(type, handler) {
    if (!this._listeners.has(type)) this._listeners.set(type, new Set());
    this._listeners.get(type).add(handler);
    return () => this.off(type, handler);
  }

  off(type, handler) {
    this._listeners.get(type)?.delete(handler);
  }

  emit(type, payload) {
    const set = this._listeners.get(type);
    if (!set) return;
    for (const fn of [...set]) {
      try {
        fn(payload);
      } catch (err) {
        console.error(`[TableEventBus:${type}]`, err);
      }
    }
  }
}

export const tableEvents = new EventBus();

/**
 * Sorts players into canonical clockwise server seat order, then rotates so that
 * `anchorPlayerId` (plus optional `viewOffset` steps) sits at index 0 (6 o'clock).
 */
export function orderPlayersClockwise(players = [], anchorPlayerId = null, viewOffset = 0) {
  if (!Array.isArray(players) || players.length === 0) return [];
  const canonical = players.slice().sort((a, b) => {
    const sa = typeof a.seat === 'number' ? a.seat : 0;
    const sb = typeof b.seat === 'number' ? b.seat : 0;
    return sa - sb;
  });
  const n = canonical.length;
  const anchorIdx = Math.max(0, canonical.findIndex((p) => p.id === anchorPlayerId));
  const shift = ((anchorIdx + (Number(viewOffset) || 0)) % n + n) % n;
  return canonical.map((_, i) => canonical[(shift + i) % n]);
}

/*
 * Các ghế nằm trên một vòng tròn đều quanh chồng bài, đi theo chiều kim đồng hồ từ chỗ mình (6 giờ).
 * Bàn dọc thì vòng kéo cao, bàn ngang thì vòng hơi dẹt nhưng không trải ra tận mép.
 * Cỡ ghế là cỡ lớn nhất mà không ghế nào chạm nhau, đã tính cả cột trang bị ở phía trong ghế.
 * Các số dưới đây là px khi chưa thu phóng, phải khớp với themes/games/loan-bien/seats.css.
 */
const SIZE = {
  wide: { w: 98, h: 146, gear: 38, edge: 22, deckW: 192, deckH: 124 },
  phone: { w: 72, h: 116, gear: 30, edge: 9, deckW: 140, deckH: 96 },
};
/** Cho bàn thu nhỏ trong Cài đặt (table-preview.js). */
export const SEAT_SIZE = SIZE;
const MAX_SEAT = { phone: 1.55, wide: 1.35 };
/**
 * Màn lớn (từ 1920 trở lên): mọi thứ trong trận to theo màn, nếu không ghế và bài chỉ còn là chấm nhỏ giữa mặt nỉ.
 * Khay bài, nút, khung chat dùng số này qua biến CSS --ui-k (match.css), bài trên tay qua handLayout. Ghế và chồng bài tự lớn theo chiều cao mặt nỉ.
 */
export const screenScale = (w, h) => (w < 1000 || h < 600 ? 1 : Math.max(1, Math.min(2.2, w / 1700, h / 860)));
const hits = (a, b, gx = 6, gy = 3) => a.l < b.r + gx && b.l < a.r + gx && a.t < b.b + gy && b.t < a.b + gy;
let memo = { key: '', value: null };
/** Cỡ bàn người chơi tự chọn trong Cài đặt, 1 là vừa màn hình. Lớn hơn thì ghế và chồng bài nở tới khi sắp chạm nhau, nhỏ hơn thì gọn lại. */
let sizeK = 1;
export const setTableSize = (k) => { sizeK = Math.max(0.6, Math.min(1.6, Number(k) || 1)); };

/**
 * Tính toạ độ ghế (% của mặt nỉ). Ghế 0 là người đang xem, luôn ở hướng 6 giờ; các ghế sau đi theo chiều kim đồng hồ.
 */
export function computeSeatLayout({ count, stageW, stageH }) {
  const w = Math.max(260, stageW || window.innerWidth || 390);
  const h = Math.max(220, stageH || Math.round((window.innerHeight || 720) * 0.6));
  const key = `${count}:${w}:${h}:${sizeK}`;
  if (memo.key === key) return memo.value;
  const isCompact = w <= 680;
  const S = isCompact ? SIZE.phone : SIZE.wide;
  const low = !isCompact && h < 340; // điện thoại xoay ngang: ghế dàn sang hai bên tấm biển
  const n = Math.min(8, Math.max(2, count));
  const cap = isCompact ? MAX_SEAT.phone : Math.max(MAX_SEAT.wide, Math.min(3, h / 460));
  const most = sizeK < 1 ? cap : cap * sizeK;
  const grow = isCompact ? 1 : most / MAX_SEAT.wide; // chồng bài và lá phóng to lớn cùng ghế
  const topMid = n % 2 === 0; // số chẵn thì có một ghế ngay hướng 12 giờ
  // Chừa mép trên cho thanh tên phòng và dòng tin; không có ghế ở giữa thì ghế được sát lên
  const barH = low ? (topMid ? 30 : 6) : isCompact ? (topMid ? 38 : 54) : topMid ? 34 : 30;
  const dirs = Array.from({ length: n }, (_, i) => {
    const a = (2 * Math.PI * i) / n;
    return { x: -Math.sin(a), y: Math.cos(a) };
  });
  const topDir = Math.min(...dirs.map((d) => d.y));
  const sideDir = Math.max(0.6, ...dirs.map((d) => d.x));

  /** Thử xếp với cỡ ghế `s`, vòng dẹt `flat`, `square` càng nhỏ thì ghế càng dạt ra hai bên, `tall` càng nhỏ thì ghế hai bên càng dạt lên trên và xuống dưới. Không vừa thì trả về null. */
  const place = (s, flat, square, tall = 1) => {
    const halfW = (S.w * s) / 2;
    const halfH = (S.h * s) / 2;
    const yTop = barH + halfH;
    const yBottom = h - 6 - halfH;
    if (yBottom - yTop < 40) return null;
    const rx = Math.min((w / 2 - halfW - S.edge * Math.min(1, s)) / sideDir ** square, ((yBottom - yTop) / 2) * flat);
    const seats = dirs.map((d) => {
      const x = w / 2 + Math.sign(d.x) * Math.abs(d.x) ** square * rx;
      const lean = (v) => Math.sign(v) * Math.abs(v) ** tall;
      const y = yBottom - ((1 - lean(d.y)) / (1 - lean(topDir))) * (yBottom - yTop);
      const right = x > w / 2 + 4;
      return { x, y, right, l: x - halfW - (right ? S.gear * s : 0), r: x + halfW + (right ? 0 : S.gear * s), t: y - halfH, b: y + halfH };
    });
    for (let i = 0; i < n; i += 1) for (let k = i + 1; k < n; k += 1) if (hits(seats[i], seats[k])) return null;
    return seats;
  };
  /** Chỗ đặt chồng bài to nhất ở cột giữa. */
  const placeDeck = (seats, s) => {
    const from = topMid ? seats[n / 2].b : low ? 30 : barH;
    const to = seats[0].t;
    const least = low ? 0.34 : 0.6;
    let best = null;
    for (let k = 0; k <= 12; k += 1) {
      const y = from + ((to - from) * k) / 12;
      let ds = Math.min(1.2 * grow, Math.max(1, s), (2 * (to - y) - 8) / S.deckH, (2 * (y - from) - 8) / S.deckH);
      for (; ds >= least; ds -= 0.04) {
        const box = { l: w / 2 - (S.deckW * ds) / 2, r: w / 2 + (S.deckW * ds) / 2, t: y - (S.deckH * ds) / 2, b: y + (S.deckH * ds) / 2 };
        if (!seats.some((q) => hits(box, q, 6, 2))) break;
      }
      const score = ds - Math.abs(y - (from + to) / 2) / h / 2;
      if (ds >= least && (!best || score > best.score)) best = { score, ds, deckY: y };
    }
    return best;
  };

  let best = null;
  for (const flat of isCompact ? [4] : low ? [3, 4, 5, 6] : [1.75, 2.1, 2.5, 3]) {
    for (const [square, tall] of isCompact ? [1, 0.8, 0.6, 0.35, 0.12].flatMap((q) => [1, 0.75, 0.55, 0.4].map((k) => [q, k])) : [[1], [0.85], [0.7]]) {
      for (let s = most; s >= (low ? 0.4 : 0.6); s -= 0.03) {
        const loss = low ? 0 : isCompact ? (1 - square) * 0.05 + (1 - tall) * 0.04 : ((flat - 1.75) * 0.12 + (1 - square) * 0.2) * (sizeK > 1 ? 0.35 : 1); // muốn bàn to thì chịu cho ghế dạt ra hai bên
        if (best && s + 0.42 - loss <= best.score) break; // có tìm tiếp cũng không hơn
        const seats = place(s, flat, square, tall);
        const deck = seats && placeDeck(seats, s);
        // Màn rộng: chồng bài không được teo hơn ghế. Điện thoại: ưu tiên ghế to để nhìn rõ mặt và trang bị, chồng bài nhường chỗ tới 0.76.
        const score = deck && (isCompact ? s + 0.2 * Math.min(1.2, deck.ds) - Math.max(0, 0.76 - deck.ds) * 1.5 : s + 0.35 * Math.min(1.2, deck.ds) - Math.max(0, 0.95 - deck.ds) * 1.5) - loss;
        if (deck && (!best || score > best.score)) best = { s, seats, ds: deck.ds, deckY: deck.deckY, score };
      }
    }
  }
  // Bàn thấp quá mức: chấp nhận ghế sát nhau còn hơn không vẽ được
  best ||= { s: low ? 0.42 : 0.6, ds: low ? 0.4 : 0.6, deckY: h * 0.45, seats: dirs.map((d) => ({ x: w / 2 + d.x * (w / 2 - 60) / sideDir, y: h * 0.5 + d.y * (h * 0.5 - 52), right: d.x > 0.02 })) };

  // Muốn bàn nhỏ: giữ nguyên cách xếp đẹp nhất rồi thu cả vòng ghế và chồng bài về giữa
  if (sizeK < 1) { const cy = best.deckY; const pull = 0.35 + 0.65 * sizeK; best = { ...best, s: best.s * sizeK, ds: best.ds * sizeK, seats: best.seats.map((q) => { const x = w / 2 + (q.x - w / 2) * pull; const y = cy + (q.y - cy) * pull; const a = (S.w * best.s * sizeK) / 2; const b = (S.h * best.s * sizeK) / 2; const gear = S.gear * best.s * sizeK; return { x, y, right: q.right, l: x - a - (q.right ? gear : 0), r: x + a + (q.right ? 0 : gear), t: y - b, b: y + b }; }) }; }
  // Lá phóng to đứng bên phải chồng bài nếu đủ chỗ. Không đủ thì nằm đè lên chồng bỏ, chồng rút vẫn nhìn thấy.
  const deckW = S.deckW * best.ds;
  let mid = null;
  for (let showW = Math.min(190 * grow, h * 0.34); !mid && showW >= 110; showW -= 6) {
    const cx = w / 2 + deckW / 2 + 6;
    const box = { l: cx - showW / 2, r: cx + showW / 2, t: best.deckY - (showW * 2) / 3, b: best.deckY + (showW * 2) / 3 };
    const left = w / 2 - showW / 2 - 6 - deckW / 2;
    const deckBox = { l: left, r: left + deckW, t: best.deckY - (S.deckH * best.ds) / 2, b: best.deckY + (S.deckH * best.ds) / 2 };
    if (best.seats.every((q) => q.l === undefined || (!hits(box, q, 8, 4) && !hits(deckBox, q, 4, 2)))) mid = { showW, showDx: deckW / 2 + 6, deckDx: showW / 2 + 6 };
  }
  if (!mid) {
    // Bàn chẵn người: ghế trên và ghế dưới chặn cột giữa, lá phóng to phải lọt giữa hai ghế
    const free = best.seats[0].t === undefined ? h : best.seats[0].t - (topMid ? best.seats[n / 2].b : barH);
    const showW = Math.max(84, Math.min(isCompact ? 100 : 130 * grow, h * (isCompact ? 1 : 0.24), (free - 6) * 0.75));
    const pile = S.deckW * 0.44 * best.ds;
    mid = { showW, showDx: (pile + 6) / 2, deckDx: (showW + 6 + pile) / 2 - deckW / 2 };
  }
  const made = {
    coords: best.seats.map((q) => ({ x: Number(((q.x / w) * 100).toFixed(2)), y: Number(((q.y / h) * 100).toFixed(2)) })),
    seatScale: Number(best.s.toFixed(3)), deckY: Number(((best.deckY / h) * 100).toFixed(2)), deckScale: Number(best.ds.toFixed(3)),
    mid: { showW: Math.round(mid.showW), showDx: Math.round(mid.showDx), deckDx: Math.round(mid.deckDx) }, isCompact,
  };
  // Chọn bàn to mà màn hình không còn chỗ thì ít nhất cũng bằng cỡ bình thường, không bao giờ nhỏ đi
  let value = made;
  if (sizeK > 1) { const want = sizeK; sizeK = 1; const plain = computeSeatLayout({ count, stageW, stageH }); sizeK = want; if (plain.seatScale > made.seatScale) value = plain; }
  memo = { key, value };
  return value;
}

/** Biến CSS cho giữa bàn: chồng bài dạt sang trái, lá phóng to đứng bên phải. */
export const midVars = (mid) => ({ '--deck-dx': `${-mid.deckDx}px`, '--show-dx': `${mid.showDx}px`, '--show-w': `${mid.showW}px` });

/** Đường cong từ ghế này tới ghế kia, võng qua giữa bàn. */
export const seatPath = (a, b) => `M ${a.x} ${a.y} Q 50 ${((a.y + b.y) / 2).toFixed(1)} ${b.x} ${b.y}`;

/**
 * Maps a player's frameId (or role fallback) to a 2D Square Avatar Frame class + art URL.
 */
export function resolveAvatarFrameMeta(frameId, role = 'hidden') {
  const f = resolveSquareFrame(frameId, role);
  return { cls: f.cls, label: f.nameVi, imgUrl: f.imgUrl, id: f.id };
}

/**
 * Đặt lại ghế, chồng bài và các đường nhắm theo kích thước thật của mặt bàn, không dựng lại DOM.
 */
export function applyLiveTableLayout(ovalEl, { orderedPlayers = [], turnId = null, reactId = null } = {}) {
  if (!ovalEl) return null;
  const innerW = ovalEl.clientWidth;
  const innerH = ovalEl.clientHeight;
  const layout = computeSeatLayout({ count: orderedPlayers.length, stageW: innerW, stageH: innerH });
  ovalEl.style.setProperty('--seat-scale', String(layout.seatScale));
  ovalEl.style.setProperty('--stage-h', `${innerH}px`);
  ovalEl.style.setProperty('--deck-y', `${layout.deckY}%`);
  ovalEl.style.setProperty('--deck-scale', String(layout.deckScale));
  for (const [k, v] of Object.entries(midVars(layout.mid))) ovalEl.style.setProperty(k, v);

  const coordById = new Map();
  orderedPlayers.forEach((p, idx) => {
    const c = layout.coords[idx];
    if (!c) return;
    coordById.set(p.id, c);
    const seatEl = ovalEl.querySelector(`.cap-seat[data-seat="${CSS.escape(p.id)}"]`);
    if (seatEl) {
      seatEl.style.left = `${c.x}%`;
      seatEl.style.top = `${c.y}%`;
      seatEl.classList.toggle('is-right', c.x > 50.5);
    }
  });
  ovalEl.querySelectorAll('.lb-range-svg path').forEach((path) => {
    const a = coordById.get(path.dataset.from);
    const b = coordById.get(path.dataset.to);
    if (a && b) path.setAttribute('d', seatPath(a, b));
  });

  pointHand(ovalEl, { x: innerW / 2, y: (layout.deckY / 100) * innerH }, coordById.get(reactId || turnId), innerW, innerH, turnId);
  tableEvents.emit('stage_resized', { innerW, innerH, layout });
  return layout;
}

let hand = { deg: 0, turnId: null };
/** Quay kim giữa bàn. Sang lượt mới thì luôn quay theo chiều đi của lượt; chỉ đổi người phải đỡ hay đổi cỡ bàn thì đi đường ngắn nhất. */
function pointHand(ovalEl, from, seat, w, h, turnId) {
  if (!seat) return;
  const to = (Math.atan2((seat.y / 100) * h - from.y, (seat.x / 100) * w - from.x) * 180) / Math.PI + 90;
  let step = (((to - hand.deg) % 360) + 360) % 360;
  const back = ovalEl.querySelector('.dial.is-reverse'); // đang đảo chiều thì kim quay ngược
  if (back ? step > 10 && (hand.turnId !== turnId || step > 180) : step > 180 && (hand.turnId === turnId || step > 350)) step -= 360;
  hand = { deg: hand.deg + step, turnId };
  const dial = ovalEl.querySelector('.dial');
  placeHand(ovalEl, dial, turnId);
  dial?.style.setProperty('--turn-deg', `${hand.deg.toFixed(1)}deg`);
  dial?.classList.toggle('is-home', Math.abs(to - 180) < 20 && seat.y > 60); // đang chỉ vào chính mình
}

/**
 * Mũi tên đứng giữa khoảng trống từ chồng bài tới ghế đang phải đi và tự co theo khoảng trống đó, nên không bị ghế hay lá bài che.
 * Đo bằng khung thật trên màn hình. Hẹp quá thì ẩn: ghế đang sáng và cái tên đã đủ báo lượt.
 */
function placeHand(ovalEl, dial, turnId) {
  const target = ovalEl.querySelector('.cap-seat:is(.is-react, .is-turn)') || ovalEl.querySelector(`.cap-seat[data-seat="${CSS.escape(turnId || '')}"]`);
  const piles = ovalEl.querySelector('.piles');
  if (!dial || !target || !piles) return;
  const d = dial.getBoundingClientRect();
  if (!d.width) return;
  const c = { x: d.left + d.width / 2, y: d.top + d.height / 2 };
  const a = piles.getBoundingClientRect();
  const parts = [...target.querySelectorAll('.cap-stats, .cap-plate, .cap-head, .hp-pips')].map((n) => n.getBoundingClientRect()).filter((r) => r.width);
  const b = { left: Math.min(...parts.map((r) => r.left)), right: Math.max(...parts.map((r) => r.right)), top: Math.min(...parts.map((r) => r.top)), bottom: Math.max(...parts.map((r) => r.bottom)) };
  const to = { x: (b.left + b.right) / 2, y: (b.top + b.bottom) / 2 };
  const len = Math.hypot(to.x - c.x, to.y - c.y) || 1;
  const ux = (to.x - c.x) / len;
  const uy = (to.y - c.y) / len;
  const edge = (r, inside) => { // quãng từ tâm tới lúc ra khỏi khung (inside) hoặc chạm vào khung
    const tx = ux ? [(r.left - c.x) / ux, (r.right - c.x) / ux].sort((p, q) => p - q) : [-1e9, 1e9];
    const ty = uy ? [(r.top - c.y) / uy, (r.bottom - c.y) / uy].sort((p, q) => p - q) : [-1e9, 1e9];
    return inside ? Math.min(tx[1], ty[1]) : Math.max(tx[0], ty[0]);
  };
  const near = Math.max(0, edge(a, true)) + 6;
  const far = edge(b, false) - 6;
  const room = far - near;
  const size = Math.max(0, Math.min(54 * Math.max(1, d.width / 296), room * 0.86));
  dial.style.setProperty('--hand-r', `${Math.round(((near + far) / 2) * (dial.offsetWidth / d.width))}px`);
  dial.style.setProperty('--hand-size', `${Math.round(size)}px`);
  dial.classList.toggle('no-hand', size < 17);
}

let activeResizeObserver = null;
let observedOvalEl = null;

/**
 * Attaches a single ResizeObserver to `.table-oval` so window/device resize & rotation
 * smoothly re-layouts all seats in real time.
 */
export function observeTableStage(ovalEl, getContextFn) {
  if (activeResizeObserver && observedOvalEl !== ovalEl) {
    activeResizeObserver.disconnect();
    activeResizeObserver = null;
    observedOvalEl = null;
  }
  if (!ovalEl || typeof ResizeObserver === 'undefined') return;

  const run = () => {
    const ctx = getContextFn?.();
    if (ctx) applyLiveTableLayout(ovalEl, ctx);
  };

  if (!activeResizeObserver) {
    activeResizeObserver = new ResizeObserver(() => {
      requestAnimationFrame(run);
    });
    activeResizeObserver.observe(ovalEl);
    observedOvalEl = ovalEl;
  }
  requestAnimationFrame(run);
}

export function disconnectTableStage() {
  if (activeResizeObserver) {
    activeResizeObserver.disconnect();
    activeResizeObserver = null;
    observedOvalEl = null;
  }
}

/**
 * Đổi ảnh đại diện của một người ngay trên bàn khi nhận `player_avatar_updated`, không vẽ lại cả bàn.
 */
export function patchSeatAvatarInDom(payload, resolveAvatarSrc, isCustomAvatar) {
  if (!payload?.playerId) return false;
  const seatEl = document.querySelector(`.cap-seat[data-seat="${CSS.escape(payload.playerId)}"]`);
  if (!seatEl) return false;
  const img = seatEl.querySelector('img[data-seat-av]');
  if (img && payload.avatarId) {
    img.src = resolveAvatarSrc(payload.avatarId);
    img.classList.toggle('is-pixel', !isCustomAvatar(payload.avatarId));
  }
  const plate = seatEl.querySelector('.cap-av');
  if (plate && payload.frameId) {
    plate.classList.remove('av-sq-brass', 'av-sq-admiral', 'av-sq-pirate', 'av-sq-kraken');
    plate.classList.add(resolveAvatarFrameMeta(payload.frameId).cls);
  }
  const nameEl = seatEl.querySelector('.cap-nick');
  if (nameEl && payload.name && !seatEl.classList.contains('is-me')) nameEl.textContent = payload.name;
  return true;
}

export default {
  tableEvents,
  orderPlayersClockwise,
  computeSeatLayout,
  seatPath,
  resolveAvatarFrameMeta,
  applyLiveTableLayout,
  observeTableStage,
  disconnectTableStage,
  patchSeatAvatarInDom,
};
