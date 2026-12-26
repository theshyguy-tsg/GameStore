/** Tắc Kè cắm vào máy chủ phòng. Luật ở rules.js và engine.js, máy chơi ở ai.js. Màn chơi: web-preview/games/tac-ke/. */
import { levelOption } from '../../bots/kit.js';
import { HABIT, chooseMove } from './ai.js';
import { TacKeEngine } from './engine.js';

const onOff = [['tat', 'Tắt'], ['bat', 'Bật']];

/** Một bước của máy. Bắt lỗi quên hô là một bước riêng, nên cả bàn kịp thấy. */
export function botStep(e, rnd = Math.random) {
  const me = e.currentPlayer;
  if (e.phase !== 'play' || !me?.isBot) return false;
  const h = HABIT[e.opt.level] || HABIT.vua;
  if (e.uncalled && e.uncalled !== me.id && e.eyed !== `${e.uncalled}:${e.logN}`) { // mỗi lần chỉ để ý một lượt
    const who = e.uncalled;
    if (rnd() < h.catch) return e.catchOut(me.id, who).ok;
    e.eyed = `${who}:${e.logN}`;
  }
  const m = chooseMove(e.getPublicState(me.id), me.id, { level: e.opt.level, lackOf: (id) => e.lack[id] || {}, rnd });
  if (m.act === 'draw') return e.draw(me.id).ok;
  if (m.act === 'pass') return e.pass(me.id).ok;
  if (m.act === 'pay') return e.pay(me.id).ok;
  if (m.act === 'doubt') return e.challenge(me.id).ok;
  if (me.hand.length === 2 && rnd() >= h.forget) e.call(me.id);
  const res = e.play(me.id, m.uid, m);
  return res.ok || e.draw(me.id).ok || e.pass(me.id).ok; // không bao giờ để ván đứng vì một nước hỏng
}

export default {
  seats: () => ({ min: 2, max: 8 }),
  turns: [10, 15, 20, 30, 45],
  turnDefault: 20,
  options: [
    { id: 'set', nameVi: 'Bộ bài', def: 'goc', items: [['goc', 'Bản thường'], ['bao', 'Bão Nhiệt Đới']], note: 'Bão Nhiệt Đới thêm 13 lá: Mưa Màu, Quà Tặng, Khiên Lá, Bão Lớn.' },
    { id: 'dich', nameVi: 'Chơi tới', def: 'van', items: [['van', 'Một ván'], ['200', '200 điểm'], ['500', '500 điểm']], note: 'Hết bài trước thì được điểm bằng tổng bài còn trên tay cả bàn.' },
    { id: 'don', nameVi: 'Cộng dồn', def: 'tat', items: onOff, note: 'Bị phạt rút mà có lá cộng thì chồng tiếp, người sau chịu cả đống.' },
    { id: 'doi', nameVi: 'Đổi tay 7 và 0', def: 'tat', items: onOff, note: 'Đánh số 7 thì đổi bài với một người. Đánh số 0 thì cả bàn chuyền bài.' },
    { id: 'chen', nameVi: 'Chen ngang', def: 'tat', items: onOff, note: 'Có lá giống hệt lá trên bàn thì đánh luôn, không cần tới lượt.' },
    { id: 'rut', nameVi: 'Không có lá hợp', def: 'mot', items: [['mot', 'Rút 1 lá'], ['den', 'Rút tới khi có']] },
    levelOption(),
  ],
  openingMs: 0,
  absent: 'bot',
  plain: true, // mỗi người một phe, không có vai: tổng kết và điểm hạng tính theo thứ hạng về đích
  /** Ván đầu xếp chỗ ngẫu nhiên, các ván sau giữ chỗ để ai cũng quen người ngồi cạnh. */
  order(players, last = []) {
    if (players.length === last.length && players.every((p) => last.includes(p.id))) return last.map((id) => players.find((p) => p.id === id));
    const out = [...players]; for (let i = out.length - 1; i > 0; i -= 1) { const j = Math.floor(Math.random() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; } return out;
  },
  create: ({ room, seats }) => new TacKeEngine(seats, room.settings.game),
  restore: ({ data }) => TacKeEngine.restore(data),
  act(e, me, msg) {
    const s = (v) => (typeof v === 'string' ? v : null);
    if (msg.type === 'tk_play') return e.play(me, s(msg.uid), { color: s(msg.color), target: s(msg.targetId), gift: s(msg.gift) });
    if (msg.type === 'tk_draw') return e.draw(me);
    if (msg.type === 'tk_pass') return e.pass(me);
    if (msg.type === 'tk_doubt') return e.challenge(me);
    if (msg.type === 'tk_call') return e.call(me);
    if (msg.type === 'tk_catch') return e.catchOut(me, s(msg.targetId));
    return { ok: false };
  },
  bot: (e) => botStep(e),
  /** Máy nghĩ bao lâu. Người thật vừa còn một lá mà quên hô thì chờ thêm, để họ còn kịp hô. */
  think(room) {
    const e = room.engine; const slip = e.uncalled && !e.by(e.uncalled).isBot;
    return (slip ? 2900 : e.debt ? 1700 : 1250) + Math.random() * 900;
  },
  record: (e) => ({ options: e.opt, rounds: e.roundNumber, points: Object.fromEntries(e.players.map((p) => [p.id, p.score])), reason: e.winner?.reason || null }),
  /** Một ván ngắn trả ít, chơi tới 200 hay 500 điểm trả nhiều hơn. Toàn máy thì trả ít và không tính hạng. */
  worth(e) {
    const played = e.players.reduce((n, p) => n + p.stats.played, 0); if (played < e.players.length * 2) return { ranked: false, pay: 0 };
    const humans = e.players.filter((p) => !p.isBot).length; const pay = Math.min(1, 0.2 + 0.12 * (e.roundNumber - 1));
    return { ranked: humans > 1, pay: humans > 1 ? pay : pay * 0.5 };
  },
};
