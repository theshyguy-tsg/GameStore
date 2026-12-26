/**
 * Loạn Biển — Câu bật lên khi đánh nhau. Mỗi tình huống nhiều câu, đổi mỗi lần; thêm câu mới chỉ cần thêm vào danh sách.
 * Câu được chọn theo số thứ tự diễn biến máy chủ gửi, nên cả bàn cùng thấy một câu. `{n}` là số máu.
 */
const SAY = {
  hit: ['Đau đấy! −{n}', 'Mày được! −{n}', 'Khá lắm! −{n}', 'Ui da! −{n}', 'Thủng tàu rồi! −{n}', 'Nhớ mặt nhé! −{n}', 'Tới công chuyện! −{n}', 'Xước sơn tao! −{n}'],
  hard: ['Nát tàu rồi! −{n}', 'Toang rồi! −{n}', 'Cứu với! −{n}'], // mất từ 2 máu một lần
  dodge: ['Lêu lêu!', 'Hụt rồi nhé!', 'Bắn gì kỳ vậy?', 'Né đẹp chưa!', 'Còn non lắm!', 'Trượt vỏ chuối!'],
  plate: ['Đỡ được!', 'Cứng chưa!', 'Keng!', 'Gãi ngứa à?'],
  push: ['Đẩy lùi!', 'Đi chỗ khác!', 'Còn lâu nhé!'],
  heal: ['+{n} Khỏe re!', '+{n} Đã quá!', '+{n} Sống lại rồi!', '+{n} Ngon!'],
  jail: ['Bị nhốt!', 'Vào hộp rồi!', 'Ngồi tù nhé!'],
  stay: ['Mất lượt!', 'Mất lượt, ngủ tiếp!', 'Mất lượt, bóc lịch!'],
  free: ['Thoát ngục!', 'Tự do rồi!', 'Khóa dỏm quá!'],
  steal: ['Bị móc mất 1 lá', 'Mất ví rồi!', 'Trả đây!'],
  chop: ['Vỡ thùng mất 1 lá!', 'Toang rồi!', 'Hàng của tui!', 'Bổ cái rầm!'],
  kick: ['Bay màu!', 'Ra khơi nhé!', 'Tạm biệt!', 'Hẹn gặp lại!'],
};
const last = new Map();
export function quip(kind, seed, n = 1) {
  const list = SAY[kind === 'hit' && n > 1 ? 'hard' : kind];
  let i = Math.abs(Math.imul((Number(seed) || 0) + 11, 2654435761) >>> 8) % list.length;
  if (last.get(kind)?.i === i && last.get(kind).seed !== seed) i = (i + 1) % list.length; // không lặp lại câu vừa rồi
  last.set(kind, { i, seed });
  return list[i].replace('{n}', n);
}
