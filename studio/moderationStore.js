/**
 * Tụ Bàn Studio — Quản lý Người chơi, Kiểm duyệt & Lưu lượng 3 tiền tệ.
 * Lệnh ghi vào server/data/moderation_db.json (append-only auditLog); game theo dõi file này và làm theo ngay,
 * xem server/src/moderation.js. Tài khoản, ví, phiên đăng nhập đọc thẳng từ SQLite của game, chỉ đọc.
 * Việc game đã làm xong nằm ở bảng meta (mod_applied), nên trang này nói được lệnh nào đã vào game.
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { withDb } from './adminStore.js';
import { writeAtomic } from './designStore.js';
import { isAdminUser } from '../server/src/profile/identity.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const MOD_FILE = path.join(process.env.TUBAN_DB ? path.dirname(path.resolve(process.env.TUBAN_DB)) : path.join(ROOT, 'server/data'), 'moderation_db.json');
const PROTECTED_IPS = new Set(['127.0.0.1', '::1', 'localhost']);

const DURATIONS_MS = {
  '30m': 30 * 60_000,
  '1h': 3600_000,
  '6h': 6 * 3600_000,
  '24h': 24 * 3600_000,
  '3d': 3 * 86_400_000,
  '7d': 7 * 86_400_000,
  '30d': 30 * 86_400_000,
  perm: null,
};

const cleanText = (v, max = 240) => String(v ?? '').replace(/[<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, max);

function emptyModDb() {
  return {
    version: 1,
    updatedAt: new Date().toISOString(),
    accountActions: {}, // userId -> { ban, mute, warnings: [], note: '' }
    ipBans: [],         // [{ id, ip, reason, duration, createdAt, expiresAt, active, by }]
    vipOrders: [],      // [{ id, act: approve|reject|grant, orderId, userId, level, reason, createdAt, by }]
    currencyAdjusts: [],// [{ id, userId, username, currency, delta, reason, createdAt, by }]
    auditLogs: [],      // append-only [{ id, action, target, targetType, reason, detail, createdAt, by }]
  };
}

function readModDb() {
  try {
    if (!fs.existsSync(MOD_FILE)) return emptyModDb();
    return { ...emptyModDb(), ...JSON.parse(fs.readFileSync(MOD_FILE, 'utf8')) };
  } catch {
    return emptyModDb();
  }
}

function saveModDb(db) {
  db.updatedAt = new Date().toISOString();
  writeAtomic(MOD_FILE, `${JSON.stringify(db, null, 2)}\n`);
}

function isActivePenalty(entry) {
  if (!entry || entry.active === false) return false;
  if (!entry.expiresAt) return true;
  return new Date(entry.expiresAt).getTime() > Date.now();
}

function calcExpires(durationKey) {
  const ms = Object.hasOwn(DURATIONS_MS, durationKey) ? DURATIONS_MS[durationKey] : DURATIONS_MS['24h'];
  return ms === null ? null : new Date(Date.now() + ms).toISOString();
}

function pushAudit(db, { action, target, targetType = 'user', reason = '', detail = '' }) {
  db.auditLogs.unshift({
    id: crypto.randomUUID().slice(0, 12),
    action,
    target: cleanText(target, 80),
    targetType,
    reason: cleanText(reason, 240),
    detail: cleanText(detail, 240),
    createdAt: new Date().toISOString(),
    by: 'Owner (Studio)',
  });
  if (db.auditLogs.length > 500) db.auditLogs.length = 500;
}

function vnDay(iso) {
  if (!iso) return '';
  return new Date(new Date(iso).getTime() + 7 * 3600_000).toISOString().slice(0, 10);
}

export function getPlayersOverview() {
  const mod = readModDb();
  const today = vnDay(new Date().toISOString());

  const snapshot = withDb((db) => {
    const safeRows = (table) => {
      try {
        return db.prepare(`SELECT data FROM ${table} ORDER BY seq`).all().map((r) => JSON.parse(r.data));
      } catch {
        return [];
      }
    };
    return {
      users: safeRows('users'),
      profiles: safeRows('profiles'),
      shopUsers: safeRows('shop_users'),
      shopLedger: safeRows('shop_ledger'),
      walletLedger: safeRows('wallet_ledger'),
      rooms: safeRows('rooms'),
      logins: safeRows('login_audit_logs'),
      handles: safeRows('username_history'),
      applied: JSON.parse(db.prepare("SELECT value FROM meta WHERE key = 'mod_applied'").get()?.value || '{}'),
    };
  }) || { users: [], profiles: [], shopUsers: [], shopLedger: [], walletLedger: [], rooms: [], logins: [], handles: [], applied: {} };
  const lastLogin = new Map(snapshot.logins.map((l) => [l.userId, l])); // dòng sau ghi đè dòng trước nên còn lại lần gần nhất
  /** 'wait' game chưa nhận, 'ok' đã làm, còn lại là lý do không làm được. */
  const stateOf = (id) => (Object.hasOwn(snapshot.applied, id) ? snapshot.applied[id] : 'wait');

  const profileMap = new Map(snapshot.profiles.map((p) => [p.userId, p]));
  const shopUserMap = new Map(snapshot.shopUsers.map((s) => [s.userId, s]));

  // Map online status & room code per user
  const onlineMap = new Map();
  for (const r of snapshot.rooms) {
    for (const p of (r.players || [])) {
      if (p.isBot || !p.userId) continue;
      if (p.online) onlineMap.set(p.userId, { roomCode: r.code, status: r.status, gameId: r.gameId });
    }
  }

  // Economy flow aggregation across 3 currencies: gold (Xu Vàng), gem (Kim Cương), sapphire (Sapphire)
  const econ = {
    gold: { circulating: 0, issuedToday: 0, spentToday: 0 },
    gem: { circulating: 0, issuedToday: 0, spentToday: 0 },
    sapphire: { circulating: 0, issuedToday: 0, spentToday: 0 },
  };

  for (const u of snapshot.users) {
    econ.gold.circulating += Number(u.coins || 0);
    econ.sapphire.circulating += Number(u.sapphire || 0);
  }
  for (const su of snapshot.shopUsers) {
    const w = su.wallet || {};
    econ.gem.circulating += Number(w.gem || w.diamonds || 0);
  }
  for (const l of snapshot.walletLedger) {
    if (vnDay(l.createdAt || l.at) !== today) continue;
    const d = Number(l.delta || 0);
    const purse = l.currency === 'sapphire' ? econ.sapphire : econ.gold;
    if (d > 0) purse.issuedToday += d;
    else if (d < 0) purse.spentToday += -d;
  }
  for (const sl of snapshot.shopLedger) {
    if (vnDay(sl.createdAt) !== today) continue;
    const cur = sl.currency === 'sapphire' ? 'sapphire' : (sl.currency === 'gem' || sl.currency === 'diamond' ? 'gem' : 'gold');
    const amt = Number(sl.amount || 0);
    if (amt > 0) econ[cur].issuedToday += amt;
    else if (amt < 0) econ[cur].spentToday += -amt;
  }

  // Build player list merged with moderation data
  const ipCounts = new Map();
  const players = snapshot.users.map((u) => {
    const prof = profileMap.get(u.id) || {};
    const su = shopUserMap.get(u.id) || {};
    const w = su.wallet || {};
    const acc = mod.accountActions[u.id] || {};
    const login = lastLogin.get(u.id);
    const lastIp = login?.ip && login.ip !== 'local' ? login.ip : '';
    if (lastIp) ipCounts.set(lastIp, (ipCounts.get(lastIp) || 0) + 1);

    const activeBan = isActivePenalty(acc.ban) ? acc.ban : null;
    const activeMute = isActivePenalty(acc.mute) ? acc.mute : null;
    const warnings = Array.isArray(acc.warnings) ? acc.warnings : [];
    const live = onlineMap.get(u.id) || null;

    return {
      id: u.id,
      username: u.username || u.id,
      name: prof.displayName || u.name || u.username || 'Người chơi',
      email: u.email || '',
      guest: u.authProvider === 'guest',
      isOwner: isAdminUser(u),
      setup: u.setup ? (u.setup.nameOnly ? 'rename' : 'new') : '',
      verified: Boolean(u.verifiedAt),
      avatarId: prof.avatarId || '',
      agent: login?.userAgent || '',
      oldHandles: snapshot.handles.filter((h) => h.userId === u.id).slice(-3).map((h) => h.oldUsername),
      level: u.level || 1,
      wins: u.wins || 0,
      games: u.gamesPlayed || 0,
      coins: Number(u.coins || 0),
      gem: Number(w.gem || w.diamonds || 0),
      sapphire: Number(u.sapphire || 0),
      skinCount: Array.isArray(su.inventory) ? su.inventory.length : 0,
      lastIp,
      lastLoginAt: u.lastLoginAt || u.createdAt || null,
      createdAt: u.createdAt || null,
      online: Boolean(live),
      roomCode: live?.roomCode || null,
      roomStatus: live?.status || null,
      trustScore: Math.max(0, 100 - warnings.length * 10 - (activeMute ? 15 : 0) - (activeBan ? 40 : 0)),
      activeBan,
      activeMute,
      warningCount: warnings.length,
      warnings: warnings.slice(0, 10).map((x) => ({ ...x, state: stateOf(x.id) })),
      adjusts: mod.currencyAdjusts.filter((x) => x.userId === u.id).slice(0, 6).map((x) => ({ ...x, state: stateOf(x.id) })),
      rename: acc.rename ? { ...acc.rename, state: stateOf(acc.rename.id) } : null,
      note: acc.note || '',
    };
  }).sort((a, b) => Number(b.online) - Number(a.online) || String(b.lastLoginAt || '').localeCompare(String(a.lastLoginAt || '')));

  for (const p of players) {
    p.sharedIpCount = p.lastIp ? (ipCounts.get(p.lastIp) || 1) : 0;
  }

  const activeIpBans = mod.ipBans.filter(isActivePenalty);
  const kpis = {
    totalAccounts: players.length,
    online: players.filter((p) => p.online).length,
    google: players.filter((p) => !p.guest).length,
    guests: players.filter((p) => p.guest).length,
    newToday: players.filter((p) => vnDay(p.createdAt) === today).length,
    unfinished: players.filter((p) => p.setup).length,
    banned: players.filter((p) => p.activeBan).length,
    muted: players.filter((p) => p.activeMute).length,
    ipBans: activeIpBans.length,
    warningsTotal: players.reduce((s, p) => s + p.warningCount, 0),
  };

  return {
    kpis,
    economy: econ,
    players,
    ipBans: mod.ipBans.slice(0, 100).map((b) => ({ ...b, isActive: isActivePenalty(b) })),
    currencyAdjusts: mod.currencyAdjusts.slice(0, 50),
    auditLogs: mod.auditLogs.slice(0, 120),
  };
}

/** Các lệnh VIP đã ghi, mới nhất trước. */
export const readVipOrders = () => readModDb().vipOrders;

export function applyModerationAction(body) {
  const mod = readModDb();
  const action = String(body?.action || '').trim();
  const userId = String(body?.userId || '').trim();
  // Tên lấy từ kho dữ liệu, không tin tên trình duyệt gửi lên
  const user = userId ? withDb((db) => JSON.parse(db.prepare('SELECT data FROM users WHERE key = ?').get(userId)?.data || 'null')) : null;
  if (userId && !user) throw new Error('Không tìm thấy tài khoản này. Có thể khách đã gộp vào tài khoản Google.');
  const username = cleanText(user?.username || '', 64);
  const reason = cleanText(body?.reason || '', 240);
  const duration = String(body?.duration || '24h');

  if (['ban', 'mute', 'warn', 'rename'].includes(action) && isAdminUser(user)) {
    throw new Error('Không thể xử phạt tài khoản chủ sở hữu (Owner).');
  }

  if (action === 'warn') {
    if (!userId) throw new Error('Thiếu mã người chơi.');
    if (!reason) throw new Error('Hãy nhập lý do nhắc nhở.');
    mod.accountActions[userId] ??= { warnings: [], note: '' };
    mod.accountActions[userId].warnings = mod.accountActions[userId].warnings || [];
    mod.accountActions[userId].warnings.unshift({
      id: crypto.randomUUID().slice(0, 8),
      reason,
      createdAt: new Date().toISOString(),
    });
    pushAudit(mod, { action: 'Nhắc nhở', target: `@${username}`, reason, detail: `Tổng cảnh báo: ${mod.accountActions[userId].warnings.length}` });
  } else if (action === 'rename') {
    if (!userId) throw new Error('Thiếu mã người chơi.');
    mod.accountActions[userId] ??= { warnings: [], note: '' };
    mod.accountActions[userId].rename = { id: crypto.randomUUID().slice(0, 10), reason: reason || 'Tên hiển thị không phù hợp.', createdAt: new Date().toISOString() };
    pushAudit(mod, { action: 'Yêu cầu đặt lại tên', target: `@${username}`, reason: reason || 'Tên hiển thị không phù hợp.' });
  } else if (action === 'mute') {
    if (!userId) throw new Error('Thiếu mã người chơi.');
    mod.accountActions[userId] ??= { warnings: [], note: '' };
    mod.accountActions[userId].mute = {
      active: true,
      duration,
      reason: reason || 'Vi phạm quy tắc trò chuyện',
      createdAt: new Date().toISOString(),
      expiresAt: calcExpires(duration),
    };
    pushAudit(mod, { action: 'Khóa chat', target: `@${username}`, reason: reason || 'Vi phạm chat', detail: `Thời hạn: ${duration}` });
  } else if (action === 'unmute') {
    if (mod.accountActions[userId]?.mute) mod.accountActions[userId].mute.active = false;
    pushAudit(mod, { action: 'Mở khóa chat', target: `@${username}`, reason: reason || 'Admin gỡ thủ công' });
  } else if (action === 'ban') {
    if (!userId) throw new Error('Thiếu mã người chơi.');
    if (!reason) throw new Error('Hãy nhập lý do cấm tài khoản.');
    mod.accountActions[userId] ??= { warnings: [], note: '' };
    mod.accountActions[userId].ban = {
      active: true,
      duration,
      reason,
      createdAt: new Date().toISOString(),
      expiresAt: calcExpires(duration),
    };
    pushAudit(mod, { action: 'Cấm tài khoản', target: `@${username}`, reason, detail: `Thời hạn: ${duration}` });
  } else if (action === 'unban') {
    if (mod.accountActions[userId]?.ban) mod.accountActions[userId].ban.active = false;
    pushAudit(mod, { action: 'Gỡ cấm tài khoản', target: `@${username}`, reason: reason || 'Admin gỡ thủ công' });
  } else if (action === 'ban_ip') {
    const ip = cleanText(body?.ip || '', 64);
    if (!ip) throw new Error('Hãy nhập địa chỉ IP cần chặn.');
    if (PROTECTED_IPS.has(ip.toLowerCase())) throw new Error('Không thể chặn IP cục bộ (localhost).');
    if (!reason) throw new Error('Hãy nhập lý do chặn IP.');
    const entry = {
      id: crypto.randomUUID().slice(0, 10),
      ip,
      reason,
      duration,
      active: true,
      createdAt: new Date().toISOString(),
      expiresAt: calcExpires(duration),
      by: 'Owner (Studio)',
    };
    mod.ipBans.unshift(entry);
    pushAudit(mod, { action: 'Cấm IP', target: ip, targetType: 'ip', reason, detail: `Thời hạn: ${duration}` });
  } else if (action === 'unban_ip') {
    const banId = String(body?.banId || '');
    const target = mod.ipBans.find((b) => b.id === banId);
    if (!target) throw new Error('Không tìm thấy lệnh cấm IP này.');
    target.active = false;
    pushAudit(mod, { action: 'Gỡ cấm IP', target: target.ip, targetType: 'ip', reason: reason || 'Admin gỡ thủ công' });
  } else if (action === 'note') {
    if (!userId) throw new Error('Thiếu mã người chơi.');
    mod.accountActions[userId] ??= { warnings: [], note: '' };
    mod.accountActions[userId].note = cleanText(body?.note || '', 500);
    pushAudit(mod, { action: 'Cập nhật ghi chú', target: `@${username}`, reason: 'Ghi chú nội bộ Admin' });
  } else if (action === 'adjust_currency') {
    if (!userId) throw new Error('Thiếu mã người chơi.');
    const currency = ['gold', 'gem', 'sapphire'].includes(body?.currency) ? body.currency : 'gold';
    const delta = Math.round(Number(body?.delta || 0));
    if (!delta || Math.abs(delta) > 10_000_000) throw new Error('Số lượng điều chỉnh không hợp lệ.');
    if (!reason) throw new Error('Bắt buộc nhập lý do khi điều chỉnh ví.');
    mod.currencyAdjusts.unshift({
      id: crypto.randomUUID().slice(0, 10),
      userId,
      username,
      currency,
      delta,
      reason,
      createdAt: new Date().toISOString(),
      by: 'Owner (Studio)',
    });
    const label = currency === 'gold' ? 'Xu Vàng' : (currency === 'gem' ? 'Kim Cương' : 'Sapphire');
    pushAudit(mod, { action: 'Điều chỉnh ví (Ghi sổ)', target: `@${username}`, reason, detail: `${delta > 0 ? '+' : ''}${delta.toLocaleString('vi-VN')} ${label}` });
  } else if (action === 'vip_approve' || action === 'vip_reject') {
    const order = withDb((db) => JSON.parse(db.prepare('SELECT data FROM pay_orders WHERE key = ?').get(String(body?.orderId || ''))?.data || 'null'));
    if (!order) throw new Error('Không tìm thấy đơn này.');
    if (order.status === 'paid') throw new Error('Đơn này đã cộng rồi.');
    const act = action === 'vip_approve' ? 'approve' : 'reject';
    mod.vipOrders.unshift({ id: crypto.randomUUID().slice(0, 10), act, orderId: order.id, userId: order.userId, reason, createdAt: new Date().toISOString(), by: 'Owner (Studio)' });
    pushAudit(mod, { action: act === 'approve' ? 'Duyệt đơn nạp' : 'Từ chối đơn nạp', target: order.code, targetType: 'order', reason, detail: `${order.vnd.toLocaleString('vi-VN')}đ, ${order.gem.toLocaleString('vi-VN')} kim cương` });
  } else if (action === 'vip_grant') {
    const level = Number(body?.level);
    if (!userId || !Number.isInteger(level) || level < 0 || level > 6) throw new Error('Bậc VIP không hợp lệ.');
    mod.vipOrders.unshift({ id: crypto.randomUUID().slice(0, 10), act: 'grant', userId, level, createdAt: new Date().toISOString(), by: 'Owner (Studio)' });
    pushAudit(mod, { action: level ? 'Cấp VIP' : 'Thu lại VIP', target: `@${username}`, reason, detail: level ? `VIP ${level}` : '' });
  } else {
    throw new Error(`Hành động không hợp lệ: ${action}`);
  }

  saveModDb(mod);
  return getPlayersOverview();
}
