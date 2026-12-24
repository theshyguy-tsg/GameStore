function chooseTarget(engine, player, targets) {
  // Fair public-behavior deduction (ZERO X-ray peeking at hidden roles!)
  // Bots only know: (1) Đô Đốc is public, (2) public hostilityToMarshal scores from attacks.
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
      if (isMarshal) score -= 240; // NEVER shoot Đô Đốc!
      else if (h >= 2) score += 90 + h * 6; // confirmed hostile to Đô Đốc
      else if (h < 0) score -= 45; // likely fellow Sĩ Quan
      else score += 20;
    } else if (player.role === 'marshal') {
      if (h >= 2) score += 95 + h * 6;
      else if (h < 0) score -= 50;
      else score += 20;
    } else if (player.role === 'drifter') {
      // Lính Đánh Thuê eliminates others first and saves Đô Đốc for final 1v1 duel
      const aliveNonMarshal = engine.livingPlayers().filter((p) => p.role !== 'marshal' && p.id !== player.id);
      if (aliveNonMarshal.length > 0 && isMarshal) score -= 65;
      else if (h >= 2) score += 65;
      else score += 45;
    }
    // Slight preference for lower-HP targets to secure kills/bounties
    score += Math.max(0, 6 - t.hp) * 4;
    return { t, score };
  });
  scored.sort((a, b) => b.score - a.score);
  return scored[0]?.t || null;
}

export function runBotStep(engine) {
  if (engine.phase === 'finished') return false;

  if (engine.phase === 'awaiting_response' && engine.pending) {
    const target = engine.players.find((p) => p.id === engine.pending.targetId);
    if (!target || !target.isBot) return false;
    const pType = engine.pending.type;
    if (pType === 'claim' || pType === 'draw_start' || engine.pending.pair) { // vào chơi hộ đúng lúc người kia đang lấy bài
      if (engine.pending.pair && pType !== 'luck') engine.useBarrelCheck(target.id);
      else engine.forceResolvePendingTimeout();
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
    if (pType === 'draw_jesse') {
      const cands = engine.livingPlayers().filter((p) => p.id !== target.id && p.hand.length > 0);
      const pick = cands.length ? chooseTarget(engine, target, cands) : null;
      engine.resolveDrawChoice(target.id, pick ? { targetId: pick.id } : { fromDeck: true });
      return true;
    }
    if (pType === 'draw_pat' || pType === 'copy_captain') {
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
      const bang = target.hand.find((c) => engine._isQuickdrawCardFor(target, c));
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
  engine.endTurn(player.id);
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
  /** Mục tiêu hợp lệ đáng đánh nhất. Sĩ Quan không bao giờ nhắm Đô Đốc. */
  const foe = (targets) => chooseTarget(engine, player, engine.livingPlayers().filter((t) => targets[t.id] === '' && t.id !== player.id && !(player.role === 'deputy' && t.role === 'marshal')));
  const moves = [];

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
    if (opt.kind === 'duel' && !player.hand.some((c) => engine._isQuickdrawCardFor(player, c))) return;
    if (['shot_all', 'attack_all'].includes(opt.kind) && player.role === 'deputy' && marshal.hp <= 1) return;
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
