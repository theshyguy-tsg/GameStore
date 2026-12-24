import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { dayOf, isRankedMatch, levelOf, mergePlay, playOf, rewardMatch, streakOf, totalPlay, START_ELO, bestRank, splitRanks } from '../progression.js';
import { canUseAvatar, checkBio, checkHandle, checkName, handleWaitUntil, isAdminUser, safeName } from '../profile/identity.js';
import { DATA_ROOT, store } from './store.js';

const BACKUP_DIR = path.join(DATA_ROOT, 'backups');

const DEFAULT_AVATARS = [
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
  noiseSuppression: 'strong',
  voiceVolume: 100,
  allowSpectators: true,
  spectatorsHearVoice: true,
  invitePref: 'everyone',
  snowEnabled: true,
  sidebarExpanded: false,
  readMailIds: [],
};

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

  findOrCreateGuest(displayName) {
    const num = Math.floor(1000 + Math.random() * 8999);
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
      avatarId: 'av_navy_01',
      hatId: null,
      frameId: 'fr_teal_wave',
      updatedAt: now,
    });
    this.db.settings.push({ userId: id, ...DEFAULT_SETTINGS });
    this._save();
    return this.createSession(user.id);
  }

  /** Tìm theo mã Google trước (người ta đổi được Gmail), rồi mới theo Gmail. */
  _findGoogleUser({ email, sub }) {
    return (sub && this.db.users.find((u) => u.googleSub === sub)) || this.db.users.find((u) => u.email === email && u.authProvider === 'google' && !(sub && u.googleSub)) || null;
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

  _freeUsername(email) {
    const base = email.split('@')[0].replace(/[^a-z0-9_]/gi, '').slice(0, 18) || 'captain';
    let name = base;
    while (this.db.users.some((u) => u.username === name)) name = `${base}_${crypto.randomInt(100, 10000)}`;
    return name;
  }

  findOrCreateGoogleUser({ email, name, sub = null, verified = false }) {
    const normalized = String(email).trim().toLowerCase();
    const now = new Date().toISOString();
    let user = this._findGoogleUser({ email: normalized, sub });

    if (!user) {
      const id = crypto.randomUUID();
      user = {
        id,
        username: this._freeUsername(normalized),
        email: normalized,
        authProvider: 'google',
        role: 'player',
        coins: 1200,
        gems: 50,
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
        displayName: safeName(name, user.username.slice(0, 20)),
        bio: '',
        avatarId: 'av_admiral_01',
        hatId: 'hat_admiral',
        frameId: 'fr_brass_helm',
        updatedAt: now,
      });
      this.db.settings.push({ userId: id, ...DEFAULT_SETTINGS });
    }
    this._confirmGoogle(user, { email: normalized, sub, verified });
    user.lastLoginAt = now;
    this._save();
    return this.createSession(user.id);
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

  addLedgerEntry(userId, delta, balanceAfter, reason, refId = null) {
    const entry = {
      id: crypto.randomUUID(),
      userId,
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

  hasLedgerRef(userId, refId) {
    return this.db.walletLedger.some((e) => e.userId === userId && e.refId === refId);
  }

  addNotification(userId, { kind = 'system', title, body = '' }) {
    const n = {
      id: crypto.randomUUID(),
      userId,
      kind,
      title,
      body,
      read: false,
      createdAt: new Date().toISOString(),
    };
    this.db.notifications.push(n);
    if (this.db.notifications.length > 1000) {
      this.db.notifications = this.db.notifications.slice(-1000);
    }
    this._save();
    return n;
  }

  /** Thông báo riêng của một người, mới nhất trước. */
  getNotifications(userId, limit = 30) {
    return this.db.notifications.filter((n) => n.userId === userId).slice(-limit).reverse();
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
      if (this.db.users.some((u) => u.id !== userId && String(u.username || '').toLowerCase() === value)) return bad(`@${value} đã có người dùng.`);
      // Tên người khác vừa bỏ được giữ 14 ngày để không ai mạo danh
      const held = this.db.usernameHistory.some((h) => h.userId !== userId && String(h.oldUsername || '').toLowerCase() === value && Date.now() - new Date(h.changedAt).getTime() < 14 * 24 * 3600 * 1000);
      if (held) return bad(`@${value} đang được giữ 14 ngày để tránh mạo danh.`);
      handle = value;
    }
    if (patch.customAvatarUrl === null || (typeof patch.customAvatarUrl === 'string' && member)) next.customAvatarUrl = patch.customAvatarUrl;
    if (typeof patch.avatarId === 'string' && patch.avatarId !== profile.avatarId) {
      const own = next.customAvatarUrl === undefined ? profile.customAvatarUrl : next.customAvatarUrl;
      if (!canUseAvatar(patch.avatarId, own)) return { error: 'Ảnh đại diện này không dùng được.', field: 'avatarId' };
      next.avatarId = patch.avatarId;
    }
    for (const [key, error] of [['hatId', 'Bạn chưa sở hữu mũ này.'], ['frameId', 'Bạn chưa sở hữu khung này.']]) {
      if (patch[key] !== null && typeof patch[key] !== 'string') continue;
      if (patch[key] && !this.ownsItem(userId, patch[key])) return { error, field: key };
      next[key] = patch[key];
    }
    if (patch.nameplateId === null || typeof patch.nameplateId === 'string') {
      if (patch.nameplateId && !FREE_NAMEPLATES.has(patch.nameplateId) && !this.ownsItem(userId, patch.nameplateId)) return { error: 'Bạn chưa sở hữu biển tên này.', field: 'nameplateId' };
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
    for (const k of ['sfxEnabled', 'uiSoundEnabled', 'bgmEnabled', 'hapticsEnabled', 'allowSpectators', 'spectatorsHearVoice', 'snowEnabled', 'sidebarExpanded']) {
      if (typeof patch[k] === 'boolean') settings[k] = patch[k];
    }
    if ([60, 90, 120].includes(patch.targetFps)) settings.targetFps = patch.targetFps;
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
    if (typeof patch.micDeviceId === 'string') settings.micDeviceId = patch.micDeviceId;
    this._save();
    return settings;
  }

  // ---- Chat (real persisted messages only) ----
  getChatMessages(scope, roomCode = null, limit = 50, viewerUserId = null) {
    const safeLimit = Math.max(1, Math.min(100, Number(limit) || 50));
    const blockedSet = viewerUserId
      ? new Set(this.db.blockedUsers.filter((b) => b.userId === viewerUserId).map((b) => b.targetUserId))
      : null;
    return this.db.chatMessages
      .filter((m) => m.scope === scope && (scope === 'world' || m.roomCode === roomCode) && (!blockedSet || !blockedSet.has(m.userId)))
      .slice(-safeLimit)
      .map((m) => ({ ...m, avatarId: this.db.profiles.find((p) => p.userId === m.userId)?.avatarId || null }));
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
    if (this.db.chatMessages.length > 500) this.db.chatMessages.shift();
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
    this._save();
    return { ok: true };
  }

  // ---- Matches & Leaderboard (100% computed from real DB records) ----
  recordMatch(info) {
    return this.store.batch(() => this._recordMatch(info));
  }

  _recordMatch({ roomCode, gameId, expansions, winnerTeam, winnerLabel, rounds, players, events = [], startedAt = null }) {
    const mappedPlayers = players.map((p) => {
      const won =
        (winnerTeam === 'law' && (p.role === 'marshal' || p.role === 'deputy')) ||
        (winnerTeam === 'bandit' && p.role === 'bandit') ||
        (winnerTeam === 'drifter' && p.role === 'drifter');
      return {
        userId: p.userId || null,
        name: p.name,
        isBot: Boolean(p.isBot),
        role: p.role,
        character: p.character?.name || '',
        characterName: p.character?.name || '',
        alive: Boolean(p.alive),
        hp: Number(p.hp || 0),
        won,
      };
    });
    const mvpCandidate = mappedPlayers
      .slice()
      .sort((a, b) => (b.won - a.won) || (b.alive - a.alive) || (b.hp - a.hp))[0] || null;
    const match = {
      id: crypto.randomUUID(),
      roomCode,
      gameId: gameId || 'loan_bien',
      expansions,
      winnerTeam,
      winnerLabel,
      rounds,
      mvp: mvpCandidate ? { name: mvpCandidate.name, role: mvpCandidate.role, characterName: mvpCandidate.characterName } : null,
      events: Array.isArray(events) ? events.slice(-120) : [],
      players: mappedPlayers,
      startedAt,
      endedAt: new Date().toISOString(),
      ranked: isRankedMatch(this, mappedPlayers),
    };
    match.seconds = startedAt ? Math.max(0, Math.round((Date.parse(match.endedAt) - Date.parse(startedAt)) / 1000)) : null;
    this.db.matches.push(match);

    for (const mp of match.players) {
      if (!mp.userId || mp.isBot) continue;
      const u = this.db.users.find((x) => x.id === mp.userId);
      if (!u) continue;
      mp.reward = rewardMatch(this, u, mp.won, match);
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
      for (const id of ready) this.addNotification(s.userId, { kind: 'launch', title: `${open.get(id)} đã ra mắt`, body: 'Trò bạn hẹn đã chơi được. Mở Sảnh để vào bàn đầu tiên.' });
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
    this.addNotification(userId, { kind: 'gift', title: `Nhận quà từ mã ${clean}`, body: `+${g.rewardCoins} vàng` });
    this._save();
    return { ok: true, coins: u.coins, rewardCoins: g.rewardCoins, code: clean };
  }

  sendDirectMessage(fromUserId, toUserId, rawText) {
    const text = String(rawText || '').trim().slice(0, 300);
    if (!text) return { error: 'Nội dung tin nhắn không được để trống.' };
    if (!toUserId || fromUserId === toUserId) return { error: 'Người nhận không hợp lệ.' };
    const blocked = this.db.blockedUsers.some(
      (b) => (b.userId === fromUserId && b.targetUserId === toUserId) || (b.userId === toUserId && b.targetUserId === fromUserId)
    );
    if (blocked) return { error: 'Không thể gửi tin nhắn do có thiết lập chặn.' };
    const recipient = this.db.users.find((u) => u.id === toUserId);
    if (!recipient) return { error: 'Không tìm thấy người nhận.' };
    const senderProf = this.db.profiles.find((p) => p.userId === fromUserId);
    const msg = {
      id: crypto.randomUUID(),
      fromUserId,
      toUserId,
      text,
      read: false,
      createdAt: new Date().toISOString(),
    };
    this.db.directMessages.push(msg);
    if (this.db.directMessages.length > 3000) {
      this.db.directMessages = this.db.directMessages.slice(-3000);
    }
    this.addNotification(toUserId, {
      kind: 'dm',
      title: `Tin nhắn từ ${senderProf?.displayName || 'Người chơi'}`,
      body: text.slice(0, 80),
    });
    this._save();
    return { ok: true, message: msg };
  }

  getDirectMessages(userId, peerUserId, limit = 50) {
    const safeLimit = Math.max(1, Math.min(100, Number(limit) || 50));
    let dirty = false;
    const thread = this.db.directMessages.filter(
      (m) => (m.fromUserId === userId && m.toUserId === peerUserId) || (m.fromUserId === peerUserId && m.toUserId === userId)
    );
    for (const m of thread) {
      if (m.toUserId === userId && !m.read) { m.read = true; dirty = true; }
    }
    if (dirty) this._save();
    return thread.slice(-safeLimit);
  }

  getDmConversations(userId) {
    const map = new Map();
    for (const m of this.db.directMessages) {
      if (m.fromUserId !== userId && m.toUserId !== userId) continue;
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
    this.addNotification(userId, { kind: 'shop', title: `Đã mua ${item.name}`, body: `-${item.priceCoins} vàng` });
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
  upgradeGuestToGoogle(guestUserId, { email, name, sub = null, verified = false }) {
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
        return this.createSession(owner.id);
      }
      guest.email = normalized;
      guest.authProvider = 'google';
      guest.ranks = {}; // hạng chỉ tính từ khi có tài khoản thật
      guest.lastLoginAt = now;
      guest.username = this._freeUsername(normalized);
      if (verified) Object.assign(guest, { googleSub: sub, verifiedAt: now });
      const prof = this.db.profiles.find((p) => p.userId === guestUserId);
      if (prof && name && /^(Thuyền viên|Người chơi) /.test(prof.displayName || '')) {
        prof.displayName = safeName(name, prof.displayName);
        prof.updatedAt = now;
      }
      dayOf(this, guest);
      this.addNotification(guestUserId, { kind: 'security', title: 'Đã liên kết Gmail', body: 'Từ giờ các trận với người thật được tính hạng, và bạn vào lại được trên mọi máy.' });
      // Phiên mới thay phiên khách cũ
      this.db.sessions = this.db.sessions.filter((s) => s.userId !== guestUserId);
      return this.createSession(guestUserId);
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
    for (const name of ['userInventory', 'notifications', 'roomPresets', 'avatarUploads', 'loginAuditLogs', 'chatMessages']) {
      for (const x of db[name]) if (x.userId === from) x.userId = to;
    }
    for (const m of db.matches) for (const p of m.players) if (p.userId === from) p.userId = to;
    for (const x of db.directMessages) { if (x.fromUserId === from) x.fromUserId = to; if (x.toUserId === from) x.toUserId = to; }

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
    };
  }

  cleanupExpired() {
    const now = Date.now();
    const before = this.db.sessions.length;
    this.db.sessions = this.db.sessions.filter((s) => new Date(s.expiresAt).getTime() > now);
    const removedSessions = before - this.db.sessions.length;
    if (removedSessions > 0) this._save();
    return { removedSessions, checkedAt: new Date().toISOString() };
  }

  createBackupSnapshot(reason = 'manual') {
    fs.mkdirSync(BACKUP_DIR, { recursive: true });
    const stamp = new Date().toISOString().replace(/[:.]/g, '-');
    const filename = `tuban_${stamp}_${reason}.sqlite`;
    this.store.backupTo(path.join(BACKUP_DIR, filename));
    const files = this._backupFiles();
    while (files.length > 14) {
      const old = files.shift();
      try { fs.unlinkSync(path.join(BACKUP_DIR, old)); } catch {}
    }
    return { filename, totalBackups: files.length, createdAt: new Date().toISOString() };
  }

  _backupFiles() {
    return fs.readdirSync(BACKUP_DIR).filter((f) => f.startsWith('tuban_') && f.endsWith('.sqlite')).sort();
  }

  getBackupInfo() {
    try {
      const files = this._backupFiles();
      return { count: files.length, latest: files[files.length - 1] || null };
    } catch {
      return { count: 0, latest: null };
    }
  }
}

export const hubStore = new HubStore();
if (splitRanks(hubStore.db.users)) hubStore._save();
