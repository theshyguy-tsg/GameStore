/**
 * Góc hẹn hò: chế độ riêng của hai người bạn trong khung tin nhắn.
 *
 * Một người mời, người kia đồng ý thì mới có. Ai cũng bỏ được bất cứ lúc nào, tin nhắn vẫn còn nguyên.
 * Khi đang mở: khung chat đổi màu cho cả hai, đếm số ngày bên nhau, thông báo và danh sách không ghi nội dung tin.
 * `vanish`: tin gửi từ lúc bật sẽ tự biến mất sau một ngày ở cả hai máy (hubStore lọc theo `vanishAt`).
 */
import { hubStore } from '../db/hubStore.js'; // hubStore cũng gọi ngược movePairs, nên chỉ dùng bên trong hàm
import { store } from '../db/store.js';

export const TONES = ['rose', 'night', 'candle'];
const DAY = 86_400_000;
const ASK_DAYS = 7; // lời mời để quá lâu thì coi như không có
const keyOf = (a, b) => [a, b].sort().join('|');

export const pairOf = (a, b) => {
  const key = keyOf(a, b);
  const p = store.db.dmPairs.find((x) => x.key === key);
  return p && (p.state === 'on' || Date.now() - Date.parse(p.askedAt) < ASK_DAYS * DAY) ? p : null;
};
/** Đang ở góc hẹn hò: không lộ nội dung tin ra ngoài khung chat. */
export const isPaired = (a, b) => pairOf(a, b)?.state === 'on';
export const vanishFor = (a, b) => { const p = pairOf(a, b); return p?.state === 'on' && p.vanish ? new Date(Date.now() + DAY).toISOString() : null; };
/** Thứ máy người chơi cần biết. `mine`: chính mình là người mời. */
export const pairView = (me, peer) => { const p = pairOf(me, peer); return p ? { state: p.state, mine: p.by === me, since: p.since, tone: p.tone, vanish: Boolean(p.vanish) } : null; };

/** `act`: ask, accept, decline, end, set (tone, vanish). Trả về { note } là dòng báo để ghi vào khung chat. */
export function changePair(me, peer, act, { tone, vanish } = {}) {
  if (!hubStore.areFriends(me, peer) || hubStore.isBlockedBetween(me, peer)) return { error: 'Chỉ mở góc hẹn hò với bạn bè.' };
  const { db } = store;
  const key = keyOf(me, peer);
  const now = new Date().toISOString();
  const cur = pairOf(me, peer);
  const put = (next) => { db.dmPairs = [...db.dmPairs.filter((x) => x.key !== key), ...(next ? [next] : [])]; store.save(); };
  if (act === 'ask' && cur?.state === 'asked' && cur.by !== me) act = 'accept'; // hai người cùng mời nhau
  if (act === 'ask') {
    if (cur) return { error: cur.state === 'on' ? 'Hai bạn đang ở góc hẹn hò rồi.' : 'Lời mời đã gửi, chờ người kia trả lời nhé.' };
    put({ key, userA: me, userB: peer, by: me, state: 'asked', askedAt: now, since: null, tone: TONES[0], vanish: false });
    return { ok: true, note: 'mời mở Góc hẹn hò' };
  }
  if (!cur) return { error: 'Lời mời không còn nữa.' };
  if (act === 'accept') {
    if (cur.state !== 'asked' || cur.by === me) return { error: 'Chờ người kia đồng ý nhé.' };
    put({ ...cur, state: 'on', since: now });
    return { ok: true, note: 'đã đồng ý, Góc hẹn hò đã mở' };
  }
  if (act === 'decline' || act === 'end') { put(null); return { ok: true, note: cur.state === 'on' ? 'đã đóng Góc hẹn hò' : cur.by === me ? 'đã rút lời mời' : 'chưa mở Góc hẹn hò lúc này' }; }
  if (act === 'set' && cur.state === 'on') {
    const next = { ...cur, tone: TONES.includes(tone) ? tone : cur.tone, vanish: typeof vanish === 'boolean' ? vanish : cur.vanish };
    put(next);
    return { ok: true, note: next.vanish !== Boolean(cur.vanish) ? (next.vanish ? 'đã bật tin tự biến mất sau một ngày' : 'đã tắt tin tự biến mất') : null };
  }
  return { error: 'Không làm được việc này.' };
}
/** Gộp tài khoản khách vào tài khoản chính: góc hẹn hò đi theo. */
export function movePairs(from, to) {
  const { db } = store;
  const seen = new Set();
  db.dmPairs = db.dmPairs.map((p) => {
    const swap = (id) => (id === from ? to : id);
    const [userA, userB] = [swap(p.userA), swap(p.userB)];
    return { ...p, userA, userB, by: swap(p.by), key: keyOf(userA, userB) };
  }).filter((p) => p.userA !== p.userB && !seen.has(p.key) && seen.add(p.key));
}
