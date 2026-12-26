/**
 * Biển Trưa (High Noon) và Biển Động (A Fistful of Cards).
 * Trạng thái ván và lựa chọn đang chờ nằm trên engine để lưu và khôi phục cùng ván.
 */
import { shuffle } from '../deal.js';
import { eventDamage, eventPile } from '../turnEvents.js';

export function createDeck(e, mixedEventCount) {
  const packs = ['high_noon', 'a_fistful_of_cards'].filter((id) => e.enabledExpansions.has(id));
  if (packs.length === 1) return eventPile(e.catalog.events[packs[0]]);
  if (!packs.length) return [];
  const events = packs.flatMap((id) => e.catalog.events[id]);
  const [last] = shuffle(events.filter((ev) => ev.final));
  const count = Number.isInteger(mixedEventCount) && mixedEventCount >= 12 && mixedEventCount <= 26 ? mixedEventCount : 12;
  return [last, ...shuffle(events.filter((ev) => !ev.final)).slice(0, count)];
}

// Các luật có hiệu lực liên tục, tra theo lá đang mở ở từng lần xử lý.
const MODIFIERS = {
  hn_blessings: { suit: 'hearts' },
  hn_curse: { suit: 'spades' },
  hn_hangover: { noSkills: true },
  hn_reverend: { noRum: true },
  hn_sermon: { noQuickdraw: true },
  hn_shootout: { shotLimit: 2 },
  hn_thirst: { thirst: true },
  hn_train_arrival: { extraDraw: 1 },
  hn_gold_rush_ev: { direction: -1 },
  afoc_ambush: { distance: 1 },
  afoc_judge: { noPlacement: true },
  afoc_lasso: { noGear: true },
  afoc_abandoned_mine: { salvage: true },
};
const DEFAULTS = {};

export function modifiers(e) {
  return MODIFIERS[e.activeEvent?.id] ?? DEFAULTS;
}

const lowestHp = (e) => Math.min(...e.livingPlayers().map((p) => p.hp));

/** Việc xảy ra một lần ngay khi lật lá. */
const ON_REVEAL = {
  hn_daltons(e) {
    const order = [e.currentPlayer, ...e._clockwiseOtherLiving(e.currentPlayer.id)];
    offerDaltons(e, order.map((p) => p.id));
  },
  afoc_russian_roulette(e) {
    startEventAttack(e, e.currentPlayer);
  },
  hn_doctor(e) {
    const low = lowestHp(e);
    for (const p of e.livingPlayers()) if (p.hp === low) e._heal(p, 1);
  },
};

export function onReveal(e) {
  ON_REVEAL[e.activeEvent.id]?.(e);
}

export function returnsThisRound(e, p) {
  if (p.role === 'marshal') return false;
  return e._weather('hn_ghost_town') ||
    (e._weather('afoc_dead_man') && e.revivedRound !== e.roundNumber && p.id === e.firstSunkId);
}

export function prepareTurn(e, player) {
  e.lawUid = null;
  e.lawReveal = null;
  if (!player.alive && returnsThisRound(e, player)) {
    player.alive = true;
    player.revealedRole = true;
    player.ghost = e._weather('hn_ghost_town');
    player.hp = player.ghost ? 0 : 2;
    if (!player.ghost) {
      e.revivedRound = e.roundNumber;
      e._give(player, 2);
    }
    e._log(player.name + (player.ghost ? ' trở lại một lượt dưới dạng tàu ma.' : ' trở lại với 2 máu và 2 lá.'));
  }
}

export function onTurn(e, player) {
  if (e._weather('afoc_blood_brothers') && player.hp > 1) {
    const targets = e.livingPlayers().filter((t) => t !== player && t.hp < t.maxHp).map((t) => t.id);
    if (targets.length) return askEvent(e, player, { targets });
  }
  if (!e.activeEvent || e._shielded(player)) return;
  if (e._weather('afoc_final') && player.hand.length) return startEventAttack(e, player, player.hand.length);
  if (e._weather('hn_high_noon_final')) return eventDamage(e, player, e.activeEvent, 1);
}

// Pha rút
export function offerDrawChoice(e, player) {
  if (e._weather('afoc_peote') || e._weather('afoc_hard_liquor')) {
    return askEvent(e, player);
  }
}

export function beginDraw(e, player) {
  if (e._weather('afoc_law_west')) e.beforeDraw = player.hand.map(({ uid }) => uid);
}

// Trục Vớt Xác Tàu chỉ thay nguồn bài trong pha rút.
export function phaseCards(e, count) {
  if (!modifiers(e).salvage || !e.discardPile.length) return e._drawMany(count);
  const cards = e.discardPile.splice(Math.max(0, e.discardPile.length - count), count).reverse();
  e._syncLastDiscardFromPile();
  return cards.concat(e._drawMany(count - cards.length));
}

export function revealSecondCard(e, player) {
  const before = e.beforeDraw;
  e.beforeDraw = null;
  if (!e._weather('afoc_law_west')) return;
  const second = player.hand.filter((c) => !before.includes(c.uid))[1];
  if (!second) return;
  const { uid, id, rank, suit, nameVi } = second;
  e.lawUid = uid;
  e.lawReveal = { id, rank, suit, nameVi };
  return e.lawReveal;
}

export function offerExchange(e, player) {
  if (e._weather('afoc_ranch') && player.hand.length) return askEvent(e, player);
}

const ok = { ok: true };
const fail = (error) => ({ ok: false, error });

// Chỉ lưu ID và dữ liệu trong pending để có thể tiếp tục sau khi nối lại.
function askEvent(e, p, data = {}) {
  e.pending = { type: 'event_choice', eventId: e.activeEvent.id, targetId: p.id, ...data };
  e.phase = 'awaiting_response';
  return 'wait';
}

function clearChoice(e) {
  e.pending = null;
  e.phase = 'play';
}

function dropBlue(e, p, card) {
  p.inPlay.splice(p.inPlay.indexOf(card), 1);
  e._recordDiscard(card);
  e._log(p.name + ' bỏ ' + card.nameVi + ' theo Đội Đổ Bộ.');
  e._fx('toss', { from: p.id, card: card.id });
}

function offerDaltons(e, queue) {
  while (queue.length) {
    const id = queue.shift();
    const p = e.players.find((x) => x.id === id);
    if (!p?.alive || e._shielded(p)) continue;
    const blue = p.inPlay.filter((c) => c.border === 'blue');
    if (blue.length > 1) return askEvent(e, p, { queue });
    if (blue.length) dropBlue(e, p, blue[0]);
  }
}

export function resolveEventChoice(e, p, choice) {
  const { eventId, queue, targets } = e.pending;
  if (choice.eventId !== eventId) return fail('Lựa chọn sự kiện đã thay đổi.');
  switch (eventId) {
    case 'hn_daltons': {
      const card = p.inPlay.find((c) => c.uid === choice.cardUid && c.border === 'blue');
      if (!card) return fail('Chọn một lá viền xanh dương trước mặt.');
      dropBlue(e, p, card);
      clearChoice(e);
      if (!offerDaltons(e, queue)) e._runTurn(e.turnStep + 1);
      return ok;
    }
    case 'afoc_blood_brothers': {
      if (choice.targetId) {
        const to = e.livingPlayers().find((t) => t.id === choice.targetId && targets.includes(t.id));
        if (!to || to.hp >= to.maxHp || p.hp <= 1) return fail('Không thể chuyển máu cho tàu này.');
        e._applyDamage(p, 1, null);
        e._heal(to, 1);
        if (to.role === 'marshal') e._recordFavor(p);
        e._log(p.name + ' tặng 1 máu cho ' + to.name + '.');
      }
      clearChoice(e);
      e._runTurn(e.turnStep + 1);
      return ok;
    }
    case 'afoc_hard_liquor':
      clearChoice(e);
      if (choice.heal === true) {
        const gained = e._heal(p, 1);
        e._log(p.name + ' bỏ pha rút, hồi ' + gained + ' máu.');
      } else e._runTurn(e.turnStep + 1);
      return ok;
    case 'afoc_peote': {
      if (!['red', 'black'].includes(choice.color)) return fail('Hãy đoán đỏ hoặc đen.');
      const card = e._drawOne();
      if (card) {
        const red = ['hearts', 'diamonds'].includes(e._suited(card).suit);
        const hit = red === (choice.color === 'red');
        e._log(p.name + (hit ? ' đoán đúng, nhận ' : ' đoán sai, bỏ ') + card.nameVi + '.');
        if (hit) {
          p.hand.push(card);
          if (e.deck.length || e.discardPile.length) {
            e.pending.last = { nameVi: card.nameVi, suit: card.suit, rank: card.rank };
            return ok;
          }
        } else e._recordDiscard(card);
      }
      clearChoice(e);
      return ok;
    }
    case 'afoc_ranch': {
      const ids = choice.uids;
      if (!Array.isArray(ids) || ids.length > p.hand.length || new Set(ids).size !== ids.length ||
          ids.some((id) => !p.hand.some((c) => c.uid === id))) return fail('Lá đổi không hợp lệ.');
      // Bỏ cùng lúc, không kích hoạt rút giữa các lá.
      for (const id of ids) e._recordDiscard(p.hand.splice(p.hand.findIndex((c) => c.uid === id), 1)[0]);
      e._give(p, ids.length);
      e._log(p.name + ' đổi ' + ids.length + ' lá ở bến.');
      clearChoice(e);
      return ok;
    }
    default: return fail('Không có lựa chọn cho sự kiện này.');
  }
}

export function timeoutChoice(e) {
  const { eventId, targetId } = e.pending;
  const p = e.players.find((t) => t.id === targetId);
  const cardUid = p.inPlay.find((c) => c.border === 'blue')?.uid;
  return e.resolveDrawChoice(targetId, { eventId, cardUid, color: 'red', uids: [] });
}

// Hai sự kiện gây đòn không có người bắn. Dùng lại phản hồi né, lật khiên và tự cứu.
function startEventAttack(e, p, remaining = 1) {
  e.pending = {
    type: 'attack', eventId: e.activeEvent.id, targetId: p.id, attackerId: null,
    cardId: 'quickdraw', dodgesNeeded: 1, barrelsLeft: e._barrelCount(p), remaining,
  };
  e.phase = 'awaiting_response';
  return 'wait';
}

export function continueEventAttack(e, attack, dodged) {
  const { eventId, targetId, remaining } = attack;
  clearChoice(e);
  if (!e.currentPlayer.alive) return e._leaveSunkTurn();
  if (eventId === 'afoc_russian_roulette' && dodged) {
    return startEventAttack(e, e._clockwiseOtherLiving(targetId)[0]);
  }
  if (eventId === 'afoc_final' && remaining > 1) return startEventAttack(e, e.currentPlayer, remaining - 1);
  e._runTurn(e.turnStep + 1);
}

// Dùng chung cho giao diện, bot và bước xác thực ngay trước khi thu phí.
export function eventOptions(e, p) {
  const id = e.activeEvent?.id;
  if (!['afoc_ricochet', 'afoc_sniper'].includes(id)) return null;
  const sniper = id === 'afoc_sniper';
  if (sniper && p.noShot) return null;
  const cost = sniper ? 2 : 1;
  const uids = p.hand.filter((c) => e._isQuickdrawCardFor(p, c)).map((c) => c.uid);
  if (uids.length < cost) return null;
  const targets = e.livingPlayers().filter((t) => sniper
    ? t !== p && e.getDistance(p.id, t.id) <= e.getAttackRange(p)
    : t.inPlay.length > 0).map((t) => t.id);
  return targets.length ? { id, cost, uids, targets } : null;
}

export function playEvent(e, p, { eventId, uids, targetId, cardUid }) {
  const opt = eventOptions(e, p);
  if (!opt || eventId !== opt.id || !opt.targets.includes(targetId)) return fail('Mục tiêu sự kiện không hợp lệ.');
  if (!Array.isArray(uids) || uids.length !== opt.cost || new Set(uids).size !== opt.cost ||
      uids.some((uid) => !opt.uids.includes(uid))) return fail('Chọn đủ lá Khai Hỏa! để bỏ.');
  const t = e.players.find((x) => x.id === targetId);
  const ricochet = eventId === 'afoc_ricochet';
  const gear = ricochet && t.inPlay.find((c) => c.uid === cardUid);
  if (ricochet && !gear) return fail('Chọn một lá đang đặt trước mặt.');
  for (const id of uids) e._discardFromHand(p, p.hand.findIndex((c) => c.uid === id));
  if (ricochet) {
    if (!['powder_keg', 'stockade', 'sm_bait'].includes(gear.id)) e._recordHostility(p, t);
    e.pending = { type: 'attack', attackerId: p.id, targetId, eventId, gearUid: gear.uid,
      gearName: gear.nameVi, barrelsLeft: 0, dodgesNeeded: 1 };
    e.phase = 'awaiting_response';
    e._log(p.name + ' dùng Đạn Lạc nhắm ' + gear.nameVi + ' của ' + t.name + '.');
  } else {
    e._startAttack(p, t, { dodges: 2 });
    e.pending.eventId = eventId;
    e._log(p.name + ' dùng Pháo Kép bắn ' + t.name + '.');
  }
  return ok;
}

export function isEventAttack(attack) {
  return attack.eventId === 'afoc_russian_roulette' || attack.eventId === 'afoc_final';
}

export function takeEventHit(e, target) {
  const attack = e.pending;
  const amount = attack.eventId === 'afoc_russian_roulette' ? 2 : 1;
  const result = e._applyDamage(target, amount, null, { resumeAfter: 'event_attack', resumePending: attack });
  if (!result.savedPending) {
    e._checkWin();
    if (e.phase === 'finished') e.pending = null;
    else continueEventAttack(e, attack, false);
  }
  return { ok: true };
}

export const isRicochet = (attack) => attack?.eventId === 'afoc_ricochet';
export const canDefendRicochet = (card, fromPlay) => !fromPlay && ['dodge', 'dc_dodge'].includes(card.id);

export function respondRicochet(e, target, attacker, useCardUid) {
  if (useCardUid) {
    const card = target.hand.find((c) => c.uid === useCardUid);
    if (!card || !e.canRespondWith(target, card)) return { ok: false, error: 'Chỉ được dùng Bẻ Lái!' };
    e._discardFromHand(target, target.hand.indexOf(card));
    e._log(target.name + ' giữ được ' + e.pending.gearName + '.');
  } else {
    const idx = target.inPlay.findIndex((c) => c.uid === e.pending.gearUid);
    if (idx >= 0) {
      const [lost] = target.inPlay.splice(idx, 1);
      e._recordDiscard(lost);
      e._fx('toss', { from: target.id, card: lost.id, by: attacker.id });
      e._log(target.name + ' mất ' + lost.nameVi + '.');
    }
  }
  clearChoice(e);
  return ok;
}

// Cuối lượt
export function salvageCards(e, player, discardUids, handLimit) {
  if (player.hand.length <= handLimit) return ok;
  // Người chơi sắp xếp trực tiếp các lá dư, thay cho bước chọn lá giữ lại.
  const n = player.hand.length - handLimit;
  if (!Array.isArray(discardUids) || discardUids.length !== n || new Set(discardUids).size !== n ||
      discardUids.some((uid) => !player.hand.some((c) => c.uid === uid))) {
    return { ok: false, error: 'Chọn đúng số lá dư theo thứ tự muốn đặt lên chồng rút.' };
  }
  // Lá chọn đầu tiên được rút trước. Không đưa tên hay mặt bài úp vào nhật ký.
  const excess = discardUids.map((uid) => player.hand.splice(player.hand.findIndex((c) => c.uid === uid), 1)[0]);
  e.deck.push(...excess.reverse());
  e._log(player.name + ' đặt úp ' + n + ' lá lên chồng rút.');
  return ok;
}

export const isVendetta = (luckCard) => luckCard === 'afoc_vendetta';

export function finishTurn(e, luckReady) {
  const p = e.currentPlayer;
  if (p.ghost) {
    p.alive = false;
    p.ghost = false;
    p.hp = 0;
    e._clearSunkCards(p);
    e._log(p.name + ' rời bàn khi hết lượt tàu ma.');
    e._checkWin();
    if (e.phase === 'finished') return 'finished';
  }
  if (isVendetta(e.activeEvent?.id) && !e.extraTurn) {
    const heart = (c) => c?.suit === 'hearts';
    const { id, nameVi } = e.activeEvent;
    if (!luckReady && e._askLuck(p, id, nameVi, heart)) return 'wait';
    if (heart(e._drawCheck(p, heart, nameVi, id))) {
      e._log(p.name + ' được chơi thêm một lượt.');
      return 'extra';
    }
  }
}
