/**
 * Loạn Biển — Lightweight Frame-by-Frame Character Card Sprite Player
 * Phát hoạt ảnh sprite sheet (.webp + animation.json) ngay trên lá nhân vật (.lbk-captain .lbk-portrait).
 * Tối ưu pin & 60/90/120 FPS: tự tạm dừng khi lá bài khuất khỏi màn hình hoặc tab ẩn,
 * và tự giữ chân dung tĩnh trên máy yếu (`isEco()` / `isCalm()` / `saveData`).
 */
import { isCalm, isEco } from '../../../motion/level.js?v=20270127a';

const saveData = () => Boolean(navigator.connection?.saveData);
const skipSprites = () => isCalm() || isEco() || saveData();

const manifestCache = new Map();
const imageCache = new Map();
const activePlayers = new Set();

let observer = null;
let rafId = 0;

function spriteBase(charId, gameSlug = 'loan-bien') {
  return `/assets/games/${gameSlug}/characters/sprites/${encodeURIComponent(charId)}`;
}

export async function loadCharacterSpriteManifest(charId, gameSlug = 'loan-bien') {
  const key = `${gameSlug}:${charId}`;
  if (manifestCache.has(key)) return manifestCache.get(key);
  const promise = fetch(`${spriteBase(charId, gameSlug)}/animation.json`, { cache: 'no-cache' })
    .then((r) => (r.ok ? r.json() : null))
    .catch(() => null);
  manifestCache.set(key, promise);
  return promise;
}

export function invalidateSpriteCache(charId, gameSlug = 'loan-bien') {
  const key = `${gameSlug}:${charId}`;
  manifestCache.delete(key);
}

function loadSheetImage(url) {
  if (imageCache.has(url)) return imageCache.get(url);
  const p = new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = url;
  });
  imageCache.set(url, p);
  return p;
}

function stepLoop(now) {
  if (document.hidden || activePlayers.size === 0) {
    rafId = 0;
    return;
  }
  for (const player of activePlayers) {
    if (!player.canvas.isConnected) {
      player.destroy();
      continue;
    }
    if (!player.visible || !player.playing) continue;
    player.tick(now);
  }
  rafId = requestAnimationFrame(stepLoop);
}

function ensureLoop() {
  if (!rafId && !document.hidden && activePlayers.size > 0) {
    rafId = requestAnimationFrame(stepLoop);
  }
}

document.addEventListener('visibilitychange', () => {
  if (!document.hidden) ensureLoop();
});

function ensureObserver() {
  if (observer || typeof IntersectionObserver === 'undefined') return observer;
  observer = new IntersectionObserver((entries) => {
    for (const ent of entries) {
      const p = ent.target._lbSpritePlayer;
      if (p) p.visible = ent.isIntersecting;
    }
  }, { threshold: 0.05 });
  return observer;
}

export class CardSpritePlayer {
  constructor(container, manifest, { gameSlug = 'loan-bien', action = 'idle' } = {}) {
    this.container = container;
    this.manifest = manifest;
    this.gameSlug = gameSlug;
    this.action = manifest.clips?.[action] ? action : (manifest.defaultAction || Object.keys(manifest.clips || {})[0] || 'idle');
    this.returnAction = manifest.clips?.idle ? 'idle' : this.action;
    this.frameIdx = 0;
    this.dir = 1;
    this.lastTime = performance.now();
    this.playing = true;
    this.visible = true;
    this.images = new Map();

    this.canvas = document.createElement('canvas');
    this.canvas.className = 'lbk-sprite-canvas';
    this.canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;object-fit:contain;object-position:center bottom;pointer-events:none;';
    this.canvas._lbSpritePlayer = this;
    this.ctx = this.canvas.getContext('2d');
  }

  async start() {
    if (skipSprites()) return false;
    const clip = this.manifest.clips?.[this.action];
    if (!clip) return false;
    const img = await this._getClipImage(this.action);
    if (!img || !this.container.isConnected) return false;

    const prev = this.container.querySelector('.lbk-sprite-canvas');
    if (prev && prev._lbSpritePlayer) prev._lbSpritePlayer.destroy();

    const staticImg = this.container.querySelector('img');
    if (staticImg) staticImg.style.opacity = '0';

    if (getComputedStyle(this.container).position === 'static') {
      this.container.style.position = 'relative';
    }
    this.container.appendChild(this.canvas);
    this._drawFrame(clip, img, 0);
    activePlayers.add(this);
    ensureObserver()?.observe(this.canvas);
    ensureLoop();
    return true;
  }

  async _getClipImage(action) {
    const clip = this.manifest.clips?.[action];
    if (!clip) return null;
    if (this.images.has(action)) return this.images.get(action);
    const url = `${spriteBase(this.manifest.characterId, this.gameSlug)}/${encodeURIComponent(clip.sheet)}?v=${encodeURIComponent(this.manifest.updatedAt || '1')}`;
    const img = await loadSheetImage(url).catch(() => null);
    if (img) this.images.set(action, img);
    return img;
  }

  async playAction(action, { returnToIdle = true } = {}) {
    if (!this.manifest.clips?.[action]) return false;
    const img = await this._getClipImage(action);
    if (!img) return false;
    this.action = action;
    this.returnAction = returnToIdle && this.manifest.clips?.idle ? 'idle' : action;
    this.frameIdx = 0;
    this.dir = 1;
    this.lastTime = performance.now();
    this.playing = true;
    this._drawFrame(this.manifest.clips[action], img, 0);
    ensureLoop();
    return true;
  }

  tick(now) {
    const clip = this.manifest.clips?.[this.action];
    const img = this.images.get(this.action);
    if (!clip || !img) return;
    const durations = clip.durationsMs;
    const dur = (Array.isArray(durations) && durations[this.frameIdx]) || Math.round(1000 / (clip.fps || 8));
    if (now - this.lastTime < dur) return;
    this.lastTime = now;

    const total = Math.max(1, clip.frames || (clip.cols * clip.rows));
    if (total === 1) return;

    if (clip.loop === 'pingpong') {
      let next = this.frameIdx + this.dir;
      if (next >= total) { this.dir = -1; next = Math.max(0, total - 2); }
      else if (next < 0) { this.dir = 1; next = Math.min(total - 1, 1); }
      this.frameIdx = next;
    } else if (clip.loop === 'once') {
      if (this.frameIdx + 1 < total) {
        this.frameIdx += 1;
      } else if (this.returnAction && this.returnAction !== this.action && this.manifest.clips?.[this.returnAction]) {
        this.playAction(this.returnAction, { returnToIdle: true });
        return;
      } else {
        this.playing = false;
        return;
      }
    } else {
      this.frameIdx = (this.frameIdx + 1) % total;
    }
    this._drawFrame(clip, img, this.frameIdx);
  }

  _drawFrame(clip, img, idx) {
    const cols = Math.max(1, clip.cols || 1);
    const rows = Math.max(1, clip.rows || 1);
    const sw = Math.floor(img.naturalWidth / cols);
    const sh = Math.floor(img.naturalHeight / rows);
    if (this.canvas.width !== sw || this.canvas.height !== sh) {
      this.canvas.width = sw;
      this.canvas.height = sh;
    }
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    const anchor = this.manifest.anchor || { scale: 1, offsetY: 0 };
    const scale = Number(anchor.scale || 1);
    const offsetY = Number(anchor.offsetY || 0);

    const ctx = this.ctx;
    ctx.clearRect(0, 0, sw, sh);
    const dw = sw * scale;
    const dh = sh * scale;
    const dx = (sw - dw) / 2;
    const dy = (sh - dh) + offsetY;
    ctx.drawImage(img, col * sw, row * sh, sw, sh, dx, dy, dw, dh);
  }

  destroy() {
    activePlayers.delete(this);
    observer?.unobserve(this.canvas);
    const staticImg = this.container?.querySelector('img');
    if (staticImg) staticImg.style.opacity = '';
    this.canvas.remove();
  }
}

/** Kiểm tra lá bài có đang dùng tranh full-bleed / skin pack (Medieval, Dark Gothic) không -> tránh sprite cũ đè lên. */
function isSkinStaticPortrait(card) {
  if (!card) return false;
  if (card.dataset.skinPortrait === '1') return true;
  if (typeof getComputedStyle !== 'function') return false;
  const css = getComputedStyle(card);
  const pack = css.getPropertyValue('--lbk-captain-pack').trim().replace(/['"]/g, '');
  if (pack && pack !== 'default') return true;
  return css.getPropertyValue('--lbk-portrait-fit').trim() === 'cover';
}

/** Tự động gắn hoạt ảnh cho mọi lá thuyền trưởng .lbk-captain[data-captain-id] trong một khung DOM. */
export async function hydrateCaptainSprites(root = document, gameSlug = 'loan-bien') {
  if (skipSprites()) return;
  const nodes = [...root.querySelectorAll('.lbk-captain[data-captain-id]')];
  await Promise.all(nodes.map(async (card) => {
    if (isSkinStaticPortrait(card)) return;
    const charId = card.dataset.captainId;
    const portrait = card.querySelector('.lbk-portrait');
    if (!charId || !portrait) return;
    const manifest = await loadCharacterSpriteManifest(charId, gameSlug);
    if (!manifest || !Object.keys(manifest.clips || {}).length) return;
    const player = new CardSpritePlayer(portrait, manifest, { gameSlug });
    await player.start();
  }));
}

/** Gọi từ gameEngine/combatFx khi tướng tung kỹ năng hoặc trúng đòn. */
export function triggerCaptainSpriteAction(cardEl, action = 'skill') {
  const canvas = cardEl?.querySelector?.('.lbk-sprite-canvas');
  return canvas?._lbSpritePlayer?.playAction(action, { returnToIdle: true }) || false;
}
