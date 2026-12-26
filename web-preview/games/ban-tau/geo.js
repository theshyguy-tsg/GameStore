/** Hình học trên biển, khớp với server/src/games/ban-tau/rules.js. Máy chủ vẫn là nơi quyết định; phần này chỉ để vẽ và để biết trước chỗ nào đặt vừa. */
export const SHAPES = {
  thuyen_truong: { soai_ham: [[0, 0], [1, 0], [2, 0], [2, 1]], thuyen_rong: [[0, 0], [1, 0], [2, 0]], phao_thuyen: [[0, 0], [1, 0], [2, 0]], thuyen_buom: [[0, 0], [1, 0], [1, 1]], thuyen_thung: [[0, 0], [1, 0]] },
  co_dien: { chien_ham: [[0, 0], [1, 0], [2, 0], [3, 0], [4, 0]], khu_truc: [[0, 0], [1, 0], [2, 0], [3, 0]], tuan_duong: [[0, 0], [1, 0], [2, 0]], thuyen_ngam: [[0, 0], [1, 0], [2, 0]], thuyen_nho: [[0, 0], [1, 0]] },
};
/** Giá tuyệt kỹ, và tuyệt kỹ nhắm vào đâu: `foe` biển đối thủ, `own` biển mình, `now` dùng ngay không cần chọn. `free`: dùng xong vẫn được bắn. */
export const CAPS = { linh_dang: { cost: 6, at: 'foe', free: true }, hung_loi: { cost: 6, at: 'foe' }, lao_kinh: { cost: 5, at: 'foe' }, moc_su: { cost: 4, at: 'now' }, van_trieu: { cost: 5, at: 'own', free: true }, hai_an: { cost: 4, at: 'own', free: true } };
export const keyOf = (x, y) => `${x},${y}`;
export const cellName = (x, y) => `${String.fromCharCode(65 + x)}${y + 1}`;
export const inside = (n, x, y) => x >= 0 && y >= 0 && x < n && y < n;
/** Xoay từng bước 90 độ theo chiều kim đồng hồ rồi đẩy về gốc. */
export function turned(shape, rot = 0) {
  const pts = shape.map(([x, y]) => [[x, y], [-y, x], [-x, -y], [y, -x]][((rot % 4) + 4) % 4]);
  const [mx, my] = [Math.min(...pts.map((p) => p[0])), Math.min(...pts.map((p) => p[1]))];
  return pts.map(([x, y]) => [x - mx, y - my]);
}
export const boxOf = (shape) => [Math.max(...shape.map((p) => p[0])) + 1, Math.max(...shape.map((p) => p[1])) + 1];
export const cellsOf = (shape, x, y, rot) => turned(shape, rot).map(([dx, dy]) => [x + dx, y + dy]);
/** Các ô một tuyệt kỹ sẽ chạm tới khi ngắm vào (x, y). */
export function reach(cap, n, x, y, rot = 0) {
  if (cap === 'linh_dang') return [[x, y], [x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]].filter(([a, b]) => inside(n, a, b));
  if (cap === 'hung_loi') return turned([[0, 0], [1, 0], [0, 1]], rot).map(([a, b]) => [x + a, y + b]).filter(([a, b]) => inside(n, a, b));
  if (cap === 'hai_an') { const [a, b] = [Math.max(0, Math.min(n - 2, x)), Math.max(0, Math.min(n - 2, y))]; return [[a, b], [a + 1, b], [a, b + 1], [a + 1, b + 1]]; }
  return [[x, y]];
}
