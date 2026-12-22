/**
 * Loạn Biển — Event-Driven Tabletop, Clockwise 6-o'Clock Perspective & Responsive Orbit Engine
 *
 * Core Guarantees:
 *  1. Event Handler Bus (`tableEvents`): decouples real-time WS events (`player_avatar_updated`,
 *     `turn_changed`, `perspective_rotated`, `stage_resized`, `seat_inspected`) from full DOM rebuilds.
 *  2. Canonical Clockwise 6-o'Clock Perspective:
 *     - Server owns canonical seat order (`seat: 0..N-1`) with `turnDirection = +1` (clockwise).
 *     - Every player sits at 6 o'clock (`slot = 0`, 90°) on their own screen; seats 1..N-1 wrap
 *       sequentially clockwise: 6h -> 8h/9h (left) -> 12h (top) -> 3h/4h (right).
 *     - Optional `viewOffset` smoothly orbits the table perspective for inspection/spectating and
 *       snaps back to 6 o'clock (`viewOffset = 0`) in one tap.
 *  3. Responsive Mobile & Desktop Scaling:
 *     - `ResizeObserver` measures actual stage `(width, height)` and computes mathematically safe
 *       ellipse radii `(rx, ry)` + adaptive `seatScale` for 3–8 players so seats never overlap or
 *       clip the 9-slice walnut rail on 360px phones or 1440px desktops.
 */

import { resolveSquareFrame } from '../../components/avatar-frame.js';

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

/**
 * Computes mathematically safe clockwise coordinates (% of inner stage) for 3–8 seats.
 * Angle 90° (PI/2) = 6 o'clock (bottom). Increasing angle moves clockwise on screen:
 * 6h (bottom) -> 9h (left) -> 12h (top) -> 3h (right).
 */
export function computeClockwiseSeatLayout({ count, stageW, stageH }) {
  const n = Math.max(1, count || 1);
  const w = Math.max(260, stageW || window.innerWidth || 390);
  const h = Math.max(240, stageH || Math.round((window.innerHeight || 720) * 0.56));
  const isCompact = w <= 680 || h <= 430;
  const isVeryCompact = w <= 420 || h <= 340;

  // Adaptive seat scale so 3–8 players look bold and comfortable on our expanded tabletop
  let seatScale = 1;
  if (isVeryCompact) {
    seatScale = n >= 7 ? 0.78 : n >= 5 ? 0.86 : 0.94;
  } else if (isCompact) {
    seatScale = n >= 7 ? 0.85 : n >= 5 ? 0.92 : 0.98;
  } else if (n >= 8) {
    seatScale = 0.94;
  }

  // True rendered bounding box of `.oval-seat` (stats + portrait + role-tag + pname + hp-row)
  const seatW = (isVeryCompact ? 92 : isCompact ? 102 : 116) * seatScale;
  const seatH = (isVeryCompact ? 126 : isCompact ? 134 : 144) * seatScale;

  // Keep every seat (and bottom 6h HP plank row!) 100% inside the green felt with safe margin
  const padX = Math.min(34, ((seatW * 0.52) / w) * 100 + 2.4);
  const padTop = Math.min(28, ((seatH * 0.54) / h) * 100 + 4.0);
  const padBottom = Math.min(30, ((seatH * 0.58) / h) * 100 + 2.6);

  const minX = padX;
  const maxX = 100 - padX;
  const minY = padTop;
  const maxY = 100 - padBottom;

  const cx = 50;
  const cy = (minY + maxY) / 2;
  const rx = Math.max(18, (maxX - minX) / 2);
  const ry = Math.max(18, (maxY - minY) / 2);

  const coords = [];
  for (let i = 0; i < n; i += 1) {
    // Clockwise from 6 o'clock (PI/2)
    const angle = Math.PI / 2 + (2 * Math.PI * i) / n;
    let x = cx + rx * Math.cos(angle);
    let y = cy + ry * Math.sin(angle);

    // Slight top/bottom breathing room when N is even so 12h & 6h sit crisp on the axis
    if (i === 0) {
      x = 50;
      y = maxY;
    }

    coords.push({
      slot: i,
      angleDeg: Math.round(((angle * 180) / Math.PI) % 360),
      x: Number(Math.max(minX, Math.min(maxX, x)).toFixed(2)),
      y: Number(Math.max(minY, Math.min(maxY, y)).toFixed(2)),
    });
  }

  return { coords, seatScale: Number(seatScale.toFixed(3)), cx, cy, rx, ry, isCompact };
}

/**
 * Maps a player's frameId (or role fallback) to a 2D Square Avatar Frame class + art URL.
 */
export function resolveAvatarFrameMeta(frameId, role = 'hidden') {
  const f = resolveSquareFrame(frameId, role);
  return { cls: f.cls, label: f.nameVi, imgUrl: f.imgUrl, id: f.id };
}

/**
 * Applies live responsive coordinates to an already-mounted `.table-oval` DOM element
 * without recreating nodes — triggered by ResizeObserver or perspective rotation.
 */
export function applyLiveTableLayout(ovalEl, { orderedPlayers = [], targetableIds = new Set(), isSpectator = false } = {}) {
  if (!ovalEl) return null;
  const rect = ovalEl.getBoundingClientRect();
  // Subtract border width so coordinates live strictly inside the inner felt box
  const cs = getComputedStyle(ovalEl);
  const bwL = parseFloat(cs.borderLeftWidth) || 0;
  const bwR = parseFloat(cs.borderRightWidth) || 0;
  const bwT = parseFloat(cs.borderTopWidth) || 0;
  const bwB = parseFloat(cs.borderBottomWidth) || 0;
  const innerW = Math.max(240, rect.width - bwL - bwR);
  const innerH = Math.max(220, rect.height - bwT - bwB);

  const layout = computeClockwiseSeatLayout({
    count: orderedPlayers.length,
    stageW: innerW,
    stageH: innerH,
  });

  ovalEl.style.setProperty('--seat-scale', String(layout.seatScale));
  ovalEl.dataset.seatCount = String(orderedPlayers.length);

  const coordById = new Map();
  orderedPlayers.forEach((p, idx) => {
    const c = layout.coords[idx];
    if (!c) return;
    coordById.set(p.id, c);
    const seatEl = ovalEl.querySelector(`.oval-seat[data-seat="${CSS.escape(p.id)}"]`);
    if (seatEl) {
      seatEl.style.left = `${c.x}%`;
      seatEl.style.top = `${c.y}%`;
      seatEl.dataset.slot = String(idx);
      seatEl.classList.toggle('side-left', c.x < 48);
      seatEl.classList.toggle('side-right', c.x > 52);
      seatEl.classList.toggle('slot-six', idx === 0);
    }
  });

  // Refresh SVG aiming arcs cleanly if present
  const svgEl = ovalEl.querySelector('.lb-range-svg');
  if (svgEl && !isSpectator && orderedPlayers.length > 1) {
    const origin = layout.coords[0];
    if (origin) {
      const paths = orderedPlayers
        .slice(1)
        .map((p, i) => {
          if (!targetableIds.has(p.id)) return '';
          const dest = layout.coords[i + 1];
          if (!dest) return '';
          return `<path class="lb-range-line" d="M ${origin.x} ${origin.y} Q 50 ${layout.cy.toFixed(1)} ${dest.x} ${dest.y}" />`;
        })
        .join('');
      svgEl.innerHTML = paths;
    }
  }

  tableEvents.emit('stage_resized', { innerW, innerH, layout });
  return layout;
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
 * Patches a player's Avatar & 2D Frame directly inside the live tabletop DOM when
 * `player_avatar_updated` arrives over WebSocket — zero full-table re-render!
 */
export function patchSeatAvatarInDom(payload, resolveAvatarSrc, isCustomAvatar) {
  if (!payload?.playerId) return false;
  const seatEl = document.querySelector(`.oval-seat[data-seat="${CSS.escape(payload.playerId)}"]`);
  if (!seatEl) return false;

  const img = seatEl.querySelector('img[data-seat-av]');
  if (img && payload.avatarId) {
    const nextSrc = resolveAvatarSrc(payload.avatarId);
    img.src = nextSrc;
    img.classList.toggle('is-custom-av', Boolean(isCustomAvatar(payload.avatarId)));
    img.classList.toggle('pixel-sprite', !isCustomAvatar(payload.avatarId));
  }

  const portrait = seatEl.querySelector('.av-sq-box, .portrait');
  if (portrait && payload.frameId) {
    portrait.classList.remove('av-sq-brass', 'av-sq-admiral', 'av-sq-pirate', 'av-sq-kraken', 'frame-2d-brass', 'frame-2d-admiral', 'frame-2d-pirate', 'frame-2d-kraken');
    const meta = resolveAvatarFrameMeta(payload.frameId);
    portrait.classList.add(meta.cls);
    const frameArt = portrait.querySelector('.av-sq-frame-art');
    if (frameArt && meta.imgUrl) frameArt.src = meta.imgUrl;
    portrait.classList.add('avatar-synced-flash');
    setTimeout(() => portrait.classList.remove('avatar-synced-flash'), 650);
  }

  const nameEl = seatEl.querySelector('.pname');
  if (nameEl && payload.name && !seatEl.classList.contains('is-me')) {
    nameEl.textContent = payload.name;
  }
  return true;
}

export default {
  tableEvents,
  orderPlayersClockwise,
  computeClockwiseSeatLayout,
  resolveAvatarFrameMeta,
  applyLiveTableLayout,
  observeTableStage,
  disconnectTableStage,
  patchSeatAvatarInDom,
};
