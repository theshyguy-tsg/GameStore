/** Luật Cờ Caro: bàn 15 x 15, năm quân liền là thắng. Luật "chan": đúng năm quân mà bị đối thủ chặn cả hai đầu thì chưa thắng. */
export const SIZE = 15;
export const DIRS = [[1, 0], [0, 1], [1, 1], [1, -1]];
export const inside = (x, y) => x >= 0 && y >= 0 && x < SIZE && y < SIZE;
export const at = (x, y) => y * SIZE + x;
export const emptyBoard = () => new Int8Array(SIZE * SIZE); // 0 trống, 1 là X, 2 là O

/** Đường thắng đi qua ô vừa đánh, hoặc null. */
export function winLine(board, x, y, rule) {
  const who = board[at(x, y)];
  if (!who) return null;
  for (const [dx, dy] of DIRS) {
    let [ax, ay, bx, by] = [x, y, x, y];
    while (inside(ax - dx, ay - dy) && board[at(ax - dx, ay - dy)] === who) { ax -= dx; ay -= dy; }
    while (inside(bx + dx, by + dy) && board[at(bx + dx, by + dy)] === who) { bx += dx; by += dy; }
    const n = Math.max(Math.abs(bx - ax), Math.abs(by - ay)) + 1;
    if (n < 5) continue;
    const foe = (px, py) => inside(px, py) && board[at(px, py)] === 3 - who;
    if (rule === 'chan' && n === 5 && foe(ax - dx, ay - dy) && foe(bx + dx, by + dy)) continue;
    return Array.from({ length: n }, (_, i) => [ax + dx * i, ay + dy * i]);
  }
  return null;
}
