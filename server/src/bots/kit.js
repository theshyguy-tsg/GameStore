/**
 * Khung chung cho máy chơi của mọi trò. Trò mới chỉ viết "nghĩ" trong games/<trò>/ai.js, còn mức, công bằng và chống đứng bàn nằm ở đây.
 * Cách làm và danh sách phải đạt: docs/MAY_CHOI.md. Bài kiểm chung cho mọi trò: botsTest.js.
 */
export const LEVELS = ['de', 'vua', 'kho'];
export const DEFAULT_LEVEL = 'vua';

/** Mục "Sức của máy" trong phòng chờ, giống nhau ở mọi trò. `bot: true`: chỉ hiện khi bàn có máy. */
export const levelOption = (note = 'Chỉ dùng khi bàn có máy.') => ({ id: 'level', nameVi: 'Sức của máy', def: DEFAULT_LEVEL, items: [['de', 'Dễ'], ['vua', 'Vừa'], ['kho', 'Khó']], note, bot: true });
export const levelOf = (value) => (LEVELS.includes(value) ? value : DEFAULT_LEVEL);

/** Bao nhiêu bước liền mà ván không đổi thì coi là máy kẹt. */
const STUCK = 6;
/** Dấu vết của ván: bất kỳ nước đi thật nào cũng làm nó khác đi. */
const trace = (e) => JSON.stringify([e.phase, e.turnSeq, e.roundNumber, e.pending?.type, e.pending?.targetId, e.logN ?? e.log?.length, e.log?.at(-1), e.stage,
  e.players.map((p) => [p.hp, p.hand?.length, p.inPlay?.length, p.score])]);

/** Bỏ lượt hộ máy bằng đúng đường mà đồng hồ dùng khi người chơi hết giờ. */
function skip(e) {
  if (e.phase === 'awaiting_response') e.forceResolvePendingTimeout();
  else if (e.phase === 'play') e.forceEndTurnTimeout();
}

/**
 * Cho máy đi một bước. Máy lỗi, không ra nước nào, hoặc cứ đi mà ván không nhúc nhích thì bỏ lượt hộ, bàn không bao giờ đứng.
 * `watch`: chỗ nhớ riêng của từng bàn. `report(lỗi)`: để ghi nhật ký. Trả về true khi ván đã đi tiếp.
 */
export function stepBot(game, engine, watch = {}, report = () => {}) {
  const before = trace(engine);
  let why = null;
  try {
    if (!game.bot(engine)) why = 'máy không ra nước nào';
  } catch (err) {
    why = err;
  }
  const moved = trace(engine) !== before;
  watch.still = moved ? 0 : (watch.still || 0) + 1;
  if (!why && watch.still < STUCK) return true;
  if (moved) { report(why); return true; } // lỗi sau khi đã đi: ván vẫn chạy tiếp được
  report(why || 'máy lặp lại một nước không có tác dụng');
  watch.still = 0;
  try { skip(engine); } catch (err) { report(err); }
  return trace(engine) !== before;
}
