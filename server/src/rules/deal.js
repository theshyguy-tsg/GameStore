/**
 * Loạn Biển — Xáo và chia bài. Xáo bằng nguồn ngẫu nhiên của hệ điều hành, rồi tách các lá cùng tên nằm sát nhau:
 * bộ gốc có 25/80 lá Khai Hỏa!, xáo thuần thì rất hay rút liền hai lá giống hệt. Số lá mỗi loại không đổi, không ai được ưu tiên.
 */
import { randomInt } from 'node:crypto';

const same = (a, b) => Boolean(a && b && a.nameVi === b.nameVi);

export function shuffle(list) {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = randomInt(i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** Xáo chồng rút: hai lá liền nhau không cùng tên, trừ khi không còn cách xếp. */
export function shuffleDeck(cards) {
  const deck = shuffle(cards);
  const clash = (i) => same(deck[i], deck[i - 1]) || same(deck[i], deck[i + 1]);
  for (let i = 1; i < deck.length; i += 1) {
    if (!same(deck[i], deck[i - 1])) continue;
    for (let tries = 0; tries < 40; tries += 1) {
      const j = randomInt(deck.length);
      if (same(deck[i], deck[j])) continue;
      [deck[i], deck[j]] = [deck[j], deck[i]];
      if (!clash(i) && !clash(j)) break;
      [deck[i], deck[j]] = [deck[j], deck[i]];
    }
  }
  return deck;
}

/** Bài đầu trận: mỗi tên một lá, riêng loại có từ 10 lá trong chồng (Khai Hỏa!, Bẻ Lái!) được tối đa hai. Lá bị bỏ qua trả lại chỗ ngẫu nhiên. */
export function openingHand(deck, size) {
  const total = {};
  for (const c of deck) total[c.nameVi] = (total[c.nameVi] || 0) + 1;
  const hand = [];
  const back = [];
  while (hand.length < size && deck.length) {
    const card = deck.pop();
    const have = hand.filter((c) => same(c, card)).length;
    if (have >= (total[card.nameVi] >= 10 ? 2 : 1)) back.push(card);
    else hand.push(card);
  }
  while (hand.length < size && back.length) hand.push(back.pop());
  for (const card of back) {
    let at = randomInt(deck.length + 1);
    for (let tries = 0; tries < 40 && (same(card, deck[at]) || same(card, deck[at - 1])); tries += 1) at = randomInt(deck.length + 1);
    deck.splice(at, 0, card);
  }
  return hand;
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
