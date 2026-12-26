const PROBE_CHANCE = 0.5;

// Tính từ cơ cấu bàn và vai trò đã công khai khi bị loại.
function deputiesRemain(engine) {
  const roles = engine.catalog.roles.distributionByPlayerCount[engine.players.length];
  const total = roles.filter((role) => role === 'deputy').length;
  return engine.players.filter((p) => !p.alive && p.role === 'deputy').length < total;
}

// Ngoài phát thăm dò, Lính Đánh Thuê giữ Đô Đốc tới trận tay đôi.
function protectsMarshal(engine, player) {
  return player.role === 'deputy' || (player.role === 'drifter' && engine.livingPlayers().length > 2);
}

function chooseTarget(engine, player, targets) {
  if (protectsMarshal(engine, player)) targets = targets.filter((t) => t.role !== 'marshal');
  const huntDeputy = player.role === 'drifter' && deputiesRemain(engine);
  const hostility = engine.hostilityToMarshal || {};
  const scored = targets.map((t) => {
    let score = 0;
    const h = hostility[t.id] || 0;
    const isMarshal = t.role === 'marshal';
    if (player.role === 'bandit') {
      if (isMarshal) score += 100;
      else if (h < 0) score += 45; // defended Đô Đốc -> likely Sĩ Quan
      else if (h >= 2) score -= 35; // attacked Đô Đốc -> likely fellow Pirate
      else score += 12;
    } else if (player.role === 'deputy') {
      if (h >= 2) score += 90 + h * 6; // confirmed hostile to Đô Đốc
      else if (h < 0) score -= 45; // likely fellow Sĩ Quan
      else score += 20;
    } else if (player.role === 'marshal') {
      if (h >= 2) score += 95 + h * 6;
      else if (h < 0) score -= 50;
      else score += 20;
    } else if (player.role === 'drifter') {
      // Người bảo vệ Đô Đốc có điểm âm. Khi hết Sĩ Quan, ưu tiên kẻ từng đánh Đô Đốc.
      if (huntDeputy) score += h < 0 ? 100 : h >= 2 ? 15 : 50;
      else score += h >= 2 ? 90 : 45;
    }
    // Slight preference for lower-HP targets to secure kills/bounties
    score += Math.max(0, 6 - t.hp) * 4;
    return { t, score };
  });
  scored.sort((a, b) => b.score - a.score);
  return scored[0]?.t || null;
}

const harmful = (c) => ['stockade', 'powder_keg', 'sm_bait'].includes(c.id);
const gearValue = (c) => harmful(c) ? -1 : c.category === 'weapon' ? 3 : c.id === 'iron_plate' ? 2 : 1;

function eventChoice(engine, p) {
  const { eventId, targets } = engine.pending;
  const choice = { eventId };
  switch (eventId) {
    case 'hn_daltons':
      choice.cardUid = p.inPlay.filter((c) => c.border === 'blue')
        .sort((a, b) => gearValue(a) - gearValue(b))[0]?.uid;
      break;
    case 'afoc_blood_brothers': {
      const marshal = engine.players.find((t) => t.role === 'marshal');
      if (protectsMarshal(engine, p) && targets.includes(marshal.id) && p.hp > 2 && marshal.hp < p.hp) {
        choice.targetId = marshal.id;
      }
      break;
    }
    case 'afoc_hard_liquor':
      choice.heal = p.hp === 1 || (p.hp < 3 && p.hand.length >= 3);
      break;
    case 'afoc_peote':
      choice.color = Math.random() < 0.5 ? 'red' : 'black';
      break;
    case 'afoc_ranch':
      choice.uids = p.hand.filter((c) => c.id === 'powder_keg' ||
        (c.border === 'blue' && p.inPlay.some((gear) => gear.id === c.id))).map((c) => c.uid);
      break;
  }
  return engine.resolveDrawChoice(p.id, choice);
}

function eventMove(engine, p, opt) {
  const eligible = engine.livingPlayers().filter((t) => opt.targets.includes(t.id));
  const sniper = opt.id === 'afoc_sniper';
  let target, gear;
  if (sniper) {
    target = chooseTarget(engine, p, eligible);
  } else {
    // Dùng Đạn Lạc để gỡ bẫy của mình hoặc Đô Đốc trước khi phá trang bị đối thủ.
    target = eligible.find((t) => (t === p || (protectsMarshal(engine, p) && t.role === 'marshal')) && t.inPlay.some(harmful));
    if (target) gear = target.inPlay.find(harmful);
    else {
      target = chooseTarget(engine, p, eligible.filter((t) => t !== p && t.inPlay.some((c) => !harmful(c))));
      gear = target?.inPlay.slice().sort((a, b) => gearValue(b) - gearValue(a))[0];
    }
  }
  if (!target) return null;
  const uids = p.hand.filter((c) => opt.uids.includes(c.uid)).sort((a, b) => keepValue(a) - keepValue(b))
    .slice(0, opt.cost).map((c) => c.uid);
  const score = sniper ? (target.hp === 1 || uids.length < opt.uids.length ? 52 : 35)
    : (harmful(gear) || gear.id === 'iron_plate' ? 64 : 32);
  return { score, run: () => engine.useEvent(p.id, { eventId: opt.id, uids, targetId: target.id, cardUid: gear?.uid }) };
}

export function runBotStep(engine) {
  if (engine.phase === 'finished') return false;

  if (engine.phase === 'awaiting_response' && engine.pending) {
    const target = engine.players.find((p) => p.id === engine.pending.targetId);
    if (!target || !target.isBot) return false;
    const pType = engine.pending.type;
    if (pType === 'event_choice') {
      if (!eventChoice(engine, target).ok) engine.forceResolvePendingTimeout();
      return true;
    }
    if (engine.pending.eventId === 'afoc_ricochet' && target.inPlay.some((c) => c.uid === engine.pending.gearUid && harmful(c))) {
      engine.respondAttack(target.id, null, true);
      return true;
    }
    if (pType === 'draw_earl') {
      engine.forceResolvePendingTimeout();
      return true;
    }
    if (pType === 'luck') { // vừa vào chơi hộ đúng lúc người kia đang phải rút
      engine.drawLuck(target.id);
      return true;
    }

    if (pType === 'draw_carl') {
      engine.resolveDrawChoice(target.id, { returnIndex: 2 });
      return true;
    }
    if (pType === 'draw_pedro') {
      engine.resolveDrawChoice(target.id, { fromDiscard: true });
      return true;
    }
    if (pType === 'draw_jesse' || pType === 'draw_pat') {
      const candidates = engine.pending.candidates;
      const owners = engine.livingPlayers().filter((p) => candidates.some((c) => c.id === p.id));
      const pick = chooseTarget(engine, target, owners);
      if (!pick) engine.resolveDrawChoice(target.id, { fromDeck: true });
      else if (pType === 'draw_jesse') engine.resolveDrawChoice(target.id, { targetId: pick.id });
      else engine.resolveDrawChoice(target.id, { cardUid: candidates.find((c) => c.id === pick.id).cardUid });
      return true;
    }
    if (pType === 'copy_captain') {
      engine.forceResolvePendingTimeout(); // chỉ gặp khi bot tiếp quản chỗ người chơi vừa rời
      return true;
    }
    if (pType === 'save_death') {
      if (engine._rumAllowed()) {
        const rum = target.hand.find((c) => c.id === 'whiskey');
        if (rum) {
          engine.respondSaveDeath(target.id, 'use_rum', { cardUid: rum.uid });
          return true;
        }
      }
      if (target.character.id === 'base_doc_sid' && target.hand.length >= 2) {
        engine.respondSaveDeath(target.id, 'use_sid', { uid1: target.hand[0].uid, uid2: target.hand[1].uid });
        return true;
      }
      engine.respondSaveDeath(target.id, 'accept_death');
      return true;
    }

    if (pType === 'trading_post') {
      const pool = engine.pending.pool || [];
      const best = pool.find((c) => c.id === 'whiskey' && target.hp < target.maxHp)
        || pool.find((c) => c.category === 'defense' || c.id === 'quickdraw')
        || pool[0];
      engine.respondAttack(target.id, best ? best.uid : null);
      return true;
    }

    if (pType === 'duel' || pType === 'aoe_quickdraw') {
      const bang = target.hand.find((c) => engine.canRespondWith(target, c));
      engine.respondAttack(target.id, bang ? bang.uid : null, true);
      return true;
    }

    // Try Barrel / Ironclad Jules first before spending a Missed! card (original BANG! order)
    if ((engine.pending.barrelsLeft ?? 0) > 0) {
      const bRes = engine.useBarrelCheck(target.id);
      if (bRes.ok) return true;
    }
    const guard = target.inPlay.find((c) => engine.canRespondWith(target, c, true))
      || target.hand.find((c) => c.category === 'defense' && engine.canRespondWith(target, c))
      || target.hand.find((c) => engine.canRespondWith(target, c));
    engine.respondAttack(target.id, guard ? guard.uid : null, true);
    return true;
  }

  const player = engine.currentPlayer;
  if (!player || !player.isBot || engine.phase !== 'play') return false;

  for (const move of plannedMoves(engine, player)) {
    if (move.run().ok) return true;
  }
  if (engine.requiredCard(player)) return engine.forceEndTurnTimeout().ok;
  const excess = Math.max(0, player.hand.length - engine.handLimit(player));
  const drop = engine._weather('afoc_abandoned_mine')
    ? player.hand.slice().sort((a, b) => keepValue(a) - keepValue(b)).slice(0, excess).map((c) => c.uid) : [];
  if (!engine.endTurn(player.id, drop).ok) return engine.forceEndTurnTimeout().ok;
  return true;
}

/** Càng cao càng đánh trước: trang bị và rút bài đi trước, bắn sau cùng. */
const PRIORITY = {
  equip: 90, jail: 80, trap: 78, draw: 75, market: 74, salvage: 73, rum: 70, heal: 70, heal_all: 68,
  steal: 62, discard: 60, wave: 58, discard_all: 57, swap: 56, duel: 50, attack: 48, shot_all: 45, attack_all: 45, shot: 40,
};
/** Lá nào đáng bỏ trước khi phải trả giá: giữ lại lá né và lá hồi máu. */
const keepValue = (c) => (c.category === 'defense' ? 3 : c.category === 'heal' ? 2 : c.category === 'attack' ? 1 : 0);

function plannedMoves(engine, player) {
  const opts = engine.getOptions(player.id);
  if (opts?.mode !== 'turn') return [];
  const marshal = engine.players.find((p) => p.role === 'marshal');
  const hurt = player.hp < player.maxHp;
  const spare = (exceptUid, n) => player.hand.filter((c) => c.uid !== exceptUid).sort((a, b) => keepValue(a) - keepValue(b)).slice(0, n).map((c) => c.uid);
  const protect = protectsMarshal(engine, player);
  const foe = (targets) => chooseTarget(engine, player, engine.livingPlayers().filter((t) => targets[t.id] === '' && t.id !== player.id));
  const moves = [];
  // Lá bắt buộc vẫn dùng cách chọn mục tiêu theo phe. Chỉ bỏ ưu tiên đó khi không còn lựa chọn.
  if (opts.requiredUid) {
    const uid = opts.requiredUid;
    const opt = opts.cards[uid];
    const valid = opt.targets ? engine.livingPlayers().filter((t) => opt.targets[t.id] === '') : [];
    const preferred = opt.kind === 'heal'
      ? valid.find((t) => t === player) || (protect && valid.find((t) => t === marshal))
      : chooseTarget(engine, player, valid);
    const target = preferred || valid[0];
    const choice = { costUids: spare(uid, opt.cost) };
    return [{ score: 110, run: () => engine.playCard(player.id, uid, target?.id, choice) }];
  }
  if (opts.event) {
    const move = eventMove(engine, player, opts.event);
    if (move) moves.push(move);
  }

  // Chỉ tung xác suất một lần mỗi ván, dù bot có nhiều lá hoặc được bắn liên tiếp.
  if (player.role === 'drifter' && engine.roundNumber <= 2 && !player.fired
      && marshal.hp >= 3 && engine.livingPlayers().length >= 4 && deputiesRemain(engine)) {
    const shot = player.hand.find((c) => {
      const opt = opts.cards[c.uid];
      return opt?.ok && opt.kind === 'shot' && opt.targets[marshal.id] === '';
    });
    if (shot) {
      player.probeMarshal ??= Math.random() < PROBE_CHANCE;
      if (player.probeMarshal) {
        moves.push({ score: 67, run: () => {
          player.probeMarshal = false;
          return engine.playCard(player.id, shot.uid, marshal.id);
        } });
      }
    }
  }

  const consider = (card, opt, fromPlay) => {
    if (!opt?.ok || card.id === 'powder_keg') return;
    let target = null;
    if (opt.kind === 'equip' && card.category === 'weapon') {
      const cur = player.inPlay.find((c) => c.category === 'weapon');
      const shots = player.hand.filter((c) => engine._isQuickdrawCardFor(player, c)).length;
      if (card.unlimitedQuickdraw ? cur?.unlimitedQuickdraw || shots < 2 : (card.range || 1) <= (cur?.range || 1)) return;
    }
    if (opt.kind === 'heal' && opt.targets) {
      target = hurt ? player : player.role === 'deputy' && opt.targets[marshal.id] === '' ? marshal : null;
      if (!target) return;
    } else if (opt.targets) {
      target = foe(opt.targets);
      if (!target) return;
    }
    if (opt.kind === 'heal_all' && !hurt) return;
    if (opt.kind === 'swap' && target.hand.length < player.hand.length + 1) return;
    if (opt.kind === 'duel' && (engine._weather('hn_sermon') || !player.hand.some((c) => engine._isQuickdrawCardFor(player, c)))) return;
    if (protect && ['shot_all', 'attack_all'].includes(opt.kind) && engine._areaTargets(player, card).includes(marshal)) return;
    if (protect && ['wave', 'discard_all'].includes(opt.kind) && (marshal.hand.length || marshal.inPlay.length)) return;
    if (opt.cost && player.hand.length - (fromPlay ? 0 : 1) <= opt.cost && opt.kind !== 'heal') return;
    const choice = { costUids: spare(card.uid, opt.cost) };
    const act = fromPlay ? 'useInPlay' : 'playCard';
    moves.push({ score: PRIORITY[opt.kind] || 0, run: () => engine[act](player.id, card.uid, target?.id || null, choice) });
  };
  for (const c of player.inPlay) consider(c, opts.inPlay[c.uid], true);
  for (const c of player.hand) consider(c, opts.cards[c.uid], false);

  for (const ab of opts.abilities) {
    if (!ab.ok) continue;
    const worthIt = {
      base_doc_sid: hurt,
      dc_gambler_chuck: player.hp >= 3 && player.hand.length <= 1,
      dc_doc_holiday: player.hand.length >= 4,
      dc_merchant_jose: player.hand.length > 1,
      hc_dice_rolls: player.hand.length > player.hp,
    }[ab.id];
    const target = ab.targets ? foe(ab.targets) : null;
    if (!worthIt || (ab.targets && !target)) continue;
    const pool = ab.border ? player.hand.filter((c) => c.border === ab.border).map((c) => c.uid) : spare(null, ab.cards);
    moves.push({ score: 55, run: () => engine.useAbility(player.id, { uids: pool.slice(0, ab.cards), targetId: target?.id }) });
  }
  return moves.sort((a, b) => b.score - a.score);
}
