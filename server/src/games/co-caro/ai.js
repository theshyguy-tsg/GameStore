/**
 * Máy đánh Cờ Caro, ba mức:
 *   de    thấy nước thắng ngay thì đánh, còn lại chọn đại trong vài nước tạm được, thỉnh thoảng quên chặn
 *   vua   cân công và thủ, không nhìn trước
 *   kho   nhìn trước ba nước, tìm chuỗi ép bốn liên tiếp của mình và phá chuỗi của đối thủ
 * Mỗi lần nghĩ có hạn giờ (BUDGET) vì máy chủ còn phục vụ các bàn khác.
 */
import { DIRS, SIZE, at, inside, winLine } from './rules.js';

const BUDGET = 45;
const FIVE = 1e7;
const OPEN4 = 1e6;
const FOUR = 6e4;
const OPEN3 = 2.4e4;
const THREE = 1800;
const OPEN2 = 700;
const TWO = 90;

/** Thế cờ theo một hướng nếu `who` đánh vào (x, y): năm ô liền nhau nào còn đánh được thì tính số quân đã có. */
function shape(board, x, y, dx, dy, who, rule) {
  const line = [];
  for (let k = -5; k <= 5; k += 1) {
    const [px, py] = [x + dx * k, y + dy * k];
    line.push(k === 0 ? who : inside(px, py) ? board[at(px, py)] : -1);
  }
  let best = 0;
  let ways = 0; // bao nhiêu khung năm ô cùng đạt mức cao nhất: bốn quân mà có từ hai khung là bốn hở
  for (let s = 1; s <= 5; s += 1) {
    let n = 0;
    for (let i = s; i < s + 5; i += 1) { if (line[i] === who) n += 1; else if (line[i] !== 0) { n = -1; break; } }
    if (n < 0) continue;
    const foe = (v) => v === 3 - who;
    if (rule === 'chan' && foe(line[s - 1]) && foe(line[s + 5])) continue; // khung này có đủ năm cũng không thắng
    if (n > best) { best = n; ways = 1; } else if (n === best) ways += 1;
  }
  if (best >= 5) return FIVE;
  if (best === 4) return ways > 1 ? OPEN4 : FOUR;
  if (best === 3) return ways > 2 ? OPEN3 : THREE * ways;
  if (best === 2) return ways > 3 ? OPEN2 : TWO * ways;
  return best * 4 * ways;
}

/** Giá trị của một nước cho một bên. Hai thế ép cùng lúc gần như thắng. */
function worth(board, x, y, who, rule) {
  let sum = 0; let fours = 0; let threes = 0;
  for (const [dx, dy] of DIRS) {
    const v = shape(board, x, y, dx, dy, who, rule);
    if (v >= FIVE) return FIVE;
    if (v >= FOUR) fours += 1; else if (v >= OPEN3) threes += 1;
    sum += v;
  }
  if (fours > 1 || (fours && threes)) sum += OPEN4 * 0.8;
  else if (threes > 1) sum += OPEN4 * 0.3;
  return sum;
}

/** Các ô trống cách quân gần nhất không quá hai ô. */
function near(board) {
  const seen = new Set();
  for (let y = 0; y < SIZE; y += 1) for (let x = 0; x < SIZE; x += 1) {
    if (!board[at(x, y)]) continue;
    for (let j = -2; j <= 2; j += 1) for (let i = -2; i <= 2; i += 1) if (inside(x + i, y + j) && !board[at(x + i, y + j)]) seen.add(at(x + i, y + j));
  }
  return [...seen];
}
function ranked(board, who, rule, defend = 0.9) {
  return near(board).map((c) => {
    const [x, y] = [c % SIZE, Math.floor(c / SIZE)];
    const mine = worth(board, x, y, who, rule);
    const theirs = worth(board, x, y, 3 - who, rule);
    return { x, y, mine, theirs, v: mine + theirs * defend + (7 - Math.max(Math.abs(x - 7), Math.abs(y - 7))) };
  }).sort((a, b) => b.v - a.v);
}

/** Chuỗi ép bốn: mỗi nước đều buộc đối thủ chặn một ô, tới khi thành năm. Trả về nước đầu tiên. */
function forceFour(board, who, rule, depth, stop) {
  if (depth <= 0 || Date.now() > stop) return null;
  for (const m of ranked(board, who, rule, 0)) {
    if (m.mine < FOUR) break;
    if (m.mine >= OPEN4) return m;
    const c = at(m.x, m.y);
    board[c] = who;
    const blocks = near(board).filter((k) => worth(board, k % SIZE, Math.floor(k / SIZE), who, rule) >= FIVE);
    let won = blocks.length > 1;
    if (blocks.length === 1) {
      const [bx, by] = [blocks[0] % SIZE, Math.floor(blocks[0] / SIZE)];
      board[blocks[0]] = 3 - who;
      if (!winLine(board, bx, by, rule)) {
        const foeWins = near(board).some((k) => worth(board, k % SIZE, Math.floor(k / SIZE), 3 - who, rule) >= FIVE);
        won = !foeWins && Boolean(forceFour(board, who, rule, depth - 1, stop));
      }
      board[blocks[0]] = 0;
    }
    board[c] = 0;
    if (won) return m;
  }
  return null;
}

export function chooseMove(board, who, { level = 'vua', rule = 'chan', rnd = Math.random } = {}) {
  const list = ranked(board, who, rule);
  if (!list.length) return board[at(7, 7)] ? null : { x: 7, y: 7 };
  const win = list.find((m) => m.mine >= FIVE);
  if (win) return win;
  const must = list.filter((m) => m.theirs >= FIVE).sort((a, b) => b.v - a.v)[0];
  if (level === 'de') {
    if (must && rnd() < 0.8) return must;
    const some = list.slice(0, 7);
    return some[Math.floor(rnd() * rnd() * some.length)];
  }
  if (must) return must;
  if (level === 'vua') { const top = list.filter((m) => m.v >= list[0].v * 0.93).slice(0, 3); return top[Math.floor(rnd() * top.length)]; }

  const stop = Date.now() + BUDGET;
  const forced = forceFour(board, who, rule, 7, stop - BUDGET * 0.45);
  if (forced) return forced;
  // Đối thủ đang có chuỗi ép thắng thì chỉ xét những nước phá được chuỗi đó
  const cand = list.slice(0, 10);
  const threat = forceFour(board, 3 - who, rule, 6, Date.now() + BUDGET * 0.25);
  const safe = threat ? cand.filter((m) => {
    const c = at(m.x, m.y); board[c] = who;
    const still = m.mine < FOUR && forceFour(board, 3 - who, rule, 6, Date.now() + 4);
    board[c] = 0;
    return !still;
  }) : cand;
  const pool = safe.length ? safe : cand;
  let best = pool[0];
  let score = -Infinity;
  const WIDTH = 3; // xét ba nước trả lời hay nhất; đã thử 4 và 6, nhìn thêm tầng thì hết giờ sớm và đánh dở hơn
  /** Cộng dồn theo dòng chính: nước của mình được cộng, nước trả lời tốt nhất của đối thủ bị trừ, càng xa càng nhẹ. */
  const line = (side, depth, weight) => {
    const next = ranked(board, side, rule);
    if (!next.length) return 0;
    if (next[0].mine >= FIVE || depth >= 1 || Date.now() > stop) return Math.min(next[0].mine, OPEN4 * 2) * weight;
    let top = -Infinity;
    for (const m of next.slice(0, WIDTH)) {
      const c = at(m.x, m.y); board[c] = side;
      top = Math.max(top, Math.min(m.mine, OPEN4 * 2) * weight + Math.min(m.theirs, OPEN4) * weight * 0.3 - line(3 - side, depth + 1, weight * 0.8));
      board[c] = 0;
    }
    return top;
  };
  for (const m of pool) {
    if (Date.now() > stop) break;
    const c = at(m.x, m.y); board[c] = who;
    const v = m.v - line(3 - who, 0, 0.85);
    board[c] = 0;
    if (v > score) { score = v; best = m; }
  }
  return best;
}
