/**
 * Phòng chờ — mời ai ra khỏi phòng thì chiếc ủng hải tặc quét vào, ảnh người đó xoay tít bay khỏi ghế, để lại khói và tia lửa.
 * Điện thoại: hàng ghế sát mép trái nên không có chỗ cho ủng vung từ bên trái. Ủng quét từ bên phải sang, người bị đá đập vào mép màn hình
 * rồi nảy ngược lên, bay chéo hết bề ngang màn. Các hàng phía dưới giữ nguyên chỗ tới lúc trúng đòn rồi mới dồn lên.
 * Cùng máy vẽ và cách xếp lớp với hiệu ứng Sẵn sàng (ready-fx.js). Máy chủ báo trước bằng tin `room_kick` nên còn kịp ghi lại chỗ ngồi.
 */
import { add, easeOut, embers, extraImage, flash, frame, freeze, imageOf, isCalm, isEco, play, preloadFx, ring, sparks, streaks } from '../games/loan-bien/fx/fx-stage.js?v=20270131w';
import { quip } from '../games/loan-bien/quips.js?v=20270131w';

const HIT_MS = 330;

export function createKickFx({ fxUrl, bootUrl, sfx, say }) {
  const waiting = []; // đã nhận tin, chờ vẽ lại phòng xong thì diễn

  /** Gọi ngay khi nhận tin, lúc hàng ghế còn trên màn hình. */
  function note({ playerId, n = Date.now() }) {
    const seat = document.querySelector(`[data-wr-seat="${CSS.escape(playerId)}"]`);
    const face = seat?.querySelector('.tb-wr-av-wrap');
    const box = face?.getBoundingClientRect();
    if (!box?.width || isCalm() || document.hidden) return;
    preloadFx(fxUrl);
    const rows = [...document.querySelectorAll('.pirate-seat-list > .pirate-seat')];
    waiting.push({ at: rows.indexOf(seat), box, row: seat.getBoundingClientRect(), face: extraImage(face.querySelector('img')?.currentSrc || ''), boot: extraImage(bootUrl), n });
  }

  function kick({ at: index, box, row, face, boot, n }) {
    const u = Math.max(46, box.width);
    const x = box.left + box.width / 2;
    const size = u * 2.5;
    const tight = x < size * 1.1; // bên trái không đủ chỗ cho chiếc ủng
    // Màn thấp: hàng ghế có thể nằm khuất sau thanh dưới, nên diễn ở chỗ nhìn thấy được
    const y = Math.max(size * 0.5, Math.min(box.top + box.height / 2, innerHeight - 96 - u * 0.5));
    // Hàng dưới đứng yên cho tới lúc trúng đòn, để thấy đúng ai vừa bay khỏi ghế
    if (index >= 0) [...document.querySelectorAll('.pirate-seat-list > .pirate-seat')].slice(index).forEach((el) => el.animate([{ transform: `translateY(${row.height + 6}px)` }, { transform: 'none' }], { duration: 300, delay: HIT_MS + 240, easing: 'cubic-bezier(0.3, 0, 0.2, 1)', fill: 'backwards' }));
    sfx('card_play');
    // Ủng quét theo vòng cung từ dưới trái lên, có bóng mờ kéo theo, đá xong khựng rồi rút về
    add({
      ms: 1150, exact: true,
      draw(c, t) {
        const ms = t * 1150;
        const go = Math.min(1, ms / HIT_MS);
        const back = Math.max(0, (ms - HIT_MS - 170) / 520);
        const at = (k) => { const e = k * k * (1.9 - 0.9 * k); return { x: x - size * 0.66 - (1 - e) * u * 3.2, y: y + size * 0.16 + (1 - e) * u * 2.1, r: (1 - e) * 1.15 }; };
        if (tight) { c.translate(2 * x, 0); c.scale(-1, 1); } // soi gương qua người bị đá
        const one = (k, alpha) => { const p = at(k); c.save(); c.globalAlpha = alpha; c.translate(p.x - back * u * 2.4, p.y + back * back * u * 1.5); c.rotate(p.r + back * 0.5); frame(c, boot, 0, size, size); c.restore(); };
        const alpha = Math.min(1, t * 14) * (1 - Math.min(1, back) ** 2);
        if (go < 1) for (let i = 3; i > 0; i -= 1) one(Math.max(0, go - i * 0.07), 0.14 * (4 - i) * alpha);
        c.shadowColor = 'rgba(0,0,0,0.55)'; c.shadowBlur = 14; c.shadowOffsetY = 9;
        one(go, alpha);
      },
    });
    // Trúng: lóe, chấn động, tia lửa, khói; ảnh người đó bật khỏi ghế
    setTimeout(() => {
      sfx('hit');
      freeze(80);
      flash({ x, y, r: u * 1.1, ms: 130, color: '255,255,255', alpha: 1 });
      flash({ x, y, r: u * 2.6, ms: 460, color: '255,170,70', alpha: 0.75 });
      ring({ x, y, r: u * 1.7, ms: 460, width: 9, color: '255,224,150' });
      streaks({ x, y, r: u * 2, n: 18 });
      sparks({ x, y, n: 26, speed: 620, dir: tight ? -2.6 : -0.5, spread: 1.7, ms: 700 });
      embers({ x, y, r: u, n: 16, rise: 70 });
      for (const [dx, dy, k] of [[0, 0.1, 2.3], [-0.5, 0.35, 1.7], [0.6, 0.3, 1.9]]) play('smoke', { x: x + dx * u, y: y + dy * u, size: u * k, ms: 1200, rise: 26, alpha: 0.85, grow: 0.7, rot: dx * 3 });
      say({ x: tight ? innerWidth * 0.6 : Math.min(innerWidth - 90, x + u * 1.5), y: tight ? y + u * 0.1 : y - u * 0.4, text: quip('kick', n), kind: 'kick' });
      document.querySelector('.pirate-room-card')?.animate([{ transform: 'none' }, { transform: 'translate(9px, -4px)' }, { transform: 'translate(-6px, 3px)' }, { transform: 'translate(3px, 0)' }, { transform: 'none' }], { duration: 420, easing: 'ease-out' });
      let puff = 0;
      const wall = u * 0.46; // mép trái màn hình, nơi người bị đá đập vào
      const DASH = 0.13;
      if (tight) setTimeout(() => { flash({ x: 4, y: y - u * 0.2, r: u * 1.5, ms: 260, color: '255,236,190', alpha: 0.9 }); ring({ x: 6, y: y - u * 0.2, r: u * 1.1, ms: 380, width: 6, color: '255,224,150' }); sparks({ x: 8, y: y - u * 0.2, n: 14, speed: 420, dir: -0.4, spread: 1.6, ms: 520 }); }, DASH * 1000);
      /** Đường bay. Máy tính: một vòng cung. Điện thoại: lao vào mép trái rồi nảy lên, bay hết bề ngang. */
      const path = (s) => {
        if (!tight) return [x + (innerWidth * 0.30 + 330) * s, y - 760 * s + 860 * s * s];
        if (s < DASH) return [x + (wall - x) * (s / DASH), y - u * 0.2 * (s / DASH)];
        const q = (s - DASH) / 1.12;
        const high = Math.min(y - 70, innerHeight * 0.34);
        return [wall + (innerWidth + u - wall) * q, y - u * 0.2 - 2.5 * high * q * (1 - q * 0.62)];
      };
      add({
        ms: 1500, exact: true,
        draw(c, t) {
          const s = t * 1.5;
          const [px, py] = path(s);
          if (s - puff > (isEco() ? 0.12 : 0.065) && t < 0.75) { puff = s; play('smoke', { x: px, y: py, size: u * (1.15 - t * 0.5), ms: 640, alpha: 0.55, grow: 0.7, rot: s * 9 }); }
          const k = u * (1 + 0.45 * Math.sin(Math.min(1, t * 1.7) * Math.PI)) * (1 - 0.45 * t);
          c.translate(px, py);
          c.rotate(tight ? (s < DASH ? -s * 9 : s * 11) : s * 13);
          c.globalAlpha = Math.min(1, (1 - t) * 4);
          c.shadowColor = 'rgba(0,0,0,0.6)'; c.shadowBlur = 16; c.shadowOffsetY = 8;
          c.fillStyle = '#c9963e'; c.beginPath(); c.roundRect(-k * 0.56, -k * 0.56, k * 1.12, k * 1.12, k * 0.14); c.fill();
          c.shadowColor = 'transparent';
          c.fillStyle = '#163748'; c.beginPath(); c.roundRect(-k * 0.5, -k * 0.5, k, k, k * 0.1); c.fill();
          if (imageOf(face)) { c.clip(); frame(c, face, 0, k, k); }
        },
      });
    }, HIT_MS);
    // Vệt sáng quét dọc hàng ghế vừa trống
    setTimeout(() => add({ ms: 520, exact: true, draw(c, t) { const w = row.width * 0.32; const cx = row.left + (row.width + w) * easeOut(t) - w; const g = c.createLinearGradient(cx, 0, cx + w, 0); g.addColorStop(0, 'rgba(255,214,130,0)'); g.addColorStop(0.6, `rgba(255,226,160,${0.5 * (1 - t)})`); g.addColorStop(1, 'rgba(255,214,130,0)'); c.globalCompositeOperation = 'lighter'; c.beginPath(); c.rect(row.left, row.top, row.width, row.height); c.clip(); c.fillStyle = g; c.fillRect(cx, row.top, w, row.height); } }), HIT_MS + 40);
  }

  return { note, flush: () => { for (const k of waiting.splice(0)) kick(k); } };
}
