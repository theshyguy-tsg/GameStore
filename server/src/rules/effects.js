/**
 * Loạn Biển — Công dụng của từng lá bài.
 * Lá mở rộng khai báo `effect` ngay trong cards.json, nên thêm lá mới thường chỉ cần thêm dữ liệu.
 * Mỗi `kind` có hai phần: điều kiện dùng (check*) và việc nó làm (KINDS).
 * Client không tự đoán luật: nó đọc kết quả của `optionsFor` qua getPublicState().options.
 */
const BASE_EFFECTS = {
  quickdraw: { kind: 'shot' },
  dc_quickdraw: { kind: 'shot' },
  volley_fire: { kind: 'attack_all' },
  stampede: { kind: 'shot_all' },
  duel: { kind: 'duel', range: 'any' },
  trading_post: { kind: 'market' },
  mail_coach: { kind: 'draw', draw: 2 },
  express_line: { kind: 'draw', draw: 3 },
  whiskey: { kind: 'rum' },
  watering_hole: { kind: 'heal_all' },
  rustle: { kind: 'discard', range: 'any' },
  snatch: { kind: 'steal', range: 1 },
  stockade: { kind: 'jail', range: 'any' },
};
const NEEDS_TARGET = new Set(['shot', 'attack', 'duel', 'discard', 'steal', 'jail', 'trap', 'swap']);
const EQUIP = { kind: 'equip' };

const rnd = (n) => Math.floor(Math.random() * n);

/** Công dụng của lá khi đánh từ tay. Lá viền xanh lá chỉ được đặt xuống, lượt sau mới kích hoạt. */
export function effectOf(e, player, card, fromPlay = false) {
  if (card.border === 'green') return fromPlay ? card.effect || null : EQUIP;
  if (e._isQuickdrawCardFor(player, card)) return BASE_EFFECTS.quickdraw;
  return card.effect || BASE_EFFECTS[card.id] || (card.border === 'blue' ? EQUIP : null);
}

export const needsTarget = (eff) => NEEDS_TARGET.has(eff.kind) || (eff.kind === 'heal' && eff.target === 'any');

function rangeOf(e, player, eff) {
  if (eff.kind === 'shot' || eff.range === 'weapon') return e.getAttackRange(player);
  return eff.range === 'any' || eff.range === undefined ? Infinity : eff.range;
}

/** Vì sao không nhắm được tàu `t`. Chuỗi rỗng nghĩa là nhắm được. */
function targetBlock(e, player, card, eff, t) {
  if (eff.kind === 'heal') return t.hp >= t.maxHp ? 'Máu đang đầy' : '';
  if (t.id === player.id) return 'Là tàu của bạn';
  const range = rangeOf(e, player, eff);
  const dist = e.getDistance(player.id, t.id);
  if (dist > range) return `Cách ${dist}, tầm ${range}`;
  if (e._suited(card)?.suit === 'diamonds' && e._is(t, 'dc_canyon_kid')) return 'Miễn nhiễm lá Rô';
  if (eff.kind === 'steal' || eff.kind === 'discard') {
    const n = eff.zone === 'hand' ? t.hand.length : eff.zone === 'inPlay' ? t.inPlay.length : t.hand.length + t.inPlay.length;
    if (!n) return eff.zone === 'inPlay' ? 'Không có lá trước mặt' : 'Không có lá nào';
  }
  if (eff.kind === 'swap' && !t.hand.length) return 'Không có lá nào';
  if (eff.kind === 'jail') {
    if (t.role === 'marshal') return `Miễn cho ${e._rn('marshal')}`;
    if (t.inPlay.some((c) => c.id === card.id)) return 'Đang bị giam';
  }
  if (eff.kind === 'trap' && t.inPlay.some((c) => c.id === card.id)) return `Đã có ${e._cn(card.id)}`;
  return '';
}

export function shotBlock(e, player) {
  if (e._eventRules.noQuickdraw) return `${e.activeEvent.nameVi}: vòng này không ai được bắn.`;
  if (player.noShot) return 'Lượt này bạn không được bắn nữa.';
  const limit = e._eventRules.shotLimit ?? 1;
  if (!e.canPlayUnlimitedQuickdraw(player) && player.quickdrawUsed >= limit) return `Mỗi lượt chỉ được bắn ${limit} lần.`;
  return '';
}

/** Vì sao chưa dùng được lá này (chưa xét mục tiêu). */
function cardBlock(e, player, card, eff, fromPlay) {
  if (!eff) return card.category === 'treasure' ? 'Gom đủ mảnh, đầu lượt sau sẽ tự đào kho báu.' : 'Lá này chưa dùng được.';
  // Không dùng phát bắn duy nhất vào một lá khác khi lá công khai cần chính phát đó.
  if (e.lawUid && card.uid !== e.lawUid && eff.kind === 'shot' && !e.canPlayUnlimitedQuickdraw(player)) {
    const required = e.requiredCard(player);
    if (required && effectOf(e, player, required)?.kind === 'shot') return 'Hãy đánh lá Khai Hỏa! đã công khai.';
  }
  if (fromPlay && !e._gearWorks(player)) return 'Trang bị đang bị vô hiệu hóa.';
  if (!fromPlay && e._eventRules.noPlacement && ['equip', 'jail', 'trap'].includes(eff.kind)) {
    return 'Phong Tỏa Hải Phận cấm đặt thêm bài trước mặt.';
  }
  if (fromPlay && card.placedTurn === e.turnSeq) return 'Lá vừa đặt, từ lượt sau mới dùng được.';
  if (!fromPlay && eff.kind === 'equip') {
    if (card.category !== 'weapon' && card.category !== 'treasure' && player.inPlay.some((c) => c.id === card.id)) return 'Trước mặt bạn đã có lá này.';
    return '';
  }
  const spare = player.hand.length - (fromPlay ? 0 : 1);
  if ((eff.cost || 0) > spare) return `Cần thêm ${eff.cost} lá trên tay để bỏ kèm.`;
  switch (eff.kind) {
    case 'dodge': return 'Lá này chỉ dùng khi bạn bị tấn công.';
    case 'shot': return shotBlock(e, player);
    case 'rum':
      if (!e._rumAllowed()) return e._eventRules.noRum ? `${e.activeEvent.nameVi}: vòng này không dùng được.` : `Chỉ còn 2 tàu nên ${e._cn('whiskey')} không hồi máu nữa.`;
      return player.hp >= player.maxHp ? 'Máu của bạn đang đầy.' : '';
    case 'heal': return eff.target !== 'any' && player.hp >= player.maxHp ? 'Máu của bạn đang đầy.' : '';
    case 'salvage': return e.discardPile.length ? '' : 'Chồng bỏ đang trống.';
    default: return '';
  }
}

/** Mọi thứ giao diện và bot cần biết về một lá: dùng được không, vì sao, nhắm được ai, phải bỏ kèm mấy lá. */
export function optionsFor(e, player, card, fromPlay = false) {
  const eff = effectOf(e, player, card, fromPlay);
  let reason = cardBlock(e, player, card, eff, fromPlay);
  let targets = null;
  if (!reason && needsTarget(eff)) {
    targets = {};
    for (const t of e.livingPlayers()) {
      if (t.id !== player.id || eff.kind === 'heal') targets[t.id] = targetBlock(e, player, card, eff, t);
    }
    if (!Object.values(targets).includes('')) reason = 'Chưa có mục tiêu nào hợp lệ.';
  }
  const pick = eff && ['steal', 'discard'].includes(eff.kind) ? eff.zone || 'both' : null;
  return { ok: !reason, reason, targets, cost: eff?.cost || 0, pick, kind: eff?.kind || null };
}

/** Rút hoặc phá 1 lá của `from`. Ưu tiên đúng lá người chơi chọn, không có thì lấy ngẫu nhiên. */
export function takeCard(e, from, { zone = 'both', choice = null } = {}) {
  let list = null;
  let idx = -1;
  if (zone !== 'hand' && choice?.zone === 'inPlay' && choice.cardUid) {
    idx = from.inPlay.findIndex((c) => c.uid === choice.cardUid);
    if (idx >= 0) list = from.inPlay;
  }
  if (!list) {
    list = zone === 'inPlay' ? from.inPlay : zone === 'hand' || from.hand.length ? from.hand : from.inPlay;
    if (!list.length) return null;
    idx = rnd(list.length);
  }
  const [card] = list.splice(idx, 1);
  if (list === from.hand) e._checkSuzyEmpty(from);
  if (e._is(from, 'hc_finn_hands') && from.alive) {
    e._give(from, 1);
    e._emitSkillTrigger(from, 'Mất 1 rút 1', 'Rút bù 1 lá', 'draw');
  }
  return card;
}

const KINDS = {
  equip(e, p, card) {
    if (card.category === 'weapon') {
      const old = p.inPlay.findIndex((c) => c.category === 'weapon');
      if (old >= 0) e._recordDiscard(p.inPlay.splice(old, 1)[0]);
    }
    card.placedTurn = e.turnSeq;
    p.inPlay.push(card);
    e._log(card.category === 'treasure' ? `${p.name} đặt ${card.nameVi} (${p.inPlay.filter((c) => c.id === card.id).length} mảnh).` : `${p.name} trang bị ${card.nameVi}.`);
  },
  jail(e, p, card, eff, t) {
    t.inPlay.push(card);
    e._recordHostility(p, t);
    e._log(`${p.name} nhốt ${t.name} vào ${card.nameVi}.`);
  },
  trap(e, p, card, eff, t) {
    t.inPlay.push(card);
    e._recordHostility(p, t);
    e._log(`${p.name} thả ${card.nameVi} trước tàu ${t.name}.`);
  },
  shot(e, p, card, eff, t) {
    p.quickdrawUsed += 1;
    e._startAttack(p, t, {
      card,
      dodges: e._is(p, 'base_heavy_slab') || (e._is(p, 'sm_ahab') && t.hp > p.hp) ? 2 : 1,
      onHit: e._gearWorks(p) ? p.inPlay.find((c) => c.category === 'weapon')?.onHit : null,
    });
    e._log(`${p.name} đánh ${e._cn('quickdraw')} vào ${t.name}.`);
  },
  attack(e, p, card, eff, t) {
    if (eff.draw) e._give(p, eff.draw);
    e._startAttack(p, t, { card, onHit: eff.onHit || null });
    e._log(`${p.name} đánh ${card.nameVi} vào ${t.name}.`);
  },
  attack_all(e, p, card) {
    p.fired = true;
    e._log(`${p.name} phóng ${card.nameVi}!`);
    e._startQueue(p, card, 'aoe_dodge');
  },
  shot_all(e, p, card) {
    e._log(`${p.name} gọi ${card.nameVi}`);
    e._startQueue(p, card, 'aoe_quickdraw');
  },
  duel(e, p, card, eff, t) {
    e._recordHostility(p, t);
    e._log(`${p.name} thách ${card.nameVi} với ${t.name}!`);
    // Người bị thách bỏ Khai Hỏa! trước, rồi hai bên thay phiên
    e.pending = { type: 'duel', attackerId: p.id, challengerId: p.id, targetId: t.id, otherId: p.id, dodgesNeeded: 1, barrelsLeft: 0, cardId: card.id };
    e.phase = 'awaiting_response';
  },
  market(e, p, card) {
    const order = [p, ...e._clockwiseOtherLiving(p.id)];
    const pool = e._drawMany(order.length);
    if (!pool.length) return;
    e.pending = { type: 'trading_post', attackerId: p.id, targetId: p.id, queue: order.slice(1).map((x) => x.id), pool, dodgesNeeded: 0, barrelsLeft: 0, cardId: card.id };
    e.phase = 'awaiting_response';
    e._log(`⚓ ${card.nameVi} mở cửa (${pool.length} lá) — ${p.name} chọn trước!`);
  },
  draw(e, p, card, eff) {
    let n = eff.draw;
    if (eff.perPiece) n += e.players.reduce((s, x) => s + x.inPlay.filter((c) => c.category === 'treasure').length, 0);
    n = Math.min(n, eff.max || n);
    e._give(p, n);
    e._log(`${p.name} dùng ${card.nameVi}, rút ${n} lá.`);
  },
  rum(e, p, card) {
    const heal = e._heal(p, e._is(p, 'dc_brawler_joe') ? 2 : 1);
    e._log(`${p.name} uống ${card.nameVi} (+${heal} máu).`);
  },
  heal(e, p, card, eff, t) {
    const who = t || p;
    const heal = e._heal(who, eff.heal || 1);
    if (who.id !== p.id && who.role === 'marshal') e._recordFavor(p);
    e._log(`${p.name} dùng ${card.nameVi}: ${who.name} hồi ${heal} máu.`);
  },
  heal_all(e, p, card) {
    for (const x of e.livingPlayers()) e._heal(x, 1);
    e._log(`${p.name} cập ${card.nameVi}: tất cả tàu hồi 1 máu.`);
  },
  steal(e, p, card, eff, t, choice) {
    const open = new Set(t.inPlay); // lá đang ngửa thì cả bàn được thấy lá nào bị kéo đi
    const got = takeCard(e, t, { zone: eff.zone, choice });
    e._recordHostility(p, t);
    if (got) {
      p.hand.push(e._clean(got));
      e._fx('take', { from: t.id, to: p.id, card: open.has(got) ? got.id : null });
    }
    e._log(`${p.name} dùng ${card.nameVi}, lấy 1 lá của ${t.name}.`);
  },
  discard(e, p, card, eff, t, choice) {
    const lost = takeCard(e, t, { zone: eff.zone, choice });
    e._recordHostility(p, t);
    if (lost) {
      e._recordDiscard(lost);
      e._fx('toss', { from: t.id, card: lost.id, by: p.id });
    }
    e._log(`${p.name} dùng ${card.nameVi}, buộc ${t.name} bỏ ${lost?.nameVi || '1 lá'}.`);
  },
  discard_all(e, p, card) {
    for (const t of e._clockwiseOtherLiving(p.id)) e._recordDiscard(takeCard(e, t));
    e._log(`${p.name} dùng ${card.nameVi}: mọi tàu khác bỏ 1 lá.`);
  },
  wave(e, p, card) {
    for (const t of e._clockwiseOtherLiving(p.id)) e._recordDiscard(takeCard(e, t, { zone: t.inPlay.length ? 'inPlay' : 'hand' }));
    e._log(`${p.name} gọi ${card.nameVi}: mọi tàu khác bị cuốn mất 1 lá.`);
  },
  swap(e, p, card, eff, t) {
    [p.hand, t.hand] = [t.hand, p.hand];
    e._fx('take', { from: t.id, to: p.id, kind: 'swap' });
    e._fx('take', { from: p.id, to: t.id, kind: 'swap' });
    e._checkSuzyEmpty(p);
    e._checkSuzyEmpty(t);
    e._log(`${p.name} dùng ${card.nameVi}, đổi hết bài trên tay với ${t.name}.`);
  },
  salvage(e, p, card, eff) {
    const got = e.discardPile.splice(-eff.count);
    e._syncLastDiscardFromPile();
    p.hand.push(...got);
    e._log(`${p.name} dùng ${card.nameVi}, vớt ${got.length} lá từ chồng bỏ.`);
  },
};

/** Đánh một lá từ tay, hoặc kích hoạt lá viền xanh lá đang nằm trước mặt. */
export function useCard(e, player, cardUid, targetId, choice, fromPlay = false) {
  const pile = fromPlay ? player.inPlay : player.hand;
  const card = pile.find((c) => c.uid === cardUid);
  if (!card) return { ok: false, error: 'Không tìm thấy lá bài này.' };
  const eff = effectOf(e, player, card, fromPlay);
  const opt = optionsFor(e, player, card, fromPlay);
  if (!opt.ok) return { ok: false, error: opt.reason };
  let target = null;
  if (opt.targets) {
    target = e.livingPlayers().find((p) => p.id === targetId);
    if (!target || !(targetId in opt.targets)) return { ok: false, error: 'Cần chọn mục tiêu hợp lệ.' };
    if (opt.targets[targetId]) return { ok: false, error: `Không nhắm được ${target.name}: ${opt.targets[targetId]}.` };
  }
  if (opt.cost) {
    const extra = [...new Set(choice?.costUids || [])].filter((uid) => uid !== cardUid && player.hand.some((c) => c.uid === uid));
    if (extra.length !== opt.cost) return { ok: false, error: `Chọn thêm ${opt.cost} lá trên tay để bỏ kèm.` };
    if (extra.includes(e.requiredCard(player)?.uid)) return { ok: false, error: 'Phải chơi lá Luật Hải Tặc, không thể bỏ kèm.' };
    for (const uid of extra) e._discardFromHand(player, player.hand.findIndex((c) => c.uid === uid));
  }
  pile.splice(pile.indexOf(card), 1);
  if (!fromPlay && e.lawUid === card.uid) e.lawUid = null;
  e._fx('play', { from: player.id, to: target?.id || null, card: card.id, kind: eff.kind, inPlay: fromPlay });
  if (['equip', 'jail', 'trap'].includes(eff.kind)) {
    KINDS[eff.kind](e, player, card, eff, target, choice);
  } else if (eff.kind === 'salvage') {
    KINDS.salvage(e, player, card, eff);
    e._recordDiscard(card);
  } else {
    e._recordDiscard(card);
    KINDS[eff.kind](e, player, card, eff, target, choice);
  }
  if (!fromPlay) e._checkSuzyEmpty(player);
  return { ok: true };
}
