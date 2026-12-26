/** Bắn Tàu — Hải Đồ Sương Mù cắm vào máy chủ phòng Tụ Bàn. Luật ở rules.js, ván đấu ở engine.js, AI ở ai.js. */
import { levelOption } from '../../bots/kit.js';
import { botAct } from './ai.js';
import { BanTauEngine } from './engine.js';

const REAL_SHOTS = 10;

export default {
  seats: () => ({ min: 2, max: 2 }),
  turns: [20, 30, 45, 60],
  turnDefault: 30,
  options: [
    {
      id: 'mode',
      nameVi: 'Chế độ hải đồ',
      def: 'thuyen_truong',
      items: [['thuyen_truong', 'Hải Đồ Thuyền Trưởng (9×9)'], ['co_dien', 'Cổ Điển Thuần Túy (10×10)']],
      note: 'Hải Đồ Thuyền Trưởng có 6 nhân vật, Khí Gió, Đá Ngầm và thuyền hình khối. Cổ Điển là lưới 10×10 thuần suy luận.',
    },
    levelOption('Chỉ dùng khi đánh với máy.'),
  ],
  openingMs: 0,
  duel: true,
  absent: 'forfeit',
  order(players, last = []) {
    if (last.length === 2 && players.every((p) => last.includes(p.id))) {
      return [players.find((p) => p.id === last[1]), players.find((p) => p.id === last[0])];
    }
    return Math.random() < 0.5 ? [...players] : [...players].reverse();
  },
  create: ({ room, seats }) => new BanTauEngine(seats, room.settings.game),
  restore: ({ data }) => BanTauEngine.restore(data),
  act(e, me, msg) {
    if (msg.type === 'bt_captain') return e.pickCaptain(me, msg.captainId);
    if (msg.type === 'bt_place') return e.placeFleet(me, msg.ships);
    if (msg.type === 'bt_auto') return e.autoFleet(me);
    if (msg.type === 'bt_ready') return e.readySetup(me);
    if (msg.type === 'bt_fire') return e.fire(me, msg.x, msg.y);
    if (msg.type === 'bt_skill') return e.skill(me, msg);
    if (msg.type === 'bt_resign') return e.resign(me);
    return { ok: false };
  },
  bot: (e) => botAct(e),
  think: () => 550 + Math.random() * 650,
  record: (e) => ({
    mode: e.modeId,
    rounds: e.roundNumber,
    level: e.players.some((p) => p.isBot) ? e.level : null,
    reason: e.winner?.reason || null,
  }),
  worth(e) {
    const totalShots = e.players.reduce((n, p) => n + (p.stats?.shots || 0), 0);
    if (totalShots < REAL_SHOTS) return { ranked: false, pay: 0 };
    const bot = e.players.some((p) => p.isBot);
    return { ranked: !bot, pay: bot ? { de: 0.08, vua: 0.14, kho: 0.22 }[e.level] : 0.35 };
  },
};
