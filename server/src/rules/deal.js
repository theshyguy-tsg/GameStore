import { randomInt } from 'node:crypto';

export function shuffle(list) {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = randomInt(i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

// Giữ nguyên thứ tự sau khi xáo Fisher–Yates, kể cả khi có lá trùng tên.
export const shuffleDeck = shuffle;

export function openingHand(deck, size) {
  return deck.splice(-size, size).reverse();
}

/** Chỗ ngồi ván mới: xáo lại cả bàn, chọn cách xếp có ít cặp ngồi cạnh nhau như ván trước nhất. `last`: thứ tự ghế ván trước. */
export function seatOrder(players, last = []) {
  const pair = (a, b) => (a < b ? `${a}|${b}` : `${b}|${a}`);
  const old = new Set(last.map((id, i) => pair(id, last[(i + 1) % last.length])));
  const repeats = (list) => list.filter((p, i) => old.has(pair(p.id, list[(i + 1) % list.length].id))).length;
  let best = shuffle(players);
  for (let tries = 0; tries < 400 && repeats(best); tries += 1) {
    const next = shuffle(players);
    if (repeats(next) < repeats(best)) best = next;
  }
  return best;
}
