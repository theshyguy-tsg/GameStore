/**
 * Loạn Biển — Thời tiết và thủy quái: lật vào đầu lượt của Đô Đốc, có hiệu lực tới lần lật sau.
 * Hiệu ứng thay luật thường trực (không được bắn, đảo chiều...) được hỏi qua `_weather(id)` / `_monster(id)`.
 */
const isSpade = (c) => c?.suit === 'spades';
const isBlack = (c) => ['spades', 'clubs'].includes(c?.suit);
const lowestHp = (e) => Math.min(...e.livingPlayers().map((p) => p.hp));

/** Việc xảy ra một lần ngay khi lật lá. */
export const ON_REVEAL = {
  hn_daltons(e) {
    for (const p of e.livingPlayers()) {
      const blue = p.inPlay.filter((c) => c.border === 'blue');
      if (!blue.length || e._shielded(p)) continue;
      const lost = blue[Math.floor(Math.random() * blue.length)];
      p.inPlay.splice(p.inPlay.indexOf(lost), 1);
      e._recordDiscard(lost);
      e._log(`${p.name} bị cướp mất ${lost.nameVi}.`);
      e._fx('omen', { to: p.id, text: `Mất ${lost.nameVi}` });
    }
  },
  hn_doctor(e) {
    const low = lowestHp(e);
    for (const p of e.livingPlayers()) if (p.hp === low) e._heal(p, 1);
  },
};

/** Thủy quái bắt xin quẻ: lá nào thì thoát. Người chơi được tự tay rút (gameEngine `_askLuck`). */
export const LUCK_EVENTS = { mo_kraken: (c) => !isSpade(c), mo_whale: (c) => !isSpade(c), mo_siren: (c) => !isSpade(c), mo_dragon: (c) => !isBlack(c) };
const luck = (e, p, id, name) => e._drawCheck(p, LUCK_EVENTS[id], name, id);

/** Việc xảy ra đầu lượt mỗi người. Trả về số máu phải mất, hoặc không trả gì. */
export const ON_TURN = {
  hn_high_noon_final: () => 1,
  hn_ghost_town(e, p) {
    if (e.players.every((x) => x.alive) || !p.hand.length) return;
    e._dropRandom(p);
    e._log(`👻 Ma biển kéo mất 1 lá của ${p.name}.`);
    e._fx('omen', { to: p.id, text: 'Ma kéo mất 1 lá' });
  },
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
