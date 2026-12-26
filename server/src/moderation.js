/**
 * Lệnh quản lý người chơi từ Studio (mục Người chơi) có tác dụng trong game ở đây.
 *
 * Studio chỉ ghi server/data/moderation_db.json; game theo dõi file đó. Cấm và khóa chat được xét ngay mỗi lần cần,
 * còn nhắc nhở, cộng trừ tiền, yêu cầu đặt lại tên là việc làm một lần: mã của việc đã làm nằm trong bảng `meta`
 * (mod_applied) để không bao giờ làm lại, và Studio đọc bảng đó để biết game đã nhận.
 */
import fs from 'node:fs';
import path from 'node:path';
import { store } from './db/store.js';
import { hubStore } from './db/hubStore.js';
import { shopService, vip } from './shop/shopService.js';
import { logger } from './logger.js';

export const MOD_FILE = path.join(path.dirname(path.resolve(store.file)), 'moderation_db.json');
const LOCAL = new Set(['127.0.0.1', '::1', '::ffff:127.0.0.1', 'localhost', 'local']);
const CURRENCY = { gold: 'Xu Vàng', gem: 'Kim Cương', sapphire: 'Lam Ngọc' };
const KEEP = 1000;

let orders = {};
let stamp = null;

const active = (e) => Boolean(e) && e.active !== false && (!e.expiresAt || Date.parse(e.expiresAt) > Date.now());
const actionsOf = (userId) => orders.accountActions?.[userId] || {};

/** Đọc lại file nếu đã đổi. File đang ghi dở hoặc hỏng thì giữ bản cũ, không tự gỡ lệnh nào. */
function load() {
  // Giờ sửa file trên Windows có thể trùng nhau khi hai lệnh ghi sát nhau, nên nhìn cả số hiệu file (mỗi lần ghi là một file mới) và cỡ file
  const s = fs.statSync(MOD_FILE, { throwIfNoEntry: false, bigint: true }); const at = s ? `${s.mtimeNs}:${s.ino}:${s.size}` : '';
  if (at === stamp) return false;
  try {
    orders = at ? JSON.parse(fs.readFileSync(MOD_FILE, 'utf8')) : {};
    stamp = at;
    return true;
  } catch (err) {
    logger.log('error', 'moderation', 'file_invalid', { error: err.message });
    return false;
  }
}

/** Người này, hoặc địa chỉ mạng này, đang bị cấm thì trả về lý do và hạn. Không bị thì null. */
export function barOf({ userId = null, ip = null } = {}) {
  const mine = userId && actionsOf(userId).ban;
  if (active(mine)) return { kind: 'account', reason: mine.reason || '', until: mine.expiresAt || null };
  const addr = ip && !LOCAL.has(ip) ? ip : null;
  const net = addr && (orders.ipBans || []).find((b) => b.ip === addr && active(b));
  if (net) return { kind: 'ip', reason: net.reason || '', until: net.expiresAt || null };
  const old = hubStore.checkBan({ userId, ip: addr });
  return old ? { kind: old.type, reason: old.reason || '', until: old.expiresAt || null } : null;
}

const day = (iso) => new Date(iso).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', hour: '2-digit', minute: '2-digit', day: 'numeric', month: 'numeric' });
export const barText = (bar) => `${bar.kind === 'ip' ? 'Mạng này' : 'Tài khoản này'} đang bị khóa${bar.until ? ` tới ${day(bar.until)}` : ''}.${bar.reason ? ` Lý do: ${bar.reason}` : ''}`;

/** Đang bị khóa chat thì trả về lời báo, không thì ''. Dùng cho mọi đường nhắn tin và mở mic. */
export function muteText(userId) {
  const mute = userId && actionsOf(userId).mute;
  return active(mute) ? `Bạn đang bị khóa chat${mute.expiresAt ? ` tới ${day(mute.expiresAt)}` : ''}.${mute.reason ? ` Lý do: ${mute.reason}` : ''}` : '';
}

function pay({ id, userId, currency, delta, reason }) {
  const ref = `studio:${id}`;
  if (currency === 'gem') shopService.adjustGem(userId, delta, reason, ref);
  else if (currency === 'sapphire') hubStore.adjustSapphire(userId, delta, reason, ref);
  else if (!hubStore.hasLedgerRef(userId, ref)) hubStore.adjustCoins(userId, delta, reason, ref);
  hubStore.addNotification(userId, {
    kind: 'gift', title: `${delta > 0 ? 'Được cộng' : 'Bị trừ'} ${Math.abs(delta).toLocaleString('vi-VN')} ${CURRENCY[currency]}`, body: reason,
    data: { coins: currency === 'gold' ? delta : 0 },
  });
}

/** Làm những việc một lần chưa làm. Việc hỏng (không đủ số dư, tài khoản đã xóa) được ghi kèm lý do để Studio hiện ra. */
function carryOut() {
  const done = JSON.parse(store.getMeta('mod_applied') || '{}');
  const jobs = [];
  for (const [userId, a] of Object.entries(orders.accountActions || {})) {
    for (const w of a.warnings || []) jobs.push([w.id, w.createdAt, () => hubStore.addNotification(userId, { kind: 'warning', title: 'Nhắc nhở từ người quản lý', body: w.reason })]);
    if (a.rename) jobs.push([a.rename.id, a.rename.createdAt, () => hubStore.askNewName(userId, a.rename.reason)]);
  }
  for (const v of orders.vipOrders || []) jobs.push([v.id, v.createdAt, () => (v.act === 'approve' ? vip.approve(v.orderId) : v.act === 'reject' ? vip.reject(v.orderId, v.reason) : vip.grant(v.userId, v.level))]);
  for (const c of orders.currencyAdjusts || []) jobs.push([c.id, c.createdAt, () => pay(c)]);
  const todo = jobs.filter(([id]) => id && !Object.hasOwn(done, id)).sort((a, b) => String(a[1]).localeCompare(String(b[1])));
  for (const [id, , run] of todo) {
    let result = 'ok';
    try { store.batch(run); } catch (err) { result = err.message; }
    done[id] = result;
    logger.info('moderation', result === 'ok' ? 'applied' : 'refused', { id, result });
  }
  if (todo.length) store.setMeta('mod_applied', JSON.stringify(Object.fromEntries(Object.entries(done).slice(-KEEP))));
  return todo.length;
}

/** Mời người đang bị cấm ra khỏi bàn và báo cho họ biết vì sao. Kết nối vẫn mở để lúc hết hạn là vào lại được. */
export function turnAway(rooms, client, bar) {
  if (client.userId) client.denied = client.userId;
  rooms.calls.drop(client);
  rooms.removeClient(client, true);
  client.userId = null;
  client.sendJson({ type: 'account_blocked', bar, message: barText(bar) });
}

function enforce(rooms) {
  for (const client of [...rooms.clients]) {
    const bar = barOf({ userId: client.userId, ip: client.ip });
    if (bar) turnAway(rooms, client, bar);
    else if (client.userId && muteText(client.userId)) rooms.voice.recheck();
  }
}

export function sync(rooms = null) {
  if (!load()) return false;
  carryOut();
  if (rooms) enforce(rooms);
  return true;
}

/** Nghe file của Studio. Theo dõi thư mục có thể lỡ nhịp trên vài hệ máy nên có thêm một nhịp kiểm mỗi 4 giây. */
export function watchModeration(rooms) {
  sync(rooms);
  const look = () => { try { sync(rooms); } catch (err) { logger.log('error', 'moderation', 'sync_failed', { error: err.message }); } };
  setInterval(look, 4000).unref();
  try { fs.watch(path.dirname(MOD_FILE), (_, name) => { if (name === path.basename(MOD_FILE)) setTimeout(look, 80); }).unref?.(); } catch { /* đã có nhịp kiểm định kỳ */ }
}
