function chooseTarget(engine, player, targets) {
  // Smart role-aware target priority matching authentic BANG! play
  const scored = targets.map((t) => {
    let score = 0;
    if (player.role === 'bandit') {
      if (t.role === 'marshal') score += 100;
      else if (t.role === 'deputy') score += 45;
      else if (t.role === 'drifter') score += 20;
      else score -= 40; // avoid shooting fellow pirates
    } else if (player.role === 'deputy') {
      if (t.role === 'marshal') score -= 200; // NEVER shoot Đô Đốc!
      else if (t.role === 'bandit') score += 80;
      else if (t.role === 'drifter') score += 60;
      else score -= 120;
    } else if (player.role === 'marshal') {
      if (t.role === 'bandit') score += 75;
      else if (t.role === 'drifter') score += 50;
      else score -= 35;
    } else if (player.role === 'drifter') {
      // Corsair tries to eliminate bandits/deputies first and leave Đô Đốc for final duel
      const aliveNonMarshal = engine.livingPlayers().filter((p) => p.role !== 'marshal' && p.id !== player.id);
      if (aliveNonMarshal.length > 0 && t.role === 'marshal') score -= 50;
      else if (t.role === 'bandit' || t.role === 'deputy') score += 60;
      else score += 90;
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
    // Try Barrel / Ironclad Jules first before spending a Missed! card (original BANG! order)
    if ((engine.pending.barrelsLeft ?? 0) > 0) {
      const bRes = engine.useBarrelCheck(target.id);
      if (bRes.ok) return true;
    }
    const dodge = target.hand.find(
      (c) =>
        c.category === 'defense' ||
        (target.character.id === 'base_twin_janet' && c.category === 'attack') ||
        target.character.id === 'dc_mirage_elena'
    );
    engine.respondAttack(target.id, dodge ? dodge.uid : null);
    return true;
  }

  const player = engine.currentPlayer;
  if (!player || !player.isBot || engine.phase !== 'play') return false;

  // 1. Equip weapons/equipment (never try duplicate non-weapon blue cards!)
  const equip = player.hand.find((c) => {
    if (c.border !== 'blue' || c.id === 'stockade' || c.id === 'powder_keg') return false;
    if (c.category !== 'weapon' && player.inPlay.some((eq) => eq.id === c.id)) return false;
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
