import { Hall } from './hall.js';
import { botFace } from './profile/avatars.js';
import { createHash } from 'node:crypto';
import { DEFAULT_GAME, gameOf, isHosted } from './games/index.js';
import { MAX_WAIT_MS } from './rules/pace.js';
import { hubStore } from './db/hubStore.js';
import { logger } from './logger.js';
import { muteText } from './moderation.js';
import { VoiceChannels } from './voice.js';
import { Calls } from './social/calls.js';
import { faceUrl, push } from './social/webPush.js';

import { store } from './db/store.js';
import { HALL_SHOP, shopService } from './shop/shopService.js';
import { PlayClock } from './playClock.js';
import { isMember, rankOf } from './progression.js';
import { canUseAvatar, safeName } from './profile/identity.js';

/** Các món trêu nhau. Tên hiện và màn diễn nằm ở web-preview/features/poke-fx.js. */
const POKES = new Set(['tomato', 'egg', 'shell', 'cannon', 'slipper', 'fish', 'rum', 'rose', 'cheer']);

const RECONNECT_MS = 45_000; // chủ phòng vắng quá chừng này thì chuyển quyền cho người khác
const WAIT_MS = Number(process.env.TUBAN_WAIT_MS) || 60_000; // trò hai người: đối thủ vắng quá chừng này thì được chọn nhận thắng hay chờ tiếp
const COVER_MS = Number(process.env.TUBAN_WAIT_MS) || 20_000; // trò đông người: chờ chừng này rồi máy đi hộ, để một người ra ngoài không làm cả bàn đứng
const HOLD_MS = Number(process.env.TUBAN_HOLD_MS) || 4_000; // cả bàn cùng vắng: sau chừng này thì trận tạm dừng
const SEAT_MS = 3 * 60_000; // giữ ghế ở phòng chờ
const LEFT_MS = 5 * 60_000; // ai cũng bấm thoát giữa trận: giữ trận chừng này để lỡ tay còn vào lại được
const MATCH_MS = 10 * 60_000; // giữ trận đang đánh khi không còn ai kết nối
const RESUME_MS = 20_000; // sau khi máy chủ khởi động lại, chờ mọi người vào lại rồi mới chạy tiếp
/** Những việc chỉ cần bấm một nút để lấy bài: quên bấm thì máy bấm hộ, không tính là bỏ bàn. */
const PRESS = new Set(['luck', 'claim', 'draw_start']);
/** Trận không còn ai nhìn vào, chỉ đang giữ chỗ cho người bấm thoát quay lại. */
const deserted = (room) => Boolean(room.engine) && room.spectators.length === 0 && !room.players.some((p) => p.client || (!p.left && !isRealBot(p)));
export const GUEST_ID_RE = /^g_[a-f0-9]{12,32}$/;
/**
 * Mã khách trên máy là chìa khóa vào lại ghế nên không được cho người khác thấy.
 * Trong bàn chỉ dùng mã suy ra từ nó: biết mã này cũng không tính ngược hay vào lại được.
 */
export const guestSeatId = (secret) => (typeof secret === 'string' && GUEST_ID_RE.test(secret) ? `g_${createHash('sha256').update(`ghe:${secret}`).digest('hex').slice(0, 24)}` : null);
const guestIdOf = (v) => (typeof v === 'string' && GUEST_ID_RE.test(v) ? v : null);
const viewerOf = (client) => client?.userId || guestIdOf(client?.guestId) || null;
const identityId = (payload) => payload?.userId || guestIdOf(payload?.guestId) || null;

const isRealBot = (p) => p.id.startsWith('bot_');
const inMatch = (room) => Boolean(room.engine && room.engine.phase !== 'finished');
const keepMs = (room) => (inMatch(room) ? MATCH_MS : SEAT_MS);
/** Rời bàn thật: điện thoại mở ứng dụng khác (`away`), hoặc ra sảnh mà giữ ghế (`hub`). Máy tính chỉ đổi tab (`tab`) thì vẫn là đang ngồi ở bàn. */
const isOut = (c) => Boolean((c.away && !c.tab) || c.hub);
/** here: đang nhìn vào bàn · away: ra sảnh, chuyển sang tab hay ứng dụng khác · lost: rớt mạng */
const linkOf = (p) => (isRealBot(p) ? 'here' : p.awaySince ? 'away' : p.client ? 'here' : 'lost');
/** Mức giờ chủ phòng chọn, theo từng trò. Bàn cũ còn giữ mức khác thì tính theo mặc định. */
const turnSeconds = (room) => (gameOf(room).turns.includes(room.settings?.turnTimeoutSec) ? room.settings.turnTimeoutSec : gameOf(room).turnDefault);
const RESPONSE_MS = 12000;
const TAB_RESPONSE_MS = 20000; // đang ở tab khác thì cần thêm vài giây để nghe gọi và bấm về
const LUCK_MS = 9000; // xin quẻ chỉ có một nút để bấm, chờ ngắn hơn rồi rút hộ
const maxPlayers = (room) => gameOf(room).seats(room).max;
const minPlayers = (room) => gameOf(room).seats(room).min;
/** Lựa chọn riêng của trò (games/<trò>), chỉ nhận giá trị có trong danh sách. */
const pickOptions = (game, given = {}, now = {}) => Object.fromEntries(game.options.map((o) => {
  const ok = (v) => o.items.some(([id]) => id === v);
  return [o.id, ok(given?.[o.id]) ? given[o.id] : ok(now?.[o.id]) ? now[o.id] : o.def];
}));

export class RoomManager {
  constructor(catalog) {
    this.catalog = catalog;
    this.rooms = new Map();
    this.clientRoom = new Map();
    this.clients = new Set();
    this.onPresence = null; // realtime.js gắn vào để báo cho bạn bè
    this.onTraffic = null; // traffic.js gắn vào để đo lưu lượng
    this.clock = new PlayClock(hubStore);
    this.hall = new Hall(this, { viewerOf, busy: (c) => this._playing(c), hidden: (c) => Boolean(c.away && !c.tab) });
    this._dirty = new Set();
    this._saveTimer = null;
    this.voice = new VoiceChannels(this);
    this.calls = new Calls(this); // gọi thoại trong tin riêng, nhóm và hội
  }

  isOnline(userId) {
    for (const c of this.clients) if (c.userId === userId) return true;
    return false;
  }

  /** Trạng thái của một người cho bạn bè xem: đang ở đâu, vào được bàn đó không. */
  presenceOf(userId) {
    if (!this.isOnline(userId)) return { status: 'offline' };
    for (const room of this.rooms.values()) {
      const seat = room.players.find((p) => p.userId === userId && p.client); if (!seat) continue;
      const playing = room.engine && room.engine.phase !== 'finished';
      const ears = this.voice?.members.get(room)?.get(seat.id);
      const out = { status: playing ? 'in_game' : 'in_lobby', ...(ears ? { voice: ears.mic ? 'mic' : 'on' } : {}) }; // bạn bè thấy người này đang nghe hay đang nói trong bàn
      if (!room.settings.isPrivate) Object.assign(out, { roomCode: room.code, playerCount: room.players.length, maxPlayers: maxPlayers(room) });
      return out;
    }
    return { status: 'online' };
  }

  /** Mã bàn người này đang ngồi, không ngồi đâu thì null. */
  seatedAt(userId) {
    for (const room of this.rooms.values()) if (room.players.some((p) => p.userId === userId && p.client)) return room.code;
    return null;
  }

  registerClient(client) {
    this.clients.add(client);
    this.broadcastPresence();
  }

  unregisterClient(client) {
    this.clients.delete(client);
    // Tải lại trang: kết nối mới tới trước khi kết nối cũ kịp đóng. Cũ vừa đóng thì trả ghế cho mới ngay, không chờ
    const id = viewerOf(client);
    if (id) setImmediate(() => { for (const c of this.clients) if (viewerOf(c) === id && !this.clientRoom.has(c)) this.resumeSeat(c); });
    this.broadcastPresence();
  }

  getPresenceMap() {
    const map = {};
    for (const c of this.clients) if (c.userId && !map[c.userId]) map[c.userId] = this.presenceOf(c.userId).status;
    return map;
  }

  getOnlineCounts() {
    const userIds = new Set();
    const guestIds = new Set();
    let untaggedGuests = 0;
    for (const c of this.clients) {
      if (c.userId) userIds.add(c.userId);
      else if (guestIdOf(c.guestId)) guestIds.add(c.guestId);
      else untaggedGuests += 1;
    }
    let activeGames = 0;
    let publicRooms = 0;
    let privateRooms = 0;
    for (const r of this.rooms.values()) {
      if ((r.engine && r.engine.phase === 'finished') || deserted(r)) continue;
      if (r.engine) activeGames += 1;
      if (r.settings.isPrivate) privateRooms += 1;
      else publicRooms += 1;
    }
    const onlineUsers = userIds.size;
    const onlineGuests = guestIds.size + untaggedGuests;
    return {
      onlineTotal: onlineUsers + onlineGuests,
      onlineUsers,
      onlineGuests,
      onlineConnections: this.clients.size,
      activeRooms: publicRooms + privateRooms,
      publicRooms,
      privateRooms,
      activeGames,
    };
  }

  broadcastPresence() { this.hall.presence(); }

  /** Người này đang mở Tụ Bàn trên màn hình của ít nhất một máy. Nếu không thì tin quan trọng phải gửi bằng thông báo đẩy. */
  isWatching(userId) { return [...this.clients].some((c) => c.userId === userId && !c.away); }

  pushToUser(userId, payload) {
    if (!userId) return;
    for (const c of this.clients) {
      if (c.userId === userId) {
        try { c.sendJson(payload); } catch {}
      }
    }
  }

  getTelemetrySnapshot() {
    return this.getOnlineCounts();
  }

  broadcastAll(payload) {
    for (const c of this.clients) {
      try { c.sendJson(payload); } catch {}
    }
  }

  broadcastRoomsList() { this.hall.list(); }

  broadcastWorldChat() {
    this.broadcastAll({ type: 'world_chat_update', messages: hubStore.getChatMessages('world', null, 50) });
  }

  _genCode() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let code = '';
    for (let i = 0; i < 6; i++) code += chars[Math.floor(Math.random() * chars.length)];
    return this.rooms.has(code) ? this._genCode() : code;
  }

  _genPublicId() {
    return `rm_${Math.random().toString(36).slice(2, 10)}`;
  }

  /** Đang ngồi trong ván và nhìn vào bàn. Ra sảnh giữ ghế thì không tính. */
  _playing(client) {
    const info = this.clientRoom.get(client); const room = info && this.rooms.get(info.code);
    return Boolean(room && inMatch(room) && !client.hub);
  }

  /** `only`: chỉ những bàn người này đang có ghế. */
  listRooms(statusFilter = 'all', viewerId = null, { only = null } = {}) {
    const list = [];
    const vid = viewerId || null;
    for (const room of this.rooms.values()) {
      const status = room.engine ? (room.engine.phase === 'finished' ? 'finished' : 'playing') : 'waiting';
      if (statusFilter === 'waiting' && status !== 'waiting') continue;
      if (statusFilter === 'playing' && status !== 'playing') continue;
      if (!room.publicId) room.publicId = this._genPublicId();
      const host = room.players.find((p) => p.id === room.hostId);
      const max = maxPlayers(room);
      const isPrivate = Boolean(room.settings.isPrivate);
      const mySeat = vid ? room.players.find((p) => !isRealBot(p) && (p.id === vid || (p.userId && p.userId === vid))) : null;
      let viewerSeat = isPrivate ? 'locked' : (status === 'playing' || room.players.length >= max ? 'spectate' : 'join');
      if (mySeat) {
        if (status === 'finished') viewerSeat = 'rejoin';
        else viewerSeat = mySeat.client && !mySeat.left ? 'active' : 'rejoin';
      }
      if (only && !mySeat) continue;
      if (!mySeat && deserted(room)) continue; // trận đang giữ cho người vừa thoát thì chỉ người đó thấy
      const canSeeCode = !isPrivate || Boolean(mySeat);
      list.push({
        publicId: room.publicId,
        code: canSeeCode ? room.code : '',
        gameId: room.gameId,
        hostName: host?.name || 'Host',
        hostUsername: host?.username || '',
        playerCount: room.players.length,
        maxPlayers: max,
        spectatorCount: room.spectators.length,
        isPrivate,
        status,
        enabledExpansions: room.enabledExpansions,
        viewerSeat,
        canRejoin: viewerSeat === 'active' || viewerSeat === 'rejoin',
      });
    }
    return list;
  }

  /** Tên, mã và ảnh trong bàn lấy từ hồ sơ. Máy khách tự khai thì chỉ được một cái tên hợp lệ. */
  _identity(payload, fallback) {
    const acc = payload.userId ? hubStore.getAccount(payload.userId) : null;
    if (acc?.profile) return { ...payload, username: acc.user.username, name: acc.profile.displayName, avatarId: acc.profile.avatarId };
    return { ...payload, name: safeName(payload.name, fallback), avatarId: canUseAvatar(payload.avatarId) ? payload.avatarId : null };
  }

  createRoom(client, given = {}) {
    const payload = this._identity(given, 'Thuyền trưởng');
    const code = this._genCode();
    const playerId = identityId(payload) || `p_${Date.now()}_${Math.floor(Math.random() * 999)}`;
    this.leaveCurrent(client);
    this._dropAbandoned(viewerOf(client));
    const gameId = isHosted(payload.gameId) ? payload.gameId : DEFAULT_GAME;
    const game = gameOf({ gameId });
    const reqExps = game.expansions && Array.isArray(payload.enabledExpansions)
      ? payload.enabledExpansions.filter((id) => this._playable(id))
      : [];
    const enabledExpansions = ['base', ...new Set(reqExps)];
    const room = {
      publicId: this._genPublicId(),
      code,
      gameId,
      hostId: playerId,
      enabledExpansions,
      settings: {
        isPrivate: Boolean(payload.isPrivate),
        blockStrangers: false,
        allowSpectators: true,
        spectatorsHearVoice: true,
        spectatorsSpeak: false,
        ruleMode: 'full',
        turnTimeoutSec: game.turnDefault,
        game: pickOptions(game, payload.options),
      },
      players: [{
        id: playerId,
        userId: payload.userId || null,
        username: payload.username || '',
        name: payload.name || 'Thuyền trưởng',
        avatarId: payload.avatarId || hubStore.getAccount(payload.userId)?.profile?.avatarId || 'av_admiral_01',
        isBot: false,
        ready: true,
        client,
      }],
      spectators: [],
      bubbles: {},
      engine: null,
      matchSaved: false,
      invited: [],
      createdAt: new Date().toISOString(),
    };
    this.rooms.set(code, room);
    this.clientRoom.set(client, { code, playerId, isSpectator: false });
    logger.info('room', 'room_created', { code, gameId, hostId: playerId, isPrivate: room.settings.isPrivate });
    if (payload.solo && game.duel) { // đấu với máy: vào ván ngay, không qua phòng chờ
      room.settings.isPrivate = true;
      this._seatBot(room);
      this._start(room);
      return { code, playerId };
    }
    this.broadcast(room);
    return { code, playerId };
  }

  /** Chỉ bản mở rộng đã có đủ luật mới bật được. */
  _playable(id) {
    return id !== 'base' && this.catalog.expansions.some((e) => e.id === id && e.status === 'ready');
  }

  /** Một người chỉ ngồi một bàn: sang bàn khác thì rời bàn cũ. */
  leaveCurrent(client, exceptCode = null) {
    const info = this.clientRoom.get(client);
    if (info && info.code !== exceptCode) this.removeClient(client, true);
  }

  /** Đã sang bàn khác thì những trận cũ chỉ còn giữ chỗ cho riêng người này được đóng lại. */
  _dropAbandoned(id, exceptCode = null) {
    if (!id) return;
    for (const room of [...this.rooms.values()]) {
      if (room.code !== exceptCode && deserted(room) && room.players.every((p) => isRealBot(p) || p.id === id || p.userId === id)) this._delete(room);
    }
  }

  /** Vừa mở lại app hay đổi máy: đưa thẳng về bàn đang giữ chỗ (cả tài khoản đăng nhập lẫn khách). */
  resumeSeat(client) {
    const vid = viewerOf(client);
    if (!vid || this.clientRoom.has(client)) return null;
    const isMine = (p) => !isRealBot(p) && (p.id === vid || (p.userId && p.userId === vid));
    for (const room of this.rooms.values()) {
      const seat = room.players.find((p) => isMine(p) && !p.client && !p.left);
      if (seat) return this.joinRoom(client, room.code, client.userId ? { userId: client.userId } : { guestId: client.guestId });
    }
    // Đổi từ wifi sang 4G: kết nối cũ đã chết nhưng chưa báo đóng nên vẫn chiếm ghế. Hỏi thử, im lặng thì nhường ghế cho kết nối mới.
    for (const room of this.rooms.values()) {
      const old = room.players.find((p) => isMine(p) && p.client && p.client !== client)?.client;
      if (!old?.ping) continue;
      const asked = Date.now();
      old.ping();
      setTimeout(() => {
        if (client.closed || this.clientRoom.has(client)) return;
        if (!old.closed && old.lastSeen >= asked) return; // kết nối cũ còn sống thật. Lời chào đóng máy cũng làm lastSeen mới lên nên phải xét `closed`
        old.terminate();
        this.resumeSeat(client);
      }, 1500).unref();
      break;
    }
    return null;
  }

  joinRoom(client, code, given = {}) {
    const payload = this._identity(given, 'Khách');
    const room = this.rooms.get(String(code || '').trim().toUpperCase());
    if (!room) return { error: 'Không tìm thấy phòng với mã này.' };
    this.leaveCurrent(client, room.code);
    this._dropAbandoned(viewerOf(client), room.code);

    const userId = payload.userId || null;
    const playerId = identityId(payload) || `p_${Date.now()}_${Math.floor(Math.random() * 999)}`;

    // Reconnect if already in room (restore human control if Bot temporarily took over!)
    const existing = room.players.find((p) => p.id === playerId);
    if (existing) {
      if (existing.client && existing.client !== client) { // cùng tài khoản mở hai máy: máy cũ phải biết là ghế đã sang máy mới, nếu không nó đứng hình
        this.clientRoom.delete(existing.client);
        existing.client.sendJson({ type: 'left_room', moved: true, code: room.code });
      }
      existing.client = client;
      existing.left = false;
      existing.lostAt = null;
      if (isOut(client)) existing.awaySince ??= Date.now(); // tab ẩn tự nối lại: người chưa thật sự quay về
      else this._takeBack(room, existing);
      if (room.paused && room.players.every((p) => p.client || p.left || isRealBot(p))) this._resume(room);
      this.clock.start(room, existing);
      this.clientRoom.set(client, { code: room.code, playerId, isSpectator: false });
      this._holdIfEmpty(room);
      this.broadcast(room);
      return { code: room.code, playerId };
    }

    const known = userId && (room.invited.includes(userId) || room.players.some((p) => p.userId && hubStore.areFriends(userId, p.userId)));
    if (room.settings.blockStrangers && !known) return { error: 'Bàn này chỉ nhận bạn bè hoặc người được mời.' };
    if (userId && hubStore.isBlocked(userId, room.hostId)) return { error: 'Bạn không vào được bàn này.' };
    if (room.engine || room.players.length >= maxPlayers(room)) {
      if (!room.settings.allowSpectators) return { error: 'Phòng đã đầy hoặc đang chơi.' };
      if (room.spectators.length >= 30) return { error: 'Phòng đã đủ 30 người xem.' };
      room.spectators.push({
        id: playerId,
        userId,
        name: payload.name || 'Khán giả',
        avatarId: payload.avatarId || hubStore.getAccount(userId)?.profile?.avatarId || 'av_navy_01',
        client,
      });
      this.clientRoom.set(client, { code: room.code, playerId, isSpectator: true });
      this.broadcast(room);
      return { code: room.code, playerId, isSpectator: true };
    }

    room.players.push({
      id: playerId,
      userId,
      username: payload.username || '',
      name: payload.name || `Thủy thủ ${room.players.length + 1}`,
      avatarId: payload.avatarId || hubStore.getAccount(userId)?.profile?.avatarId || 'av_navy_01',
      isBot: false,
      ready: false,
      client,
    });
    this.clientRoom.set(client, { code: room.code, playerId, isSpectator: false });
    hubStore.addChatMessage({
      scope: 'room',
      roomCode: room.code,
      userId: null,
      displayName: 'Hệ thống',
      text: `${payload.name || 'Một thuyền viên'} đã vào phòng.`,
    });
    this.broadcast(room);
    return { code: room.code, playerId };
  }

  /** Trao chìa khóa chủ phòng cho một người thật đang ở trong phòng. */
  transferHost(client, targetId) {
    const info = this.clientRoom.get(client);
    const room = info && !info.isSpectator ? this.rooms.get(info.code) : null;
    if (!room || room.hostId !== info.playerId) return { error: 'Chỉ chủ phòng mới trao chìa khóa được.' };
    const next = room.players.find((p) => p.id === targetId);
    if (!next || next.id === room.hostId) return { error: 'Hãy chọn một người khác trong phòng.' };
    if (isRealBot(next)) return { error: 'Máy không giữ chìa khóa phòng được.' };
    if (!next.client) return { error: `${next.name} đang mất mạng, chưa nhận chìa khóa được.` };
    room.hostId = next.id;
    next.ready = true; // chủ phòng không phải bấm Sẵn sàng
    hubStore.addChatMessage({ scope: 'room', roomCode: room.code, userId: null, displayName: 'Hệ thống', text: `${next.name} nhận chìa khóa, giờ là chủ phòng.` });
    logger.info('room', 'host_transferred', { code: room.code, hostId: next.id });
    this.broadcast(room);
    this.broadcastRoomsList();
    return { ok: true };
  }

  /** `on`: đặt hẳn bật hoặc tắt. Không gửi thì đảo lại. */
  toggleExpansion(client, expansionId, on = null) {
    const info = this.clientRoom.get(client);
    if (!info || info.isSpectator) return;
    const room = this.rooms.get(info.code);
    if (!room || room.hostId !== info.playerId || room.engine || !gameOf(room).expansions || !this._playable(expansionId)) return;
    const set = new Set(room.enabledExpansions);
    if (on === set.has(expansionId)) return; // bấm đúp hoặc mạng gửi lại thì không bị đảo ngược
    if (set.has(expansionId)) {
      if (expansionId === 'dodge_city' && room.players.length > 7) {
        client.sendJson({ type: 'error', message: 'Phòng đang có 8 người — hãy giảm xuống 7 người trước khi tắt Cảng Bạc.' });
        return;
      }
      set.delete(expansionId);
    }
    else set.add(expansionId);
    room.enabledExpansions = [...set];
    this.broadcast(room);
  }

  updateRoomSettings(client, patch = {}) {
    const info = this.clientRoom.get(client);
    if (!info || info.isSpectator) return;
    const room = this.rooms.get(info.code);
    if (!room || room.hostId !== info.playerId) return;
    for (const k of ['isPrivate', 'blockStrangers', 'allowSpectators', 'spectatorsHearVoice', 'spectatorsSpeak']) {
      if (typeof patch[k] === 'boolean') room.settings[k] = patch[k];
    }
    if (['full', 'basic'].includes(patch.ruleMode)) room.settings.ruleMode = patch.ruleMode;
    if (patch.game && !inMatch(room)) room.settings.game = pickOptions(gameOf(room), patch.game, room.settings.game);
    if (gameOf(room).turns.includes(Number(patch.turnTimeoutSec))) room.settings.turnTimeoutSec = Number(patch.turnTimeoutSec);
    this.broadcast(room);
  }

  addBot(client) {
    const info = this.clientRoom.get(client);
    if (!info || info.isSpectator) return;
    const room = this.rooms.get(info.code);
    if (!room || room.hostId !== info.playerId || room.engine || room.players.length >= maxPlayers(room)) return;
    this._seatBot(room);
    this.broadcast(room);
  }

  _seatBot(room) {
    let botIdx = 1;
    while (room.players.some((p) => p.name === `Máy ${botIdx}`)) botIdx += 1;
    room.players.push({
      id: `bot_${Date.now()}_${botIdx}`,
      userId: null,
      username: `bot_${botIdx}`,
      name: `Máy ${botIdx}`,
      avatarId: botFace(botIdx),
      isBot: true,
      ready: true,
      client: null,
    });
  }

  removeBot(client, botId) {
    return this.kickPlayer(client, botId);
  }

  kickPlayer(client, targetId) {
    const info = this.clientRoom.get(client);
    if (!info || info.isSpectator) return;
    const room = this.rooms.get(info.code);
    if (!room || room.hostId !== info.playerId || room.engine) return;
    if (targetId === room.hostId) return;
    const idx = room.players.findIndex((p) => p.id === targetId);
    if (idx === -1) return;
    for (const p of [...room.players, ...room.spectators]) p.client?.sendJson({ type: 'room_kick', playerId: targetId, n: this.kickSeq = (this.kickSeq || 0) + 1 }); // báo trước để mọi máy kịp diễn cảnh đá khỏi ghế
    const [removed] = room.players.splice(idx, 1);
    if (removed?.client) {
      this.clientRoom.delete(removed.client);
      removed.client.sendJson({ type: 'left_room', kicked: true });
    }
    this.broadcast(room);
    this.broadcastRoomsList();
  }

  toggleReady(client) {
    const info = this.clientRoom.get(client);
    if (!info || info.isSpectator) return;
    const room = this.rooms.get(info.code);
    if (!room || room.engine) return;
    const p = room.players.find((pl) => pl.id === info.playerId);
    if (!p) return;
    p.ready = !p.ready;
    p.viewing = false;
    this.broadcast(room);
  }

  togglePrivacy(client) {
    const info = this.clientRoom.get(client);
    if (!info || info.isSpectator) return;
    const room = this.rooms.get(info.code);
    if (!room || room.hostId !== info.playerId || room.engine) return;
    room.settings.isPrivate = !room.settings.isPrivate;
    hubStore.addChatMessage({
      scope: 'room',
      roomCode: room.code,
      userId: null,
      displayName: 'Hệ thống',
      text: room.settings.isPrivate ? 'Chủ phòng đã chuyển phòng sang riêng tư.' : 'Chủ phòng đã mở phòng công khai.',
    });
    this.broadcast(room);
    this.broadcastRoomsList();
  }

  /** Mời vào bàn: một đường duy nhất cho cả nút trong phòng lẫn trang Bạn bè. */
  inviteFriend(client, targetUserId) {
    const info = this.clientRoom.get(client);
    const res = info ? this.invite(info.code, client.userId, targetUserId) : { error: 'Bạn chưa ở trong phòng.' };
    if (res.error) client.sendJson({ type: 'error', message: res.error });
    return res;
  }

  invite(code, fromUserId, targetUserId) {
    const room = this.rooms.get(code);
    if (!room) return { error: 'Phòng không còn tồn tại.' };
    const sender = room.players.find((p) => p.userId && p.userId === fromUserId);
    if (!sender) return { error: 'Bạn cần ở trong phòng để mời.' };
    const target = hubStore.getAccount(targetUserId);
    if (!target) return { error: 'Không tìm thấy người chơi này.' };
    const pref = target.settings?.invitePref || 'everyone';
    if (pref === 'none' || hubStore.isBlocked(fromUserId, targetUserId)) return { error: 'Người chơi này không nhận lời mời.' };
    if (pref === 'friends' && !hubStore.areFriends(fromUserId, targetUserId)) return { error: 'Người chơi này chỉ nhận lời mời từ bạn bè.' };
    if (room.players.some((p) => p.userId === targetUserId && p.client)) return { error: 'Người này đang ở trong phòng rồi.' };
    if (!room.invited.includes(targetUserId)) room.invited.push(targetUserId);
    const online = this.isOnline(targetUserId);
    this.pushToUser(targetUserId, {
      type: 'room_invite',
      roomCode: room.code,
      fromUserId,
      fromName: sender.name,
      fromAvatarId: sender.avatarId,
      gameId: room.gameId,
      playerCount: room.players.length,
      maxPlayers: maxPlayers(room),
    });
    if (!this.isWatching(targetUserId)) void push(targetUserId, { title: `${sender.name} rủ bạn vào bàn`, body: `Bàn ${room.code}, ${room.players.length}/${maxPlayers(room)} người. Chạm để mở Tụ Bàn.`, tag: `invite:${room.code}`, kind: 'invite', icon: faceUrl(sender.avatarId) }, { ttl: 600, urgency: 'high' });
    if (!online) hubStore.addNotification(targetUserId, {
      key: `invite:${room.code}:${fromUserId}`, kind: 'invite', title: `${sender.name} mời bạn vào bàn`, body: 'Bạn đang vắng lúc lời mời được gửi. Bàn có thể đã đóng hoặc đã vào trận.',
      data: { from: { id: fromUserId, displayName: sender.name, avatarId: sender.avatarId }, roomCode: room.code, gameId: room.gameId, players: `${room.players.length}/${maxPlayers(room)}` },
    });
    this._save(room);
    return { ok: true, online, invitedName: target.profile?.displayName || target.user.username };
  }

  /** Người chơi vừa đổi skin: cả bàn thấy ngay. */
  refreshCosmetics(userId) {
    for (const room of this.rooms.values()) if (room.players.some((p) => p.userId === userId)) this.broadcast(room);
  }

  startGame(client) {
    const info = this.clientRoom.get(client);
    if (!info || info.isSpectator) return { error: 'Bạn chưa ở trong phòng.' };
    const room = this.rooms.get(info.code);
    if (!room || room.hostId !== info.playerId) return { error: 'Chỉ chủ phòng mới được bắt đầu.' };
    const minP = minPlayers(room);
    if (room.players.length < minP) {
      return {
        error: `Cần tối thiểu ${minP} người trong phòng để bắt đầu (hiện có ${room.players.length}/${minP}). Hãy mời bạn bè hoặc bấm "+ Bot AI" nếu muốn tập luyện.`,
      };
    }
    const notReady = room.players.filter((p) => !p.isBot && p.id !== room.hostId && !p.ready);
    if (notReady.length > 0) {
      return { error: `Còn ${notReady.length} người chơi chưa bấm Sẵn sàng.` };
    }
    this._start(room);
    return { ok: true };
  }

  _start(room) {
    const game = gameOf(room);
    room.matchSaved = false;
    room.again = null;
    const seats = game.order(room.players, room.lastSeats);
    room.lastSeats = seats.map((p) => p.id);
    room.engine = game.create({ catalog: this.catalog, room, seats });
    logger.matchEvent(room.code, 'match_started', { gameId: room.gameId, players: room.players.length, expansions: room.enabledExpansions });
    room.startedAt = null;
    room.opening = { until: Date.now() + game.openingMs, total: game.openingMs, ready: [], timer: game.openingMs ? setTimeout(() => this._begin(room), game.openingMs) : null };
    if (game.openingMs) this.broadcast(room);
    else this._begin(room);
  }

  /** Người chơi báo đã xem bài xong. Đủ mọi người thật thì vào trận sớm, không phải chờ hết giờ. */
  _openingReady(room, playerId) {
    if (playerId && !room.opening.ready.includes(playerId)) room.opening.ready.push(playerId);
    const waiting = room.players.some((p) => p.client && !room.opening.ready.includes(p.id));
    if (waiting) this.broadcast(room);
    else this._begin(room);
  }

  /** Hết phần xem bài: từ đây đồng hồ lượt, máy chơi và giờ chơi mới cùng chạy. */
  _begin(room) {
    if (!room.opening) return;
    clearTimeout(room.opening.timer);
    room.opening = null;
    room.startedAt = new Date().toISOString();
    if (gameOf(room).absent === 'bot') for (const p of room.players) if (!p.client && !isRealBot(p)) this._autopilot(room, p);
    this._holdIfEmpty(room);
    this.clock.startRoom(room);
    this._driveBots(room);
    this._syncResponseTimer(room);
    this._persistIfFinished(room);
    this.broadcast(room);
  }

  /** Chủ phòng mở ván mới với những người còn ở lại. Chỉ có bot thì vào trận luôn, có người khác thì về phòng chờ. */
  rematch(client) {
    const info = this.clientRoom.get(client);
    const room = info && !info.isSpectator ? this.rooms.get(info.code) : null;
    if (!room || room.engine?.phase !== 'finished') return { error: 'Trận trước chưa kết thúc.' };
    if (gameOf(room).duel) return this._playAgain(room, info.playerId);
    if (room.hostId !== info.playerId) return { error: 'Chờ chủ phòng mở ván mới.' };
    this._openLobby(room);
    this.broadcast(room);
    const minP = minPlayers(room);
    const onlyBots = room.players.every((p) => p.isBot || p.id === room.hostId);
    return onlyBots && room.players.length >= minP ? this.startGame(client) : { ok: true };
  }

  /** Đấu tay đôi: hai bên cùng bấm Đánh lại là vào ván mới ngay, không phải qua phòng chờ. Đối thủ là máy thì vào luôn. */
  _playAgain(room, playerId) {
    room.again = [...new Set([...(room.again || []), playerId])];
    const foes = room.players.filter((p) => !isRealBot(p));
    if (room.players.length < minPlayers(room) || foes.some((p) => p.left)) {
      this.backToRoom(room, playerId);
      return { ok: true };
    }
    if (!foes.every((p) => p.client && room.again.includes(p.id))) { this.broadcast(room); return { ok: true }; }
    this._openLobby(room);
    for (const p of room.players) Object.assign(p, { ready: true, viewing: false });
    this._start(room);
    return { ok: true };
  }

  /** Trận xong, bàn trở lại phòng chờ. Ai còn đọc bảng tổng kết thì máy người đó vẫn giữ bảng tới khi bấm về. */
  _openLobby(room) {
    this._clearTimers(room);
    room.engine = null;
    room.again = null;
    room.matchSaved = false;
    room.rewards = null;
    // Người đã rời trận được bot chơi thay: ván mới không giữ chỗ đó nữa. Người vừa rớt mạng thì vẫn giữ.
    room.players = room.players.filter((p) => p.client || isRealBot(p) || (!p.left && p.lostAt && Date.now() - p.lostAt < SEAT_MS - 500));
    for (const p of room.players) {
      p.isBot = isRealBot(p);
      p.ready = p.isBot || p.id === room.hostId;
      p.viewing = !p.isBot;
      p.idle = 0;
    }
    setTimeout(() => { if (this.rooms.get(room.code) === room && !room.engine) this._tidy(room); }, RECONNECT_MS).unref();
  }

  /** Đọc xong tổng kết, về phòng chờ của đúng bàn này. */
  backToRoom(room, playerId) {
    if (room.engine && room.engine.phase !== 'finished') return;
    if (room.engine) this._openLobby(room);
    const p = room.players.find((x) => x.id === playerId);
    if (p) p.viewing = false;
    this.broadcast(room);
  }

  syncPlayerProfile(userId, account) {
    if (!userId || !account) return;
    const nextName = account.profile.displayName || '';
    const nextAvatarId = account.profile.avatarId || '';
    const nextFrameId = account.profile.frameId || 'frame_default';
    const nextNameplateId = account.profile.nameplateId || 'np_default';
    for (const room of this.rooms.values()) {
      let changed = false;
      const updatedPlayers = [];
      for (const p of room.players) {
        if (p.userId === userId) {
          p.name = nextName || p.name;
          p.avatarId = nextAvatarId || p.avatarId;
          p.frameId = nextFrameId;
          p.nameplateId = nextNameplateId;
          changed = true;
          updatedPlayers.push(p);
        }
      }
      if (room.engine && updatedPlayers.length) {
        for (const ep of room.engine.players) {
          const match = updatedPlayers.find((up) => up.id === ep.id);
          if (match) ep.name = match.name;
        }
      }
      for (const sp of room.spectators) {
        if (sp.userId === userId) {
          sp.name = nextName || sp.name;
          sp.avatarId = nextAvatarId || sp.avatarId;
          sp.frameId = nextFrameId;
          changed = true;
        }
      }
      if (changed) {
        // Emit lightweight real-time avatar patch event first so active tables update smoothly without full DOM reset
        for (const up of updatedPlayers) {
          const evPayload = {
            type: 'player_avatar_updated',
            roomCode: room.code,
            playerId: up.id,
            userId,
            name: up.name,
            avatarId: up.avatarId,
            frameId: up.frameId || 'frame_default',
            nameplateId: up.nameplateId || 'np_default',
            ts: Date.now(),
          };
          for (const rec of [...room.players, ...room.spectators]) {
            if (rec.client) {
              try { rec.client.sendJson(evPayload); } catch {}
            }
          }
        }
        this.broadcast(room);
      }
    }
    this.pushToUser(userId, { type: 'account_sync', account });
    for (const [client, info] of this.clientRoom.entries()) {
      if (info.playerId === userId) {
        client.sendJson({ type: 'account_updated', account });
      }
    }
  }

  handleAction(client, msg) {
    if (this.calls.handle(client, msg)) return;
    if (client.call && this.voice.handle(client, msg)) return; // đang gọi thì tiếng thuộc về cuộc gọi, kể cả khi không ngồi bàn nào
    const info = this.clientRoom.get(client);
    if (!info) return;
    const room = this.rooms.get(info.code);
    if (!room) return;

    if (this.voice.handle(client, msg)) return;

    if (msg.type === 'chat_message') {
      const muted = muteText(client.userId);
      if (muted) return client.sendJson({ type: 'error', message: muted });
      const scope = msg.scope === 'world' ? 'world' : 'room';
      const sender = room.players.find((p) => p.id === info.playerId) || room.spectators.find((s) => s.id === info.playerId);
      const saved = hubStore.addChatMessage({
        scope,
        roomCode: room.code,
        userId: sender?.userId || info.playerId,
        displayName: sender?.name || 'Thuyền viên',
        text: msg.text,
      });
      if (saved && scope === 'room') {
        room.bubbles = room.bubbles || {};
        room.bubbles[info.playerId] = {
          text: String(msg.text || '').trim().slice(0, 180),
          at: Date.now(),
        };
      }
      if (saved && scope === 'world') this.broadcastWorldChat();
      if (saved && scope === 'room') this.broadcast(room);
      return;
    }

    if (msg.type === 'room_interact') {
      if (!POKES.has(msg.actionId)) return;
      const now = Date.now();
      room.interactCooldowns = room.interactCooldowns || {};
      if (now - (room.interactCooldowns[info.playerId] || 0) < (inMatch(room) ? 2000 : 1200)) return; // trong trận thưa hơn, để còn nhìn thấy bàn
      const sender = room.players.find((p) => p.id === info.playerId) || room.spectators.find((s) => s.id === info.playerId);
      const target = room.players.find((p) => p.id === msg.targetId);
      if (!sender || !target || (sender.userId && target.userId && hubStore.isBlocked(sender.userId, target.userId))) return; // đã chặn nhau thì không trêu được
      room.interactCooldowns[info.playerId] = now;
      const evPayload = {
        type: 'room_interaction',
        roomCode: room.code,
        fromId: sender.id,
        fromName: sender.name,
        targetId: target.id,
        targetName: target.name,
        actionId: msg.actionId,
        at: now,
      };
      for (const rec of [...room.players, ...room.spectators]) {
        if (rec.client) {
          try { rec.client.sendJson(evPayload); } catch {}
        }
      }
      return;
    }

    if (msg.type === 'im_back') {
      const me = room.players.find((p) => p.id === info.playerId);
      if (!me) return;
      this._takeBack(room, me);
      this._holdIfEmpty(room);
      return this.broadcast(room);
    }

    if (msg.type === 'back_to_room') return this.backToRoom(room, info.playerId);

    if (msg.type === 'leave_room') {
      this.removeClient(client, true);
      client.sendJson({ type: 'left_room' });
      return;
    }

    if (!room.engine || info.isSpectator) return;

    // Action idempotency guard: silently drop duplicate double-tap actionIds on flaky mobile networks
    if (msg.actionId && typeof msg.actionId === 'string') {
      room._seenActionIds = room._seenActionIds || [];
      if (room._seenActionIds.includes(msg.actionId)) return;
      room._seenActionIds.push(msg.actionId);
      if (room._seenActionIds.length > 50) room._seenActionIds.shift();
    }

    if (room.paused) return client.sendJson({ type: 'error', message: 'Đang chờ mọi người kết nối lại…' });
    if (room.opening) return msg.type === 'opening_ready' ? this._openingReady(room, info.playerId) : undefined;

    const actor = room.players.find((p) => p.id === info.playerId);
    if (actor && (actor.isBot || actor.awaySince || actor.idle)) this._takeBack(room, actor); // đã tự ra nước đi thì chắc chắn đang ngồi đây

    // Bấm lá giữ lại chưa phải một nước đi: không báo cho ai, không tính lại giờ
    if (msg.type === 'keep_cards') return void room.engine.markKeep?.(info.playerId, msg.uids);

    const res = gameOf(room).act(room.engine, info.playerId, msg) || { ok: false };

    if (!res.ok && res.error) {
      client.sendJson({ type: 'error', message: res.error });
    }
    if (res.ok && actor) actor.idle = 0;
    if (res.ok) this.clock.start(room, actor); // vừa đi một nước: hết treo máy
    this._driveBots(room);
    this._syncResponseTimer(room);
    this._persistIfFinished(room);
    this.broadcast(room);
  }

  _clearTimers(room) {
    if (room.responseTimer) {
      clearTimeout(room.responseTimer);
      room.responseTimer = null;
    }
    if (room.turnTimer) {
      clearTimeout(room.turnTimer);
      room.turnTimer = null;
    }
    if (room.botTimer) {
      clearTimeout(room.botTimer);
      room.botTimer = null;
    }
    room.responseDeadlineAt = null;
    room.turnDeadlineAt = null;
    room._turnTimerKey = null;
  }

  /** Còn bao lâu nữa mọi máy mới diễn xong những việc vừa xảy ra. Máy tự đánh và đồng hồ đều đợi hết chỗ này. */
  _showLeft(room) {
    const now = Date.now();
    const fx = room.engine?.fx || [];
    if (room.showOf !== room.engine) Object.assign(room, { showOf: room.engine, shownFx: fx.at(-1)?.n || 0, showUntil: now });
    const fresh = fx.filter((e) => e.n > room.shownFx);
    if (fresh.length) {
      room.shownFx = fresh.at(-1).n;
      room.showUntil = Math.min(now + MAX_WAIT_MS, Math.max(now, room.showUntil) + fresh.reduce((sum, e) => sum + (e.ms || 0), 0));
    }
    return Math.max(0, room.showUntil - now);
  }

  /** Người vắng mà phải xin quẻ thì rút hộ ngay, không bắt cả bàn chờ chỉ để bấm một nút. */
  _luckForAbsent(room) {
    for (let i = 0; i < 12 && PRESS.has(room.engine.pending?.type); i += 1) {
      const p = this._needs(room);
      if (!p || p.isBot || (linkOf(p) === 'here' && (p.idle || 0) < 2)) return;
      room.engine.forceResolvePendingTimeout();
      room.engine.offerClaims();
    }
  }

  _syncResponseTimer(room) {
    // 1. Always clear response timer first; re-arm if awaiting_response
    if (room.responseTimer) {
      clearTimeout(room.responseTimer);
      room.responseTimer = null;
    }
    room.responseDeadlineAt = null;

    if (!room.engine || room.engine.phase === 'finished' || room.paused || room.held || room.opening) {
      this._clearTimers(room);
      clearTimeout(room.wait?.timer);
      if (room.wait) room.wait.live = false; // chạy lại thì đếm lại từ đầu
      if (!inMatch(room)) room.wait = null;
      return;
    }
    room.engine.offerClaims();
    this._luckForAbsent(room);
    this._holdIfEmpty(room);
    if (this._syncWait(room)) return; // tới việc của người đang vắng: đồng hồ dừng, cả bàn chờ

    if (room.engine.phase === 'awaiting_response' && room.engine.pending?.targetId) {
      // Pause turn timer during reaction window so defender has 12s without draining attacker's clock
      if (room.turnTimer) {
        clearTimeout(room.turnTimer);
        room.turnTimer = null;
      }
      room.turnDeadlineAt = null;
      room._turnTimerKey = null;

      const targetId = room.engine.pending.targetId;
      const luck = PRESS.has(room.engine.pending.type);
      const windowMs = (luck ? LUCK_MS : this._needs(room)?.client?.away ? TAB_RESPONSE_MS : RESPONSE_MS) + this._showLeft(room);
      room.responseDeadlineAt = Date.now() + windowMs;
      room.responseTimer = setTimeout(() => {
        room.responseTimer = null;
        if (!room.engine || room.engine.phase !== 'awaiting_response' || room.engine.pending?.targetId !== targetId) return;
        this.clock.stop(room, targetId);
        room.engine.forceResolvePendingTimeout();
        if (!luck) this._timedOut(room, targetId); // quên bấm rút không tính là bỏ bàn
        this._driveBots(room);
        this._syncResponseTimer(room);
        this._persistIfFinished(room);
        this.broadcast(room);
      }, windowMs);
      return;
    }

    // 2. Server-authoritative Turn Timer during 'play' phase for human players (prevents AFK deadlock)
    const cur = room.engine.currentPlayer;
    if (room.engine.phase === 'play' && cur && cur.alive && !cur.isBot) {
      const turnKey = `${room.engine.turnSeq}:${cur.id}`;
      // Preserve existing countdown if the same player is still taking actions in the same turn
      if (room._turnTimerKey === turnKey && room.turnTimer && room.turnDeadlineAt && room.turnDeadlineAt > Date.now() + 500) {
        return;
      }
      if (room.turnTimer) {
        clearTimeout(room.turnTimer);
        room.turnTimer = null;
      }
      // Vừa vắng rồi quay lại giữa lượt: chạy tiếp phần giờ còn lại chứ không tính lại từ đầu
      const left = room.turnLeft?.key === turnKey ? Math.max(15_000, room.turnLeft.ms) : turnSeconds(room) * 1000 * (room.engine.turnScale || 1); // turnScale: bước cần nhiều giờ hơn một lượt, như dàn trận
      room.turnLeft = null;
      const timeoutMs = left + this._showLeft(room);
      room._turnTimerKey = turnKey;
      room.turnDeadlineAt = Date.now() + timeoutMs;
      room.turnTimer = setTimeout(() => {
        room.turnTimer = null;
        room.turnDeadlineAt = null;
        room._turnTimerKey = null;
        if (!room.engine || room.engine.phase !== 'play' || room.engine.currentPlayer?.id !== cur.id) return;
        this.clock.stop(room, cur.id);
        room.engine.forceEndTurnTimeout();
        this._timedOut(room, cur.id);
        this._driveBots(room);
        this._syncResponseTimer(room);
        this._persistIfFinished(room);
        this.broadcast(room);
      }, timeoutMs);
    } else {
      if (room.turnTimer) {
        clearTimeout(room.turnTimer);
        room.turnTimer = null;
      }
      room.turnDeadlineAt = null;
      room._turnTimerKey = null;
    }
  }

  _persistIfFinished(room) {
    if (!room.engine || room.engine.phase !== 'finished' || room.matchSaved) return;
    room.matchSaved = true;
    this.clock.stopRoom(room);
    const mergedPlayers = room.engine.players.map((ep) => {
      const rp = room.players.find((p) => p.id === ep.id);
      const tally = { played: 0, fired: 0, dealt: 0, taken: 0, dodged: 0, healed: 0, sunk: 0, ...room.engine.tally?.[ep.id] };
      return { ...ep, isBot: rp ? isRealBot(rp) || ep.isBot : ep.isBot, userId: rp?.userId || null, avatarId: rp?.avatarId || null, tally };
    });
    const game = gameOf(room);
    if (game.duel) { // tỉ số của hai người này từ lúc ngồi cùng bàn; đổi đối thủ thì tính lại
      const pair = mergedPlayers.map((p) => p.id).sort().join('|');
      if (room.series?.pair !== pair) room.series = { pair, wins: {} };
      const id = room.engine.winner?.playerId;
      if (id) room.series.wins[id] = (room.series.wins[id] || 0) + 1;
    }
    const match = hubStore.recordMatch({
      roomCode: room.code,
      gameId: room.gameId,
      expansions: room.enabledExpansions,
      winnerTeam: room.engine.winner?.team || 'unknown',
      winnerLabel: room.engine.winner?.labelVi || '',
      rounds: room.engine.roundNumber,
      players: mergedPlayers,
      events: room.engine.log || [],
      startedAt: room.startedAt || null,
      duel: Boolean(game.duel),
      plain: Boolean(game.plain),
      worth: game.worth?.(room.engine) || {},
      extra: game.record?.(room.engine) || null,
    });
    room.rewards = Object.fromEntries(mergedPlayers.map((p, i) => [p.id, match.players[i].reward || null]));
    room.lastMatch = {
      id: match.id,
      gameId: room.gameId,
      winner: room.engine.winner,
      roundNumber: room.engine.roundNumber,
      seconds: room.startedAt ? Math.round((Date.now() - Date.parse(room.startedAt)) / 1000) : null,
      expansions: room.enabledExpansions,
      mvp: match.mvp || null,
      awards: match.awards || {},
      scores: match.scores || {},
      players: mergedPlayers.map((ep) => {
        const rp = room.players.find((p) => p.id === ep.id);
        return {
          id: ep.id, name: ep.name, isBot: rp ? isRealBot(rp) : ep.isBot, role: ep.role, hp: ep.hp, maxHp: ep.maxHp, alive: ep.alive,
          character: { id: (ep.trueCharacter || ep.character)?.id, name: (ep.trueCharacter || ep.character)?.name },
          avatarId: rp?.avatarId || null,
          tally: ep.tally,
          score: match.scores?.[ep.id] ?? 0,
          awards: match.awards?.[ep.id] || [],
        };
      }),
      rewards: room.rewards,
    };
    logger.matchEvent(room.code, 'match_finished', { matchId: match.id, winnerTeam: match.winnerTeam, rounds: match.rounds });
  }

  _needsBotAction(room) {
    const eng = room?.engine;
    if (!eng || eng.phase === 'finished' || room.paused || room.held || room.opening) return false;
    if (eng.phase === 'awaiting_response' && eng.pending?.targetId) {
      const target = eng.players.find((p) => p.id === eng.pending.targetId);
      return Boolean(target && target.isBot);
    }
    if (eng.phase === 'play') {
      const cur = eng.currentPlayer;
      return Boolean(cur && cur.alive && cur.isBot);
    }
    return false;
  }

  _driveBots(room) {
    if (room.botTimer) {
      clearTimeout(room.botTimer);
      room.botTimer = null;
    }
    room.engine?.offerClaims();
    if (!this._needsBotAction(room)) return;
    // Calm, readable pacing per single bot action so weak phones & players never miss an animation!
    // Khi không còn người thật nào sống, người ngồi chờ kết quả xem bot đánh nhanh gấp đôi.
    const humanAlive = room.engine.players.some((p) => p.alive && !p.isBot);
    const delayMs = this._showLeft(room) + gameOf(room).think(room) / (humanAlive ? 1 : 2);
    room.botTimer = setTimeout(() => {
      room.botTimer = null;
      if (!this.rooms.has(room.code) || !room.engine || room.engine.phase === 'finished') return;
      const acted = gameOf(room).bot(room.engine);
      if (!acted) return;
      this._syncResponseTimer(room);
      this._persistIfFinished(room);
      this.broadcast(room);
      if (this._needsBotAction(room)) {
        this._driveBots(room);
      }
    }, delayMs);
  }

  removeClient(client, explicitLeave = false) {
    const info = this.clientRoom.get(client);
    if (!info) return;
    this.clientRoom.delete(client);
    if (explicitLeave) setImmediate(() => this.clients.has(client) && this.hall.catchUp(client));
    const room = this.rooms.get(info.code);
    if (!room) return;

    if (info.isSpectator) {
      room.spectators = room.spectators.filter((s) => s.id !== info.playerId);
    } else {
      const p = room.players.find((pl) => pl.id === info.playerId);
      // Cùng tài khoản đã vào lại bằng kết nối khác: kết nối cũ đóng thì không được đá người chơi ra.
      if (p?.client && p.client !== client) return;
      if (p) {
        this.clock.stop(room, p.id);
        p.client = null;
        p.left = explicitLeave;
        p.lostAt = Date.now();
        if (room.engine && explicitLeave) this._botTakesOver(room, p);
        else if (room.opening) this._openingReady(room, null);
        else if (this._needs(room)?.id === p.id) this._syncResponseTimer(room);
        else if (explicitLeave) room.players = room.players.filter((pl) => pl !== p);
      }
    }
    this._holdIfEmpty(room);
    if (explicitLeave) {
      if (inMatch(room)) setTimeout(() => { if (this.rooms.get(room.code) === room) this._tidy(room); }, LEFT_MS).unref();
      return this._tidy(room);
    }
    this.broadcast(room);
    for (const ms of [RECONNECT_MS, keepMs(room)]) setTimeout(() => { if (this.rooms.get(room.code) === room) this._tidy(room); }, ms).unref();
  }

  /* ---- Tạm rời, rớt mạng, quay lại ---- */

  /** Người chơi ẩn trang (`hidden`; `tab`: máy tính đổi tab), ra sảnh giữ ghế (`hub`), hoặc vừa quay lại bàn. Kết nối vẫn còn. */
  setAway(client, hidden, hub = false, tab = false) {
    Object.assign(client, { away: hidden, hub, tab: hidden && tab });
    this.hall.catchUp(client);
    const on = isOut(client);
    const info = this.clientRoom.get(client);
    const room = info && !info.isSpectator ? this.rooms.get(info.code) : null;
    const p = room?.players.find((x) => x.id === info.playerId);
    if (!p || p.client !== client) return;
    if (Boolean(p.awaySince) === on) return this._holdIfEmpty(room);
    if (on) {
      p.awaySince = Date.now();
      this.clock.stop(room, p.id);
    } else {
      this._takeBack(room, p);
      this.clock.start(room, p);
    }
    this._holdIfEmpty(room);
    if (this._needs(room)?.id === p.id) this._syncResponseTimer(room);
    else this._countVotes(room);
    this.broadcast(room);
  }

  _setAuto(room, p, on) {
    p.isBot = on;
    const ep = room.engine?.players.find((x) => x.id === p.id);
    if (ep) ep.isBot = on;
  }

  /* Người đang vắng mà tới việc của họ: máy không chen vào ngay. Bàn chờ COVER_MS cho họ kịp về, sau đó máy đi hộ tới khi họ quay
     lại, nên không ai làm cả bàn đứng được. Trò hai người (`absent: 'forfeit'`) không có máy đi hộ: chờ WAIT_MS rồi đối thủ chọn. */

  /** Ván đang đợi ai đi hoặc đáp trả. */
  _needs(room) {
    const e = room.engine;
    if (!inMatch(room)) return null;
    const id = e.phase === 'awaiting_response' ? e.pending?.targetId : e.phase === 'play' ? e.currentPlayer?.id : null;
    return room.players.find((p) => p.id === id) || null;
  }

  _voters(room) {
    return room.players.filter((p) => !isRealBot(p) && !p.isBot && !p.left && p.id !== room.wait?.id && linkOf(p) === 'here');
  }

  /** Trả về true khi cả bàn đang phải chờ một người. */
  _syncWait(room) {
    const p = this._needs(room);
    if (!p || p.isBot || (linkOf(p) === 'here' && (p.idle || 0) < 2)) {
      clearTimeout(room.wait?.timer);
      room.wait = null;
      return false;
    }
    if (room.wait?.id === p.id && room.wait.live) return true;
    if (room.turnDeadlineAt) room.turnLeft = { key: room._turnTimerKey, ms: room.turnDeadlineAt - Date.now() };
    this._clearTimers(room);
    this.clock.stop(room, p.id);
    const old = room.wait?.id === p.id ? room.wait : null;
    const alone = gameOf(room).absent === 'forfeit'; const ms = alone ? WAIT_MS : COVER_MS;
    clearTimeout(room.wait?.timer);
    room.wait = { id: p.id, phase: old?.phase || 'back', until: Date.now() + ms, votes: old?.votes || {}, timer: null, live: true };
    if (room.wait.phase === 'vote') { this._countVotes(room); return Boolean(room.wait); }
    // Đã thoát hẳn khỏi game: báo riêng cho người đó qua thông báo của máy. Đang ở sảnh hay tab khác thì trang đã có chuông
    if (linkOf(p) === 'lost' && p.userId && !this.isWatching(p.userId)) void push(p.userId, { title: 'Tới lượt bạn', body: `Bàn ${room.code} chờ bạn ${Math.round(ms / 1000)} giây${alone ? '' : ', sau đó máy đi hộ'}. Chạm để vào lại.`, tag: `turn:${room.code}`, kind: 'turn' }, { ttl: Math.ceil(ms / 1000) + 40, urgency: 'high' });
    const wait = room.wait;
    wait.timer = setTimeout(() => {
      if (room.wait !== wait || this.rooms.get(room.code) !== room) return;
      if (alone) {
        wait.phase = 'vote';
        wait.until = null;
        this._countVotes(room);
      } else {
        room.wait = null;
        this._botTakesOver(room, p);
      }
      this.broadcast(room);
    }, ms);
    wait.timer.unref?.();
    return true;
  }

  /** Trò hai người: đối thủ vắng quá lâu, nhận thắng (`yes`) hay chờ tiếp. */
  voteAbsent(client, yes) {
    const info = this.clientRoom.get(client);
    const room = info && !info.isSpectator ? this.rooms.get(info.code) : null;
    if (!room?.wait || room.wait.phase !== 'vote' || !this._voters(room).some((p) => p.id === info.playerId)) return;
    room.wait.votes[info.playerId] = Boolean(yes);
    this._countVotes(room);
    this.broadcast(room);
  }

  _countVotes(room) {
    if (room.wait?.phase !== 'vote' || room.held) return;
    const voters = this._voters(room);
    const yes = voters.filter((p) => room.wait.votes[p.id] === true).length;
    if (!voters.length || yes <= voters.length / 2) return;
    const p = room.players.find((x) => x.id === room.wait.id);
    room.wait = null;
    this._botTakesOver(room, p);
  }

  _waitView(room) {
    if (!room.wait || room.held || !inMatch(room)) return null;
    const { id, phase, until, votes } = room.wait;
    const voters = this._voters(room).map((p) => p.id);
    const p = room.players.find((x) => x.id === id);
    return { id, name: p?.name || '', phase, until: phase === 'back' ? until : null, here: linkOf(p) === 'here', voters, need: Math.floor(voters.length / 2) + 1, votes: Object.fromEntries(Object.entries(votes).filter(([v]) => voters.includes(v))) };
  }

  /** Máy chơi hộ tới khi người đó quay lại. */
  _autopilot(room, p) {
    if (p.isBot) return;
    this._setAuto(room, p, true);
    if (inMatch(room)) room.engine._log(`${p.name} ${p.left ? 'đã rời bàn' : 'đang vắng'}, máy chơi hộ.`);
  }

  /** Người thật cầm lại lái: máy thôi chơi hộ, đồng hồ lượt tính lại cho họ. */
  _takeBack(room, p) {
    const wasAuto = (p.isBot && !isRealBot(p)) || room.wait?.id === p.id;
    const wasBot = p.isBot;
    p.awaySince = null;
    p.idle = 0;
    this._setAuto(room, p, false);
    if (!wasAuto || !inMatch(room)) return;
    if (wasBot) room.engine._log(`${p.name} đã quay lại.`);
    this._driveBots(room); // hủy nước máy đang định đi hộ
    this._syncResponseTimer(room);
  }

  /** Hết giờ mà không đi. Hai lần liền thì coi như không còn ngồi đó, lần tới cả bàn sẽ chờ. */
  _timedOut(room, playerId) {
    const p = room.players.find((x) => x.id === playerId);
    if (p && !p.isBot) p.idle = (p.idle || 0) + 1;
  }

  /** Không còn người thật nào nhìn vào bàn thì trận đứng yên, có người quay lại là chạy tiếp.
      Người đang ở tab khác vẫn tính là có mặt khi máy đi; tới việc của họ mà cả bàn không ai nhìn thì đứng chờ, không ai thiệt lượt. */
  _holdIfEmpty(room) {
    const here = room.players.filter((p) => !isRealBot(p) && !p.left && linkOf(p) === 'here'); const needs = this._needs(room);
    const seen = room.spectators.length > 0 || here.some((p) => !p.client?.away) || (here.length > 0 && !(needs && !needs.isBot && here.includes(needs)));
    if (seen || !inMatch(room)) {
      clearTimeout(room.holdTimer);
      room.holdTimer = null;
      if (room.held) this._release(room);
      return;
    }
    if (room.held || room.holdTimer || room.paused) return;
    room.holdTimer = setTimeout(() => {
      room.holdTimer = null;
      if (this.rooms.get(room.code) !== room || !inMatch(room)) return;
      this.clock.stopRoom(room);
      room.held = true;
      this._clearTimers(room);
      this.broadcast(room);
    }, HOLD_MS);
    room.holdTimer.unref();
  }

  _release(room) {
    room.held = false;
    if (!inMatch(room)) return;
    this.clock.startRoom(room);
    this._driveBots(room);
    this._syncResponseTimer(room);
  }

  /** Người này không chơi tiếp được: tùy trò mà máy chơi hộ hoặc xử thua. */
  _botTakesOver(room, p) {
    if (gameOf(room).absent === 'forfeit') room.engine.forfeit(p.id);
    else this._autopilot(room, p);
    this._driveBots(room);
    this._syncResponseTimer(room);
    this._persistIfFinished(room);
    if (room.opening) this._openingReady(room, null);
  }

  /** Dọn bàn: bỏ chỗ của người không quay lại, chuyển chủ phòng, xóa bàn khi không còn ai. */
  _tidy(room) {
    if (room.paused) return;
    const pending = room.players.some((p) => !p.client && !p.left && !isRealBot(p) && p.lostAt && Date.now() - p.lostAt < keepMs(room) - 500)
      || (inMatch(room) && room.players.some((p) => p.left && !isRealBot(p) && p.lostAt && Date.now() - p.lostAt < LEFT_MS - 500));
    if (!room.engine) room.players = room.players.filter((p) => p.client || isRealBot(p) || (p.lostAt && Date.now() - p.lostAt < SEAT_MS - 500));
    if (!pending && !room.players.some((p) => p.client) && room.spectators.length === 0) return this._delete(room);
    const host = room.players.find((p) => p.id === room.hostId);
    if (!host?.client && !(host?.lostAt && Date.now() - host.lostAt < RECONNECT_MS - 500 && !host.left)) {
      const next = room.players.find((p) => p.client);
      if (next) room.hostId = next.id;
    }
    this.broadcast(room);
  }

  _delete(room) {
    this.clock.stopRoom(room);
    clearTimeout(room.opening?.timer);
    clearTimeout(room.holdTimer);
    clearTimeout(room.wait?.timer);
    this._clearTimers(room);
    this.rooms.delete(room.code);
    this._dirty.delete(room.code);
    store.db.rooms = store.db.rooms.filter((r) => r.code !== room.code);
    store.save();
    this.broadcastRoomsList();
  }

  /* ---- Lưu phòng: bàn chờ và trận đang đánh đều sống qua lần khởi động lại ---- */

  _save(room) {
    this._dirty.add(room.code);
    this._saveTimer ??= setTimeout(() => this.flush(), 700);
  }

  flush() {
    clearTimeout(this._saveTimer);
    this._saveTimer = null;
    if (!this._dirty.size) return;
    const rows = store.db.rooms;
    for (const code of this._dirty) {
      const room = this.rooms.get(code);
      if (!room) continue;
      const row = {
        publicId: room.publicId || this._genPublicId(),
        code,
        gameId: room.gameId,
        status: room.engine ? (room.engine.phase === 'finished' ? 'finished' : 'playing') : 'waiting',
        hostId: room.hostId,
        enabledExpansions: room.enabledExpansions,
        settings: room.settings,
        players: room.players.map(({ client, ...p }) => ({ ...p, online: Boolean(client) })),
        spectatorCount: room.spectators.length,
        invited: room.invited,
        engine: room.engine ? room.engine.snapshot() : null,
        matchSaved: room.matchSaved,
        lastSeats: room.lastSeats || [],
        rewards: room.rewards || null,
        lastMatch: room.lastMatch || null,
        series: room.series || null,
        startedAt: room.startedAt || null,
        createdAt: room.createdAt,
        updatedAt: new Date().toISOString(),
      };
      const i = rows.findIndex((r) => r.code === code);
      if (i < 0) rows.push(row);
      else rows[i] = row;
    }
    this._dirty.clear();
    store.save();
  }

  /** Mở lại các bàn còn dở khi máy chủ khởi động. */
  restore() {
    const restored = [];
    for (const row of [...store.db.rooms]) {
      const fresh = Date.now() - Date.parse(row.updatedAt) < 6 * 3600_000;
      if (!fresh || !row.players.some((p) => p.userId && !p.left)) continue;
      const room = {
        ...structuredClone(row),
        publicId: row.publicId || this._genPublicId(),
        players: row.players.map(({ online, ...p }) => ({ ...p, client: null, awaySince: null, idle: 0, lostAt: isRealBot(p) ? null : Date.now(), isBot: isRealBot(p) || Boolean(p.left) })),
        spectators: [],
        bubbles: {},
        engine: row.engine ? gameOf(row).restore({ catalog: this.catalog, data: row.engine }) : null,
        paused: true,
      };
      if (room.engine) for (const ep of room.engine.players) ep.isBot = room.players.find((p) => p.id === ep.id)?.isBot ?? true;
      this.rooms.set(room.code, room);
      room.resumeTimer = setTimeout(() => this._resume(room), RESUME_MS);
      room.resumeTimer.unref();
      restored.push(room.code);
    }
    store.db.rooms = store.db.rooms.filter((r) => this.rooms.has(r.code));
    store.save();
    return restored;
  }

  _resume(room) {
    clearTimeout(room.resumeTimer);
    if (!room.paused) return;
    room.paused = false;
    if (room.engine) {
      const seen = room.players.some((p) => p.client && linkOf(p) === 'here');
      for (const p of room.players) if (p.left) this._setAuto(room, p, true);
      room.held = !seen && inMatch(room); // chưa ai về thì trận chờ, không để máy đánh hết ván
      this.clock.startRoom(room);
      this._driveBots(room);
      this._syncResponseTimer(room);
    }
    this._tidy(room);
    setTimeout(() => { if (this.rooms.get(room.code) === room) this._tidy(room); }, keepMs(room)).unref();
  }

  broadcast(room) {
    const now = Date.now();
    const activeBubbles = {};
    for (const [pid, b] of Object.entries(room.bubbles || {})) {
      if (now - b.at < Math.min(11_000, 4_500 + String(b.text).length * 60)) activeBubbles[pid] = b; // câu dài thì để lâu hơn cho kịp đọc
    }
    room.bubbles = activeBubbles;
    const chatMessages = hubStore.getChatMessages('room', room.code, 40);
    const basePayload = {
      type: room.engine ? 'game_state' : 'room_state',
      roomCode: room.code,
      gameId: room.gameId,
      hostId: room.hostId,
      enabledExpansions: room.enabledExpansions,
      roomSettings: { ...room.settings, turnTimeoutSec: turnSeconds(room) },
      turnChoices: gameOf(room).turns,
      gameOptions: gameOf(room).options,
      hasExpansions: Boolean(gameOf(room).expansions),
      absent: gameOf(room).absent,
      again: room.engine?.phase === 'finished' ? room.again || [] : null,
      series: room.series?.wins || null,
      minPlayers: minPlayers(room),
      maxPlayers: maxPlayers(room),
      paused: Boolean(room.paused),
      held: Boolean(room.held),
      wait: this._waitView(room),
      now, // máy khách so với giờ của mình để đồng hồ lượt chạy đúng
      players: room.players.map((pl) => {
        const acc = pl.userId ? hubStore.getAccount(pl.userId) : null;
        return {
          id: pl.id,
          userId: pl.userId || null,
          name: pl.name,
          username: pl.username,
          avatarId: pl.avatarId || acc?.profile?.avatarId || (pl.isBot ? botFace(1) : 'av_admiral_01'),
          frameId: pl.frameId || acc?.profile?.frameId || 'frame_default',
          nameplateId: pl.nameplateId || acc?.profile?.nameplateId || (pl.id === room.hostId ? 'np_captain_wood' : 'np_default'),
          bio: acc?.profile?.bio || (pl.isBot ? 'Thuyền viên Bot AI tinh nhuệ của Tụ Bàn.' : ''),
          stats: acc ? { wins: acc.user.wins, matches: acc.user.gamesPlayed } : null,
          rank: acc && isMember(acc.user) ? { elo: rankOf(acc.user, room.gameId).elo } : null, // điểm hạng ở đúng trò của bàn này
          online: Boolean(pl.client) || isRealBot(pl),
          link: linkOf(pl),
          hub: Boolean(pl.client?.hub && !pl.client.away), // ra sảnh nhưng vẫn mở game
          auto: Boolean(pl.isBot) && !isRealBot(pl) && !pl.left,
          skins: pl.userId ? { ...shopService.publicLoadout(pl.userId, HALL_SHOP), ...shopService.publicLoadout(pl.userId, room.gameId) } : {},
          isBot: isRealBot(pl) || Boolean(pl.left),
          ready: pl.ready,
          viewing: Boolean(pl.viewing),
        };
      }),
      spectators: room.spectators.map((sp) => ({
        id: sp.id,
        name: sp.name,
        avatarId: sp.avatarId || hubStore.getAccount(sp.userId)?.profile?.avatarId || 'av_navy_01',
      })),
      chatMessages,
      chatBubbles: activeBubbles,
      responseDeadlineAt: room.responseDeadlineAt || null,
      turnDeadlineAt: room.turnDeadlineAt || null,
      opening: room.opening ? { leftMs: Math.max(0, room.opening.until - now), totalMs: room.opening.total, ready: room.opening.ready } : null,
    };
    // Bảng tổng kết của trận vừa rồi. Mỗi người chỉ nhận phần thưởng của mình.
    const { rewards, ...recap } = (!room.engine || room.engine.phase === 'finished') && room.lastMatch ? room.lastMatch : {};
    const recapFor = (id) => (recap.id ? { ...recap, reward: rewards?.[id] || null } : null);
    for (const p of room.players) {
      if (!p.client) continue;
      p.client.sendJson({
        ...basePayload,
        lastMatch: recapFor(p.id),
        youId: p.id,
        isSpectator: false,
        reward: room.engine?.phase === 'finished' ? room.rewards?.[p.id] || null : null,
        game: room.engine ? room.engine.getPublicState(p.id) : null,
      });
    }
    for (const sp of room.spectators) {
      sp.client.sendJson({
        ...basePayload,
        lastMatch: recapFor(null),
        youId: sp.id,
        isSpectator: true,
        game: room.engine ? room.engine.getPublicState(null) : null,
      });
    }
    this.voice.refresh(room);
    this._save(room);
    this.broadcastRoomsList();
  }
}
