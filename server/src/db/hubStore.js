import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { computeMatchAwards } from '../awards.js';
import { dayOf, isRankedMatch, levelOf, mergePlay, playOf, duelShift, placeShift, rewardMatch, streakOf, totalPlay, START_ELO, bestRank, splitRanks } from '../progression.js';
import { canUseAvatar, checkBio, checkHandle, checkName, freeHandles, handleWaitUntil, isAdminUser, safeName, slugHandle } from '../profile/identity.js';
import { PEOPLE, pickFace } from '../profile/avatars.js';
import { store } from './store.js';
import { movePairs } from '../social/pairs.js';

const DEFAULT_AVATARS = [
  ...PEOPLE.map((p) => ({ id: p.id, category: 'cast', name: p.nameVi, priceCoins: 0, isDefault: true })),
  { id: 'av_navy_01', category: 'base_avatar', name: 'Thủy Thủ Hải Quân', icon: 'navy', color: '#1B4965', priceCoins: 0, isDefault: true },
  { id: 'av_pirate_01', category: 'base_avatar', name: 'Hải Tặc Tự Do', icon: 'pirate', color: '#6E2525', priceCoins: 0, isDefault: true },
  { id: 'av_navigator_01', category: 'base_avatar', name: 'Hoa Tiêu Biển', icon: 'compass', color: '#1B5E52', priceCoins: 0, isDefault: true },
  { id: 'av_admiral_01', category: 'base_avatar', name: 'Đô Đốc Vàng', icon: 'admiral', color: '#7D5A18', priceCoins: 0, isDefault: true },
  { id: 'hat_tricorn', category: 'hat', name: 'Mũ Ba Sừng Đen', icon: 'hat_pirate', color: '#243044', priceCoins: 450, isDefault: false },
  { id: 'hat_admiral', category: 'hat', name: 'Mũ Đô Đốc Vàng', icon: 'hat_navy', color: '#C99732', priceCoins: 500, isDefault: false },
  { id: 'fr_brass_helm', category: 'frame', name: 'Khung Bánh Lái Vàng', icon: 'frame_gold', color: '#E4B44B', priceCoins: 1200, isDefault: false },
  { id: 'fr_teal_wave', category: 'frame', name: 'Khung Sóng Ngọc', icon: 'frame_teal', color: '#2A9D8F', priceCoins: 600, isDefault: false },
];

const FREE_NAMEPLATES = new Set(['np_default', 'np_captain_wood', 'np_admiral_gold', 'np_pirate_crimson', 'np_kraken_abyss']);

const DEFAULT_SETTINGS = {
  masterVolume: 80,
  sfxEnabled: true,
  uiSoundEnabled: true,
  bgmEnabled: true,
  hapticsEnabled: true,
  micDeviceId: 'default',
  speakerDeviceId: 'default',
  noiseSuppression: 'strong',
  voiceVolume: 100,
  voiceAutoJoin: true,
  fxLevel: 'auto',
  locale: 'vi',
  calmAsked: false,
  lastGameId: null,
  allowSpectators: true,
  spectatorsHearVoice: true,
  invitePref: 'everyone',
  snowEnabled: true,
  sidebarExpanded: false,
  readMailIds: [],
};

const MAIL_KEEP = 80; // số thư giữ lại cho mỗi người
const CHAT_KEEP = 1000; // số tin giữ lại cho mỗi loại kênh
const GUEST_COINS = 500;

class HubStore {
  constructor(source = store) {
    this.store = source;
    this.db = source.db;
  }

  _save() {
    this.store.save();
  }

  getAvatarItems() {
    return DEFAULT_AVATARS;
  }

  /** Mở tài khoản khách. Tên đã kiểm ở API; gọi thẳng với tên hỏng thì dùng tên dự phòng. */
  findOrCreateGuest(displayName, { avatarId = '', meta = {} } = {}) {
    let num;
    do num = crypto.randomInt(1000, 1_000_000); while (this._handleTaken(`guest_${num}`));
    const id = crypto.randomUUID();
    const username = `guest_${num}`;
    const now = new Date().toISOString();

    const user = {
      id,
      username,
      email: null,
      authProvider: 'guest',
      role: 'player',
      coins: GUEST_COINS,
      gems: 20,
      sapphire: 0,
      level: 1,
      xp: 0,
      wins: 0,
      gamesPlayed: 0,
      ranks: {},
      play: {},
      streak: 0,
      createdAt: now,
      lastLoginAt: now,
    };
    this.db.users.push(user);
    this.db.profiles.push({
      userId: id,
      displayName: safeName(displayName, `Người chơi ${num}`),
      bio: '',
      avatarId: canUseAvatar(avatarId) ? avatarId : pickFace(this.db.profiles.map((p) => p.avatarId)),
      hatId: null,
      frameId: 'fr_teal_wave',
      updatedAt: now,
    });
    this.db.settings.push({ userId: id, ...DEFAULT_SETTINGS });
    this._save();
    return this.createSession(user.id, meta);
  }

  /** Tìm theo mã Google trước (người ta đổi được Gmail), rồi mới theo Gmail. */
  _findGoogleUser({ email, sub }) {
    return (sub && this.db.users.find((u) => u.googleSub === sub)) || this.db.users.find((u) => u.email === email && u.authProvider === 'google' && !(sub && u.googleSub)) || null;
  }

  findGoogleId({ email, sub }) {
    return this._findGoogleUser({ email: String(email || '').trim().toLowerCase(), sub })?.id || null;
  }

  /** Ghi danh tính Google đã xác minh. Tài khoản từng mở bằng cách gõ email thì mọi phiên cũ bị đóng. */
  _confirmGoogle(user, { email, sub, verified }) {
    if (!verified) return;
    if (!user.verifiedAt) {
      this.db.sessions = this.db.sessions.filter((s) => s.userId !== user.id);
      user.verifiedAt = new Date().toISOString();
    }
    user.googleSub = sub;
    user.email = email;
    delete user.providerSub;
  }

  /** Mã @ này đang có chủ, hoặc chủ cũ vừa bỏ và còn được giữ 14 ngày để không ai mạo danh. */
  _handleTaken(handle, exceptId = null) {
    const same = (v) => String(v || '').toLowerCase() === handle;
    if (this.db.users.some((u) => u.id !== exceptId && same(u.username))) return 'used';
    return this.db.usernameHistory.some((h) => h.userId !== exceptId && same(h.oldUsername) && Date.now() - new Date(h.changedAt).getTime() < 14 * 24 * 3600 * 1000) ? 'held' : '';
  }

  /** Mã @ tạm cho tài khoản mới, cho tới khi người chơi tự chọn. Không lấy từ Gmail để không lộ địa chỉ của họ. */
  _spareHandle(exceptId = null) {
    let handle;
    do handle = `nguoi_choi_${crypto.randomInt(1000, 10_000_000)}`; while (this._handleTaken(handle, exceptId));
    return handle;
  }

  /**
   * Xem trước tên hiển thị và mã @ khi đang gõ. Mã đã có người dùng thì kèm vài mã còn trống để chọn nhanh.
   * `wish` là tên hiển thị để gợi ý mã khi ô mã còn để trống.
   */
  checkIdentity(userId, { displayName, username }) {
    const allowReserved = isAdminUser(this.db.users.find((u) => u.id === userId));
    const taken = (h) => Boolean(this._handleTaken(h, userId));
    const out = {};
    if (displayName !== undefined) out.displayName = checkName(displayName, { allowReserved });
    if (username !== undefined) {
      const wish = username || slugHandle(displayName);
      const seen = wish ? checkHandle(wish, { allowReserved }) : { error: '' };
      const state = seen.value ? this._handleTaken(seen.value, userId) : '';
      out.username = state ? { error: state === 'held' ? `@${seen.value} đang được giữ 14 ngày để tránh mạo danh.` : `@${seen.value} đã có người dùng.` } : seen;
      if (!out.username.value) out.username.suggest = freeHandles(wish || displayName, taken);
    }
    return out;
  }

  /** Người mới chọn tên, mã @, ảnh. Kiểm hết rồi mới ghi. Lần này không tính vào lượt đổi mã 14 ngày. */
  completeSetup(userId, { displayName, username, avatarId }) {
    const user = this.db.users.find((u) => u.id === userId);
    const profile = this.db.profiles.find((p) => p.userId === userId);
    if (!user || !profile) return { error: 'Không tìm thấy tài khoản này.' };
    if (!user.setup) return { error: 'Tài khoản này đã tạo xong. Vào Sửa hồ sơ để đổi tên.' };
    const member = user.authProvider === 'google' && !user.setup.nameOnly;
    const seen = this.checkIdentity(userId, { displayName, ...(member ? { username: username || ' ' } : {}) });
    for (const field of ['displayName', 'username']) if (seen[field] && !seen[field].value) return { error: seen[field].error, field, suggest: seen[field].suggest };
    if (avatarId !== undefined && avatarId !== profile.avatarId && !canUseAvatar(avatarId, profile.customAvatarUrl)) return { error: 'Ảnh đại diện này không dùng được.', field: 'avatarId' };
    Object.assign(profile, { displayName: seen.displayName.value, avatarId: avatarId || profile.avatarId, updatedAt: new Date().toISOString() });
    if (member) user.username = seen.username.value;
    delete user.setup;
    user.setupAt = new Date().toISOString();
    this._save();
    return this.getAccountBundle(userId);
  }

  /** Người quản lý yêu cầu đặt lại tên: tên cũ bị gỡ ngay, lần mở app tới sẽ hiện bước chọn tên. */
  askNewName(userId, reason = '') {
    const user = this.db.users.find((u) => u.id === userId);
    const profile = this.db.profiles.find((p) => p.userId === userId);
    if (!user || !profile) throw new Error('Không tìm thấy tài khoản.');
    profile.displayName = `Người chơi ${crypto.randomInt(1000, 1_000_000)}`;
    profile.updatedAt = new Date().toISOString();
    user.setup = { ...user.setup, name: '', nameOnly: user.setup ? Boolean(user.setup.nameOnly) : true, reason: String(reason || '').slice(0, 200) };
    this.addNotification(userId, { kind: 'warning', title: 'Hãy chọn tên khác', body: reason || 'Tên cũ không phù hợp nên đã được gỡ.' });
    this._save();
  }

  findOrCreateGoogleUser({ email, name, sub = null, verified = false }, meta = {}) {
    const normalized = String(email).trim().toLowerCase();
    const now = new Date().toISOString();
    let user = this._findGoogleUser({ email: normalized, sub });

    if (!user) {
      const id = crypto.randomUUID();
      user = {
        id,
        username: this._spareHandle(),
        setup: { name: safeName(name, '') }, // chưa tự chọn tên: tên Google chỉ là gợi ý, chưa ai khác thấy
        email: normalized,
        authProvider: 'google',
        role: 'player',
        coins: 1200,
        gems: 50,
        sapphire: 0,
        level: 1,
        xp: 0,
        wins: 0,
        gamesPlayed: 0,
        ranks: {},
        play: {},
        streak: 0,
        createdAt: now,
        lastLoginAt: now,
      };
      this.db.users.push(user);
      this.db.profiles.push({
        userId: id,
        displayName: `Người chơi ${user.username.split('_').at(-1)}`,
        bio: '',
        avatarId: pickFace(this.db.profiles.map((p) => p.avatarId)),
        hatId: 'hat_admiral',
        frameId: 'fr_brass_helm',
        updatedAt: now,
      });
      this.db.settings.push({ userId: id, ...DEFAULT_SETTINGS });
    }
    this._confirmGoogle(user, { email: normalized, sub, verified });
    user.lastLoginAt = now;
    this._save();
    return this.createSession(user.id, meta);
  }

  /** Mỗi lần mở app là gia hạn lại từ đầu, nên người chơi đều không phải đăng nhập lại. */
  _sessionEnd(userId) {
    const guest = this.db.users.find((u) => u.id === userId)?.authProvider === 'guest';
    return new Date(Date.now() + (guest ? 30 : 90) * 24 * 3600 * 1000).toISOString();
  }

  createSession(userId, meta = {}) {
    const token = crypto.randomBytes(32).toString('hex');
    const now = new Date().toISOString();
    const session = {
      id: crypto.randomUUID(),
      token,
      userId,
      ip: String(meta.ip || 'local').slice(0, 64),
      userAgent: String(meta.userAgent || 'Trình duyệt Web').slice(0, 140),
      lastSeenAt: now,
      createdAt: now,
      expiresAt: this._sessionEnd(userId),
    };
    this.db.sessions.push(session);
    this._save();
    return { token, sessionId: session.id, account: this.getAccountBundle(userId) };
  }

  touchSession(token, meta = {}) {
    if (!token) return;
    const session = this.db.sessions.find((s) => s.token === token);
    if (!session) return;
    session.lastSeenAt = new Date().toISOString();
    if (meta.ip) session.ip = String(meta.ip).slice(0, 64);
    if (meta.userAgent) session.userAgent = String(meta.userAgent).slice(0, 140);
  }

  getSessionIdByToken(token) {
    return this.db.sessions.find((s) => s.token === token)?.id || null;
  }

  revokeOtherSessions(userId, currentToken) {
    const before = this.db.sessions.length;
    this.db.sessions = this.db.sessions.filter((s) => s.userId !== userId || s.token === currentToken);
    const removed = before - this.db.sessions.length;
    if (removed > 0) this._save();
    return { removed, keepSessionId: this.getSessionIdByToken(currentToken) };
  }

  recordLoginAudit(userId, provider, meta = {}) {
    this.db.loginAuditLogs.push({
      id: crypto.randomUUID(),
      userId,
      provider,
      ip: String(meta.ip || 'local').slice(0, 64),
      userAgent: String(meta.userAgent || '').slice(0, 140),
      createdAt: new Date().toISOString(),
    });
    if (this.db.loginAuditLogs.length > 500) {
      this.db.loginAuditLogs = this.db.loginAuditLogs.slice(-500);
    }
    this._save();
  }

  recordAvatarUpload({ userId, url, storageMode, bytes, ext }) {
    const entry = {
      id: crypto.randomUUID(),
      userId,
      url,
      storageMode,
      bytes,
      ext,
      createdAt: new Date().toISOString(),
    };
    this.db.avatarUploads.push(entry);
    if (this.db.avatarUploads.length > 500) {
      this.db.avatarUploads = this.db.avatarUploads.slice(-500);
    }
    this._save();
    return entry;
  }

  addLedgerEntry(userId, delta, balanceAfter, reason, refId = null, currency = 'coins') {
    const entry = {
      id: crypto.randomUUID(),
      userId,
      currency,
      delta,
      balanceAfter,
      reason,
      refId,
      createdAt: new Date().toISOString(),
    };
    this.db.walletLedger.push(entry);
    if (this.db.walletLedger.length > 2000) {
      this.db.walletLedger = this.db.walletLedger.slice(-2000);
    }
    return entry;
  }

  /** Số Lam Ngọc (sapphire) — tiền tệ thứ 3, dùng cho gói VIP / vật phẩm cao cấp sau này. */
  getSapphire(userId) {
    return this.db.users.find((u) => u.id === userId)?.sapphire || 0;
  }

  /** Cộng hoặc trừ Lam Ngọc. Ràng buộc: không âm, hỗ trợ refId chống cộng/trừ trùng. */
  adjustSapphire(userId, delta, reason, refId = null) {
    const u = this.db.users.find((x) => x.id === userId);
    if (!u) throw Object.assign(new Error('Không tìm thấy tài khoản.'), { status: 404 });
    if (refId && this.hasLedgerRef(userId, refId, 'sapphire')) return u.sapphire || 0;
    const next = (u.sapphire || 0) + delta;
    if (!Number.isSafeInteger(next)) throw Object.assign(new Error('Số Lam Ngọc không hợp lệ.'), { status: 400 });
    if (next < 0) throw Object.assign(new Error('Số dư Lam Ngọc không đủ.'), { status: 402 });
    u.sapphire = next;
    this.addLedgerEntry(userId, delta, next, reason, refId, 'sapphire');
    this._save();
    return next;
  }

  /** Số Xu Vàng của người chơi. Đây là sổ xu duy nhất; cửa hàng skin cũng đọc và trừ ở đây. */
  getCoins(userId) {
    return this.db.users.find((u) => u.id === userId)?.coins || 0;
  }

  /** Cộng hoặc trừ xu, có ghi lịch sử. Không cho số dư xuống dưới 0. */
  adjustCoins(userId, delta, reason, refId = null) {
    const u = this.db.users.find((x) => x.id === userId);
    if (!u) throw Object.assign(new Error('Không tìm thấy tài khoản.'), { status: 404 });
    const next = (u.coins || 0) + delta;
    if (!Number.isSafeInteger(next)) throw Object.assign(new Error('Số xu không hợp lệ.'), { status: 400 });
    if (next < 0) throw Object.assign(new Error('Số dư không đủ.'), { status: 402 });
    u.coins = next;
    this.addLedgerEntry(userId, delta, next, reason, refId);
    this._save();
    return next;
  }

  hasLedgerRef(userId, refId, currency = null) {
    return this.db.walletLedger.some((e) => e.userId === userId && e.refId === refId && (!currency || (e.currency || 'coins') === currency));
  }

  /**
   * Một lá thư trong Hòm thư. `data` là chi tiết để trang thư hiện bảng thông tin và nút bấm (người gửi, mã bàn, số vàng...).
   * `key`: thư cùng khóa mà chưa đọc thì cập nhật lá cũ, không gửi thêm lá mới (`data.count` đếm số lần).
   */
  addNotification(userId, { kind = 'system', title, body = '', data = null, key = null }) {
    const same = key && this.db.notifications.find((x) => x.userId === userId && x.key === key && !x.read);
    if (same) {
      Object.assign(same, { title, body, createdAt: new Date().toISOString(), data: { ...data, count: (same.data?.count || 1) + 1 } });
      this.db.notifications = [...this.db.notifications.filter((x) => x !== same), same];
      this._save();
      return same;
    }
    const n = {
      id: crypto.randomUUID(),
      userId,
      kind,
      title,
      body,
      ...(data ? { data } : {}),
      ...(key ? { key } : {}),
      read: false,
      createdAt: new Date().toISOString(),
    };
    this.db.notifications.push(n);
    // Mỗi người giữ phần thư của mình, để một người nhận nhiều thư không đẩy mất thư của người khác
    const mine = this.db.notifications.filter((x) => x.userId === userId);
    if (mine.length > MAIL_KEEP) { const old = new Set(mine.slice(0, mine.length - MAIL_KEEP)); this.db.notifications = this.db.notifications.filter((x) => !old.has(x)); }
    this._save();
    return n;
  }

  /** Thông báo riêng của một người, mới nhất trước. */
  getNotifications(userId, limit = MAIL_KEEP) {
    return this.db.notifications.filter((n) => n.userId === userId).slice(-limit).reverse();
  }

  markNotificationsRead(userId, ids) {
    const want = new Set(Array.isArray(ids) ? ids : []);
    const list = this.db.notifications.filter((n) => n.userId === userId && !n.read && want.has(n.id));
    for (const n of list) n.read = true;
    if (list.length) this._save();
    return list.length;
  }

  deleteNotifications(userId, { ids = [], read = false } = {}) {
    const want = new Set(Array.isArray(ids) ? ids : []);
    this.db.notifications = this.db.notifications.filter((n) => n.userId !== userId || !(want.has(n.id) || (read === true && n.read)));
    this._save();
    return this.getNotifications(userId);
  }

  /** Người gửi in trên thư. */
  _mailFace(userId) {
    const u = this.db.users.find((x) => x.id === userId);
    const p = this.db.profiles.find((x) => x.userId === userId);
    return { id: userId, username: u?.username || '', displayName: p?.displayName || u?.username || 'Người chơi', avatarId: p?.avatarId || 'av_navy_01' };
  }

  markAllNotificationsRead(userId) {
    let count = 0;
    for (const n of this.db.notifications) {
      if (n.userId === userId && !n.read) { n.read = true; count += 1; }
    }
    if (count > 0) this._save();
    return count;
  }

  getUserByToken(token) {
    if (!token) return null;
    const session = this.db.sessions.find((s) => s.token === token);
    if (!session) return null;
    if (new Date(session.expiresAt).getTime() < Date.now()) return null;
    return this.getAccountBundle(session.userId);
  }

  getAccount(userId) {
    return this.getAccountBundle(userId);
  }

  refreshSession(token) {
    if (!token) return null;
    const session = this.db.sessions.find((s) => s.token === token);
    if (!session) return null;
    if (new Date(session.expiresAt).getTime() < Date.now()) return null;
    session.expiresAt = this._sessionEnd(session.userId);
    this._save();
    return { token: session.token, expiresAt: session.expiresAt, account: this.getAccountBundle(session.userId) };
  }

  revokeToken(token) {
    this.db.sessions = this.db.sessions.filter((s) => s.token !== token);
    this._save();
  }

  getAccountBundle(userId) {
    const user = this.db.users.find((u) => u.id === userId);
    if (!user) return null;
    const profile = this.db.profiles.find((p) => p.userId === userId);
    const settings = this.db.settings.find((s) => s.userId === userId) || { userId, ...DEFAULT_SETTINGS };
    const wins = user.wins || 0;
    const gamesPlayed = user.gamesPlayed || 0;
    return {
      user: { ...user, wins, gamesPlayed, games: playOf(user) },
      profile,
      settings,
    };
  }

  /**
   * Sửa hồ sơ. Kiểm hết mọi ô rồi mới ghi, nên một ô sai thì không ô nào bị đổi.
   * Lỗi có kèm `field` để giao diện báo ngay dưới ô đó. Khách chỉ đổi được tên và ảnh có sẵn.
   */
  updateProfile(userId, patch) {
    const profile = this.db.profiles.find((p) => p.userId === userId);
    const user = this.db.users.find((u) => u.id === userId);
    if (!profile || !user) return null;
    const member = user.authProvider === 'google';
    const allowReserved = isAdminUser(user);
    const next = {};
    let handle = null;

    if (typeof patch.displayName === 'string' && patch.displayName !== profile.displayName) {
      const { value, error } = checkName(patch.displayName, { allowReserved });
      if (error) return { error, field: 'displayName' };
      next.displayName = value;
    }
    if (typeof patch.bio === 'string' && patch.bio !== (profile.bio || '')) {
      if (!member) return { error: 'Đăng nhập Google để viết lời giới thiệu.', field: 'bio' };
      const { value, error } = checkBio(patch.bio);
      if (error) return { error, field: 'bio' };
      next.bio = value;
    }
    if (typeof patch.username === 'string' && patch.username.trim().replace(/^@+/, '').toLowerCase() !== user.username.toLowerCase()) {
      const bad = (error) => ({ error, field: 'username' });
      if (!member) return bad('Đăng nhập Google để đổi tên đăng ký.');
      const { value, error } = checkHandle(patch.username, { allowReserved });
      if (error) return bad(error);
      const wait = handleWaitUntil(this.db.usernameHistory, userId);
      if (!allowReserved && wait) return bad(`Bạn đổi được tên đăng ký từ ngày ${new Date(wait).toLocaleDateString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })}.`);
      const state = this._handleTaken(value, userId);
      if (state) return bad(state === 'held' ? `@${value} đang được giữ 14 ngày để tránh mạo danh.` : `@${value} đã có người dùng.`);
      handle = value;
    }
    if (patch.customAvatarUrl === null || (typeof patch.customAvatarUrl === 'string' && member)) {
      next.customAvatarUrl = patch.customAvatarUrl;
      if (typeof patch.customAvatarUrl === 'string' && patch.customAvatarUrl) {
        const prevHist = Array.isArray(profile.avatarHistory) ? profile.avatarHistory.filter((u) => typeof u === 'string' && u && u !== patch.customAvatarUrl) : [];
        next.avatarHistory = [patch.customAvatarUrl, ...prevHist].slice(0, 2);
      }
    }
    if (typeof patch.avatarId === 'string' && patch.avatarId !== profile.avatarId) {
      const own = next.customAvatarUrl === undefined ? profile.customAvatarUrl : next.customAvatarUrl;
      if (!canUseAvatar(patch.avatarId, own)) return { error: 'Ảnh đại diện này không dùng được.', field: 'avatarId' };
      next.avatarId = patch.avatarId;
    }
    /** Đang dùng sẵn thì giữ được, kể cả khi món đó sau này đổi sang bán. */
    const wears = (slot, key) => patch[key] === profile[key] || (this.looks ? this.looks.ownsLook(userId, slot, patch[key]) : this.ownsItem(userId, patch[key]) || FREE_NAMEPLATES.has(patch[key]));
    for (const [key, error] of [['hatId', 'Bạn chưa sở hữu mũ này.'], ['frameId', 'Bạn chưa sở hữu khung này.']]) {
      if (patch[key] !== null && typeof patch[key] !== 'string') continue;
      if (patch[key] && !(key === 'frameId' ? wears('avatar_frame', key) || this.ownsItem(userId, patch[key]) && !this.looks : this.ownsItem(userId, patch[key]))) return { error, field: key };
      next[key] = patch[key];
    }
    if (patch.nameplateId === null || typeof patch.nameplateId === 'string') {
      if (patch.nameplateId && !wears('nameplate', 'nameplateId')) return { error: 'Bạn chưa sở hữu biển tên này.', field: 'nameplateId' };
      next.nameplateId = patch.nameplateId || 'np_default';
    }

    if (handle) {
      this.db.usernameHistory.push({ userId, oldUsername: user.username, newUsername: handle, changedAt: new Date().toISOString() });
      user.username = handle;
    }
    Object.assign(profile, next);
    profile.updatedAt = new Date().toISOString();
    this._save();
    return this.getAccountBundle(userId);
  }

  getProfile(userId) { return this.db.profiles.find((p) => p.userId === userId) || null; }

  /** Cửa hàng đổi khung ảnh hoặc biển tên; quyền sở hữu đã kiểm ở shopService. */
  setLook(userId, field, id) {
    const profile = this.getProfile(userId);
    if (!profile || !['frameId', 'nameplateId'].includes(field)) return;
    profile[field] = id;
    profile.updatedAt = new Date().toISOString();
    this._save();
  }

  /** Khung và biển tên đang đeo của một hồ sơ; dùng đồ mặc định thì null. */
  lookOf(profile) {
    const frame = profile?.frameId && !/^(frame_default|fr_)/.test(profile.frameId) ? profile.frameId : '';
    const plate = profile?.nameplateId && profile.nameplateId !== 'np_default' ? profile.nameplateId : '';
    return frame || plate ? { frame, plate } : null;
  }
  looksRoster() { return Object.fromEntries(this.db.profiles.map((p) => [p.userId, this.lookOf(p)]).filter(([, look]) => look)); }

  updateSettings(userId, patch) {
    let settings = this.db.settings.find((s) => s.userId === userId);
    if (!settings) {
      settings = { userId, ...DEFAULT_SETTINGS };
      this.db.settings.push(settings);
    }
    if (typeof patch.masterVolume === 'number') {
      settings.masterVolume = Math.max(0, Math.min(100, Math.round(patch.masterVolume)));
    }
    if (typeof patch.voiceVolume === 'number') {
      settings.voiceVolume = Math.max(0, Math.min(200, Math.round(patch.voiceVolume)));
    }
    for (const k of ['sfxEnabled', 'uiSoundEnabled', 'bgmEnabled', 'hapticsEnabled', 'allowSpectators', 'spectatorsHearVoice', 'snowEnabled', 'sidebarExpanded', 'calmAsked', 'voiceAutoJoin']) {
      if (typeof patch[k] === 'boolean') settings[k] = patch[k];
    }
    if ([60, 90, 120].includes(patch.targetFps)) settings.targetFps = patch.targetFps;
    if (['auto', 'full', 'lite'].includes(patch.fxLevel)) settings.fxLevel = patch.fxLevel;
    if (['vi', 'en'].includes(patch.locale)) settings.locale = patch.locale;
    if (['everyone', 'friends', 'none'].includes(patch.invitePref)) {
      settings.invitePref = patch.invitePref;
    }
    if (Array.isArray(patch.readMailIds)) {
      settings.readMailIds = patch.readMailIds.filter((id) => typeof id === 'string').slice(0, 100);
    }
    if (Array.isArray(patch.followGames)) {
      settings.followGames = [...new Set(patch.followGames.filter((id) => /^[a-z0-9_]{2,40}$/.test(id)))].slice(0, 40);
    }
    if (['off', 'light', 'strong'].includes(patch.noiseSuppression)) {
      settings.noiseSuppression = patch.noiseSuppression;
    }
    if (typeof patch.micDeviceId === 'string') settings.micDeviceId = patch.micDeviceId.slice(0, 160);
    if (typeof patch.speakerDeviceId === 'string') settings.speakerDeviceId = patch.speakerDeviceId.slice(0, 160);
    if (patch.lastGameId === null || (typeof patch.lastGameId === 'string' && /^[a-z0-9_-]{2,40}$/i.test(patch.lastGameId))) {
      settings.lastGameId = patch.lastGameId;
    }
    this._save();
    return settings;
  }

  // ---- Chat (real persisted messages only) ----
  getChatMessages(scope, roomCode = null, limit = 50, viewerUserId = null) {
    return this._chatPage(this._chatOf(scope, roomCode, viewerUserId), limit).messages;
  }

  /** Tin của một kênh. `scope`: world, room, group hoặc clan; `roomCode` là mã bàn hay mã nhóm. */
  _chatOf(scope, roomCode, viewerUserId = null) {
    const blockedSet = viewerUserId
      ? new Set(this.db.blockedUsers.filter((b) => b.userId === viewerUserId).map((b) => b.targetUserId))
      : null;
    return this.db.chatMessages
      .filter((m) => m.scope === scope && (scope === 'world' || m.roomCode === roomCode) && (!blockedSet || !blockedSet.has(m.userId)));
  }

  /** Cắt một trang lịch sử, mới nhất hoặc ngay trước tin `before`. `more`: còn tin cũ hơn nữa không. */
  _chatPage(list, limit = 50, before = null) {
    const size = Math.max(1, Math.min(100, Number(limit) || 50));
    const at = before ? list.findIndex((m) => m.id === before) : list.length;
    if (at < 0) return { messages: [], more: false };
    const from = Math.max(0, at - size);
    const face = (id) => (id ? this.db.profiles.find((p) => p.userId === id)?.avatarId || null : null);
    return { messages: list.slice(from, at).map((m) => (m.fromUserId ? m : { ...m, avatarId: face(m.userId) })), more: from > 0 };
  }

  /** Lịch sử của mọi loại kênh đi chung một đường: `scope` là world, room hoặc dm (kèm người ở đầu bên kia). */
  getChatHistory({ scope, roomCode = null, me = null, peerId = null, before = null, limit = 40 }) {
    const list = scope === 'dm' ? this._dmThread(me, peerId) : this._chatOf(scope, roomCode, me);
    return this._chatPage(list, limit, before);
  }

  _dmThread(a, b) {
    const now = new Date().toISOString();
    return this.db.directMessages.filter((m) => ((m.fromUserId === a && m.toUserId === b) || (m.fromUserId === b && m.toUserId === a)) && !(m.vanishAt && m.vanishAt <= now));
  }

  addChatMessage({ scope, roomCode = null, userId, displayName, text }) {
    const clean = String(text || '').trim().slice(0, 300);
    if (!clean) return null;
    const msg = {
      id: crypto.randomUUID(),
      scope: scope === 'room' ? 'room' : 'world',
      roomCode: scope === 'room' ? roomCode : null,
      userId,
      displayName,
      text: clean,
      createdAt: new Date().toISOString(),
    };
    this.db.chatMessages.push(msg);
    // Mỗi loại kênh giữ phần của mình, để bàn chơi đông tin không đẩy mất lịch sử kênh thế giới
    const same = this.db.chatMessages.filter((m) => m.scope === msg.scope); // nhóm và hội giữ theo từng kênh, xem social/groups.js
    if (same.length > CHAT_KEEP) this.db.chatMessages.splice(this.db.chatMessages.indexOf(same[0]), 1);
    this._save();
    return msg;
  }

  // ---- Friends (real users only) ----
  getFriendsData(userId) {
    const related = this.db.friendships.filter((f) => f.fromUserId === userId || f.toUserId === userId);
    const enrich = (uid) => {
      const u = this.db.users.find((x) => x.id === uid);
      const p = this.db.profiles.find((x) => x.userId === uid);
      return u ? { id: u.id, username: u.username, displayName: p?.displayName || u.username, top: playOf(u)[0] || null, avatarId: p?.avatarId || 'av_navy_01' } : null;
    };
    const friends = related
      .filter((f) => f.status === 'accepted')
      .map((f) => enrich(f.fromUserId === userId ? f.toUserId : f.fromUserId))
      .filter(Boolean);
    const incoming = related
      .filter((f) => f.status === 'pending' && f.toUserId === userId)
      .map((f) => ({ id: f.id, from: enrich(f.fromUserId), createdAt: f.createdAt }))
      .filter((x) => x.from);
    const outgoing = related
      .filter((f) => f.status === 'pending' && f.fromUserId === userId)
      .map((f) => ({ id: f.id, to: enrich(f.toUserId), createdAt: f.createdAt }))
      .filter((x) => x.to);
    const blocked = this.db.blockedUsers.filter((b) => b.userId === userId).map((b) => enrich(b.targetUserId)).filter(Boolean);
    return { friends, incoming, outgoing, blocked, recent: this._recentPeople(userId, related).map(({ id, ...at }) => ({ ...enrich(id), ...at })) };
  }

  /** Người vừa ngồi cùng bàn mà chưa có liên hệ gì, mới nhất trước. */
  _recentPeople(userId, related, limit = 6) {
    const known = new Set([userId, ...related.filter((f) => f.status !== 'declined').flatMap((f) => [f.fromUserId, f.toUserId])]);
    const found = new Map();
    for (const m of this.getRecentMatches(userId, 15)) {
      for (const p of m.players) {
        if (!p.userId || p.isBot || known.has(p.userId) || found.has(p.userId) || this.isBlocked(userId, p.userId)) continue;
        if (this.db.users.some((u) => u.id === p.userId)) found.set(p.userId, { id: p.userId, playedAt: m.endedAt });
      }
    }
    return [...found.values()].slice(0, limit);
  }

  searchUsers(query, excludeUserId) {
    const q = String(query || '').trim().toLowerCase().replace(/^@/, '');
    const related = this.db.friendships.filter((f) => f.fromUserId === excludeUserId || f.toUserId === excludeUserId);
    const results = [];
    for (const u of this.db.users) {
      if (u.id === excludeUserId || this.isBlocked(u.id, excludeUserId)) continue;
      const p = this.db.profiles.find((x) => x.userId === u.id);
      const displayName = p?.displayName || u.username;
      if (q && !u.username.toLowerCase().includes(q) && !displayName.toLowerCase().includes(q)) continue;
      const rel = related.find((f) => (f.fromUserId === u.id || f.toUserId === u.id) && f.status !== 'declined');
      let relation = 'none';
      if (rel?.status === 'accepted') relation = 'friend';
      else if (rel?.status === 'pending' && rel.fromUserId === excludeUserId) relation = 'pending_out';
      else if (rel?.status === 'pending' && rel.toUserId === excludeUserId) relation = 'pending_in';
      results.push({
        id: u.id,
        username: u.username,
        displayName,
        top: playOf(u)[0] || null,
        avatarId: p?.avatarId || 'av_navy_01',
        relation,
      });
      if (results.length >= 12) break;
    }
    return results;
  }

  sendFriendRequest(fromUserId, targetUsername) {
    const clean = String(targetUsername || '').trim().toLowerCase().replace(/^@/, '');
    const target = this.db.users.find((u) => u.username.toLowerCase() === clean);
    if (!target) return { error: `Không tìm thấy người dùng "@${clean}".` };
    if (target.id === fromUserId) return { error: 'Không thể tự kết bạn với chính mình.' };
    const blocked = this.db.blockedUsers.some(
      (b) => (b.userId === fromUserId && b.targetUserId === target.id) || (b.userId === target.id && b.targetUserId === fromUserId)
    );
    if (blocked) return { error: 'Không thể gửi lời mời kết bạn do có thiết lập chặn.' };
    const exists = this.db.friendships.find(
      (f) => (f.fromUserId === fromUserId && f.toUserId === target.id) || (f.fromUserId === target.id && f.toUserId === fromUserId)
    );
    if (exists?.status === 'accepted') return { error: 'Hai người đã là bạn bè.' };
    if (exists?.status === 'pending') {
      // Cả hai cùng gửi lời mời cho nhau thì thành bạn luôn
      if (exists.toUserId === fromUserId) return { ...this.respondFriendRequest(fromUserId, exists.id, true), accepted: true };
      return { error: 'Bạn đã gửi lời mời cho người này rồi.' };
    }
    if (exists) this.db.friendships = this.db.friendships.filter((f) => f !== exists); // lần trước bị từ chối: cho gửi lại
    const rec = { id: crypto.randomUUID(), fromUserId, toUserId: target.id, status: 'pending', createdAt: new Date().toISOString() };
    this.db.friendships.push(rec);
    const fromUser = this.db.users.find((u) => u.id === fromUserId);
    const fromProf = this.db.profiles.find((p) => p.userId === fromUserId);
    const fromName = fromProf?.displayName || fromUser?.username || 'Một người chơi';
    this.addNotification(target.id, {
      kind: 'friend_request',
      title: `${fromName} muốn kết bạn với bạn`,
      body: 'Khi là bạn, hai người nhắn tin riêng, gọi thoại, thấy nhau đang ở bàn nào và mời nhau vào chơi được.',
      data: { from: this._mailFace(fromUserId) },
    });
    this._save();
    return { ok: true, request: rec };
  }

  /** Hủy kết bạn hoặc rút lời mời đã gửi: xóa mọi liên hệ giữa hai người, để sau này vẫn kết bạn lại được. */
  removeFriend(userId, otherUserId) {
    const between = (f) => (f.fromUserId === userId && f.toUserId === otherUserId) || (f.fromUserId === otherUserId && f.toUserId === userId);
    if (!this.db.friendships.some(between)) return { error: 'Hai người chưa kết nối với nhau.' };
    this.db.friendships = this.db.friendships.filter((f) => !between(f));
    this._save();
    return { ok: true };
  }

  areFriends(a, b) {
    return this.db.friendships.some((f) => f.status === 'accepted'
      && ((f.fromUserId === a && f.toUserId === b) || (f.fromUserId === b && f.toUserId === a)));
  }

  isBlocked(a, b) {
    return this.db.blockedUsers.some((x) => (x.userId === a && x.targetUserId === b) || (x.userId === b && x.targetUserId === a));
  }

  respondFriendRequest(userId, requestId, accept) {
    const rec = this.db.friendships.find((f) => f.id === requestId && f.toUserId === userId && f.status === 'pending');
    if (!rec) return { error: 'Không tìm thấy lời mời.' };
    rec.status = accept ? 'accepted' : 'declined';
    if (accept) {
      const meUser = this.db.users.find((u) => u.id === userId);
      const meProf = this.db.profiles.find((p) => p.userId === userId);
      const meName = meProf?.displayName || meUser?.username || 'Một người chơi';
      this.addNotification(rec.fromUserId, {
        kind: 'friend_accepted',
        title: `${meName} đã đồng ý kết bạn`,
        body: 'Hai bạn giờ có thể nhắn tin riêng, gọi thoại và mời nhau vào bàn.',
        data: { from: this._mailFace(userId) },
      });
    }
    this._save();
    return { ok: true };
  }

  // ---- Matches & Leaderboard (100% computed from real DB records) ----
  recordMatch(info) {
    return this.store.batch(() => this._recordMatch(info));
  }

  /** `duel`: đấu tay đôi, điểm hạng theo chênh lệch trình độ. `worth`: { ranked, pay } do từng trò quyết định. `extra`: phần riêng của trò lưu kèm trận. */
  _recordMatch({ roomCode, gameId, expansions, winnerTeam, winnerLabel, rounds, players, events = [], startedAt = null, duel = false, plain = false, worth = {}, extra = null }) {
    const mappedPlayers = players.map((p) => {
      const won = typeof p.won === 'boolean' ? p.won :
        (winnerTeam === 'law' && (p.role === 'marshal' || p.role === 'deputy')) ||
        (winnerTeam === 'bandit' && p.role === 'bandit') ||
        (winnerTeam === 'drifter' && p.role === 'drifter');
      const tally = { played: 0, fired: 0, dealt: 0, taken: 0, dodged: 0, healed: 0, sunk: 0, ...p.tally };
      return {
        id: p.id || null,
        userId: p.userId || null,
        name: p.name,
        isBot: Boolean(p.isBot),
        role: p.role,
        character: p.character?.name || '',
        characterName: p.character?.name || '',
        characterId: (p.trueCharacter || p.character)?.id || '',
        avatarId: p.avatarId || null,
        alive: Boolean(p.alive),
        hp: Number(p.hp || 0),
        maxHp: Number(p.maxHp || 0),
        won,
        tally,
        ...(plain ? { place: p.place || null } : {}),
      };
    });
    const { mvp, scores, awards } = duel || plain ? { mvp: null, scores: {}, awards: {} } : computeMatchAwards(mappedPlayers, winnerTeam);
    for (const mp of mappedPlayers) {
      const key = mp.id || mp.userId || mp.name;
      mp.score = scores[key] ?? 0;
      mp.awards = awards[key] || [];
      mp.isMvp = Boolean(mvp && mvp.id === key);
    }
    const match = {
      id: crypto.randomUUID(),
      roomCode,
      gameId: gameId || 'loan_bien',
      expansions,
      winnerTeam,
      winnerLabel,
      rounds,
      mvp,
      scores,
      awards,
      events: Array.isArray(events) ? events.slice(-120) : [],
      players: mappedPlayers,
      startedAt,
      endedAt: new Date().toISOString(),
      ranked: worth.ranked !== false && isRankedMatch(this, mappedPlayers),
      ...(extra ? { extra } : {}),
      ...(worth.pay === 0 ? { short: true } : {}),
    };
    match.seconds = startedAt ? Math.max(0, Math.round((Date.parse(match.endedAt) - Date.parse(startedAt)) / 1000)) : null;
    this.db.matches.push(match);
    this._recordMatchAwardsRows(match);

    const shift = !match.ranked ? null : duel ? duelShift(this, match) : plain ? placeShift(this, match) : null; // tính trước khi điểm của ai thay đổi
    for (const mp of match.players) {
      if (!mp.userId || mp.isBot) continue;
      const u = this.db.users.find((x) => x.id === mp.userId);
      if (!u) continue;
      mp.reward = rewardMatch(this, u, mp.won, match, { pay: worth.pay ?? 1, draw: winnerTeam === 'draw', shift: shift?.[mp.id] ?? null });
    }

    this._save();
    return match;
  }

  getRecentMatches(userId, limit = 10) {
    return this.db.matches
      .filter((m) => !userId || m.players.some((p) => p.userId === userId))
      .slice(-limit)
      .reverse();
  }

  /** Máy chủ vừa khởi động: ai đã hẹn "Báo tôi khi ra mắt" một trò nay chơi được thì nhận một thư, rồi thôi hẹn. */
  announceLaunches(games) {
    const open = new Map(games.filter((g) => g.isPlayable).map((g) => [g.id, g.name]));
    for (const s of this.db.settings) {
      const ready = (s.followGames || []).filter((id) => open.has(id));
      if (!ready.length) continue;
      for (const id of ready) this.addNotification(s.userId, { kind: 'launch', title: `${open.get(id)} đã ra mắt`, body: 'Trò bạn hẹn đã chơi được. Mở Sảnh để vào bàn đầu tiên.', data: { gameId: id, name: open.get(id) } });
      s.followGames = s.followGames.filter((id) => !open.has(id));
    }
    this._save();
  }

  createGiftCode({ code, rewardCoins, maxUses = 50, expiresAt = null, createdBy = null }) {
    const clean = String(code || '').trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 24);
    const coins = Math.max(10, Math.min(10000, Math.round(Number(rewardCoins) || 0)));
    if (clean.length < 3) return { error: 'Mã quà tặng phải từ 3–24 ký tự (A–Z, 0–9).' };
    if (this.db.giftCodes.some((g) => g.code === clean)) return { error: `Mã ${clean} đã tồn tại.` };
    const entry = {
      code: clean,
      rewardCoins: coins,
      maxUses: Math.max(1, Math.min(100000, Math.round(Number(maxUses) || 50))),
      usedBy: [],
      expiresAt: expiresAt || null,
      createdBy,
      createdAt: new Date().toISOString(),
    };
    this.db.giftCodes.push(entry);
    this._save();
    return { ok: true, giftCode: entry };
  }

  redeemGiftCode(userId, rawCode) {
    const clean = String(rawCode || '').trim().toUpperCase();
    const g = this.db.giftCodes.find((x) => x.code === clean);
    if (!g) return { error: 'Mã quà tặng không tồn tại.' };
    if (g.expiresAt && new Date(g.expiresAt).getTime() < Date.now()) return { error: 'Mã quà tặng đã hết hạn.' };
    if (g.usedBy.includes(userId)) return { error: 'Bạn đã dùng mã này rồi.' };
    if (g.usedBy.length >= g.maxUses) return { error: 'Mã quà tặng đã hết lượt sử dụng.' };
    const u = this.db.users.find((x) => x.id === userId);
    if (!u) return { error: 'Không tìm thấy tài khoản.' };
    g.usedBy.push(userId);
    u.coins = (u.coins || 0) + g.rewardCoins;
    this.addLedgerEntry(userId, g.rewardCoins, u.coins, `Nhập mã quà: ${clean}`, clean);
    this.addNotification(userId, { kind: 'gift', title: `Nhận quà từ mã ${clean}`, body: 'Quà đã vào ví của bạn.', data: { coins: g.rewardCoins, balance: u.coins, code: clean } });
    this._save();
    return { ok: true, coins: u.coins, rewardCoins: g.rewardCoins, code: clean };
  }

  isBlockedBetween(a, b) {
    return this.db.blockedUsers.some((x) => (x.userId === a && x.targetUserId === b) || (x.userId === b && x.targetUserId === a));
  }
  /** Đoạn ghi âm này có nằm trong một tin riêng của người đó không. */
  hasVoiceNote(userId, note) {
    return this.db.directMessages.some((m) => m.note === note && (m.fromUserId === userId || m.toUserId === userId));
  }

  /** Xóa hẳn những tin đã tới giờ biến mất (góc hẹn hò). Gọi theo giờ, còn lúc đọc thì đã lọc sẵn. */
  sweepVanished(now = new Date().toISOString()) {
    const keep = this.db.directMessages.filter((m) => !(m.vanishAt && m.vanishAt <= now));
    const gone = this.db.directMessages.length - keep.length;
    if (gone) { this.db.directMessages = keep; this._save(); }
    return gone;
  }

  /** Dòng báo giữa khung tin riêng, ví dụ mời mở góc hẹn hò. `quiet`: không tính là tin chưa đọc. */
  addDmNote(fromUserId, toUserId, text, { quiet = false } = {}) {
    const msg = { id: crypto.randomUUID(), fromUserId, toUserId, kind: 'note', text, read: quiet, createdAt: new Date().toISOString() };
    this.db.directMessages.push(msg);
    this._save();
    return msg;
  }

  /**
   * `more`: { kind: 'voice', note, secs, wave } khi tin là đoạn ghi âm (storage/voiceNotes.js), { vanishAt } khi tin tự biến mất.
   * `hush`: thư báo không ghi nội dung.
   */
  sendDirectMessage(fromUserId, toUserId, rawText, more = {}, { hush = false } = {}) {
    const text = String(rawText || '').trim().slice(0, 300);
    if (!text) return { error: 'Nội dung tin nhắn không được để trống.' };
    if (!toUserId || fromUserId === toUserId) return { error: 'Người nhận không hợp lệ.' };
    if (this.isBlockedBetween(fromUserId, toUserId)) return { error: 'Không thể gửi tin nhắn do có thiết lập chặn.' };
    const recipient = this.db.users.find((u) => u.id === toUserId);
    if (!recipient) return { error: 'Không tìm thấy người nhận.' };
    const senderProf = this.db.profiles.find((p) => p.userId === fromUserId);
    const msg = {
      id: crypto.randomUUID(),
      fromUserId,
      toUserId,
      text,
      ...more,
      read: false,
      createdAt: new Date().toISOString(),
    };
    this.db.directMessages.push(msg);
    if (this.db.directMessages.length > 3000) {
      this.db.directMessages = this.db.directMessages.slice(-3000);
    }
    this.addNotification(toUserId, {
      key: `dm:${fromUserId}`, // nhắn liền nhiều câu vẫn chỉ là một lá thư
      kind: 'dm',
      title: `Tin nhắn từ ${senderProf?.displayName || 'Người chơi'}`,
      body: hush ? 'Bạn có tin nhắn mới.' : text,
      data: { from: this._mailFace(fromUserId) },
    });
    this._save();
    return { ok: true, message: msg };
  }

  /** Dòng cuộc gọi trong khung tin riêng. Không bắt máy thì người được gọi thấy như một tin chưa đọc. */
  addCallLog(fromUserId, toUserId, secs) {
    const msg = { id: crypto.randomUUID(), fromUserId, toUserId, kind: 'call', secs, text: 'Cuộc gọi thoại', read: secs > 0, createdAt: new Date().toISOString() };
    this.db.directMessages.push(msg);
    if (!secs) this.addNotification(toUserId, { key: `call:${fromUserId}`, kind: 'call', title: `Cuộc gọi nhỡ từ ${this._mailFace(fromUserId).displayName}`, body: 'Bạn chưa kịp bắt máy.', data: { from: this._mailFace(fromUserId) } });
    this._save();
    return msg;
  }

  /** `onSeen`: gọi khi lần xem này làm vài tin chuyển sang đã đọc, để báo cho người gửi. */
  getDirectMessages(userId, peerUserId, limit = 50, onSeen = null) {
    const safeLimit = Math.max(1, Math.min(100, Number(limit) || 50));
    let dirty = false;
    const thread = this._dmThread(userId, peerUserId);
    for (const m of thread) {
      if (m.toUserId === userId && !m.read) { m.read = true; dirty = true; }
    }
    if (dirty) onSeen?.();
    // Đã xem trong khung chat thì lá thư báo tin cũng coi như đã đọc
    for (const n of this.db.notifications) if (n.userId === userId && !n.read && (n.key === `dm:${peerUserId}` || n.key === `call:${peerUserId}`)) { n.read = true; dirty = true; }
    if (dirty) this._save();
    return thread.slice(-safeLimit);
  }

  getDmConversations(userId) {
    const map = new Map();
    const now = new Date().toISOString();
    for (const m of this.db.directMessages) {
      if ((m.fromUserId !== userId && m.toUserId !== userId) || (m.vanishAt && m.vanishAt <= now)) continue;
      const peerId = m.fromUserId === userId ? m.toUserId : m.fromUserId;
      const prev = map.get(peerId) || { peerId, unread: 0, lastMessage: null };
      if (m.toUserId === userId && !m.read) prev.unread += 1;
      prev.lastMessage = m;
      map.set(peerId, prev);
    }
    return Array.from(map.values())
      .map((c) => {
        const u = this.db.users.find((x) => x.id === c.peerId);
        const p = this.db.profiles.find((x) => x.userId === c.peerId);
        return {
          ...c,
          username: u?.username || 'unknown',
          displayName: p?.displayName || u?.username || 'Người chơi',
          avatarId: p?.avatarId || 'av_navy_01',
        };
      })
      .sort((a, b) => new Date(b.lastMessage.createdAt) - new Date(a.lastMessage.createdAt));
  }

  ownsItem(userId, itemId) {
    if (['frame_default', 'frame_admiral', 'frame_pirate', 'frame_kraken'].includes(itemId)) return true;
    const item = DEFAULT_AVATARS.find((i) => i.id === itemId);
    if (!item) return false;
    if (item.isDefault || item.priceCoins <= 0) return true;
    return this.db.userInventory.some((x) => x.userId === userId && x.itemId === itemId);
  }

  getShopCatalog(userId) {
    const profile = this.db.profiles.find((p) => p.userId === userId);
    return DEFAULT_AVATARS
      .filter((i) => i.category === 'hat' || i.category === 'frame')
      .map((i) => ({
        ...i,
        owned: this.ownsItem(userId, i.id),
        equipped: profile?.hatId === i.id || profile?.frameId === i.id,
      }));
  }

  purchaseShopItem(userId, itemId) {
    const item = DEFAULT_AVATARS.find((i) => i.id === itemId && (i.category === 'hat' || i.category === 'frame'));
    if (!item) return { error: 'Không tìm thấy vật phẩm trong Cửa hàng.' };
    if (this.ownsItem(userId, itemId)) return { error: 'Bạn đã sở hữu vật phẩm này rồi.' };
    const u = this.db.users.find((x) => x.id === userId);
    if (!u) return { error: 'Không tìm thấy tài khoản.' };
    if ((u.coins || 0) < item.priceCoins) {
      return { error: `Không đủ vàng (cần ${item.priceCoins}, hiện có ${u.coins || 0}).` };
    }
    u.coins -= item.priceCoins;
    this.db.userInventory.push({ userId, itemId, purchasedAt: new Date().toISOString() });
    this.addLedgerEntry(userId, -item.priceCoins, u.coins, `Mua vật phẩm: ${item.name}`, itemId);
    this.addNotification(userId, { kind: 'shop', title: `Đã mua ${item.name}`, body: 'Vật phẩm đã nằm trong tủ đồ của bạn.', data: { coins: -item.priceCoins, balance: u.coins, item: item.name } });
    this._save();
    return { ok: true, coins: u.coins, item, catalog: this.getShopCatalog(userId) };
  }

  listClans() {
    return this.db.clans
      .map((c) => {
        const leader = this.db.profiles.find((p) => p.userId === c.leaderId);
        return {
          id: c.id,
          name: c.name,
          tag: c.tag,
          leaderName: leader?.displayName || 'Người chơi',
          memberCount: c.memberIds.length,
          createdAt: c.createdAt,
        };
      })
      .sort((a, b) => b.memberCount - a.memberCount);
  }

  getMyClan(userId) {
    const c = this.db.clans.find((x) => x.memberIds.includes(userId));
    if (!c) return null;
    const members = c.memberIds.map((uid) => {
      const u = this.db.users.find((x) => x.id === uid);
      const p = this.db.profiles.find((x) => x.userId === uid);
      return { userId: uid, displayName: p?.displayName || u?.username || 'Người chơi', username: u?.username || '', isLeader: uid === c.leaderId, elo: bestRank(u)?.elo || START_ELO };
    });
    return { id: c.id, name: c.name, tag: c.tag, leaderId: c.leaderId, members, createdAt: c.createdAt };
  }

  createClan(userId, { name, tag }) {
    const cleanName = String(name || '').trim().slice(0, 32);
    const cleanTag = String(tag || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5);
    if (cleanName.length < 3) return { error: 'Tên băng phải từ 3–32 ký tự.' };
    if (cleanTag.length < 2) return { error: 'Tag băng phải từ 2–5 ký tự chữ/số.' };
    if (this.db.clans.some((c) => c.memberIds.includes(userId))) return { error: 'Bạn đã ở trong một hội chơi.' };
    if (this.db.clans.some((c) => c.tag === cleanTag)) return { error: `Tag [${cleanTag}] đã tồn tại.` };
    const clan = { id: crypto.randomUUID(), name: cleanName, tag: cleanTag, leaderId: userId, memberIds: [userId], createdAt: new Date().toISOString() };
    this.db.clans.push(clan);
    this._save();
    return { ok: true, clan: this.getMyClan(userId) };
  }

  joinClan(userId, clanId) {
    if (this.db.clans.some((c) => c.memberIds.includes(userId))) return { error: 'Hãy rời băng hiện tại trước.' };
    const clan = this.db.clans.find((c) => c.id === clanId);
    if (!clan) return { error: 'Không tìm thấy băng.' };
    if (clan.memberIds.length >= 30) return { error: 'Băng đã đầy (tối đa 30 thành viên).' };
    clan.memberIds.push(userId);
    this._save();
    return { ok: true, clan: this.getMyClan(userId) };
  }

  leaveClan(userId) {
    const clan = this.db.clans.find((c) => c.memberIds.includes(userId));
    if (!clan) return { error: 'Bạn chưa gia nhập băng nào.' };
    clan.memberIds = clan.memberIds.filter((id) => id !== userId);
    if (clan.memberIds.length === 0) {
      this.db.clans = this.db.clans.filter((c) => c.id !== clan.id);
    } else if (clan.leaderId === userId) {
      clan.leaderId = clan.memberIds[0];
    }
    this._save();
    return { ok: true };
  }

  getMatchReplay(matchId) {
    const m = this.db.matches.find((x) => x.id === matchId);
    if (!m) return null;
    return {
      id: m.id,
      roomCode: m.roomCode,
      gameId: m.gameId,
      winnerTeam: m.winnerTeam,
      winnerLabel: m.winnerLabel,
      rounds: m.rounds,
      mvp: m.mvp || null,
      players: m.players || [],
      events: m.events || [],
      endedAt: m.endedAt,
    };
  }

  getRoomPresets(userId) {
    return this.db.roomPresets.filter((p) => p.userId === userId);
  }

  saveRoomPreset(userId, { name, gameId = 'loan_bien', expansions = ['base'], turnTimer = 25, allowSpectators = true }) {
    const cleanName = String(name || '').trim().slice(0, 40);
    if (cleanName.length < 2) return { error: 'Tên preset phải từ 2–40 ký tự.' };
    if (this.db.roomPresets.filter((p) => p.userId === userId).length >= 10) {
      return { error: 'Tối đa 10 preset mỗi tài khoản.' };
    }
    const preset = {
      id: crypto.randomUUID(),
      userId,
      name: cleanName,
      gameId,
      expansions: Array.isArray(expansions) ? expansions.slice(0, 12) : ['base'],
      turnTimer: Math.max(10, Math.min(90, Number(turnTimer) || 25)),
      allowSpectators: Boolean(allowSpectators),
      createdAt: new Date().toISOString(),
    };
    this.db.roomPresets.push(preset);
    this._save();
    return { ok: true, preset };
  }

  deleteRoomPreset(userId, presetId) {
    const before = this.db.roomPresets.length;
    this.db.roomPresets = this.db.roomPresets.filter((p) => !(p.id === presetId && p.userId === userId));
    if (this.db.roomPresets.length !== before) this._save();
    return { ok: true, removed: before - this.db.roomPresets.length };
  }

  listGiftCodes() {
    return this.db.giftCodes.slice().reverse();
  }

  getPlayerDashboard(userId, currentToken = null) {
    const user = this.db.users.find((u) => u.id === userId);
    if (!user) return null;
    const myMatches = this.db.matches
      .filter((m) => Array.isArray(m.players) && m.players.some((p) => p.userId === userId))
      .slice()
      .reverse();

    const byRole = {};
    const byCaptain = {};
    const recentMatches = myMatches.slice(0, 15).map((m) => {
      const me = m.players.find((p) => p.userId === userId) || {};
      const role = me.role || 'hidden';
      const captain = me.characterName || me.characterId || '—';
      const won = Boolean(me.won);
      if (!byRole[role]) byRole[role] = { role, played: 0, wins: 0 };
      byRole[role].played += 1;
      if (won) byRole[role].wins += 1;
      if (captain !== '—') {
        if (!byCaptain[captain]) byCaptain[captain] = { name: captain, played: 0, wins: 0 };
        byCaptain[captain].played += 1;
        if (won) byCaptain[captain].wins += 1;
      }
      return {
        id: m.id,
        roomCode: m.roomCode,
        rounds: m.rounds || 1,
        winnerLabel: m.winnerLabel || '',
        role,
        captain,
        won,
        endedAt: m.endedAt,
      };
    });

    const wins = Number(user.wins || 0);
    const gamesPlayed = Number(user.gamesPlayed || 0);
    const ledger = this.db.walletLedger
      .filter((l) => l.userId === userId)
      .slice(-20)
      .reverse();
    const nowMs = Date.now();
    const sessions = this.db.sessions
      .filter((s) => s.userId === userId && new Date(s.expiresAt).getTime() > nowMs)
      .map((s) => ({
        id: s.id || s.token.slice(0, 10),
        ip: s.ip || 'local',
        userAgent: s.userAgent || 'Trình duyệt Web',
        lastSeenAt: s.lastSeenAt || s.createdAt,
        createdAt: s.createdAt,
        isCurrent: Boolean(currentToken && s.token === currentToken),
      }));
    const notifications = this.db.notifications
      .filter((n) => n.userId === userId)
      .slice(-15)
      .reverse();

    return {
      summary: {
        wins,
        losses: Math.max(0, gamesPlayed - wins),
        gamesPlayed,
        winRate: gamesPlayed > 0 ? Math.round((wins / gamesPlayed) * 100) : 0,
        level: user.level || 1,
        xp: user.xp || 0,
        best: user.authProvider === 'google' ? bestRank(user) : null,
        games: playOf(user),
        playSeconds: Math.round(totalPlay(user)),
        coins: user.coins || 0,
        streak: streakOf(this, userId),
      },
      byRole: Object.values(byRole).sort((a, b) => b.played - a.played),
      byCaptain: Object.values(byCaptain).sort((a, b) => b.played - a.played).slice(0, 8),
      recentMatches,
      ledger,
      sessions,
      handleWaitUntil: handleWaitUntil(this.db.usernameHistory, userId),
      createdAt: user.createdAt,
      notifications,
      unreadCount: notifications.filter((n) => !n.read).length,
    };
  }

  /**
   * Khách đăng nhập Google. Gmail mới thì chính tài khoản khách được nâng lên, mọi mã giữ nguyên.
   * Gmail đã có tài khoản thì dồn mọi thứ của khách sang đó rồi bỏ tài khoản khách.
   */
  upgradeGuestToGoogle(guestUserId, { email, name, sub = null, verified = false }, meta = {}) {
    const guest = this.db.users.find((u) => u.id === guestUserId);
    if (!guest) return { error: 'Không tìm thấy tài khoản Khách.' };
    if (guest.authProvider === 'google') return { error: 'Tài khoản này đã liên kết Gmail rồi.' };
    const normalized = String(email || '').trim().toLowerCase();
    if (!normalized.includes('@')) return { error: 'Gmail không hợp lệ.' };
    const now = new Date().toISOString();
    const owner = this._findGoogleUser({ email: normalized, sub });

    return this.store.batch(() => {
      if (owner) {
        this._confirmGoogle(owner, { email: normalized, sub, verified });
        this._mergeGuest(guest, owner);
        owner.lastLoginAt = now;
        return this.createSession(owner.id, meta);
      }
      guest.email = normalized;
      guest.authProvider = 'google';
      guest.ranks = {}; // hạng chỉ tính từ khi có tài khoản thật
      guest.lastLoginAt = now;
      guest.username = this._spareHandle(guest.id);
      const mine = this.db.profiles.find((p) => p.userId === guestUserId)?.displayName || '';
      guest.setup = { name: /^(Thuyền viên|Người chơi) /.test(mine) ? safeName(name, '') : mine };
      if (verified) Object.assign(guest, { googleSub: sub, verifiedAt: now });
      dayOf(this, guest);
      this.addNotification(guestUserId, { kind: 'security', title: 'Đã liên kết Gmail', body: 'Từ giờ các trận với người thật được tính hạng, và bạn vào lại được trên mọi máy.' });
      // Phiên mới thay phiên khách cũ
      this.db.sessions = this.db.sessions.filter((s) => s.userId !== guestUserId);
      return this.createSession(guestUserId, meta);
    });
  }

  _mergeGuest(guest, owner) {
    const { db } = this;
    const [from, to] = [guest.id, owner.id];
    // Xu tặng lúc mở tài khoản khách không chuyển sang, để không ai mở nhiều tài khoản khách rồi gom xu
    const coins = Math.max(0, (guest.coins || 0) - GUEST_COINS);
    owner.coins = (owner.coins || 0) + coins;
    for (const k of ['xp', 'wins', 'gamesPlayed']) owner[k] = (owner[k] || 0) + (guest[k] || 0);
    owner.level = levelOf(owner.xp);
    mergePlay(owner, guest);

    // Mỗi lượt nhận thưởng chỉ giữ một bản cho mỗi người; dòng sổ của bản bị bỏ được đổi mã để không thành trả hai lần
    const dropped = new Set();
    const moveClaims = (name, ref) => {
      const have = new Set(db[name].filter((x) => x.userId === to).map(ref));
      db[name] = db[name].filter((x) => x.userId !== from || !have.has(ref(x)) || (dropped.add(ref(x)), false));
      for (const x of db[name]) if (x.userId === from) x.userId = to;
    };
    moveClaims('dailyClaims', (c) => c.dateKey);
    moveClaims('questClaims', (c) => `${c.dateKey}:${c.questId}`);
    moveClaims('userAchievements', (c) => c.achievementId);
    for (const l of db.walletLedger) if (l.userId === from) { l.userId = to; if (dropped.has(l.refId)) l.refId = `khach:${l.refId}`; }

    const owned = new Set(db.userInventory.filter((x) => x.userId === to).map((x) => x.itemId));
    db.userInventory = db.userInventory.filter((x) => x.userId !== from || !owned.has(x.itemId));
    for (const name of ['userInventory', 'notifications', 'pushSubs', 'roomPresets', 'avatarUploads', 'loginAuditLogs', 'chatMessages']) {
      for (const x of db[name]) if (x.userId === from) x.userId = to;
    }
    for (const m of db.matches) for (const p of m.players) if (p.userId === from) p.userId = to;
    for (const x of db.directMessages) { if (x.fromUserId === from) x.fromUserId = to; if (x.toUserId === from) x.toUserId = to; }
    movePairs(from, to);

    for (const f of db.friendships) { if (f.fromUserId === from) f.fromUserId = to; if (f.toUserId === from) f.toUserId = to; }
    for (const b of db.blockedUsers) { if (b.userId === from) b.userId = to; if (b.targetUserId === from) b.targetUserId = to; }
    db.blockedUsers = db.blockedUsers.filter((b) => b.userId !== b.targetUserId);
    const pairs = new Set();
    db.friendships = db.friendships.filter((f) => {
      const pair = [f.fromUserId, f.toUserId].sort().join('|');
      return f.fromUserId !== f.toUserId && !pairs.has(pair) && pairs.add(pair);
    });
    for (const c of db.clans) {
      if (!c.memberIds.includes(from)) continue;
      const elsewhere = db.clans.some((x) => x.memberIds.includes(to));
      c.memberIds = elsewhere ? c.memberIds.filter((id) => id !== from) : c.memberIds.map((id) => (id === from ? to : id));
      if (c.leaderId === from) c.leaderId = c.memberIds.includes(to) ? to : c.memberIds[0];
    }
    db.clans = db.clans.filter((c) => c.memberIds.length);
    for (const g of db.chatGroups) {
      if (!g.memberIds.includes(from)) continue;
      g.memberIds = [...new Set(g.memberIds.map((id) => (id === from ? to : id)))];
      if (g.ownerId === from) g.ownerId = to;
    }
    db.profileLikes = db.profileLikes.map((l) => ({ ...l, userId: l.userId === from ? to : l.userId, targetUserId: l.targetUserId === from ? to : l.targetUserId }))
      .filter((l, i, all) => l.userId !== l.targetUserId && all.findIndex((x) => x.userId === l.userId && x.targetUserId === l.targetUserId) === i);
    db.chatReads = db.chatReads.filter((r) => r.userId !== from || !db.chatReads.some((x) => x.userId === to && x.channel === r.channel));
    for (const r of db.chatReads) if (r.userId === from) r.userId = to;

    for (const d of db.userDays.filter((x) => x.userId === from)) {
      const same = db.userDays.find((x) => x.userId === to && x.day === d.day);
      if (!same) { d.userId = to; continue; }
      same.online += d.online;
      same.hours = [...new Set([...same.hours, ...d.hours])];
      for (const [gameId, g] of Object.entries(d.games)) {
        const s = (same.games[gameId] ||= { seconds: 0, matches: 0, wins: 0 });
        for (const k of Object.keys(g)) s[k] += g[k];
      }
    }
    db.userDays = db.userDays.filter((x) => x.userId !== from);
    for (const name of ['sessions', 'profiles', 'settings', 'usernameHistory']) db[name] = db[name].filter((x) => x.userId !== from);
    db.users = db.users.filter((u) => u.id !== from);
    this.addLedgerEntry(to, coins, owner.coins, 'Gộp tài khoản khách', from);
    this.addNotification(to, { kind: 'security', title: 'Đã gộp tài khoản khách', body: `Chuyển sang ${coins} xu, ${guest.gamesPlayed || 0} trận và ${Math.floor(totalPlay(guest) / 60)} phút chơi.` });
  }

  blockUser(userId, targetUserId) {
    if (!targetUserId || userId === targetUserId) return { error: 'Không thể tự chặn chính mình.' };
    if (!this.db.users.some((u) => u.id === targetUserId)) return { error: 'Không tìm thấy người chơi này.' };
    if (this.db.blockedUsers.some((b) => b.userId === userId && b.targetUserId === targetUserId)) {
      return { ok: true, already: true };
    }
    this.db.blockedUsers.push({ id: crypto.randomUUID(), userId, targetUserId, createdAt: new Date().toISOString() });
    this.db.friendships = this.db.friendships.filter(
      (f) => !((f.fromUserId === userId && f.toUserId === targetUserId) || (f.fromUserId === targetUserId && f.toUserId === userId))
    );
    this._save();
    return { ok: true };
  }

  unblockUser(userId, targetUserId) {
    this.db.blockedUsers = this.db.blockedUsers.filter((b) => !(b.userId === userId && b.targetUserId === targetUserId));
    this._save();
    return { ok: true };
  }

  getBlockedUsers(userId) {
    return this.db.blockedUsers
      .filter((b) => b.userId === userId)
      .map((b) => {
        const u = this.db.users.find((x) => x.id === b.targetUserId);
        const p = this.db.profiles.find((x) => x.userId === b.targetUserId);
        return { id: b.id, targetUserId: b.targetUserId, username: u?.username || 'unknown', displayName: p?.displayName || u?.username || 'Người chơi', createdAt: b.createdAt };
      });
  }

  createReport({ reporterId, targetUserId, reason, detail = '' }) {
    const cleanReason = String(reason || '').trim().slice(0, 80);
    if (!cleanReason) return { error: 'Vui lòng chọn lý do báo cáo.' };
    const report = {
      id: crypto.randomUUID(),
      reporterId,
      targetUserId: targetUserId || null,
      reason: cleanReason,
      detail: String(detail || '').trim().slice(0, 300),
      status: 'open',
      createdAt: new Date().toISOString(),
      resolvedAt: null,
    };
    this.db.reports.push(report);
    if (this.db.reports.length > 500) this.db.reports = this.db.reports.slice(-500);
    this._save();
    return { ok: true, report };
  }

  listReports(limit = 50) {
    return this.db.reports.slice(-limit).reverse();
  }

  resolveReport(reportId, status = 'resolved') {
    const r = this.db.reports.find((x) => x.id === reportId);
    if (!r) return { error: 'Không tìm thấy báo cáo.' };
    r.status = status === 'dismissed' ? 'dismissed' : 'resolved';
    r.resolvedAt = new Date().toISOString();
    this._save();
    return { ok: true, report: r };
  }

  cleanupOrphanAvatars(uploadDir) {
    try {
      if (!fs.existsSync(uploadDir)) return { removed: 0 };
      const inUse = new Set();
      for (const p of this.db.profiles) {
        if (typeof p.customAvatarUrl === 'string' && p.customAvatarUrl.startsWith('/assets/uploads/avatars/')) {
          inUse.add(path.basename(p.customAvatarUrl));
        }
        if (typeof p.avatarId === 'string' && p.avatarId.startsWith('custom:/assets/uploads/avatars/')) {
          inUse.add(path.basename(p.avatarId.slice(7)));
        }
      }
      let removed = 0;
      for (const f of fs.readdirSync(uploadDir)) {
        if (!inUse.has(f)) {
          const full = path.join(uploadDir, f);
          const ageMs = Date.now() - fs.statSync(full).mtimeMs;
          if (ageMs > 60 * 60 * 1000) {
            fs.unlinkSync(full);
            removed += 1;
          }
        }
      }
      return { removed };
    } catch {
      return { removed: 0 };
    }
  }

  getDbStats() {
    return {
      users: this.db.users.length,
      activeSessions: this.db.sessions.filter((s) => new Date(s.expiresAt).getTime() > Date.now()).length,
      matches: this.db.matches.length,
      friendships: this.db.friendships.length,
      chatMessages: this.db.chatMessages.length,
      ledgerEntries: this.db.walletLedger.length,
      avatarUploads: this.db.avatarUploads.length,
      loginAudits: this.db.loginAuditLogs.length,
      openReports: this.db.reports.filter((r) => r.status === 'open').length,
      blockedPairs: this.db.blockedUsers.length,
      directMessages: this.db.directMessages.length,
      giftCodes: this.db.giftCodes.length,
      clans: this.db.clans.length,
      inventoryItems: this.db.userInventory.length,
      deviceReports: this.db.deviceReports.length,
      openDeviceReports: this.db.deviceReports.filter((r) => r.status === 'open').length,
      announcements: this.db.announcements.length,
      activeBans: this.db.bans.filter((b) => b.active).length,
      warnings: this.db.warnings.length,
      matchAwards: this.db.matchAwards.length,
      totalSapphire: this.db.users.reduce((sum, u) => sum + (u.sapphire || 0), 0),
    };
  }

  // ---- Báo cáo đồ họa thiết bị (device_reports) ----
  addDeviceReport(entry) {
    const code = String(entry.code || Math.random().toString(36).slice(2, 7)).toUpperCase().slice(0, 12);
    const rec = {
      code,
      userId: entry.userId || null,
      browser: String(entry.browser || '').slice(0, 160),
      screen: String(entry.screen || '').slice(0, 160),
      motion: String(entry.motion || '').slice(0, 80),
      level: String(entry.level || 'auto').slice(0, 40),
      tier: String(entry.tier || '').slice(0, 40),
      calm: Boolean(entry.calm),
      eco: Boolean(entry.eco),
      gpu: String(entry.gpu || '').slice(0, 160),
      fps: Number(entry.fps) || 0,
      images: Number(entry.images) || 0,
      css: Number(entry.css) || 0,
      badImages: Array.isArray(entry.badImages) ? entry.badImages.slice(0, 12).map((v) => String(v).slice(0, 160)) : [],
      badCss: Array.isArray(entry.badCss) ? entry.badCss.slice(0, 12).map((v) => String(v).slice(0, 160)) : [],
      build: String(entry.build || '').slice(0, 40),
      status: 'open',
      note: '',
      createdAt: new Date().toISOString(),
      resolvedAt: null,
    };
    this.db.deviceReports.push(rec);
    if (this.db.deviceReports.length > 500) this.db.deviceReports = this.db.deviceReports.slice(-500);
    this._save();
    return rec;
  }

  listDeviceReports({ status = null, limit = 50 } = {}) {
    const safeLimit = Math.max(1, Math.min(200, Number(limit) || 50));
    return this.db.deviceReports
      .filter((r) => !status || r.status === status)
      .slice(-safeLimit)
      .reverse();
  }

  resolveDeviceReport(code, status = 'resolved', note = '') {
    const key = String(code || '').trim().toUpperCase();
    const rec = this.db.deviceReports.find((r) => r.code === key);
    if (!rec) return { error: 'Không tìm thấy báo cáo đồ họa này.' };
    if (!['open', 'resolved', 'ignored'].includes(status)) return { error: 'Trạng thái không hợp lệ.' };
    rec.status = status;
    rec.note = String(note || '').slice(0, 300);
    rec.resolvedAt = status === 'open' ? null : new Date().toISOString();
    this._save();
    return { report: rec };
  }

  // ---- Tin tức / thông báo chung toàn sảnh (announcements) ----
  ensureAnnouncementsSeeded(seedItems = []) {
    if (this.db.announcements.length || !Array.isArray(seedItems) || !seedItems.length) return;
    const now = new Date().toISOString();
    for (const item of seedItems) {
      if (!item?.id || !item?.title) continue;
      this.db.announcements.push({
        id: String(item.id).slice(0, 64),
        title: String(item.title).slice(0, 120),
        preview: String(item.preview || item.body || '').slice(0, 1000),
        date: String(item.date || now).slice(0, 40),
        status: item.active === false ? 'draft' : 'active',
        createdBy: null,
        updatedAt: now,
      });
    }
    if (this.db.announcements.length) this._save();
  }

  listAnnouncements({ onlyActive = false, seedItems = [] } = {}) {
    if (seedItems.length) this.ensureAnnouncementsSeeded(seedItems);
    return [...this.db.announcements]
      .filter((a) => !onlyActive || a.status === 'active')
      .sort((a, b) => Date.parse(b.date || 0) - Date.parse(a.date || 0));
  }

  upsertAnnouncement(entry, actorId = null) {
    const title = String(entry?.title || '').trim().slice(0, 120);
    const preview = String(entry?.preview || entry?.body || '').trim().slice(0, 1000);
    if (!title) return { error: 'Vui lòng nhập tiêu đề thông báo.' };
    const id = String(entry?.id || `ann_${crypto.randomBytes(4).toString('hex')}`).trim().replace(/[^a-z0-9_-]/gi, '').slice(0, 64);
    const now = new Date().toISOString();
    const status = entry?.status === 'draft' ? 'draft' : 'active';
    const date = entry?.date && !Number.isNaN(Date.parse(entry.date)) ? new Date(entry.date).toISOString() : now;
    let rec = this.db.announcements.find((a) => a.id === id);
    if (rec) {
      Object.assign(rec, { title, preview, status, date, updatedAt: now });
    } else {
      rec = { id, title, preview, status, date, createdBy: actorId, updatedAt: now };
      this.db.announcements.push(rec);
    }
    this._save();
    return { announcement: rec };
  }

  deleteAnnouncement(id) {
    const key = String(id || '').trim();
    const before = this.db.announcements.length;
    this.db.announcements = this.db.announcements.filter((a) => a.id !== key);
    if (this.db.announcements.length === before) return { error: 'Không tìm thấy thông báo này.' };
    this._save();
    return { ok: true, id: key };
  }

  // ---- Chuẩn hóa danh hiệu & MVP theo trận (match_awards) ----
  _recordMatchAwardsRows(match) {
    if (!match?.id || !Array.isArray(match.players)) return;
    const endedAt = match.endedAt || new Date().toISOString();
    const gameId = match.gameId || 'loan_bien';
    const seen = new Set();
    const pushRow = (userId, awardId, label, score = 0) => {
      if (!userId || !awardId) return;
      const k = `${match.id}|${userId}|${awardId}`;
      if (seen.has(k)) return;
      seen.add(k);
      this.db.matchAwards.push({
        matchId: match.id,
        userId,
        awardId: String(awardId),
        label: String(label || awardId),
        gameId,
        score: Number(score) || 0,
        endedAt,
      });
    };

    // MVP và danh hiệu đã nằm sẵn ở từng người trong trận (computeMatchAwards)
    for (const p of match.players) {
      if (!p.userId || p.isBot) continue;
      if (p.isMvp) pushRow(p.userId, 'mvp', 'MVP', p.score || 0);
      for (const a of p.awards || []) pushRow(p.userId, a.id, a.label);
    }
  }

  getAwardsLeaderboard({ gameId = 'loan_bien', awardId = 'mvp', limit = 20 } = {}) {
    const safeLimit = Math.max(1, Math.min(100, Number(limit) || 20));
    const counts = new Map();
    for (const row of this.db.matchAwards) {
      if (gameId && row.gameId !== gameId) continue;
      if (awardId && awardId !== 'all' && row.awardId !== awardId) continue;
      const cur = counts.get(row.userId) || { userId: row.userId, count: 0, totalScore: 0, lastEndedAt: row.endedAt };
      cur.count += 1;
      cur.totalScore += Number(row.score) || 0;
      if (row.endedAt > cur.lastEndedAt) cur.lastEndedAt = row.endedAt;
      counts.set(row.userId, cur);
    }
    return [...counts.values()]
      .sort((a, b) => b.count - a.count || b.totalScore - a.totalScore)
      .slice(0, safeLimit)
      .map((entry, idx) => {
        const u = this.db.users.find((x) => x.id === entry.userId);
        const p = this.db.profiles.find((x) => x.userId === entry.userId);
        return {
          rank: idx + 1,
          ...entry,
          username: u?.username || '',
          displayName: p?.displayName || u?.username || 'Thuyền trưởng',
          avatarId: p?.avatarId || 'av_navy_01',
        };
      });
  }

  // ---- Admin Moderation: Ban tài khoản / IP & Cảnh cáo (bans, warnings) ----
  createBan({ type = 'account', target, reason = '', durationHours = 0, createdBy = null }) {
    const cleanType = type === 'ip' ? 'ip' : 'account';
    const cleanTarget = String(target || '').trim().slice(0, 120);
    if (!cleanTarget) return { error: 'Thiếu đối tượng cấm (userId hoặc IP).' };
    const now = new Date();
    const hrs = Number(durationHours) || 0;
    const expiresAt = hrs > 0 ? new Date(now.getTime() + hrs * 3600_000).toISOString() : null;
    const rec = {
      id: `ban_${crypto.randomBytes(4).toString('hex')}`,
      type: cleanType,
      target: cleanTarget,
      reason: String(reason || '').trim().slice(0, 300),
      expiresAt,
      active: true,
      createdBy,
      createdAt: now.toISOString(),
      liftedAt: null,
      liftedBy: null,
    };
    this.db.bans.push(rec);
    if (cleanType === 'account') {
      this.db.sessions = this.db.sessions.filter((s) => s.userId !== cleanTarget);
    }
    this._save();
    return { ban: rec };
  }

  liftBan(id, actorId = null) {
    const rec = this.db.bans.find((b) => b.id === String(id || '').trim());
    if (!rec) return { error: 'Không tìm thấy lệnh cấm này.' };
    rec.active = false;
    rec.liftedAt = new Date().toISOString();
    rec.liftedBy = actorId;
    this._save();
    return { ban: rec };
  }

  listBans({ activeOnly = false, type = null, limit = 100 } = {}) {
    const now = Date.now();
    let dirty = false;
    for (const b of this.db.bans) {
      if (b.active && b.expiresAt && Date.parse(b.expiresAt) <= now) {
        b.active = false;
        dirty = true;
      }
    }
    if (dirty) this._save();
    const safeLimit = Math.max(1, Math.min(200, Number(limit) || 100));
    return this.db.bans
      .filter((b) => (!activeOnly || b.active) && (!type || b.type === type))
      .slice(-safeLimit)
      .reverse();
  }

  checkBan({ userId = null, ip = null } = {}) {
    const now = Date.now();
    for (const b of this.db.bans) {
      if (!b.active) continue;
      if (b.expiresAt && Date.parse(b.expiresAt) <= now) { b.active = false; continue; }
      if (b.type === 'account' && userId && b.target === userId) return b;
      if (b.type === 'ip' && ip && b.target === ip) return b;
    }
    return null;
  }

  addWarning({ userId, reason = '', createdBy = null }) {
    const uid = String(userId || '').trim();
    const cleanReason = String(reason || '').trim().slice(0, 300);
    if (!uid) return { error: 'Thiếu mã người chơi.' };
    if (!cleanReason) return { error: 'Vui lòng nhập nội dung nhắc nhở.' };
    const rec = {
      id: `warn_${crypto.randomBytes(4).toString('hex')}`,
      userId: uid,
      reason: cleanReason,
      createdBy,
      createdAt: new Date().toISOString(),
      readAt: null,
    };
    this.db.warnings.push(rec);
    this.addNotification(uid, { kind: 'warning', title: 'Nhắc nhở từ quản trị viên', body: cleanReason });
    this._save();
    return { warning: rec };
  }

  listWarnings({ userId = null, limit = 100 } = {}) {
    const safeLimit = Math.max(1, Math.min(200, Number(limit) || 100));
    return this.db.warnings
      .filter((w) => !userId || w.userId === userId)
      .slice(-safeLimit)
      .reverse();
  }

  /**
   * Tóm tắt hồ sơ theo ngữ cảnh (Kênh thế giới vs Trong phòng/chat của 1 game cụ thể).
   * - scope = 'world': tổng quan tất cả game đã chơi, tổng giờ chơi, số trận, hạng từng game.
   * - scope = 'game': thống kê chuyên sâu cho gameId (trận, thắng%, MVP, top danh hiệu, theo phe, top nhân vật).
   */
  /** Thích hoặc bỏ thích hồ sơ của một người. */
  likeProfile(userId, targetUserId, on) {
    if (userId === targetUserId) return { error: 'Không tự thích hồ sơ của mình được.' };
    if (!this.db.users.some((u) => u.id === targetUserId) || this.isBlocked(userId, targetUserId)) return { error: 'Không tìm thấy người chơi này.' };
    this.db.profileLikes = this.db.profileLikes.filter((l) => !(l.userId === userId && l.targetUserId === targetUserId));
    if (on) this.db.profileLikes.push({ userId, targetUserId, at: new Date().toISOString() });
    this._save();
    return { ok: true, liked: Boolean(on), likes: this.db.profileLikes.filter((l) => l.targetUserId === targetUserId).length };
  }

  getUserContextSummary(userId, { scope = 'world', gameId = null, viewerId = null } = {}) {
    const uid = String(userId || '').trim();
    const user = this.db.users.find((u) => u.id === uid);
    if (!user) return null;
    const profile = this.db.profiles.find((p) => p.userId === uid) || {};
    if (viewerId && this.db.blockedUsers.some((b) => b.userId === uid && b.targetUserId === viewerId)) {
      // Người này đã chặn mình: chỉ còn tên và ảnh, không có số liệu
      return { scope: 'world', gameId: null, user: { id: uid, username: user.username || '', displayName: profile.displayName || user.username || 'Người chơi', avatarId: profile.avatarId || 'av_navy_01' }, total: null, games: [], gameStats: null };
    }
    const playedGames = playOf(user);
    const totalSeconds = playedGames.reduce((sum, g) => sum + (g.seconds || 0), 0);
    const userMatches = this.db.matches.filter((m) => Array.isArray(m.players) && m.players.some((p) => p.userId === uid && !p.isBot));

    const gameMap = new Map();
    for (const g of playedGames) {
      gameMap.set(g.gameId, {
        gameId: g.gameId,
        seconds: g.seconds || 0,
        level: g.level || 0,
        into: g.into || 0,
        need: g.need || 3600,
        matches: 0,
        wins: 0,
        winRate: 0,
        elo: user.ranks?.[g.gameId]?.elo ?? null,
      });
    }
    for (const m of userMatches) {
      const mp = m.players.find((p) => p.userId === uid && !p.isBot);
      if (!mp) continue;
      const gid = m.gameId || 'loan_bien';
      const cur = gameMap.get(gid) || { gameId: gid, seconds: 0, level: 0, into: 0, need: 3600, matches: 0, wins: 0, winRate: 0, elo: user.ranks?.[gid]?.elo ?? null };
      cur.matches += 1;
      if (mp.won) cur.wins += 1;
      gameMap.set(gid, cur);
    }
    const games = [...gameMap.values()]
      .map((g) => ({ ...g, winRate: g.matches ? Math.round((g.wins / g.matches) * 100) : 0 }))
      .sort((a, b) => b.matches - a.matches || b.seconds - a.seconds);

    const totalMatches = user.gamesPlayed || userMatches.length;
    const totalWins = user.wins || userMatches.filter((m) => m.players.some((p) => p.userId === uid && p.won)).length;
    const out = {
      scope: scope === 'game' && gameId ? 'game' : 'world',
      gameId: scope === 'game' && gameId ? gameId : null,
      user: {
        id: user.id,
        username: user.username || '',
        displayName: profile.displayName || user.username || 'Người chơi',
        bio: profile.bio || '',
        avatarId: profile.avatarId || 'av_navy_01',
        customAvatarUrl: profile.customAvatarUrl || null,
        frameId: profile.frameId || 'frame_default',
        nameplateId: profile.nameplateId || 'np_default',
        level: user.level || 1,
        createdAt: user.createdAt || null,
        friendCount: this.db.friendships.filter((f) => f.status === 'accepted' && (f.fromUserId === uid || f.toUserId === uid)).length,
        likes: this.db.profileLikes.filter((l) => l.targetUserId === uid).length,
        liked: Boolean(viewerId && this.db.profileLikes.some((l) => l.userId === viewerId && l.targetUserId === uid)),
      },
      total: {
        gamesPlayed: totalMatches,
        wins: totalWins,
        winRate: totalMatches ? Math.round((totalWins / totalMatches) * 100) : 0,
        totalSeconds,
        streak: user.streak || 0,
        gamesCount: games.length,
      },
      games,
      gameStats: null,
      updatedAt: new Date().toISOString(),
    };

    if (out.scope === 'game') {
      const gid = out.gameId;
      const gm = userMatches.filter((m) => (m.gameId || 'loan_bien') === gid);
      let wins = 0;
      const rolesMap = new Map();
      const charsMap = new Map();
      for (const m of gm) {
        const mp = m.players.find((p) => p.userId === uid && !p.isBot);
        if (!mp) continue;
        if (mp.won) wins += 1;
        const roleKey = mp.role || 'unknown';
        const rCur = rolesMap.get(roleKey) || { role: roleKey, label: mp.roleLabel || roleKey, matches: 0, wins: 0 };
        rCur.matches += 1;
        if (mp.won) rCur.wins += 1;
        rolesMap.set(roleKey, rCur);

        const charKey = mp.characterId || mp.character || mp.captainId || '';
        if (charKey) {
          const cCur = charsMap.get(charKey) || { characterId: charKey, name: mp.characterName || mp.captainName || charKey, matches: 0, wins: 0 };
          cCur.matches += 1;
          if (mp.won) cCur.wins += 1;
          charsMap.set(charKey, cCur);
        }
      }

      // Đếm từ chính các trận đã lưu, nên trận đánh trước khi có bảng danh hiệu vẫn được tính
      let mvpCount = 0;
      const awardMap = new Map();
      for (const m of gm) {
        const mp = m.players.find((p) => p.userId === uid && !p.isBot);
        if (mp?.isMvp) mvpCount += 1;
        for (const a of mp?.awards || []) {
          const cur = awardMap.get(a.id) || { awardId: a.id, label: a.label || a.id, count: 0 };
          cur.count += 1;
          awardMap.set(a.id, cur);
        }
      }
      const gMeta = games.find((g) => g.gameId === gid);
      out.gameStats = {
        gameId: gid,
        matches: gm.length,
        wins,
        winRate: gm.length ? Math.round((wins / gm.length) * 100) : 0,
        seconds: gMeta?.seconds || 0,
        level: gMeta?.level || 0,
        elo: gMeta?.elo ?? null,
        mvpCount,
        topAwards: [...awardMap.values()].sort((a, b) => b.count - a.count).slice(0, 4),
        roles: [...rolesMap.values()].map((r) => ({ ...r, winRate: r.matches ? Math.round((r.wins / r.matches) * 100) : 0 })).sort((a, b) => b.matches - a.matches),
        characters: [...charsMap.values()].map((c) => ({ ...c, winRate: c.matches ? Math.round((c.wins / c.matches) * 100) : 0 })).sort((a, b) => b.matches - a.matches || b.wins - a.wins).slice(0, 5),
      };
    }

    return out;
  }

  cleanupExpired() {
    const now = Date.now();
    const before = this.db.sessions.length;
    this.db.sessions = this.db.sessions.filter((s) => new Date(s.expiresAt).getTime() > now);
    const removedSessions = before - this.db.sessions.length;
    if (removedSessions > 0) this._save();
    return { removedSessions, checkedAt: new Date().toISOString() };
  }
}

export const hubStore = new HubStore();
if (splitRanks(hubStore.db.users)) hubStore._save();
