/**
 * Diễn một phát bắn: đạn gang bay vòng cung từ tàu người bắn sang biển bên kia, rồi nổ hoặc bắn cột nước. Dùng máy vẽ hiệu ứng chung (fx-stage.js).
 * Vết trên biển được giấu tới lúc đạn chạm. Máy chủ chờ đủ thời gian của việc này rồi mới cho đi tiếp (SHOW trong engine.js).
 */
import { burst, embers, flash, isCalm, play, preloadFx, ring, shoot, splinters } from '../loan-bien/fx/fx-stage.js?v=20270131w';
import { cellName, keyOf } from './geo.js?v=20270131w';
import { t } from './text/index.js?v=20270131w';

const FLY = 620;
export function createFx({ state, sfx, say, fxUrl, redraw }) {
  let seen = -1; const hidden = new Set(); // 'side:x,y' đang chờ đạn rơi
  const nameOf = (id) => state.room?.game?.players.find((p) => p.id === id)?.name || '';
  const sea = (side) => document.querySelector(`.bt-sea.is-${side} .bt-water`);
  const spot = (side, x, y) => { const el = sea(side); const r = el?.getBoundingClientRect(); const n = state.room.game.size; return r?.width ? { x: r.left + ((x + 0.5) / n) * r.width, y: r.top + ((y + 0.5) / n) * r.height, u: r.width / n } : null; };
  const muzzle = (side) => { const el = sea(side) || document.querySelector('.bt-table'); const r = el?.getBoundingClientRect(); return r ? { x: r.left + r.width / 2, y: r.top + r.height * 0.7 } : { x: innerWidth / 2, y: innerHeight }; };
  const word = { hit: 'say.hit', miss: 'say.miss', armor: 'say.armor', swirl: 'say.swirl', mine: 'say.mine' };

  function land(side, c, last) {
    const p = spot(side, c.x, c.y); hidden.delete(`${side}:${keyOf(c.x, c.y)}`); redraw();
    if (p) {
      const u = Math.max(26, p.u);
      if (c.result === 'miss' || c.result === 'swirl') { play('splash', { x: p.x, y: p.y - u * 0.35, size: u * 2.5, ms: 760 }); ring({ x: p.x, y: p.y, r: u * 0.95, ms: 620, color: '226,244,246', width: 3 }); sfx('bt_splash', 'poke_rum'); } else {
        flash({ x: p.x, y: p.y, r: u * 2.2 }); play('blast', { x: p.x, y: p.y - u * 0.15, size: u * (c.sunk ? 4.2 : 2.9), ms: c.sunk ? 980 : 720 }); splinters({ x: p.x, y: p.y, n: c.sunk ? 14 : 7, speed: 240 }); embers({ x: p.x, y: p.y, r: u * 0.7, n: c.sunk ? 18 : 9 }); sfx('bt_boom', 'poke_cannon');
        const water = sea(side); if (!isCalm()) water?.closest('.bt-sea')?.animate([{ translate: '0 0' }, { translate: `${c.sunk ? 7 : 4}px -3px` }, { translate: '-4px 3px' }, { translate: '0 0' }], { duration: c.sunk ? 420 : 260 });
        if (c.sunk) { navigator.vibrate?.(side === 'own' ? [60, 40, 90] : 60); setTimeout(() => { const q = spot(side, c.x, c.y); if (q) { play('smoke', { x: q.x, y: q.y - u, size: u * 3.4, ms: 1200, rise: 40, grow: 0.7 }); burst({ x: q.x, y: q.y, k: 0.8 }); } }, 260); }
      }
    }
    if (last && c.beacon) say(t('say.beacon')); else if (last) say(c.sunk ? t('say.sunk', { ship: c.sunk }) : t(word[c.result] || 'say.miss'));
  }

  /** `ev`: việc máy chủ vừa báo. `mine`: mình là người làm. */
  function run(ev, mine, shipName) {
    if (!ev || ev.seq === seen) return; const first = seen < 0; seen = ev.seq; if (first && ev.seq > 1) return;
    const side = mine ? 'foe' : 'own'; const shots = (ev.cells || []).filter((c) => word[c.result]).map((c) => ({ ...c, sunk: c.sunk ? shipName(c.sunk) : null, beacon: ev.beaconBonus }));
    if (ev.kind !== 'fire') { const cap = state.room.game.players.find((p) => p.id === ev.by)?.captainId; if (cap) say(t('say.used', { name: nameOf(ev.by), skill: t(`cap.${cap}.skill`) })); sfx('bt_skill', 'turn_start'); }
    if (!shots.length) { if (ev.kind === 'scan' && ev.cells?.length) { const c = ev.cells[0]; const p = spot('foe', c.x, c.y); if (p) { flash({ x: p.x, y: p.y, r: p.u * 3.4, ms: 700, color: '255,226,150', alpha: 0.9 }); ring({ x: p.x, y: p.y, r: p.u * 2, ms: 700 }); } } return; }
    preloadFx(fxUrl);
    if (isCalm() || document.hidden) { shots.forEach((c, i) => land(side, c, i === shots.length - 1)); return; }
    for (const c of shots) hidden.add(`${side}:${keyOf(c.x, c.y)}`);
    sfx('bt_fire', 'poke_cannon');
    const from = muzzle(mine ? 'own' : 'foe'); play('muzzle', { x: from.x, y: from.y, size: 90, ms: 300 });
    shots.forEach((c, i) => { const p = spot(side, c.x, c.y); if (!p) return land(side, c, i === shots.length - 1); shoot('ball', from, p, { ms: FLY, delay: i * 130, size: Math.max(16, Math.min(30, p.u * 0.42)), land: () => land(side, c, i === shots.length - 1) }); setTimeout(() => { if (hidden.has(`${side}:${keyOf(c.x, c.y)}`)) land(side, c, i === shots.length - 1); }, FLY + i * 130 + 500); });
  }
  return { run, waiting: (side, k) => hidden.has(`${side}:${k}`), reset() { seen = -1; hidden.clear(); }, cellName };
}
