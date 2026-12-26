/**
 * Phòng chờ — ai bấm Sẵn sàng thì quầng khí xanh bốc quanh ảnh, chữ V dập xuống rồi thu về góc ảnh. Hủy thì chữ V nứt đôi rơi xuống.
 * Vẽ trên tấm canvas chung của hiệu ứng trận, nằm ngoài hàng ghế: khung tên là chỗ của giao diện mua trong cửa hàng, không đụng tới.
 */
import { add, easeOut, embers, extraImage, flash, frame, isCalm, play, preloadFx, ring, sparks, streaks } from '../games/loan-bien/fx/fx-stage.js?v=20270131w';

const SHOW_MS = 1250; // chữ V to đứng giữa ảnh rồi thu về góc
const BREAK_MS = 900;

export function createReadyFx({ fxUrl, tickUrl, sfx }) {
  let room = null;
  let seen = new Map(); // người -> đang sẵn sàng hay không
  const since = new Map(); // người -> lúc vừa đổi, để dấu ở góc chỉ hiện khi chữ V to đã về tới

  const isReady = (p) => Boolean(p.ready && (p.isBot || p.link === 'here'));
  const avatarOf = (id) => document.querySelector(`[data-wr-seat="${CSS.escape(id)}"] .tb-wr-av-wrap`)?.getBoundingClientRect();

  /** Dấu V nhỏ ở góc ảnh. Chủ phòng cầm chìa khóa nên không cần. */
  function badge(p, isHost) {
    if (isHost || !isReady(p)) return '';
    const age = performance.now() - (since.get(p.id) ?? -1e6);
    return `<img class="wr-tick" src="${tickUrl}" alt="" ${age < SHOW_MS && !isCalm() ? `style="animation: wr-tick-in 220ms ${Math.round(SHOW_MS - 60 - age)}ms both"` : ''} />`;
  }

  function ready(id) {
    const r = avatarOf(id);
    if (!r) return;
    const x = r.left + r.width / 2;
    const y = r.top + r.height / 2;
    const u = r.width;
    const url = extraImage(tickUrl);
    sfx('heal');
    flash({ x, y, r: u * 1.7, ms: 520, color: '60,230,160', alpha: 0.8 });
    play('aura', { x, y, size: u * 2.36, ms: 1150 });
    play('aura', { x, y, size: u * 2.36, ms: 950, glow: true, alpha: 0.55 });
    ring({ x, y, r: u * 1.25, ms: 520, delay: 130, width: 7, color: '80,240,170' });
    streaks({ x, y, r: u * 1.35, n: 14, delay: 130, tone: 'verdant' });
    embers({ x, y, r: u * 0.75, n: 16, delay: 120, tone: 'verdant', rise: 62 });
    const to = { x: r.right - 5, y: r.bottom - 5 };
    add({
      ms: SHOW_MS, exact: true,
      draw(c, t) {
        const pop = t < 0.13 ? 2.3 - 1.4 * easeOut(t / 0.13) : t < 0.24 ? 0.9 + 0.1 * ((t - 0.13) / 0.11) : 1;
        const fly = t < 0.72 ? 0 : easeOut((t - 0.72) / 0.28);
        const size = u * 0.98 * pop * (1 - fly) + 25 * fly;
        c.globalAlpha = Math.min(1, t * 12);
        c.translate(x + (to.x - x) * fly, y + (to.y - y) * fly);
        c.shadowColor = 'rgba(30,240,150,0.95)';
        c.shadowBlur = 26 * (1 - fly * 0.8);
        frame(c, url, 0, size, size);
      },
    });
  }

  function cancel(id) {
    const r = avatarOf(id);
    if (!r) return;
    const x = r.right - 5;
    const y = r.bottom - 5;
    const url = extraImage(tickUrl);
    sfx('ui_tap');
    flash({ x, y, r: r.width * 0.8, ms: 260, color: '255,96,70', alpha: 0.7 });
    ring({ x, y, r: r.width * 0.62, ms: 380, width: 5, color: '255,120,90' });
    sparks({ x, y, n: 12, speed: 260, ms: 520, hot: '190,255,225', cold: '40,150,105' });
    play('smoke', { x, y: y - 6, size: r.width * 1.2, ms: 900, rise: 22, alpha: 0.7, grow: 0.4 });
    add({ // hai mảnh chữ V rời nhau, xám dần khi rơi
      ms: BREAK_MS, exact: true,
      draw(c, t) {
        for (const s of [-1, 1]) {
          const S = 34;
          c.save();
          c.globalAlpha = 1 - t ** 2;
          c.filter = `grayscale(${Math.min(1, t * 2)}) brightness(${1 - t * 0.35})`;
          c.translate(x + s * 26 * easeOut(t), y - 20 * Math.sin(Math.min(1, t * 1.6) * Math.PI) * (1 - t) + 64 * t * t);
          c.rotate(s * 1.5 * t);
          c.beginPath();
          c.moveTo(-1, -S); c.lineTo(3, -5); c.lineTo(-3, 3); c.lineTo(2, S); c.lineTo(s * S, S); c.lineTo(s * S, -S); // vết nứt gãy khúc
          c.closePath();
          c.clip();
          frame(c, url, 0, S, S);
          c.restore();
        }
      },
    });
  }

  /** Gọi trước mỗi lần vẽ phòng chờ. Trả về hàm diễn, chạy sau khi hàng ghế đã nằm đúng chỗ. */
  function track(r) {
    preloadFx(fxUrl);
    const now = new Map(r.players.filter((p) => p.id !== r.hostId).map((p) => [p.id, isReady(p)]));
    const changed = room === r.roomCode ? [...now].filter(([id, on]) => seen.has(id) && seen.get(id) !== on) : [];
    room = r.roomCode;
    seen = now;
    for (const [id] of changed) since.set(id, performance.now());
    return () => { if (!isCalm() && !document.hidden) for (const [id, on] of changed) (on ? ready : cancel)(id); };
  }

  return { badge, track };
}
