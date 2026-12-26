/**
 * Kho dữ liệu chung của Tụ Bàn: một file SQLite cho tài khoản, bạn bè, cửa hàng, phòng và trận.
 *
 * Mỗi bảng là một mảng bản ghi trong bộ nhớ (`store.db.<bảng>`). Gọi `save()` sau khi sửa: kho tự so từng dòng,
 * chỉ ghi dòng đã đổi trong một giao dịch, rồi phát sự kiện `changes`. Phần thời gian thực (realtime.js) nghe
 * sự kiện này, nên nơi sửa dữ liệu không cần biết màn hình nào đang hiện nó.
 */
import fs from 'node:fs';
import path from 'node:path';
import { EventEmitter } from 'node:events';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';

const DATA_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../data');

/** Tên trong mã -> bảng, khóa chính của dòng, các cột được đánh chỉ mục để tra cứu bằng SQL. */
export const TABLES = {
  users: { table: 'users', key: ['id'], index: ['username', 'email'] },
  sessions: { table: 'sessions', key: ['id'], index: ['userId', 'expiresAt'] },
  profiles: { table: 'profiles', key: ['userId'], index: ['displayName'] },
  settings: { table: 'settings', key: ['userId'] },
  friendships: { table: 'friendships', key: ['id'], index: ['fromUserId', 'toUserId', 'status'] },
  blockedUsers: { table: 'blocked_users', key: ['id'], index: ['userId', 'targetUserId'] },
  chatMessages: { table: 'chat_messages', key: ['id'], index: ['scope', 'roomCode'] },
  directMessages: { table: 'direct_messages', key: ['id'], index: ['fromUserId', 'toUserId'] },
  /** Góc hẹn hò của hai người bạn (social/pairs.js). */
  dmPairs: { table: 'dm_pairs', key: ['key'], index: ['userA', 'userB'] },
  /** Địa chỉ nhận thông báo đẩy của từng máy (social/webPush.js). */
  pushSubs: { table: 'push_subs', key: ['endpoint'], index: ['userId'] },
  matches: { table: 'matches', key: ['id'], index: ['gameId', 'roomCode', 'endedAt'] },
  rooms: { table: 'rooms', key: ['code'], index: ['gameId', 'status', 'hostId'] },
  walletLedger: { table: 'wallet_ledger', key: ['id'], index: ['userId', 'refId'] },
  shopUsers: { table: 'shop_users', key: ['userId'] },
  shopLedger: { table: 'shop_ledger', key: ['txId'], index: ['userId', 'skinId'] },
  /** Đơn nạp Kim Cương Sapphire (shop/vip.js). */
  payOrders: { table: 'pay_orders', key: ['id'], index: ['userId', 'code', 'status'] },
  bankTx: { table: 'bank_tx', key: ['id'], index: ['orderId'] },
  userInventory: { table: 'user_inventory', key: ['userId', 'itemId'], index: ['userId'] },
  dailyClaims: { table: 'daily_claims', key: ['userId', 'dateKey'], index: ['userId'] },
  questClaims: { table: 'quest_claims', key: ['userId', 'dateKey', 'questId'], index: ['userId'] },
  userAchievements: { table: 'user_achievements', key: ['userId', 'achievementId'], index: ['userId'] },
  giftCodes: { table: 'gift_codes', key: ['code'] },
  notifications: { table: 'notifications', key: ['id'], index: ['userId'] },
  clans: { table: 'clans', key: ['id'] },
  /** Nhóm chat. Tin của nhóm và hội nằm ở chatMessages, scope là group hoặc clan, roomCode là mã nhóm. */
  chatGroups: { table: 'chat_groups', key: ['id'] },
  /** Ai thích hồ sơ của ai. Mỗi người một lượt cho mỗi hồ sơ, bấm lại là bỏ. */
  profileLikes: { table: 'profile_likes', key: ['userId', 'targetUserId'], index: ['targetUserId'] },
  /** Mỗi người đã đọc tới lúc nào ở từng kênh nhóm. */
  chatReads: { table: 'chat_reads', key: ['userId', 'channel'], index: ['userId'] },
  roomPresets: { table: 'room_presets', key: ['id'], index: ['userId'] },
  avatarUploads: { table: 'avatar_uploads', key: ['id'], index: ['userId'] },
  loginAuditLogs: { table: 'login_audit_logs', key: ['id'], index: ['userId'] },
  usernameHistory: { table: 'username_history', key: ['userId', 'changedAt'], index: ['userId'] },
  /** Một dòng cho mỗi người mỗi ngày: có mặt giờ nào, bao lâu, chơi trò gì. Nguồn của trang Người dùng trong Studio. */
  userDays: { table: 'user_days', key: ['day', 'userId'], index: ['day', 'userId'] },
  /** Đỉnh người trực tuyến của từng giờ. */
  trafficHours: { table: 'traffic_hours', key: ['hour'], index: ['hour'] },
  reports: { table: 'reports', key: ['id'], index: ['status'] },
  /** Báo cáo đồ họa/GPU/FPS do người chơi gửi từ mục Kiểm tra đồ họa. */
  deviceReports: { table: 'device_reports', key: ['code'], index: ['userId', 'status', 'createdAt'] },
  /** Tin tức / thông báo chung toàn sảnh (Hòm thư). */
  announcements: { table: 'announcements', key: ['id'], index: ['status', 'date'] },
  /** Lệnh cấm tài khoản hoặc IP (Admin moderation). */
  bans: { table: 'bans', key: ['id'], index: ['type', 'target', 'active'] },
  /** Nhắc nhở / cảnh cáo người chơi (Admin moderation). */
  warnings: { table: 'warnings', key: ['id'], index: ['userId', 'createdAt'] },
  /** Bảng chuẩn hóa danh hiệu & MVP theo từng trận để query BXH nhanh bằng SQL. */
  matchAwards: { table: 'match_awards', key: ['matchId', 'userId', 'awardId'], index: ['userId', 'awardId', 'gameId', 'endedAt'] },
};

const keyOf = (def, row) => def.key.map((k) => String(row[k])).join('|');
const readJson = (file) => (fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : null);

export class Store extends EventEmitter {
  constructor({ file = process.env.TUBAN_DB || path.join(DATA_DIR, 'tuban.sqlite'), legacyDir = process.env.TUBAN_DB ? null : DATA_DIR } = {}) {
    super();
    this.file = file;
    if (file !== ':memory:') fs.mkdirSync(path.dirname(file), { recursive: true });
    this.sql = new DatabaseSync(file);
    this.sql.exec('PRAGMA journal_mode = WAL; PRAGMA synchronous = NORMAL; PRAGMA busy_timeout = 3000;');
    this.sql.exec('CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY, value TEXT NOT NULL)');
    this.db = {};
    this.touched = new Set(); // bảng đã được đọc hoặc gán từ lần lưu trước: chỉ những bảng này mới cần so
    this.saved = {}; // bảng -> Map(khóa -> JSON đang nằm trong file)
    this.stmt = {};
    this.depth = 0;
    for (const [name, def] of Object.entries(TABLES)) this._openTable(name, def);
    if (legacyDir && !this.getMeta('imported_at')) this._importLegacy(legacyDir);
  }

  _openTable(name, { table, index = [] }) {
    const cols = index.map((c) => `, "${c}" TEXT GENERATED ALWAYS AS (json_extract(data, '$.${c}')) VIRTUAL`).join('');
    this.sql.exec(`CREATE TABLE IF NOT EXISTS ${table} (seq INTEGER PRIMARY KEY, key TEXT NOT NULL UNIQUE, data TEXT NOT NULL${cols})`);
    for (const c of index) this.sql.exec(`CREATE INDEX IF NOT EXISTS ${table}_${c} ON ${table} ("${c}")`);
    const rows = this.sql.prepare(`SELECT key, data FROM ${table} ORDER BY seq`).all();
    let list = rows.map((r) => JSON.parse(r.data));
    Object.defineProperty(this.db, name, {
      enumerable: true,
      get: () => { this.touched.add(name); return list; },
      set: (next) => { this.touched.add(name); list = next; },
    });
    this.saved[name] = new Map(rows.map((r) => [r.key, r.data]));
    this.stmt[name] = {
      put: this.sql.prepare(`INSERT INTO ${table} (key, data) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET data = excluded.data`),
      del: this.sql.prepare(`DELETE FROM ${table} WHERE key = ?`),
    };
  }

  /** Chuyển dữ liệu JSON cũ sang, đúng một lần. Chỉ ĐỌC file cũ; file hỏng thì báo lỗi chứ không mở kho trống. */
  _importLegacy(dir) {
    const hub = readJson(path.join(dir, 'hub_db.json')) || {};
    const shop = readJson(path.join(dir, 'shop_db.json')) || {};
    for (const name of Object.keys(TABLES)) if (Array.isArray(hub[name])) this.db[name] = hub[name];
    this.db.shopUsers = Object.entries(shop.users || {}).map(([userId, rec]) => ({ userId, ...rec }));
    this.db.shopLedger = shop.ledger || [];
    this.save();
    this.setMeta('imported_at', new Date().toISOString());
  }

  getMeta(key) {
    return this.sql.prepare('SELECT value FROM meta WHERE key = ?').get(key)?.value ?? null;
  }

  setMeta(key, value) {
    this.sql.prepare('INSERT INTO meta (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value').run(key, String(value));
  }

  /** Gộp nhiều lần sửa vào một lần ghi: hoặc cả nhóm vào file, hoặc không gì cả. */
  batch(fn) {
    this.depth += 1;
    let out;
    try {
      out = fn();
    } finally {
      this.depth -= 1;
    }
    this.save();
    return out;
  }

  save() {
    if (this.depth > 0) return;
    const changes = [];
    const names = [...this.touched];
    for (const name of names) {
      const def = TABLES[name];
      const saved = this.saved[name];
      const seen = new Set();
      for (const row of this.db[name]) {
        const key = keyOf(def, row);
        seen.add(key);
        const data = JSON.stringify(row);
        const before = saved.get(key);
        if (before !== data) changes.push({ name, key, data, row, before: before ? JSON.parse(before) : null });
      }
      if (seen.size < saved.size) {
        for (const [key, data] of saved) if (!seen.has(key)) changes.push({ name, key, data: null, row: null, before: JSON.parse(data) });
      }
    }
    this.touched.clear();
    if (!changes.length) return;
    this.sql.exec('BEGIN IMMEDIATE');
    try {
      for (const c of changes) {
        if (c.data === null) this.stmt[c.name].del.run(c.key);
        else this.stmt[c.name].put.run(c.key, c.data);
      }
      this.sql.exec('COMMIT');
    } catch (err) {
      this.sql.exec('ROLLBACK');
      names.forEach((n) => this.touched.add(n)); // chưa vào file: lần lưu sau thử lại
      throw err;
    }
    for (const c of changes) {
      if (c.data === null) this.saved[c.name].delete(c.key);
      else this.saved[c.name].set(c.key, c.data);
    }
    this.emit('changes', changes);
  }

  /** So lại toàn bộ các bảng; chạy định kỳ và khi tắt máy chủ để không sót thay đổi nào. */
  saveAll() {
    Object.keys(TABLES).forEach((n) => this.touched.add(n));
    this.save();
  }

  /** Chụp nguyên file dữ liệu, an toàn cả khi máy chủ đang chạy. */
  backupTo(file) {
    this.sql.prepare('VACUUM INTO ?').run(file);
  }

  close() {
    this.sql.close();
  }
}

export const store = new Store();
export const DATA_ROOT = path.dirname(store.file); // bản sao lưu nằm cạnh file dữ liệu
