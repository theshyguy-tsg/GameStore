/**
 * Loạn Biển — "Người chơi đang định làm gì": lá hoặc kỹ năng đang chọn, còn phải bỏ kèm mấy lá, nhắm được ai.
 * Không chứa luật: mọi câu trả lời đọc từ `g.options` do máy chủ gửi, nên thêm lá mới không phải sửa giao diện.
 */
const ANSWERABLE = new Set(['attack', 'aoe_dodge', 'aoe_quickdraw', 'duel']);

/** `ui`: { cardUid, ability, picked[], discarding } */
export function readIntent(g, me, ui) {
  const opts = g.options || { mode: 'wait', cards: {}, inPlay: {}, abilities: [] };
  const base = { kind: null, opt: null, card: null, need: 0, picked: [], targets: null, reason: '', opts };
  const inHand = (uid) => me.hand.some((c) => c.uid === uid);
  const picked = (ui.picked || []).filter(inHand);

  if (ui.discarding && opts.mode === 'turn') {
    // Cuối lượt: `picked` là những lá GIỮ LẠI, `drop` là phần còn lại sẽ bỏ.
    const need = me.handLimit;
    const kept = picked.slice(0, need);
    if (me.hand.length > need) return { ...base, kind: 'discard', need, picked: kept, drop: me.hand.map((c) => c.uid).filter((uid) => !kept.includes(uid)) };
  }
  if (ui.ability) {
    const opt = (opts.abilities || [])[0];
    if (opt?.ok) {
      const mine = picked.slice(0, opt.cards);
      return { ...base, kind: 'ability', opt, need: opt.cards, picked: mine, targets: mine.length >= opt.cards ? opt.targets : null };
    }
  }
  for (const [kind, list] of [['card', me.hand], ['inPlay', me.inPlay]]) {
    const card = list.find((c) => c.uid === ui.cardUid);
    if (!card) continue;
    const opt = (kind === 'card' ? opts.cards : opts.inPlay)?.[card.uid];
    if (!opt) break;
    const need = opt.ok ? opt.cost || 0 : 0;
    const mine = picked.filter((uid) => uid !== card.uid).slice(0, need);
    return { ...base, kind, opt, card, need, picked: mine, reason: opt.ok ? '' : opt.reason || '', targets: opt.ok && mine.length >= need ? opt.targets : null };
  }
  return base;
}

export const isPicking = (it) => it.need > 0 && it.picked.length < it.need;
/** Đã đủ mọi thứ để bấm nút chính (không cần nhắm ai). */
export const isReady = (it) => Boolean(it.kind) && !it.reason && !isPicking(it) && !it.targets;

/** Một lá trên tay lúc này có bấm được không, kể cả khi đang chọn lá để bỏ kèm. */
export function canTap(it, card) {
  if (it.kind === 'discard') return true;
  if (it.need) return card.uid !== it.card?.uid && (!it.opt.border || card.border === it.opt.border);
  return Boolean(it.opts.cards?.[card.uid]?.ok);
}

/** Tin gửi máy chủ cho ý định hiện tại. */
export function intentMessage(it, targetId = null, choice = {}) {
  if (it.kind === 'discard') return { type: 'end_turn', discardUids: it.drop };
  if (it.kind === 'ability') return { type: 'use_ability', uids: it.picked, targetId };
  return { type: it.kind === 'inPlay' ? 'use_in_play' : 'play_card', cardUid: it.card.uid, targetId, choice: { ...choice, costUids: it.picked } };
}

/** Lá đỡ hợp lệ đầu tiên khi bị tấn công, để người chơi chỉ còn một chạm. Ưu tiên lá né thật hơn lá thay thế. */
export function suggestedAnswer(g, me) {
  if (g.options?.mode !== 'respond' || !ANSWERABLE.has(g.pending?.type)) return null;
  const usable = me.hand.filter((c) => g.options.cards[c.uid]?.ok);
  return (usable.find((c) => ['dodge', 'quickdraw'].includes(c.id)) || usable[0])?.uid || null;
}
