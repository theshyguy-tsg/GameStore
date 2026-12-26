/**
 * Diễn lại những việc vừa xảy ra trên bàn Tắc Kè, theo đúng thứ tự máy chủ ghi (`game.fx`). Máy chủ chờ đủ số `ms` của từng việc rồi mới tính giờ và cho máy đánh.
 * Bàn đã vẽ trạng thái mới từ trước; ở đây chỉ có lá bay, lời nhắn và chuyển động của con tắc kè, nên bỏ qua việc nào thì bàn vẫn đúng.
 */
import { t } from './text/index.js?v=20270131w';
import { cardUrl, BACK } from './art.js?v=20270131w';

const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

export function createFx({ state, sfx, say, showRound, render }) {
  let seen = 0; let queue = Promise.resolve(); let room = '';
  const nameOf = (id) => (id === state.room?.youId ? t('seat.you') : state.room?.game?.players.find((p) => p.id === id)?.name || '');
  const seat = (id) => document.querySelector(`[data-tac-seat="${CSS.escape(id)}"]`);
  const mid = (el) => { const r = el?.getBoundingClientRect(); return r?.width ? [r.left + r.width / 2, r.top + r.height / 2] : null; };

  /** Một lá bay từ chỗ này sang chỗ kia. */
  function fly(src, from, to, { ms = 380, size = 0.5, end = 1, spin = 0, delay = 0 } = {}) {
    const table = document.querySelector('.tac-table'); const [a, b] = [mid(from), mid(to)];
    if (!table || !a || !b || calm()) return;
    const el = document.createElement('img');
    Object.assign(el, { src, className: 'tac-fly', alt: '' });
    table.append(el);
    const at = ([x, y], s, r) => `translate(${x}px, ${y}px) translate(-50%, -50%) rotate(${r}deg) scale(${s})`;
    el.animate([{ transform: at(a, size, -spin), opacity: 0.2 }, { opacity: 1, offset: 0.15 }, { transform: at([(a[0] + b[0]) / 2, Math.min(a[1], b[1]) - 26], (size + end) / 2 + 0.08, spin / 2), offset: 0.55 }, { transform: at(b, end, 0) }], { duration: ms, delay, easing: 'cubic-bezier(.3,.6,.3,1)', fill: 'backwards' }).finished.catch(() => {}).finally(() => el.remove());
  }
  /** Bong bóng trên đầu một người. */
  function shout(id, text, cls = '') {
    const s = seat(id); if (!s) return;
    const el = document.createElement('b');
    el.className = `tac-shout ${cls}`; el.textContent = text;
    s.append(el);
    el.animate([{ transform: 'translate(-50%, 8px) scale(.4)', opacity: 0 }, { transform: 'translate(-50%, 0) scale(1.14)', opacity: 1, offset: 0.16 }, { transform: 'translate(-50%, 0) scale(1)', offset: 0.26 }, { transform: 'translate(-50%, 0) scale(1)', opacity: 1, offset: 0.82 }, { transform: 'translate(-50%, -8px) scale(.96)', opacity: 0 }], { duration: 1500 }).finished.catch(() => {}).finally(() => el.remove());
  }
  const shake = (el) => !calm() && el?.animate([{ transform: 'rotate(0)' }, { transform: 'rotate(-3deg)' }, { transform: 'rotate(3deg)' }, { transform: 'rotate(-2deg)' }, { transform: 'rotate(0)' }], 380);
  const lizard = (move) => { const el = document.querySelector('.tac-con'); if (!el || calm()) return; el.animate(move === 'jump' ? [{ transform: 'translateY(0)' }, { transform: 'translateY(-14px) rotate(-4deg)' }, { transform: 'translateY(0)' }] : [{ transform: 'scale(1)' }, { transform: 'scale(1.12) rotate(5deg)' }, { transform: 'scale(1)' }], { duration: 420, easing: 'ease-out' }); };

  const me = () => state.room?.youId;
  const act = {
    deal() { sfx('tac_deal', 'card_draw'); for (const p of state.room.game.players) if (p.id !== me()) for (let i = 0; i < 4; i += 1) fly(BACK, document.querySelector('.tac-deck'), seat(p.id), { size: 0.7, end: 0.3, delay: i * 110, spin: 20 }); },
    play(e) {
      sfx('tac_play', 'play_confirm');
      if (e.from !== me()) fly(cardUrl(e.card), seat(e.from), document.querySelector('.tac-pile'), { spin: 24 });
      if (!e.card.c) lizard('jump');
      if (e.jump) { shout(e.from, t('say.jump', { name: '' }).trim(), 'is-hot'); say(t('say.jump', { name: nameOf(e.from) })); }
    },
    draw(e) {
      sfx('tac_draw', 'card_draw');
      if (e.to !== me()) for (let i = 0; i < Math.min(4, e.count); i += 1) fly(BACK, document.querySelector('.tac-deck'), seat(e.to), { size: 0.7, end: 0.3, delay: i * 90, spin: 14 });
      if (e.why !== 'draw') { shake(seat(e.to)); shout(e.to, `+${e.count}`, 'is-bad'); if (e.why === 'storm') say(t('say.storm')); if (e.why === 'debt') say(t('say.plus', { name: nameOf(e.to), n: e.count })); }
    },
    skip(e) { say(t('say.skip', { name: nameOf(e.to) })); shake(seat(e.to)); },
    /** Vòng mũi tên đã quay theo trạng thái mới; ở đây cả vòng sáng lên lần lượt theo chiều vừa đổi. */
    reverse(e) {
      say(t('say.reverse')); sfx('tac_deal', 'card_draw'); lizard('spin'); if (calm()) return;
      const list = [...document.querySelectorAll('.tac-arrow svg')]; if (e.dir < 0) list.reverse();
      list.forEach((a, i) => a.animate([{ scale: '1' }, { scale: '1.9' }, { scale: '1' }], { duration: 420, delay: 160 + (i * 420) / list.length, easing: 'ease-out' }));
    },
    shed(e) { say(t('say.shed', { name: nameOf(e.from), n: e.count, color: t(`color.${e.color}`) })); for (let i = 0; i < Math.min(5, e.count); i += 1) fly(BACK, seat(e.from), document.querySelector('.tac-pile'), { delay: i * 70, spin: 30 }); },
    gift(e) { say(t('say.gift', { name: nameOf(e.from), to: nameOf(e.to) })); fly(BACK, seat(e.from), seat(e.to), { ms: 600, size: 0.4, end: 0.4 }); },
    swap(e) { say(t('say.swap', { name: nameOf(e.a), to: nameOf(e.b) })); for (let i = 0; i < 3; i += 1) { fly(BACK, seat(e.a), seat(e.b), { ms: 640, size: 0.4, end: 0.4, delay: i * 60 }); fly(BACK, seat(e.b), seat(e.a), { ms: 640, size: 0.4, end: 0.4, delay: i * 60 }); } },
    rotate(e) { say(t('say.rotate')); const list = [...document.querySelectorAll('[data-tac-seat]')]; list.forEach((s, i) => fly(BACK, s, list[(i + e.dir + list.length) % list.length], { ms: 700, size: 0.4, end: 0.4 })); },
    reshuffle() { sfx('tac_deal', 'card_draw'); },
    shield(e) { say(t('say.shield', { name: nameOf(e.from), n: e.count, to: nameOf(e.to) })); fly(cardUrl({ k: 'khien' }), seat(e.from), seat(e.to), { ms: 700, size: 0.5, end: 0.5 }); shake(seat(e.to)); },
    doubt(e) { say(t(e.guilty ? 'say.guilty' : 'say.innocent', { name: nameOf(e.by), to: nameOf(e.to) }), 3000); shake(seat(e.guilty ? e.to : e.by)); },
    call(e) { sfx('tac_call', 'turn_start'); shout(e.from, t('act.call'), 'is-hot'); lizard('spin'); },
    caught(e) { say(t('say.caught', { name: nameOf(e.by), to: nameOf(e.to) })); },
    round(e) { showRound(e); sfx(e.winnerId === me() ? 'win' : 'ui_tap'); },
    end(e) { setTimeout(() => sfx(!state.room.game.players.some((p) => p.id === me()) || e.winnerId === me() ? 'win' : 'lose'), 300); },
  };

  /** Có việc mới thì diễn lần lượt. Vừa vào bàn, vừa quay lại tab hoặc dồn quá nhiều thì bỏ qua phần cũ. */
  return function run(prev, next, code) {
    const list = next.fx || []; const last = list.at(-1)?.n || 0;
    if (room !== code || last < seen) { room = code; seen = prev || next.turnSeq > 1 || last > 3 ? last : 0; if (seen) return; }
    const fresh = list.filter((e) => e.n > seen); seen = last;
    if (!fresh.length) return;
    const heavy = fresh.length > 8;
    for (const e of fresh) {
      if (heavy && !['round', 'end', 'play'].includes(e.k)) continue;
      queue = queue.then(async () => { if (state.room?.game?.kind !== 'tac_ke' || document.hidden) return; act[e.k]?.(e); await wait(Math.min(900, (e.ms || 0) * 0.75)); });
    }
    queue = queue.then(render);
  };
}
