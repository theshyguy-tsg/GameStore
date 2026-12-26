/**
 * Loạn Biển — Nhịp trận: mỗi việc trong `game.fx` được diễn trong bao lâu (mili giây).
 * Đây là chỗ duy nhất quyết định nhịp. Máy chủ gửi kèm số này để mọi máy diễn lần lượt, không chồng lên nhau,
 * và dùng chính nó để máy tự đánh, đồng hồ lượt chờ diễn xong mới chạy. Muốn nhanh hay chậm cả trận thì đổi SPEED.
 */
const SPEED = 1.12;
const MS = {
  play: 680, toss: 240, take: 1700, hit: 1500, dodge: 1500, clash: 1200, heal: 700, boom: 1100, sink: 1500,
  check: 2800, jail: 1500, pass: 1300, reveal: 3400, grab: 1800, omen: 1500, show: 2000,
};
const SWAP_MS = 700;
const CHOP_MS = 1750; // rìu của lá Phá Hoại bay tới, bổ vỡ thùng, lá bài chẻ đôi
const PLAY = { jail: 1900, stampede: 2400 };

export function showMs(k, data = {}) {
  const ms = (k === 'play' && (PLAY[data.kind] || PLAY[data.card])) || (data.kind === 'swap' && SWAP_MS) || (k === 'toss' && data.by && CHOP_MS) || MS[k] || 0;
  return Math.round(ms * SPEED);
}
/** Dù dồn nhiều việc tới đâu, không bắt cả bàn chờ quá chừng này. */
export const MAX_WAIT_MS = 15000;
