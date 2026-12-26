/**
 * Loạn Biển — Bài được hưởng thì chính người đó bấm lấy.
 *
 * Kỹ năng nào cho rút, lấy hay nhặt bài giữa chừng (trúng đòn rút bài, hết bài rút 1 lá, nhặt bài tàu chìm…) không tự đưa bài
 * lên tay mà gọi `addClaim`. Xử lý xong nước vừa đi, máy chủ gọi `offerClaims`: việc đang chờ được cất lại, người được hưởng thấy
 * nút của mình, bấm xong thì việc cũ chạy tiếp đúng chỗ. Máy đánh, trận mô phỏng (`askLuck` tắt) và người hết giờ thì nhận ngay.
 *
 * Một phần bài: { kind, n, from, cards, skill, label, log, trigger }
 *   kind   draw rút từ chồng bài, steal lấy trên tay `from`, gear lấy trước mặt `from`, loot nhận sẵn `cards`
 *   skill  thuyền trưởng cho phần này (null là luật chung)
 */
import { takeCard } from './effects.js';

const live = (e, id) => e.players.find((p) => p.id === id);

/** `auto`: phần thưởng ai cũng hưởng như nhau, không có gì để chọn, nên vào tay luôn chứ không bắt bấm. */
export function addClaim(e, player, { auto = false, ...claim }) {
  e.claims ||= [];
  const c = { n: 1, from: null, cards: null, skill: null, label: '', log: '', trigger: null, ...claim, playerId: player.id };
  if (auto || !e.askLuck || player.isBot) return void run(e, player, c);
  const same = c.kind === 'draw' && e.claims.find((x) => x.kind === 'draw' && x.playerId === c.playerId && x.skill === c.skill);
  if (same) same.n += c.n;
  else e.claims.push({ ...c, id: (e._claimSeq = (e._claimSeq || 0) + 1) });
}
/** Đã có phần này đang chờ chưa: hết bài mà chưa kịp bấm thì không cộng thêm lần nữa. */
export const hasClaim = (e, player, skill) => Boolean(e.claims?.some((c) => c.playerId === player.id && c.skill === skill));

function run(e, p, c, choice = {}) {
  let got = 0;
  if (c.kind === 'draw') {
    const cards = e._drawMany(c.n);
    p.hand.push(...cards);
    got = cards.length;
  } else if (c.kind === 'loot') {
    p.hand.push(...c.cards);
    got = c.cards.length;
  } else {
    const from = live(e, c.from);
    const zone = c.kind === 'steal' ? 'hand' : 'inPlay';
    for (let i = 0; from && i < c.n && from[zone].length; i += 1) {
      const card = takeCard(e, from, { zone, choice: choice.cardUid ? { zone, cardUid: choice.cardUid } : null });
      if (!card) break;
      p.hand.push(zone === 'inPlay' ? e._clean(card) : card);
      e._fx('take', { from: from.id, to: p.id, ...(zone === 'inPlay' && { card: card.id }) });
      got += 1;
    }
  }
  if (!got) return;
  if (c.log) e._log(c.log);
  if (c.trigger) e._emitSkillTrigger(p, ...c.trigger);
}

/** Đưa phần bài đầu hàng cho người được hưởng. Gọi sau mỗi nước đi, trước khi máy đánh hay đồng hồ chạy tiếp. */
export function offerClaims(e) {
  if (e.phase === 'finished') { // trận xong: bài chưa kịp nhận về chồng bỏ
    for (const c of e.claims || []) for (const card of c.cards || []) e._recordDiscard(card);
    e.claims = [];
    return;
  }
  while (e.claims?.length && e.pending?.type !== 'claim') {
    const c = e.claims[0];
    const p = live(e, c.playerId);
    if (!p?.alive || p.isBot) {
      e.claims.shift();
      if (p?.alive) run(e, p, c);
      else for (const card of c.cards || []) e._recordDiscard(card); // chìm trước khi kịp nhận
      continue;
    }
    const from = c.from && live(e, c.from);
    if (c.from && c.kind !== 'loot' && !from?.[c.kind === 'steal' ? 'hand' : 'inPlay'].length) { e.claims.shift(); continue; } // tới lúc nhận thì họ đã hết bài
    e.pending = { type: 'claim', targetId: p.id, claimId: c.id, resume: { phase: e.phase, pending: e.pending } };
    e.phase = 'awaiting_response';
  }
}

export function takeClaim(e, playerId, choice = {}) {
  if (e.phase !== 'awaiting_response' || e.pending?.type !== 'claim' || e.pending.targetId !== playerId) return { ok: false, error: 'Không có bài nào đang chờ bạn lấy.' };
  const c = e.claims.shift();
  Object.assign(e, e.pending.resume);
  run(e, live(e, playerId), c, choice);
  return { ok: true };
}

/** Phần gửi cho trình duyệt: không kèm việc đang cất lại hay mã lá bài. Lá trước mặt thì ai cũng thấy sẵn nên gửi đủ để chọn. */
export function claimView(e, viewerId) {
  const { type, targetId, claimId } = e.pending;
  const c = e.claims[0];
  const from = c.from && live(e, c.from);
  return {
    type, targetId, claimId, kind: c.kind, n: c.kind === 'steal' ? Math.min(c.n, from?.hand.length || 0) : c.n, skill: c.skill, label: c.label,
    from: from ? { id: from.id, name: from.name, handCount: from.hand.length } : null,
    cards: c.kind === 'gear' ? from.inPlay : c.kind === 'loot' && viewerId === targetId ? c.cards : null,
  };
}
