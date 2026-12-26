/**
 * Bài trên tay: tự xếp theo màu, theo số, hoặc theo ý người chơi. Kéo một lá sang ngang là chuyển sang tự xếp.
 * Cách xếp và thứ tự tự xếp cất ngay trên máy, nên đổi tab, thoát ra hay rớt mạng rồi vào lại vẫn y nguyên.
 */
const COLORS = ['ot', 'xoai', 'la', 'nuoc'];
const KINDS = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', 'mat', 'quay', 'hai', 'mua', 'qua', 'khien', 'doi', 'bon', 'bao'];
const MODES = ['mau', 'so', 'tay'];
const read = (key, or) => { try { return JSON.parse(localStorage.getItem(key)) ?? or; } catch { return or; } };
const write = (key, v) => { try { localStorage.setItem(key, JSON.stringify(v)); } catch { /* máy chặn lưu: chỉ mất phần nhớ */ } };

const byColor = (c) => (c.c ? COLORS.indexOf(c.c) : 9) * 100 + KINDS.indexOf(c.k);
const byKind = (c) => (c.c ? KINDS.indexOf(c.k) : 90 + KINDS.indexOf(c.k)) * 10 + COLORS.indexOf(c.c);
export const sorted = (hand, mode) => [...hand].sort((a, b) => (mode === 'so' ? byKind(a) - byKind(b) : byColor(a) - byColor(b)) || a.uid.localeCompare(b.uid));

export function createHand() {
  let mode = read('tk_sort', 'mau'); if (!MODES.includes(mode)) mode = 'mau';
  let mine = read('tk_order', { key: '', uids: [] });
  /** `key` đổi theo phòng và ván: thứ tự của ván trước không dính sang ván sau. */
  function arrange(hand, key) {
    if (mode !== 'tay') return sorted(hand, mode);
    const has = new Map(hand.map((c) => [c.uid, c]));
    const out = mine.key === key ? mine.uids.map((u) => has.get(u)).filter(Boolean) : sorted(hand, 'mau');
    for (const c of hand) { // lá mới rút: đứng cạnh lá cùng màu, chưa có thì ra cuối
      if (out.includes(c)) continue;
      const near = out.findLastIndex((x) => x.c === c.c);
      out.splice(near < 0 ? out.length : near + 1, 0, c);
    }
    const uids = out.map((c) => c.uid);
    if (mine.key !== key || uids.join() !== mine.uids.join()) { mine = { key, uids }; write('tk_order', mine); }
    return out;
  }
  return {
    arrange,
    mode: () => mode,
    cycle(hand, key) { // sang tự xếp thì bắt đầu từ thứ tự đang thấy
      const next = MODES[(MODES.indexOf(mode) + 1) % MODES.length];
      if (next === 'tay') { mine = { key, uids: arrange(hand, key).map((c) => c.uid) }; write('tk_order', mine); }
      mode = next; write('tk_sort', mode);
    },
    move(hand, key, uid, to) {
      const uids = arrange(hand, key).map((c) => c.uid); uids.splice(uids.indexOf(uid), 1); uids.splice(to, 0, uid);
      mine = { key, uids }; mode = 'tay'; write('tk_order', mine); write('tk_sort', mode);
    },
  };
}
