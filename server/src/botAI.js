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
    if (pType === 'save_death') {
      if (engine.livingPlayers().length > 2) {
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
    const dodge = target.hand.find(
      (c) => engine._isDefenseCardFor(target, c) || target.character.id === 'dc_mirage_elena'
    );
    engine.respondAttack(target.id, dodge ? dodge.uid : null, true);
    return true;
  }

  const player = engine.currentPlayer;
  if (!player || !player.isBot || engine.phase !== 'play') return false;

  // 1. Equip weapons/equipment (never duplicate blue gear, never downgrade weapon range!)
  const curWeapon = player.inPlay.find((eq) => eq.category === 'weapon');
  const curRange = curWeapon?.range || 1;
  const bangCount = player.hand.filter((c) => engine._isQuickdrawCardFor(player, c)).length;
  const equip = player.hand.find((c) => {
    if (c.border !== 'blue' || c.id === 'stockade' || c.id === 'powder_keg') return false;
    if (c.category === 'weapon') {
      if (c.id === 'rapid_cannon') return curWeapon?.id !== 'rapid_cannon' && bangCount >= 2;
      return (c.range || 1) > curRange;
    }
    if (player.inPlay.some((eq) => eq.id === c.id)) return false;
    return true;
  });
  if (equip && engine.playCard(player.id, equip.uid).ok) return true;

  // 2. Place Stockade (Jail) on a valid non-marshal opponent if available
  const jail = player.hand.find((c) => c.id === 'stockade');
  if (jail) {
    const jTargets = engine.livingPlayers().filter(
      (t) => t.id !== player.id && t.role !== 'marshal' && !t.inPlay.some((c) => c.id === 'stockade')
    );
    if (jTargets.length > 0) {
      const pick = chooseTarget(engine, player, jTargets);
      if (pick && engine.playCard(player.id, jail.uid, pick.id).ok) return true;
    }
  }

  // 3. Draw & utility cards
  const drawCard = player.hand.find((c) => c.id === 'mail_coach' || c.id === 'express_line' || c.id === 'trading_post');
  if (drawCard && engine.playCard(player.id, drawCard.uid).ok) return true;

  // 4. Heal if injured (Rum when > 2 ships, Safe Harbor, or Doc Sid)
  if (player.hp < player.maxHp) {
    if (engine.livingPlayers().length > 2) {
      const whiskey = player.hand.find((c) => c.id === 'whiskey');
      if (whiskey && engine.playCard(player.id, whiskey.uid).ok) return true;
    }
    const harbor = player.hand.find((c) => c.id === 'watering_hole');
    if (harbor && engine.playCard(player.id, harbor.uid).ok) return true;
    if (player.character.id === 'base_doc_sid' && player.hand.length >= 2) {
      if (engine.useSidHeal(player.id, player.hand[0].uid, player.hand[1].uid).ok) return true;
    }
  }

  // 5. Disruption (Sabotage / Plunder) against enemies
  const disrupt = player.hand.find((c) => c.id === 'rustle' || c.id === 'snatch');
  if (disrupt) {
    const dTargets = engine.livingPlayers().filter((t) => {
      if (t.id === player.id) return false;
      if (t.hand.length === 0 && t.inPlay.length === 0) return false;
      if (disrupt.id === 'snatch' && engine.getDistance(player.id, t.id) > 1) return false;
      return true;
    });
    if (dTargets.length > 0) {
      const pick = chooseTarget(engine, player, dTargets);
      if (pick && engine.playCard(player.id, disrupt.uid, pick.id).ok) return true;
    }
  }

  // 6. Duel against enemy when holding >= 1 BANG!
  const duelCard = player.hand.find((c) => c.id === 'duel');
  const hasBang = player.hand.some((c) => c.id === 'quickdraw' || c.id === 'dc_quickdraw');
  if (duelCard && hasBang) {
    const opponents = engine.livingPlayers().filter((t) => t.id !== player.id);
    const pick = chooseTarget(engine, player, opponents);
    if (pick && engine.playCard(player.id, duelCard.uid, pick.id).ok) return true;
  }

  // 7. AoE attack cards (Gatling / Indians!)
  const aoe = player.hand.find((c) => c.id === 'volley_fire' || c.id === 'stampede');
  if (aoe && engine.playCard(player.id, aoe.uid).ok) return true;

  // 8. Fire Quickdraw! at best in-range target (respecting Deputy never shooting Marshal!)
  if (engine.canPlayUnlimitedQuickdraw(player) || player.quickdrawUsed < 1) {
    const q = player.hand.find((c) =>
      c.id === 'quickdraw' ||
      c.id === 'dc_quickdraw' ||
      (player.character.id === 'base_twin_janet' && c.category === 'defense')
    );
    if (q) {
      const range = engine.getAttackRange(player);
      const targets = engine.livingPlayers().filter((t) => {
        if (t.id === player.id) return false;
        if (player.role === 'deputy' && t.role === 'marshal') return false;
        if (engine.getDistance(player.id, t.id) > range) return false;
        return true;
      });
      if (targets.length > 0) {
        const pick = chooseTarget(engine, player, targets);
        if (pick && engine.playCard(player.id, q.uid, pick.id).ok) return true;
      }
    }
  }

  // 9. End turn
  engine.endTurn(player.id);
  return true;
}
