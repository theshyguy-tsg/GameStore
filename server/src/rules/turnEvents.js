import { shuffle } from './deal.js';

// Cả sự kiện lẫn Thủy Quái đều rút từ cuối mảng, lá kết ở đáy.
export function eventPile(list) {
  return [...list.filter((ev) => ev.final), ...shuffle(list.filter((ev) => !ev.final))];
}

const isSpade = (c) => c?.suit === 'spades';
const isBlack = (c) => ['spades', 'clubs'].includes(c?.suit);

/** Thủy quái bắt xin quẻ: lá nào thì thoát. Người chơi được tự tay rút (gameEngine `_askLuck`). */
const LUCK_EVENTS = { mo_kraken: (c) => !isSpade(c), mo_whale: (c) => !isSpade(c), mo_siren: (c) => !isSpade(c), mo_dragon: (c) => !isBlack(c) };
const luck = (e, p, id, name) => e._drawCheck(p, LUCK_EVENTS[id], name, id);

/** Việc xảy ra đầu lượt mỗi người. Trả về số máu phải mất, hoặc không trả gì. */
const ON_TURN = {
  mo_kraken(e, p, name) {
    const hit = isSpade(luck(e, p, 'mo_kraken', name));
    if (!hit || !p.inPlay.length) return;
    const [lost] = p.inPlay.splice(Math.floor(Math.random() * p.inPlay.length), 1);
    e._recordDiscard(lost);
    e._log(`${name} cuốn mất ${lost.nameVi} của ${p.name}!`);
    e._fx('grab', { to: p.id, card: lost.id });
  },
  mo_whale: (e, p, name) => (isSpade(luck(e, p, 'mo_whale', name)) ? 1 : 0),
  mo_siren(e, p, name) {
    const suit = luck(e, p, 'mo_siren', name)?.suit;
    if (suit === 'hearts') e._heal(p, 1);
    if (suit === 'spades') {
      p.noShot = true;
      e._log(`${p.name} mê tiếng hát, lượt này không bắn được.`);
      e._fx('omen', { to: p.id, text: 'Mê tiếng hát, cấm bắn' });
    }
  },
  mo_dragon: (e, p, name) => (isBlack(luck(e, p, 'mo_dragon', name)) ? 1 : 0),
};

export function monsterTurn(e, player) {
  const event = e.activeMonster;
  if (!event || e._shielded(player)) return undefined;
  if (LUCK_EVENTS[event.id] && e._askLuck(player, event.id, event.nameVi, LUCK_EVENTS[event.id])) return 'wait';
  const lost = ON_TURN[event.id]?.(e, player, event.nameVi);
  if (lost) return eventDamage(e, player, event, lost);
}

export function eventDamage(e, player, event, lost) {
  e._log(`${event.nameVi} đánh vào tàu ${player.name}!`);
  e._fx('omen', { to: player.id, text: event.nameVi });
  return e._turnDamage(player, lost);
}
