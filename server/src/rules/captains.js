/**
 * Loạn Biển — Kỹ năng thuyền trưởng phải bấm nút mới dùng.
 * Kỹ năng tự động (rút thêm, phản đòn...) nằm đúng chỗ xảy ra trong gameEngine.js, hỏi qua `_is(player, id)`.
 */
import { shotBlock } from './effects.js';

const ACTIVE = {
  base_doc_sid: { labelVi: 'Bỏ 2 lá, hồi 1 máu', cards: 2, anytime: true, block: (e, p) => (p.hp >= p.maxHp ? 'Máu đang đầy.' : '') },
  dc_gambler_chuck: {
    labelVi: 'Mất 1 máu, rút 2 lá',
    block: (e, p) => (p.hp <= 1 ? 'Chỉ còn 1 máu.' : ''),
    run(e, p) {
      p.hp -= 1;
      e._give(p, 2);
      e._log(`${p.name} liều mất 1 máu để rút 2 lá.`);
    },
  },
  dc_doc_holiday: {
    labelVi: 'Bỏ 2 lá để bắn', cards: 2, perTurn: 1, target: true,
    // Không tính vào giới hạn bắn, nhưng đang bị cấm bắn thì cũng không dùng được
    block: (e, p) => (e._eventRules.noQuickdraw ? 'Vòng này không ai được bắn.' : p.noShot ? 'Lượt này bạn không được bắn nữa.' : ''),
    run(e, p, t) {
      e._startAttack(p, t, { card: { id: 'quickdraw' } });
      e._log(`${p.name} bỏ 2 lá để bắn ${t.name}.`);
    },
  },
  dc_merchant_jose: {
    labelVi: 'Bỏ lá viền xanh, rút 2 lá', cards: 1, perTurn: 2, border: 'blue',
    run(e, p) {
      e._give(p, 2);
      e._log(`${p.name} bán 1 trang bị, rút 2 lá.`);
    },
  },
  hc_dice_rolls: {
    labelVi: 'Bỏ 1 lá để gieo', cards: 1, perTurn: 1,
    run(e, p) {
      const red = (c) => ['hearts', 'diamonds'].includes(c?.suit);
      const won = red(e._drawCheck(p, red, 'Gieo xúc xắc', 'dice'));
      if (won) e._give(p, 2);
      e._log(`${p.name} gieo xúc xắc: ${won ? 'thắng, rút 2 lá' : 'thua'}.`);
    },
  },
};

const usable = (p, def) => (def.border ? p.hand.filter((c) => c.border === def.border) : p.hand);

/** Các kỹ năng bấm được của người chơi, kèm lý do nếu lúc này chưa dùng được. */
export function abilityOptions(e, player) {
  const def = ACTIVE[player.character.id];
  if (!def || !player.alive || !e._is(player, player.character.id)) return [];
  const myTurn = e.phase === 'play' && e.currentPlayer.id === player.id;
  if (!myTurn && !def.anytime) return [];
  let reason = def.block?.(e, player) || '';
  if (!reason && def.perTurn && (player.abilityUses || 0) >= def.perTurn) reason = `Mỗi lượt chỉ dùng ${def.perTurn} lần.`;
  if (!reason && usable(player, def).length < (def.cards || 0)) reason = def.border ? 'Không có lá viền xanh trên tay.' : 'Không đủ lá trên tay.';
  let targets = null;
  if (!reason && def.target) {
    const range = e.getAttackRange(player);
    targets = Object.fromEntries(e.livingPlayers().filter((t) => t.id !== player.id).map((t) => {
      const dist = e.getDistance(player.id, t.id);
      return [t.id, dist > range ? `Cách ${dist}, tầm ${range}` : ''];
    }));
    if (!Object.values(targets).includes('')) reason = 'Không tàu nào trong tầm.';
  }
  return [{ id: player.character.id, labelVi: def.labelVi, cards: def.cards || 0, border: def.border || null, ok: !reason, reason, targets }];
}

export function useAbility(e, player, { uids = [], targetId = null } = {}) {
  const [opt] = abilityOptions(e, player);
  if (!opt) return { ok: false, error: 'Bạn không có kỹ năng dùng được lúc này.' };
  if (!opt.ok) return { ok: false, error: opt.reason };
  const def = ACTIVE[opt.id];
  const picked = [...new Set(uids)].filter((uid) => usable(player, def).some((c) => c.uid === uid));
  if (picked.length !== opt.cards) return { ok: false, error: `Cần chọn đúng ${opt.cards} lá.` };
  if (picked.includes(e.requiredCard(player)?.uid)) return { ok: false, error: 'Phải chơi lá Luật Hải Tặc, không thể bỏ làm phí.' };
  if (opt.id === 'base_doc_sid') return e.useSidHeal(player.id, picked[0], picked[1]);
  if (opt.targets && opt.targets[targetId] !== '') return { ok: false, error: 'Cần chọn mục tiêu hợp lệ.' };
  for (const uid of picked) e._discardFromHand(player, player.hand.findIndex((c) => c.uid === uid));
  player.abilityUses = (player.abilityUses || 0) + 1;
  def.run(e, player, e.players.find((p) => p.id === targetId));
  return { ok: true };
}
