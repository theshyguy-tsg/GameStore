/**
 * Máy đánh Loạn Biển. Máy KHÔNG biết vai của ai ngoài Đô Đốc và chính nó: mọi suy đoán chỉ dựa vào việc ai cũng thấy trên bàn
 * (ai đánh Đô Đốc, ai giúp Đô Đốc, ai vừa bắn mình, vai của tàu đã chìm). Có bài kiểm ở rulesTest.js và botsTest.js: đổi vai kín
 * hay bài trên tay của người khác thì máy vẫn chọn y như cũ.
 *
 * Ba mức (engine.level, chọn ở phòng chờ):
 *   de   nhắm lung tung, hay bỏ lỡ nước, thỉnh thoảng quên né. Sĩ Quan vẫn không bắn Đô Đốc
 *   vua  biết đọc phe, trang bị trước rồi mới bắn
 *   kho  thêm: loại trừ vai theo tàu đã chìm, cướp và phá đúng món đồ nguy hiểm, giữ lại lá quý lúc bỏ bài dư, chỉ đấu súng khi có lợi
 */
import { levelOf } from './bots/kit.js';

const levelFor = (engine, player) => levelOf(player.botLevel || engine.level);
/** Linh cảm riêng của từng máy với từng tàu trong lượt này, 0 tới 1. Nhờ nó mà khi chưa có bằng chứng, các máy không cùng dí một người. */
function hunch(engine, a, b) {
  let h = 2166136261;
  for (const ch of `${engine.luckSeed}|${a}|${b}|${engine.turnSeq || 0}`) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  h = Math.imul(h ^ (h >>> 15), 2246822507);
  return ((h ^ (h >>> 13)) >>> 0) / 4294967296;
}

/** Phe của `t` theo mắt mức Khó, từ -1 (chắc chắn phe Đô Đốc) tới 1 (chắc chắn chống Đô Đốc). Chỉ dùng số vai còn lại và việc đã thấy. */
function leaning(engine, player, t) {
  if (t.role === 'marshal') return -1;
  const left = { deputy: 0, bandit: 0, drifter: 0 };
  // Số vai mỗi loại là luật chung cả bàn đều biết, trừ đi tàu đã chìm (đã lật vai) và chính mình
  for (const p of engine.players) if (p.role in left) left[p.role] += 1;
  for (const p of engine.players) if ((!p.alive || p.id === player.id) && p.role in left) left[p.role] -= 1;
  const all = left.deputy + left.bandit + left.drifter;
  if (!all) return 0;
  if (!left.deputy) return 1;
  if (left.deputy === all) return -1;
  const h = engine.hostilityToMarshal?.[t.id] || 0;
  return Math.max(-0.95, Math.min(0.95, (left.bandit - left.deputy) / all * 0.3 + (h > 0 ? h * 0.3 : h * 0.35)));
}

export function chooseTarget(engine, player, targets) {
  engine.luckSeed ??= Math.random(); // mỗi ván một khác, nếu không ván nào cũng cùng một người ăn phát đầu
  const level = levelFor(engine, player);
  if (level === 'de') return [...targets].sort((a, b) => hunch(engine, player.id, b.id) - hunch(engine, player.id, a.id))[0] || null;
  if (level === 'kho') return sharpTarget(engine, player, targets);
  const hostility = engine.hostilityToMarshal || {};
  const aimed = engine.aimed?.round === engine.roundNumber ? engine.aimed.by : {};
  const others = engine.livingPlayers().filter((p) => p.role !== 'marshal' && p.id !== player.id).length;
  const scored = targets.map((t) => {
    const h = hostility[t.id] || 0;
    const isMarshal = t.role === 'marshal'; // vai duy nhất công khai
    let score = 0;
    let known = isMarshal || h >= 2; // có lý do rõ để đánh tàu này
    if (player.role === 'bandit') {
      if (isMarshal) score += 100;
      else if (h < 0) { score += 45; known = true; } // từng bênh Đô Đốc, hẳn là Sĩ Quan
      else if (h >= 2) { score -= 35; known = false; } // đã đánh Đô Đốc, hẳn cùng phe
      else score += 12;
    } else if (player.role === 'deputy' || player.role === 'marshal') {
      if (isMarshal) score -= 240; // Sĩ Quan không bao giờ bắn Đô Đốc
      else if (h >= 2) score += 90 + h * 6;
      else if (h < 0) score -= 45;
      else score += 20;
    } else if (player.role === 'drifter') {
      // Lính Đánh Thuê dọn những tàu khác trước, để Đô Đốc lại cho trận tay đôi cuối
      if (others > 0 && isMarshal) { score -= 65; known = false; } else score += h >= 2 ? 65 : 45;
    }
    if (known) score += Math.max(0, 6 - t.hp) * 4; // kẻ địch đã rõ và sắp chìm thì dứt điểm
    else {
      // Chưa rõ phe: trả đũa ai vừa đánh mình, nhường người đang bị cả bàn dí, còn lại theo linh cảm
      if (engine.lastHitBy?.[player.id] === t.id) score += 14;
      score -= Math.min(3, (aimed[t.id] || []).filter((id) => id !== player.id).length) * 9;
      score += hunch(engine, player.id, t.id) * 16;
    }
    return { t, score };
  });
  scored.sort((a, b) => b.score - a.score);
  return scored[0]?.t || null;
}

/** `t` có vẻ là đồng minh của `player` không. Mức Khó thà không đánh còn hơn đánh người cùng phe. */
function friendly(engine, player, t) {
  if (player.role === 'drifter') return t.role === 'marshal' && engine.livingPlayers().length > 2;
  const lean = leaning(engine, player, t);
  return player.role === 'bandit' ? t.role !== 'marshal' && lean > 0.45 : lean < -0.45;
}

/** Mức Khó: chọn theo phe đã đoán, rồi tới tàu nào sắp chìm và ít chỗ dựa nhất. */
function sharpTarget(engine, player, all) {
  const targets = all.filter((t) => !friendly(engine, player, t));
  const others = engine.livingPlayers().filter((p) => p.role !== 'marshal' && p.id !== player.id);
  const score = (t) => {
    const lean = leaning(engine, player, t);
    let s = Math.max(0, 5 - t.hp) * 5 - t.hand.length * 1.2 - (t.inPlay.some((c) => c.id === 'iron_plate') ? 5 : 0);
    if (player.role === 'bandit') s += t.role === 'marshal' ? 120 : -lean * 60;
    else if (player.role === 'drifter') {
      // Giữ hai phe ngang nhau, để Đô Đốc sống tới trận tay đôi cuối
      const foes = others.filter((p) => leaning(engine, player, p) > 0.3).length;
      s += t.role === 'marshal' ? (others.length ? -200 : 100) : (foes * 2 >= others.length ? lean : -lean) * 25 + 20;
    } else s += t.role === 'marshal' ? -240 : lean * 60;
    if (engine.lastHitBy?.[player.id] === t.id) s += 10;
    return s + hunch(engine, player.id, t.id) * 8;
  };
  return targets.map((t) => [score(t), t]).sort((a, b) => b[0] - a[0])[0]?.[1] || null;
}

/** Món đồ đang ngửa đáng lấy hoặc đáng phá, cả bàn đều thấy. Dưới 4 thì thà lấy một lá trên tay. */
const gearWorth = (c) => ({ iron_plate: 9, dc_hideout: 7, saddle_horse: 7, dc_silver_plate: 6, brass_spyglass: 6 }[c.id]
  ?? (c.category === 'weapon' ? (c.unlimitedQuickdraw ? 8 : (c.range || 1) + 2) : c.border === 'green' ? 5 : c.category === 'delay' ? -5 : 4));
/** Mức Khó giữ lá theo việc nó làm được cho mình, không theo thứ tự rút. */
function handWorth(engine, player, c) {
  if (c.category === 'heal') return player.hp < player.maxHp ? 10 : 8;
  if (engine._isDefenseCardFor(player, c)) return 7;
  if (['express_line', 'mail_coach'].includes(c.id)) return 9;
  if (['steal', 'disruption', 'draw'].includes(c.category)) return 6;
  if (engine._isQuickdrawCardFor(player, c)) return 5.5;
  if (c.category === 'attack' || c.category === 'aoe') return 5;
  return player.inPlay.some((x) => x.id === c.id) ? 0 : 3;
}
/** Mức Dễ có lúc bỏ lỡ. Cùng một lá trong cùng một lượt thì luôn cùng một câu trả lời, nên không phải "thử lại tới khi được". */
const slips = (engine, player, key, odds) => levelFor(engine, player) === 'de' && hunch(engine, player.id, key) < odds;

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
      const sharp = levelFor(engine, target) === 'kho' && [...pool].sort((a, b) => handWorth(engine, target, b) - handWorth(engine, target, a))[0];
      const best = sharp || pool.find((c) => c.id === 'whiskey' && target.hp < target.maxHp)
        || pool.find((c) => c.category === 'defense' || c.id === 'quickdraw')
        || pool[0];
      engine.respondAttack(target.id, best ? best.uid : null);
      return true;
    }

    // Try Barrel / Ironclad Jules first before spending a Missed! card (original BANG! order)
    if ((engine.pending.barrelsLeft ?? 0) > 0) {
      const bRes = engine.useBarrelCheck(target.id);
      if (bRes.ok) return true;
    }
    engine.respondAttack(target.id, slips(engine, target, `né${engine.pending.attackerId}`, 0.25) ? null : engine.bestGuard(target), true);
    return true;
  }

  const player = engine.currentPlayer;
  if (!player || !player.isBot || engine.phase !== 'play') return false;

  for (const move of plannedMoves(engine, player)) {
    if (move.run().ok) return true;
  }
  const drop = levelFor(engine, player) === 'kho' ? [...player.hand].sort((a, b) => handWorth(engine, player, a) - handWorth(engine, player, b)).map((c) => c.uid) : [];
  engine.endTurn(player.id, drop);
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
  const sharp = levelFor(engine, player) === 'kho';

  const consider = (card, opt, fromPlay) => {
    if (!opt?.ok || card.id === 'powder_keg' || slips(engine, player, card.uid, 0.3)) return;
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
    if (sharp && opt.kind === 'duel' && player.hand.filter((c) => engine._isQuickdrawCardFor(player, c)).length < Math.min(2, target.hand.length)) return;
    if (sharp && ['shot_all', 'attack_all'].includes(opt.kind)) { // đánh cả bàn thì phải trúng địch nhiều hơn trúng bạn
      const hit = engine.livingPlayers().filter((t) => t.id !== player.id).map((t) => (friendly(engine, player, t) ? -1 : player.role === 'bandit' && t.role === 'marshal' ? 1.5 : 0.5) / Math.max(1, t.hp - 1));
      if (hit.reduce((a, b) => a + b, 0) <= 0) return;
    }
    if (['shot_all', 'attack_all'].includes(opt.kind) && player.role === 'deputy' && marshal.hp <= 1) return;
    if (opt.cost && player.hand.length - (fromPlay ? 0 : 1) <= opt.cost && opt.kind !== 'heal') return;
    const choice = { costUids: spare(card.uid, opt.cost) };
    if (sharp && opt.pick && opt.pick !== 'hand') {
      const gear = [...target.inPlay].sort((a, b) => gearWorth(b) - gearWorth(a))[0];
      if (gear && (gearWorth(gear) >= 4 || !target.hand.length)) Object.assign(choice, { zone: 'inPlay', cardUid: gear.uid });
    }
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
