/**
 * Mỗi trò cắm vào máy chủ phòng (roomManager.js) bằng một bộ khai báo. Phòng chờ, mời bạn, thoại, chat, giữ ghế, lưu trận,
 * xu, giờ chơi, xếp hạng đều dùng chung; trò mới chỉ viết luật của nó rồi thêm một dòng vào GAMES.
 *
 *   seats(room)            { min, max } số người
 *   turns, turnDefault     các mức giờ mỗi lượt (giây) chủ phòng chọn được
 *   options                lựa chọn riêng của trò trong phòng chờ: [{ id, nameVi, items: [[giá trị, tên]], def, note, bot }]
 *   openingMs              thời gian xem bài đầu trận, 0 là vào ngay
 *   order(players, last)   thứ tự ngồi của ván mới
 *   create({ catalog, room, seats }) và restore({ catalog, data })   ván đấu
 *   act(engine, playerId, msg)   một thao tác của người chơi, trả về { ok, error }
 *   bot(engine)            một nước của máy, trả về false khi không có gì để đi. Khung chung: bots/kit.js, cách làm: docs/MAY_CHOI.md
 *   think(room)            máy nghĩ bao lâu (mili giây)
 *   absent                 'bot': vắng thì máy chơi hộ · 'forfeit': vắng thì xử thua
 *   plain                  mỗi người một phe: không có vai, không có MVP; điểm hạng theo thứ hạng về đích (`place` của từng người)
 *   duel                   đấu tay đôi: điểm hạng tính theo chênh lệch trình độ, hai người cùng bấm là đánh ván mới
 *
 * Ván đấu (engine) cần có: phase ('play' | 'awaiting_response' | 'finished'), players [{ id, name, isBot, alive }], currentPlayer,
 * pending, turnSeq, roundNumber, winner, log, fx, tally, snapshot(), getPublicState(người xem), offerClaims(), forceEndTurnTimeout(), _log().
 */
import loanBien from './loan-bien.js';
import coCaro from './co-caro/index.js';
import tacKe from './tac-ke/index.js';
import banTau from './ban-tau/index.js';
import { stepBot } from '../bots/kit.js';
import { logger } from '../logger.js';

/** Trò như file của nó khai. */
export const RAW = { loan_bien: loanBien, co_caro: coCaro, tac_ke: tacKe, ban_tau: banTau };
/** Bản máy chủ phòng dùng: máy đi qua stepBot, nên trò nào máy cũng không làm đứng bàn được. */
const watches = new WeakMap(); // ván đấu → chỗ đếm số bước giậm chân
const guard = (id, game) => ({
  ...game,
  bot(engine) {
    if (!watches.has(engine)) watches.set(engine, {});
    return stepBot(game, engine, watches.get(engine), (why) => logger.error('game', 'bot_failed', { game: id, turn: engine.turnSeq, why: String(why?.stack || why).slice(0, 800) }));
  },
});
const GAMES = Object.fromEntries(Object.entries(RAW).map(([id, game]) => [id, guard(id, game)]));
export const DEFAULT_GAME = 'loan_bien';
export const HOSTED = Object.keys(GAMES);
export const isHosted = (gameId) => Object.hasOwn(GAMES, gameId);
export const gameOf = (room) => GAMES[room?.gameId] || GAMES[DEFAULT_GAME];
