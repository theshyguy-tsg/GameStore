/** Loạn Biển cắm vào máy chủ phòng. Luật ở gameEngine.js và rules/, máy đánh ở botAI.js. */
import { GameEngine } from '../gameEngine.js';
import { runBotStep } from '../botAI.js';
import { levelOption } from '../bots/kit.js';
import { seatOrder } from '../rules/deal.js';

/** Máy nghĩ bao lâu trước mỗi nước (mili giây): đáp trả, đi tiếp trong lượt, và mở đầu lượt mới. Cộng thêm tối đa `more` ngẫu nhiên cho giống người. */
const THINK = { reply: 1900, act: 2500, start: 3300, more: 900 };
const wide = (room) => room.enabledExpansions.includes('dodge_city');

export default {
  seats: (room) => (wide(room) ? { min: 3, max: 8 } : { min: 4, max: 7 }),
  turns: [25, 45, 60, 90, 120],
  turnDefault: 60,
  options: [levelOption('Dễ: hay bỏ lỡ nước và quên né. Khó: đọc phe kỹ hơn, biết phá đồ của địch. Chỉ dùng khi bàn có máy.')],
  expansions: true,
  openingMs: 25_000, // mọi người xem vai và thuyền trưởng, đủ người sẵn sàng thì vào ngay
  order: seatOrder, // mỗi ván ngồi cạnh người khác
  create({ catalog, room, seats }) {
    const engine = new GameEngine(catalog, seats, room.enabledExpansions);
    engine.askLuck = true;
    engine.level = room.settings?.game?.level;
    return engine;
  },
  restore: ({ catalog, data }) => GameEngine.restore(catalog, data),
  absent: 'bot',
  /** Đánh với máy mức Dễ thì xu và kinh nghiệm còn một nửa, để không ai cày bằng máy Dễ. Mức Vừa và Khó như trước. */
  worth: (e) => (e.level === 'de' && e.players.some((p) => p.isBot) ? { pay: 0.5 } : {}),
  bot: runBotStep,
  think(room) {
    const e = room.engine;
    const fresh = room.thoughtOf !== e.turnSeq;
    if (e.phase === 'play') room.thoughtOf = e.turnSeq;
    return (e.phase === 'awaiting_response' ? THINK.reply : fresh ? THINK.start : THINK.act) + Math.random() * THINK.more;
  },
  act(e, me, msg) {
    switch (msg.type) {
      case 'play_card': return e.playCard(me, msg.cardUid, msg.targetId, msg.choice || null);
      case 'use_in_play': return e.useInPlay(me, msg.cardUid, msg.targetId, msg.choice || null);
      case 'use_ability': return e.useAbility(me, { uids: Array.isArray(msg.uids) ? msg.uids.map(String) : [], targetId: msg.targetId });
      case 'respond_attack': { const uid = msg.dodgeCardUid || msg.cardUid || null; return e.respondAttack(me, uid, !uid); }
      case 'barrel_check': return e.useBarrelCheck(me, { pick: msg.pick });
      case 'draw_luck': return e.drawLuck(me, { pick: msg.pick });
      case 'use_sid_heal': return e.useSidHeal(me, msg.uid1, msg.uid2);
      case 'choose_draw': return e.resolveDrawChoice(me, msg.choice || msg);
      case 'save_death': return e.respondSaveDeath(me, msg.action || 'accept_death', msg);
      case 'end_turn': return e.endTurn(me, msg.discardUids || []);
      default: return { ok: false };
    }
  },
};
