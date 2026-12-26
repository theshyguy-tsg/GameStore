/**
 * Tắc Kè: bộ bài và phép so lá. Trò đánh cho hết bài theo màu hoặc theo hình, ai hết trước thắng.
 * Lá: { uid, c: màu (null là lá đổi màu), k: loại }. Loại '0' tới '9' là lá số, còn lại là lá phép ở KINDS.
 */
export const COLORS = ['ot', 'xoai', 'la', 'nuoc'];
export const COLOR_NAME = { ot: 'Đỏ Ớt', xoai: 'Vàng Xoài', la: 'Xanh Lá', nuoc: 'Xanh Nước' };

/** `per`: số lá mỗi màu, `all`: số lá không màu trong cả bộ. `pick`: phải chọn màu. `pts`: điểm khi còn kẹt trên tay. `ext`: chỉ có ở bộ mở rộng. */
export const KINDS = {
  mat: { name: 'Mất Lượt', per: 2, pts: 20 },
  quay: { name: 'Quay Đầu', per: 2, pts: 20 },
  hai: { name: 'Cộng Hai', per: 2, pts: 20 },
  doi: { name: 'Đổi Màu', all: 4, pts: 50, pick: true },
  bon: { name: 'Đổi Màu Cộng Bốn', all: 4, pts: 50, pick: true },
  mua: { name: 'Mưa Màu', per: 1, pts: 20, ext: true },
  qua: { name: 'Quà Tặng', per: 1, pts: 20, ext: true },
  khien: { name: 'Khiên Lá', all: 3, pts: 50, ext: true },
  bao: { name: 'Bão Lớn', all: 2, pts: 50, pick: true, ext: true },
};
export const isNumber = (card) => /^\d$/.test(card.k);
export const pointsOf = (card) => (isNumber(card) ? Number(card.k) : KINDS[card.k].pts);
export const nameOf = (card) => (isNumber(card) ? `${card.k} ${COLOR_NAME[card.c]}` : card.c ? `${KINDS[card.k].name} ${COLOR_NAME[card.c]}` : KINDS[card.k].name);

/** Bản thường 108 lá: mỗi màu một lá 0, hai lá mỗi số 1 tới 9, hai lá mỗi loại phép; bốn Đổi Màu, bốn Cộng Bốn. Bộ mở rộng thêm 13 lá. */
export function buildDeck(ext = false) {
  const out = []; const add = (c, k) => out.push({ uid: `t${out.length}`, c, k });
  for (const c of COLORS) {
    add(c, '0');
    for (let n = 1; n <= 9; n += 1) { add(c, String(n)); add(c, String(n)); }
  }
  for (const [k, d] of Object.entries(KINDS)) {
    if (d.ext && !ext) continue;
    if (d.per) for (const c of COLORS) for (let i = 0; i < d.per; i += 1) add(c, k);
    else for (let i = 0; i < d.all; i += 1) add(null, k);
  }
  return out;
}

export function shuffle(list, rnd = Math.random) {
  for (let i = list.length - 1; i > 0; i -= 1) { const j = Math.floor(rnd() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; }
  return list;
}

/**
 * Lá này đánh được lên bàn không. `table`: { top, color, debt, stack }.
 * Đang bị phạt rút (`debt`) thì chỉ đỡ được bằng Khiên Lá, hoặc bằng lá cộng khi bật cộng dồn: Cộng Hai chồng Cộng Hai, Cộng Bốn chồng được cả hai.
 */
export function fits(card, { top, color, debt, stack }) {
  if (debt) return card.k === 'khien' || Boolean(stack && (card.k === 'bon' || (card.k === 'hai' && debt.kind === 'hai')));
  if (!card.c) return true;
  return color === null || card.c === color || card.k === top.k;
}
/** Chen ngang: phải giống hệt lá trên cùng, cả màu lẫn hình. */
export const twins = (card, top, color) => Boolean(card.c && top && card.c === top.c && card.k === top.k && card.c === color);
