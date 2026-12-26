/**
 * Máy chơi Tắc Kè. Chỉ nhìn bài của chính nó và những gì cả bàn đều thấy: số lá, màu đang đánh, ai từng phải rút ở màu nào.
 *   de   hay đánh bừa, hay quên hô, ít khi bắt lỗi
 *   vua  dồn về màu mình nhiều, biết chặn người sắp hết bài
 *   kho  thêm: nhớ màu người kế từng phải rút, và tính trước nhiều nước (ahead.js)
 */
import { COLORS, isNumber, pointsOf } from './rules.js';

export const HABIT = {
  de: { wild: 0.38, forget: 0.4, catch: 0.2, doubt: 0.04 },
  vua: { wild: 0.06, forget: 0.12, catch: 0.55, doubt: 0.12 },
  kho: { wild: 0, forget: 0.03, catch: 0.92, doubt: 0.15 },
};
const pick = (list, rnd) => list[Math.floor(rnd() * list.length)];

/** Màu nên chọn: màu mình còn nhiều; mức khó còn né màu người kế đang có và ưu tiên màu họ từng phải rút. */
export function bestColor(hand, { level, lack = {}, rnd = Math.random }) {
  if (level === 'de') return pick(COLORS, rnd);
  const at = (c) => hand.filter((x) => x.c === c).reduce((n, x) => n + 10 + (isNumber(x) ? 0 : 4), 0) + (level === 'kho' && lack[c] ? 7 : 0) + rnd();
  return [...COLORS].sort((a, b) => at(b) - at(a))[0];
}

/** Trọng số chấm điểm một lá. Mức khó dùng bộ số đã dò bằng hàng trăm nghìn ván máy đánh với máy. */
export const WEIGHT = {
  vua: { pts: 0.16, late: 0.55, same: 3.2, wild: 16, free: 10, lack: 0, hit: 0.35, hit4: 1.4, hit2: 3.2, hai: 9, mat: 6, quay: 1.5, bon: 14, bao: 8, mua: 9, qua: 9, khien: 14, swap: 7, pass: 5 },
};
WEIGHT.de = WEIGHT.vua;
WEIGHT.kho = { pts: 0, late: 0, same: 5, wild: 35, free: 4.1, lack: 5, hit: 0.9, hit4: 0.4, hit2: 2.1, hai: 5.5, mat: 5.7, quay: 4.6, bon: 14.8, bao: 1.7, mua: 6.3, qua: 1.8, khien: 7, swap: 5.2, pass: 5.2 };

/** Chấm điểm một lá. Cao hơn thì nên đánh trước. */
function worth(card, v) {
  const { hand, next, danger, w, lack, players } = v; const rest = hand.filter((x) => x !== card); const same = (c) => rest.filter((x) => x.c === c).length;
  let s = pointsOf(card) * (danger ? w.late : w.pts);
  if (card.c) s += same(card.c) * w.same; else s -= rest.length > 2 ? w.wild : -w.free; // giữ lá đổi màu tới lúc cần
  if (card.c && lack[card.c]) s += w.lack;
  const attack = { hai: w.hai, mat: w.mat, quay: players === 2 ? w.mat : w.quay, bon: w.bon, bao: w.bao }[card.k] || 0;
  s += attack * (next.count <= 2 ? w.hit2 : next.count <= 4 ? w.hit4 : w.hit);
  if (card.k === 'mua') s += same(card.c) * w.mua; // trút được càng nhiều càng tốt
  if (card.k === 'qua') s += w.qua;
  if (card.k === 'khien') s -= rest.length > 1 ? w.khien : -4; // để dành đỡ đòn
  if (card.k === '7' && v.swap) { const low = Math.min(...v.others.map((p) => p.count)); s += (rest.length - low) * w.swap; }
  if (card.k === '0' && v.swap) s += (rest.length - v.prev.count) * w.pass;
  return s;
}

/**
 * Một nước của máy: { act: 'play', uid, color, target, gift } | 'draw' | 'pass' | 'pay' | 'doubt'.
 * `view`: đúng bản máy chủ gửi cho người ngồi ghế đó. `lackOf(id)`: các màu người đó từng phải rút.
 */
export function chooseMove(view, meId, { level = 'vua', lackOf = () => ({}), rnd = Math.random } = {}) {
  const h = HABIT[level] || HABIT.vua; const i = view.players.findIndex((p) => p.id === meId); const n = view.players.length;
  const next = view.players[(((i + view.dir) % n) + n) % n]; const prev = view.players[(((i - view.dir) % n) + n) % n]; const others = view.players.filter((p) => p.id !== meId);
  const { hand } = view; const can = hand.filter((c) => c.ok);
  if (view.debt) {
    const guard = can.find((c) => c.k === 'hai') || can.find((c) => c.k === 'khien') || can.find((c) => c.k === 'bon');
    if (guard && rnd() > h.wild) return finish(guard);
    if (view.debt.canDoubt) { // còn nhiều bài mà vẫn đánh Cộng Bốn thì đáng ngờ, nhất là khi họ vừa đánh màu cũ
      const foe = view.players.find((p) => p.id === view.debt.by); const sure = level === 'de' ? h.doubt : foe.count >= 8 ? 0.7 : foe.count >= 6 ? h.doubt * 2 : h.doubt;
      if (rnd() < sure) return { act: 'doubt' };
    }
    return { act: 'pay' };
  }
  if (view.drawn) { const c = can[0]; return c && !(level !== 'de' && c.k === 'khien' && hand.length > 2) ? finish(c) : { act: 'pass' }; }
  if (!can.length) return { act: 'draw' };
  if (rnd() < h.wild) return finish(pick(can, rnd));
  const v = { hand, next, prev, others, w: WEIGHT[level] || WEIGHT.vua, lack: lackOf(next.id), players: n, swap: view.options.doi === 'bat', danger: others.some((p) => p.count <= 2) };
  const best = can.map((c) => [worth(c, v) + rnd() * 1.5, c]).sort((a, b) => b[0] - a[0])[0][1];
  return finish(best);

  function finish(card) {
    const rest = hand.filter((x) => x !== card); const out = { act: 'play', uid: card.uid };
    if (['doi', 'bon', 'bao'].includes(card.k)) out.color = bestColor(rest, { level, lack: lackOf(next.id), rnd });
    const few = [...others].sort((a, b) => a.count - b.count);
    if (card.k === '7' && view.options.doi === 'bat') out.target = (level === 'de' ? pick(others, rnd) : few[0]).id;
    if (card.k === 'qua' && rest.length) {
      out.target = (level === 'de' ? pick(others, rnd) : few[0]).id;
      const lone = (c) => rest.filter((x) => x.c === c.c).length; // tặng lá khó đánh nhất: màu lẻ, điểm cao, nhưng không tặng lá đổi màu cho người sắp thắng
      out.gift = (level === 'de' ? pick(rest, rnd) : [...rest].sort((a, b) => (a.c ? lone(a) * 10 : 60) - pointsOf(a) * 0.4 - ((b.c ? lone(b) * 10 : 60) - pointsOf(b) * 0.4))[0]).uid;
    }
    return out;
  }
}
