import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.resolve(__dirname, '../../data');
const DB_FILE = path.join(DATA_DIR, 'hub_db.json');
const BACKUP_DIR = path.join(DATA_DIR, 'backups');

fs.mkdirSync(DATA_DIR, { recursive: true });
fs.mkdirSync(BACKUP_DIR, { recursive: true });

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

function createEmptyDb() {
  return {
    users: [],
    sessions: [],
    profiles: [],
    settings: [],
    friendships: [],   // { id, fromUserId, toUserId, status: pending|accepted|declined, createdAt }
    chatMessages: [],  // { id, scope: world|room, roomCode, userId, displayName, text, createdAt }
    matches: [],       // { id, roomCode, gameId, expansions, winnerTeam, winnerLabel, rounds, players, endedAt }
    dailyClaims: [],   // { userId, dateKey, rewardCoins, claimedAt }
    walletLedger: [],  // { id, userId, delta, balanceAfter, reason, refId, createdAt }
    avatarUploads: [], // { id, userId, url, storageMode, bytes, ext, createdAt }
    loginAuditLogs: [],// { id, userId, provider, ip, userAgent, createdAt }
    notifications: [], // { id, userId, kind, title, body, read, createdAt }
    usernameHistory: [], // { userId, oldUsername, newUsername, changedAt }
    blockedUsers: [],    // { id, userId, targetUserId, createdAt }
    reports: [],         // { id, reporterId, targetUserId, reason, detail, status, createdAt, resolvedAt }
    questClaims: [],     // { userId, dateKey, questId, rewardCoins, claimedAt }
    userAchievements: [],// { userId, achievementId, unlockedAt }
    giftCodes: [],       // { code, rewardCoins, maxUses, usedBy: [], expiresAt, createdBy, createdAt }
    directMessages: [],  // { id, fromUserId, toUserId, text, read, createdAt }
    userInventory: [],   // { userId, itemId, purchasedAt }
    clans: [],           // { id, name, tag, leaderId, memberIds: [], createdAt }
    roomPresets: [],     // { id, userId, name, gameId, expansions, turnTimer, allowSpectators, createdAt }
    avatarItems: DEFAULT_AVATARS,
  };
}

function todayKey() {
  // Vietnam timezone UTC+7 so daily reset happens at 00:00 VN
  const vn = new Date(Date.now() + 7 * 3600 * 1000);
  return vn.toISOString().slice(0, 10);
}

const DAILY_QUESTS = [
  { id: 'q_play_1', title: 'Chơi 1 trận Loạn Biển', target: 1, rewardCoins: 80, kind: 'play' },
  { id: 'q_play_3', title: 'Hoàn thành 3 trận trong ngày', target: 3, rewardCoins: 180, kind: 'play' },
  { id: 'q_win_1', title: 'Thắng 1 trận bất kỳ', target: 1, rewardCoins: 150, kind: 'win' },
  { id: 'q_daily', title: 'Điểm danh hôm nay', target: 1, rewardCoins: 60, kind: 'daily' },
];

const ACHIEVEMENTS = [
  { id: 'ach_first_match', title: 'Ra Khơi', desc: 'Hoàn thành trận đấu đầu tiên', rewardCoins: 100 },
  { id: 'ach_first_win', title: 'Chiến Công Đầu', desc: 'Giành chiến thắng đầu tiên', rewardCoins: 150 },
  { id: 'ach_win_5', title: 'Thuyền Trưởng Lão Luyện', desc: 'Đạt mốc 5 trận thắng', rewardCoins: 300 },
  { id: 'ach_streak_3', title: 'Bền Bỉ', desc: 'Chuỗi điểm danh 3 ngày', rewardCoins: 180 },
  { id: 'ach_rich_1500', title: 'Kho Báu Hải Tặc', desc: 'Tích luỹ từ 1.500 vàng trở lên', rewardCoins: 120 },
  { id: 'ach_gmail_verified', title: 'Thuyền Trưởng Chính Thức', desc: 'Liên kết tài khoản Gmail', rewardCoins: 200 },
];

class HubStore {
  constructor() {
    this.db = this._load();
  }

  _load() {
    try {
      if (fs.existsSync(DB_FILE)) {
        const parsed = JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
        return { ...createEmptyDb(), ...parsed, avatarItems: DEFAULT_AVATARS };
      }
    } catch {
      // reset if corrupt
    }
    return createEmptyDb();
  }

  _save() {
    const tmpFile = `${DB_FILE}.${process.pid}.tmp`;
    const payload = JSON.stringify(this.db, null, 2);
    fs.writeFileSync(tmpFile, payload, 'utf8');
    fs.renameSync(tmpFile, DB_FILE);
  }

  getAvatarItems() {
    return this.db.avatarItems;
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
      coins: 500,
      gems: 20,
      level: 1,
      xp: 0,
      wins: 0,
      gamesPlayed: 0,
      streak: 1,
      createdAt: now,
      lastLoginAt: now,
    };
    this.db.users.push(user);
    this.db.profiles.push({
      userId: id,
      displayName: displayName?.trim() || `Thuyền viên ${num}`,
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

  findOrCreateGoogleUser({ email, name, sub }) {
    const normalized = String(email).trim().toLowerCase();
    const now = new Date().toISOString();
    let user = this.db.users.find((u) => u.email === normalized && u.authProvider === 'google');

    if (!user) {
      const id = crypto.randomUUID();
      const base = normalized.split('@')[0].replace(/[^a-z0-9_]/gi, '').slice(0, 18) || 'captain';
      let username = base;
      if (this.db.users.some((u) => u.username === username)) {
        username = `${base}_${Math.floor(100 + Math.random() * 899)}`;
      }
      user = {
        id,
        username,
        email: normalized,
        providerSub: sub || `google_${id}`,
        authProvider: 'google',
        role: 'player',
        coins: 1200,
        gems: 50,
        level: 1,
        xp: 0,
        wins: 0,
        gamesPlayed: 0,
        streak: 1,
        createdAt: now,
        lastLoginAt: now,
      };
      this.db.users.push(user);
      this.db.profiles.push({
        userId: id,
        displayName: name?.trim() || username,
        bio: '',
        avatarId: 'av_admiral_01',
        hatId: 'hat_admiral',
        frameId: 'fr_brass_helm',
        updatedAt: now,
      });
      this.db.settings.push({ userId: id, ...DEFAULT_SETTINGS });
    } else {
      user.lastLoginAt = now;
    }

    this._save();
    return this.createSession(user.id);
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
      expiresAt: new Date(Date.now() + 7 * 24 * 3600 * 1000).toISOString(),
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
    session.expiresAt = new Date(Date.now() + 7 * 24 * 3600 * 1000).toISOString();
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
      user: { ...user, wins, gamesPlayed },
      profile,
      settings,
    };
  }

  updateProfile(userId, patch) {
    const profile = this.db.profiles.find((p) => p.userId === userId);
    const user = this.db.users.find((u) => u.id === userId);
    if (!profile || !user) return null;
    if (typeof patch.username === 'string') {
      const clean = patch.username.trim().replace(/^@+/, '').toLowerCase();
      if (!/^[a-z0-9_]{3,24}$/.test(clean)) {
        return { error: 'ID (@handle) chỉ gồm chữ thường, số, dấu _ và dài 3–24 ký tự.' };
      }
      const taken = this.db.users.some((u) => u.id !== userId && String(u.username || '').toLowerCase() === clean);
      if (taken) {
        return { error: `ID @${clean} đã có người dùng. Hãy chọn tên khác.` };
      }
      // Prevent hijacking another user's recently released handle (14 days)
      const reservedByOther = this.db.usernameHistory.some(
        (h) => h.userId !== userId &&
          String(h.oldUsername || '').toLowerCase() === clean &&
          (Date.now() - new Date(h.changedAt).getTime()) < 14 * 24 * 3600 * 1000
      );
      if (reservedByOther) {
        return { error: `ID @${clean} đang được giữ tạm 14 ngày để tránh mạo danh.` };
      }
      if (user.username !== clean) {
        this.db.usernameHistory.push({
          userId,
          oldUsername: user.username,
          newUsername: clean,
          changedAt: new Date().toISOString(),
        });
        user.username = clean;
      }
    }
    if (typeof patch.displayName === 'string' && patch.displayName.trim()) {
      profile.displayName = patch.displayName.trim().slice(0, 40);
    }
    if (typeof patch.bio === 'string') profile.bio = patch.bio.trim().slice(0, 200);
    if (typeof patch.avatarId === 'string') profile.avatarId = patch.avatarId;
    if (patch.customAvatarUrl === null || (typeof patch.customAvatarUrl === 'string' && (patch.customAvatarUrl.startsWith('/assets/uploads/avatars/') || /^https:\/\/.+\.(png|jpg|jpeg|gif|webp)(\?.*)?$/i.test(patch.customAvatarUrl)))) {
      profile.customAvatarUrl = patch.customAvatarUrl;
    }
    if (patch.hatId === null || typeof patch.hatId === 'string') {
      if (patch.hatId && !this.ownsItem(userId, patch.hatId)) {
        return { error: 'Bạn chưa sở hữu mũ này. Hãy mua trong Cửa hàng.' };
      }
      profile.hatId = patch.hatId;
    }
    if (patch.frameId === null || typeof patch.frameId === 'string') {
      if (patch.frameId && !this.ownsItem(userId, patch.frameId)) {
        return { error: 'Bạn chưa sở hữu khung này. Hãy mua trong Cửa hàng.' };
      }
      profile.frameId = patch.frameId;
    }
    if (patch.nameplateId === null || typeof patch.nameplateId === 'string') {
      const FREE_NAMEPLATES = new Set(['np_default', 'np_captain_wood', 'np_admiral_gold', 'np_pirate_crimson', 'np_kraken_abyss']);
      if (patch.nameplateId && !FREE_NAMEPLATES.has(patch.nameplateId) && !this.ownsItem(userId, patch.nameplateId)) {
        return { error: 'Bạn chưa sở hữu khung biển tên này.' };
      }
      profile.nameplateId = patch.nameplateId || 'np_default';
    }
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
    if (['everyone', 'friends', 'none'].includes(patch.invitePref)) {
      settings.invitePref = patch.invitePref;
    }
    if (Array.isArray(patch.readMailIds)) {
      settings.readMailIds = patch.readMailIds.filter((id) => typeof id === 'string').slice(0, 100);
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
      .slice(-safeLimit);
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
      return u ? { id: u.id, username: u.username, displayName: p?.displayName || u.username, level: u.level, streak: u.streak || 1, avatarId: p?.avatarId || 'av_navy_01' } : null;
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
    return { friends, incoming, outgoing };
  }

  searchUsers(query, excludeUserId) {
    const q = String(query || '').trim().toLowerCase().replace(/^@/, '');
    const related = this.db.friendships.filter((f) => f.fromUserId === excludeUserId || f.toUserId === excludeUserId);
    const results = [];
    for (const u of this.db.users) {
      if (u.id === excludeUserId) continue;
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
        level: u.level || 1,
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
    if (exists) return { error: 'Đã tồn tại lời mời hoặc đã là bạn bè.' };
    const rec = { id: crypto.randomUUID(), fromUserId, toUserId: target.id, status: 'pending', createdAt: new Date().toISOString() };
    this.db.friendships.push(rec);
    this._save();
    return { ok: true, request: rec };
  }

  respondFriendRequest(userId, requestId, accept) {
    const rec = this.db.friendships.find((f) => f.id === requestId && f.toUserId === userId && f.status === 'pending');
    if (!rec) return { error: 'Không tìm thấy lời mời.' };
    rec.status = accept ? 'accepted' : 'declined';
    this._save();
    return { ok: true };
  }

  // ---- Matches & Leaderboard (100% computed from real DB records) ----
  recordMatch({ roomCode, gameId, expansions, winnerTeam, winnerLabel, rounds, players, events = [] }) {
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
      endedAt: new Date().toISOString(),
    };
    this.db.matches.push(match);

    for (const mp of match.players) {
      if (!mp.userId || mp.isBot) continue;
      const u = this.db.users.find((x) => x.id === mp.userId);
      if (!u) continue;
      u.gamesPlayed = (u.gamesPlayed || 0) + 1;
      if (mp.won) {
        u.wins = (u.wins || 0) + 1;
        u.coins += 120;
        u.xp += 100;
        u.elo = Math.max(800, (u.elo || 1000) + 24);
        this.addLedgerEntry(u.id, 120, u.coins, 'Thắng trận Loạn Biển (+24 ELO)', match.id);
      } else {
        u.coins += 40;
        u.xp += 35;
        u.elo = Math.max(800, (u.elo || 1000) - 12);
        this.addLedgerEntry(u.id, 40, u.coins, 'Hoàn thành trận Loạn Biển (-12 ELO)', match.id);
      }
      u.level = 1 + Math.floor(u.xp / 250);
      this.evaluateAchievements(u.id);
    }

    this._save();
    return match;
  }

  getLeaderboard(limit = 20) {
    return this.db.users
      .map((u) => {
        const p = this.db.profiles.find((x) => x.userId === u.id);
        return {
          userId: u.id,
          username: u.username,
          displayName: p?.displayName || u.username,
          avatarId: p?.avatarId || 'av_navy_01',
          level: u.level || 1,
          xp: u.xp || 0,
          elo: u.elo || 1000,
          wins: u.wins || 0,
          gamesPlayed: u.gamesPlayed || 0,
        };
      })
      .sort((a, b) => b.elo - a.elo || b.wins - a.wins || b.xp - a.xp)
      .slice(0, limit);
  }

  getRecentMatches(userId, limit = 10) {
    return this.db.matches
      .filter((m) => !userId || m.players.some((p) => p.userId === userId))
      .slice(-limit)
      .reverse();
  }

  getDailyStatus(userId) {
    const dk = todayKey();
    const claimed = this.db.dailyClaims.some((c) => c.userId === userId && c.dateKey === dk);
    const matchesToday = this.db.matches.filter(
      (m) => m.endedAt.startsWith(dk) && m.players.some((p) => p.userId === userId)
    ).length;
    return {
      dateKey: dk,
      claimed,
      matchesToday,
      rewardCoins: 150,
    };
  }

  getDailyQuests(userId) {
    const dk = todayKey();
    const toVnDate = (iso) => {
      if (!iso) return '';
      return new Date(new Date(iso).getTime() + 7 * 3600 * 1000).toISOString().slice(0, 10);
    };
    const todayMatches = this.db.matches.filter(
      (m) => toVnDate(m.endedAt) === dk && Array.isArray(m.players) && m.players.some((p) => p.userId === userId)
    );
    const playedToday = todayMatches.length;
    const winsToday = todayMatches.filter((m) => m.players.some((p) => p.userId === userId && p.won)).length;
    const dailyClaimed = this.db.dailyClaims.some((c) => c.userId === userId && c.dateKey === dk);

    return DAILY_QUESTS.map((q) => {
      const progress = q.kind === 'play' ? playedToday : (q.kind === 'win' ? winsToday : (dailyClaimed ? 1 : 0));
      const claimed = this.db.questClaims.some((c) => c.userId === userId && c.dateKey === dk && c.questId === q.id);
      return {
        ...q,
        progress: Math.min(progress, q.target),
        completed: progress >= q.target,
        claimed,
      };
    });
  }

  claimQuest(userId, questId) {
    const dk = todayKey();
    const quests = this.getDailyQuests(userId);
    const q = quests.find((x) => x.id === questId);
    if (!q) return { error: 'Không tìm thấy nhiệm vụ.' };
    if (!q.completed) return { error: 'Bạn chưa hoàn thành nhiệm vụ này.' };
    if (q.claimed) return { error: 'Bạn đã nhận thưởng nhiệm vụ này hôm nay.' };
    const u = this.db.users.find((x) => x.id === userId);
    if (!u) return { error: 'Không tìm thấy tài khoản.' };
    u.coins = (u.coins || 0) + q.rewardCoins;
    this.db.questClaims.push({ userId, dateKey: dk, questId: q.id, rewardCoins: q.rewardCoins, claimedAt: new Date().toISOString() });
    this.addLedgerEntry(userId, q.rewardCoins, u.coins, `Nhiệm vụ: ${q.title}`, `${dk}:${q.id}`);
    this.evaluateAchievements(userId);
    this._save();
    return { ok: true, coins: u.coins, rewardCoins: q.rewardCoins, quests: this.getDailyQuests(userId) };
  }

  evaluateAchievements(userId) {
    const u = this.db.users.find((x) => x.id === userId);
    if (!u) return [];
    const unlocked = [];
    const check = (id, cond) => {
      if (!cond) return;
      if (this.db.userAchievements.some((a) => a.userId === userId && a.achievementId === id)) return;
      const meta = ACHIEVEMENTS.find((x) => x.id === id);
      if (!meta) return;
      this.db.userAchievements.push({ userId, achievementId: id, unlockedAt: new Date().toISOString() });
      u.coins = (u.coins || 0) + meta.rewardCoins;
      this.addLedgerEntry(userId, meta.rewardCoins, u.coins, `Thành tựu: ${meta.title}`, id);
      this.addNotification(userId, { kind: 'achievement', title: `Mở khóa thành tựu: ${meta.title}`, body: `+${meta.rewardCoins} vàng` });
      unlocked.push(meta);
    };
    check('ach_first_match', (u.gamesPlayed || 0) >= 1);
    check('ach_first_win', (u.wins || 0) >= 1);
    check('ach_win_5', (u.wins || 0) >= 5);
    check('ach_streak_3', (u.streak || 0) >= 3);
    check('ach_rich_1500', (u.coins || 0) >= 1500);
    check('ach_gmail_verified', u.authProvider === 'google');
    return unlocked;
  }

  getAchievements(userId) {
    this.evaluateAchievements(userId);
    return ACHIEVEMENTS.map((a) => {
      const rec = this.db.userAchievements.find((x) => x.userId === userId && x.achievementId === a.id);
      return { ...a, unlocked: Boolean(rec), unlockedAt: rec?.unlockedAt || null };
    });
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
    const item = this.db.avatarItems.find((i) => i.id === itemId);
    if (!item) return false;
    if (item.isDefault || item.priceCoins <= 0) return true;
    return this.db.userInventory.some((x) => x.userId === userId && x.itemId === itemId);
  }

  getShopCatalog(userId) {
    const profile = this.db.profiles.find((p) => p.userId === userId);
    return this.db.avatarItems
      .filter((i) => i.category === 'hat' || i.category === 'frame')
      .map((i) => ({
        ...i,
        owned: this.ownsItem(userId, i.id),
        equipped: profile?.hatId === i.id || profile?.frameId === i.id,
      }));
  }

  purchaseShopItem(userId, itemId) {
    const item = this.db.avatarItems.find((i) => i.id === itemId && (i.category === 'hat' || i.category === 'frame'));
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
          leaderName: leader?.displayName || 'Thuyền trưởng',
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
      return { userId: uid, displayName: p?.displayName || u?.username || 'Thuyền viên', username: u?.username || '', isLeader: uid === c.leaderId, elo: u?.elo || 1000 };
    });
    return { id: c.id, name: c.name, tag: c.tag, leaderId: c.leaderId, members, createdAt: c.createdAt };
  }

  createClan(userId, { name, tag }) {
    const cleanName = String(name || '').trim().slice(0, 32);
    const cleanTag = String(tag || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5);
    if (cleanName.length < 3) return { error: 'Tên băng phải từ 3–32 ký tự.' };
    if (cleanTag.length < 2) return { error: 'Tag băng phải từ 2–5 ký tự chữ/số.' };
    if (this.db.clans.some((c) => c.memberIds.includes(userId))) return { error: 'Bạn đã ở trong một băng hải tặc.' };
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

  claimDaily(userId) {
    const dk = todayKey();
    if (this.db.dailyClaims.some((c) => c.userId === userId && c.dateKey === dk)) {
      return { error: 'Bạn đã nhận thưởng hôm nay rồi.' };
    }
    const u = this.db.users.find((x) => x.id === userId);
    if (!u) return { error: 'Không tìm thấy tài khoản.' };
    u.coins += 150;
    u.streak = (u.streak || 0) + 1;
    this.db.dailyClaims.push({ userId, dateKey: dk, rewardCoins: 150, claimedAt: new Date().toISOString() });
    this.addLedgerEntry(userId, 150, u.coins, `Điểm danh ngày ${dk}`, dk);
    this.evaluateAchievements(userId);
    this._save();
    return { ok: true, coins: u.coins, streak: u.streak };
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
        elo: user.elo || 1000,
        coins: user.coins || 0,
        streak: user.streak || 0,
      },
      byRole: Object.values(byRole).sort((a, b) => b.played - a.played),
      byCaptain: Object.values(byCaptain).sort((a, b) => b.played - a.played).slice(0, 8),
      recentMatches,
      ledger,
      quests: this.getDailyQuests(userId),
      achievements: this.getAchievements(userId),
      sessions,
      notifications,
      unreadCount: notifications.filter((n) => !n.read).length,
    };
  }

  upgradeGuestToGoogle(guestUserId, { email, name, sub }) {
    const guest = this.db.users.find((u) => u.id === guestUserId);
    if (!guest) return { error: 'Không tìm thấy tài khoản Khách.' };
    if (guest.authProvider === 'google') return { error: 'Tài khoản này đã liên kết Gmail rồi.' };
    const normalized = String(email || '').trim().toLowerCase();
    if (!normalized || !normalized.includes('@')) return { error: 'Gmail không hợp lệ.' };
    const existingGoogle = this.db.users.find((u) => u.email === normalized || (sub && u.googleSub === sub));
    const now = new Date().toISOString();

    if (existingGoogle) {
      // Merge guest progress into existing Google account
      existingGoogle.coins = (existingGoogle.coins || 0) + (guest.coins || 0);
      existingGoogle.xp = (existingGoogle.xp || 0) + (guest.xp || 0);
      existingGoogle.wins = (existingGoogle.wins || 0) + (guest.wins || 0);
      existingGoogle.gamesPlayed = (existingGoogle.gamesPlayed || 0) + (guest.gamesPlayed || 0);
      existingGoogle.level = 1 + Math.floor(existingGoogle.xp / 250);
      existingGoogle.lastLoginAt = now;
      for (const f of this.db.friendships) {
        if (f.fromUserId === guestUserId) f.fromUserId = existingGoogle.id;
        if (f.toUserId === guestUserId) f.toUserId = existingGoogle.id;
      }
      this.addLedgerEntry(existingGoogle.id, guest.coins || 0, existingGoogle.coins, 'Gộp tài khoản Khách → Gmail', guestUserId);
      this.addNotification(existingGoogle.id, { kind: 'security', title: 'Đã gộp tài khoản Khách', body: `Đã chuyển ${guest.coins || 0} vàng và ${guest.gamesPlayed || 0} trận vào Gmail.` });
      this.db.sessions = this.db.sessions.filter((s) => s.userId !== guestUserId);
      this.db.users = this.db.users.filter((u) => u.id !== guestUserId);
      this.db.profiles = this.db.profiles.filter((p) => p.userId !== guestUserId);
      this.db.settings = this.db.settings.filter((s) => s.userId !== guestUserId);
      this._save();
      return this.createSession(existingGoogle.id);
    }

    // Upgrade guest in-place so all IDs, matches, friends, and ledger stay intact
    guest.email = normalized;
    guest.authProvider = 'google';
    guest.googleSub = sub || null;
    guest.lastLoginAt = now;
    const baseUser = normalized.split('@')[0].replace(/[^a-z0-9_]/g, '').slice(0, 18) || 'captain';
    let candidate = baseUser;
    if (this.db.users.some((u) => u.id !== guestUserId && u.username === candidate)) {
      candidate = `${baseUser}_${Math.floor(100 + Math.random() * 899)}`;
    }
    guest.username = candidate;
    const prof = this.db.profiles.find((p) => p.userId === guestUserId);
    if (prof && name && String(prof.displayName || '').startsWith('Thuyền viên ')) {
      prof.displayName = String(name).trim().slice(0, 40);
      prof.updatedAt = now;
    }
    this.addNotification(guestUserId, { kind: 'security', title: 'Đã liên kết Gmail thành công', body: `Tài khoản đã mở khóa tải ảnh riêng và đổi @handle.` });
    this._save();
    return { token: null, upgraded: true, account: this.getAccountBundle(guestUserId) };
  }

  blockUser(userId, targetUserId) {
    if (!targetUserId || userId === targetUserId) return { error: 'Không thể tự chặn chính mình.' };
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
    const filename = `hub_db_${stamp}_${reason}.json`;
    const fullPath = path.join(BACKUP_DIR, filename);
    fs.writeFileSync(fullPath, JSON.stringify(this.db, null, 2), 'utf8');
    const files = fs.readdirSync(BACKUP_DIR)
      .filter((f) => f.startsWith('hub_db_') && f.endsWith('.json'))
      .sort();
    while (files.length > 14) {
      const old = files.shift();
      try { fs.unlinkSync(path.join(BACKUP_DIR, old)); } catch {}
    }
    return { filename, totalBackups: files.length, createdAt: new Date().toISOString() };
  }

  getBackupInfo() {
    try {
      const files = fs.readdirSync(BACKUP_DIR)
        .filter((f) => f.startsWith('hub_db_') && f.endsWith('.json'))
        .sort();
      return { count: files.length, latest: files[files.length - 1] || null };
    } catch {
      return { count: 0, latest: null };
    }
  }
}

export const hubStore = new HubStore();
