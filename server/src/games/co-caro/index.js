/** Cờ Caro cắm vào máy chủ phòng. Luật ở rules.js, ván đấu ở engine.js, máy đánh ở ai.js. Màn chơi: web-preview/games/co-caro/. */
import { levelOption } from '../../bots/kit.js';
import { chooseMove } from './ai.js';
import { CaroEngine, MARK } from './engine.js';

/** Ván ngắn hơn chừng này nước thì không tính điểm hạng và không trả xu, để không ai cày bằng cách xin thua liền tay. */
const REAL_MOVES = 9;

export default {
  seats: () => ({ min: 2, max: 2 }),
  turns: [15, 30, 45, 60, 90],
  turnDefault: 30,
  options: [
    { id: 'rule', nameVi: 'Luật thắng', def: 'chan', items: [['chan', 'Chặn hai đầu'], ['tu_do', 'Tự do']], note: 'Chặn hai đầu: đúng năm quân mà bị chặn cả hai đầu thì chưa thắng. Tự do: cứ năm quân liền là thắng.' },
    levelOption('Chỉ dùng khi đánh với máy.'),
  ],
  openingMs: 0,
  duel: true,
  absent: 'forfeit',
  /** Ván đầu bốc ngẫu nhiên ai đi trước, các ván sau đổi lượt. */
  order(players, last = []) {
    if (last.length === 2 && players.every((p) => last.includes(p.id))) return [players.find((p) => p.id === last[1]), players.find((p) => p.id === last[0])];
    return Math.random() < 0.5 ? [...players] : [...players].reverse();
  },
  create: ({ room, seats }) => new CaroEngine(seats, room.settings.game),
  restore: ({ data }) => CaroEngine.restore(data),
  act(e, me, msg) {
    if (msg.type === 'caro_place') return e.place(me, msg.x, msg.y);
    if (msg.type === 'caro_resign') return e.resign(me);
    if (msg.type === 'caro_ask') return e.ask(me, msg.what);
    if (msg.type === 'caro_answer') return e.answer(me, Boolean(msg.yes));
    return { ok: false };
  },
  bot(e) {
    const me = e.currentPlayer;
    if (e.phase !== 'play' || !me.isBot) return false;
    const m = chooseMove(e.board, MARK[me.role], { level: e.level, rule: e.rule });
    if (!m) return false;
    return e.place(me.id, m.x, m.y).ok;
  },
  think: () => 650 + Math.random() * 750,
  /** Phần ghi thêm vào lịch sử trận: đủ để dựng lại cả ván. */
  record: (e) => ({ moves: e.moves.map(([x, y]) => x.toString(15) + y.toString(15)).join(''), rule: e.rule, level: e.players.some((p) => p.isBot) ? e.level : null, reason: e.winner?.reason || null }),
  /** Trận có đáng tính hạng không, và trả bao nhiêu phần xu, kinh nghiệm. Một ván chỉ vài phút nên trả ít hơn Loạn Biển, đánh với máy còn ít hơn nữa. */
  worth(e) {
    if (e.moves.length < REAL_MOVES) return { ranked: false, pay: 0 };
    const bot = e.players.some((p) => p.isBot);
    return { ranked: !bot, pay: bot ? { de: 0.05, vua: 0.1, kho: 0.15 }[e.level] : 0.25 };
  },
};
