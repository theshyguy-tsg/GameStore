/** Đơn nạp và VIP trong Studio. Chỉ đọc kho dữ liệu; việc duyệt, từ chối, cấp VIP ghi thành lệnh trong moderation_db.json để máy chủ game làm đúng một lần. */
import { getContent } from '../server/src/content/hubContent.js';
import { withDb } from './adminStore.js';
import { readVipOrders } from './moderationStore.js';

export function getVipDesk() {
  const orders = readVipOrders();
  return withDb((db) => {
    const rows = (sql) => { try { return db.prepare(sql).all().map((r) => JSON.parse(r.data)); } catch { return []; } }; // bản dữ liệu cũ chưa có bảng này
    const users = Object.fromEntries(rows('SELECT data FROM users').map((u) => [u.id, u]));
    let done = {}; try { done = JSON.parse(db.prepare("SELECT value FROM meta WHERE key = 'mod_applied'").get()?.value || '{}'); } catch { /* chưa có lệnh nào */ }
    const nameOf = (id) => users[id]?.username || '(đã xóa)';
    const latest = {}; for (const v of orders) if (v.orderId) latest[v.orderId] ??= v;
    const list = rows('SELECT data FROM pay_orders').map((o) => { const v = latest[o.id]; return { ...o, username: nameOf(o.userId), waiting: Boolean(v) && !Object.hasOwn(done, v.id), error: v && done[v.id] && done[v.id] !== 'ok' ? done[v.id] : '' }; }).sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
    const month = new Date(Date.now() + 7 * 3600_000).toISOString().slice(0, 7); const paid = list.filter((o) => o.status === 'paid');
    let seen = ''; try { seen = db.prepare("SELECT value FROM meta WHERE key = 'sepay_seen'").get()?.value || ''; } catch { /* chưa có tin nào */ }
    const pay = getContent('payment');
    return {
      sepay: { key: Boolean(pay.sepayKey), token: Boolean(pay.sepayToken), seen }, // chỉ báo có hay chưa, không gửi mã
      odd: rows('SELECT data FROM bank_tx').filter((t) => t.result !== 'paid').sort((a, b) => String(b.seenAt).localeCompare(String(a.seenAt))).slice(0, 30),
      orders: list.slice(0, 200),
      stats: { sent: list.filter((o) => o.status === 'sent').length, month: paid.filter((o) => new Date(Date.parse(o.paidAt) + 7 * 3600_000).toISOString().startsWith(month)).reduce((n, o) => n + o.vnd, 0), total: paid.reduce((n, o) => n + o.vnd, 0) },
      players: Object.values(users).map((u) => ({ id: u.id, username: u.username, points: u.vipPoints || 0, gift: u.vipGift || 0 })).sort((a, b) => b.gift - a.gift || b.points - a.points || String(a.username).localeCompare(String(b.username), 'vi')),
      grants: orders.filter((v) => v.act === 'grant').slice(0, 20).map((v) => ({ ...v, state: Object.hasOwn(done, v.id) ? done[v.id] : 'wait' })),
    };
  });
}
