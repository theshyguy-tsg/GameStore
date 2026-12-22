import { GameEngine } from './gameEngine.js';
import { runBotStep } from './botAI.js';
import { hubStore } from './db/hubStore.js';
import { logger } from './logger.js';

export class RoomManager {
  constructor(catalog) {
    this.catalog = catalog;
    this.rooms = new Map();
    this.clientRoom = new Map();
    this.clients = new Set();
  }

  registerClient(client) {
    this.clients.add(client);
    this.broadcastPresence();
  }

  unregisterClient(client) {
    this.clients.delete(client);
    this.broadcastPresence();
  }

  getPresenceMap() {
    const map = {};
    for (const c of this.clients) {
      if (!c.userId) continue;
      const roomInfo = this.clientRoom.get(c);
      if (roomInfo) {
        const room = this.rooms.get(roomInfo.code);
        map[c.userId] = room?.game ? 'in_game' : 'in_lobby';
      } else if (!map[c.userId]) {
        map[c.userId] = 'online';
      }
    }
    return map;
  }

  broadcastPresence() {
    const users = this.getPresenceMap();
    this.broadcastAll({
      type: 'presence_update',
      users,
      onlineUsers: Object.keys(users).length,
      onlineConnections: this.clients.size,
    });
  }

  pushToUser(userId, payload) {
    if (!userId) return;
    for (const c of this.clients) {
      if (c.userId === userId) {
        try { c.sendJson(payload); } catch {}
      }
    }
  }

  getTelemetrySnapshot() {
    const presence = this.getPresenceMap();
    let activeGames = 0;
    for (const r of this.rooms.values()) {
      if (r.game && !r.game.winner) activeGames += 1;
    }
    return {
      onlineConnections: this.clients.size,
      onlineUsers: Object.keys(presence).length,
      activeRooms: this.rooms.size,
      activeGames,
    };
  }

  broadcastAll(payload) {
    for (const c of this.clients) {
      try { c.sendJson(payload); } catch {}
    }
  }

  broadcastRoomsList() {
    this.broadcastAll({ type: 'rooms_list_update', rooms: this.listRooms('all') });
  }

  broadcastWorldChat() {
    this.broadcastAll({ type: 'world_chat_update', messages: hubStore.getChatMessages('world', null, 50) });
  }

  _genCode() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let code = '';
    for (let i = 0; i < 6; i++) code += chars[Math.floor(Math.random() * chars.length)];
    return this.rooms.has(code) ? this._genCode() : code;
  }

  listRooms(statusFilter = 'all') {
    const list = [];
    for (const room of this.rooms.values()) {
      const status = room.engine ? (room.engine.phase === 'finished' ? 'finished' : 'playing') : 'waiting';
      if (statusFilter === 'waiting' && (status !== 'waiting' || room.settings.isPrivate)) continue;
      if (statusFilter === 'playing' && status !== 'playing') continue;
      const host = room.players.find((p) => p.id === room.hostId);
      list.push({
        code: room.code,
        gameId: room.gameId,
        hostName: host?.name || 'Host',
        hostUsername: host?.username || '',
        playerCount: room.players.length,
        maxPlayers: room.enabledExpansions.includes('dodge_city') ? 8 : 7,
        spectatorCount: room.spectators.length,
        isPrivate: room.settings.isPrivate,
        status,
        enabledExpansions: room.enabledExpansions,
      });
    }
    return list;
  }

  createRoom(client, payload = {}) {
    const code = this._genCode();
    const playerId = payload.userId || `p_${Date.now()}_${Math.floor(Math.random() * 999)}`;
    const validExpIds = new Set((this.catalog?.expansions || []).map((e) => e.id));
    const reqExps = Array.isArray(payload.enabledExpansions)
      ? payload.enabledExpansions.filter((id) => validExpIds.has(id) && id !== 'base')
      : [];
    const enabledExpansions = ['base', ...new Set(reqExps)];
    const room = {
      code,
      gameId: payload.gameId || 'loan_bien',
      hostId: playerId,
      enabledExpansions,
      settings: {
        isPrivate: Boolean(payload.isPrivate),
        blockStrangers: false,
        allowSpectators: true,
        spectatorsHearVoice: true,
        ruleMode: 'full',
        turnTimeoutSec: 30,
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
    };
    this.rooms.set(code, room);
    this.clientRoom.set(client, { code, playerId, isSpectator: false });
    logger.info('room', 'room_created', { code, hostId: playerId, isPrivate: room.settings.isPrivate });
    this.broadcast(room);
    return { code, playerId };
  }

  joinRoom(client, code, payload = {}) {
    const room = this.rooms.get(String(code || '').trim().toUpperCase());
    if (!room) return { error: 'Không tìm thấy phòng với mã này.' };

    const userId = payload.userId || null;
    const playerId = userId || `p_${Date.now()}_${Math.floor(Math.random() * 999)}`;

    // Reconnect if already in room (restore human control if Bot temporarily took over!)
    const existing = room.players.find((p) => p.id === playerId);
    if (existing) {
      existing.client = client;
      const wasBot = Boolean(existing.isBot);
      existing.isBot = false;
      if (room.engine) {
        const ep = room.engine.players.find((x) => x.id === existing.id);
        if (ep) {
          ep.isBot = false;
          if (wasBot) {
            room.engine._log(`🔄 ${existing.name} đã kết nối lại và tiếp quản chiến hạm!`);
          }
        }
        this._syncResponseTimer(room);
      }
      this.clientRoom.set(client, { code: room.code, playerId, isSpectator: false });
      this.broadcast(room);
      return { code: room.code, playerId };
    }

    const maxP = room.enabledExpansions.includes('dodge_city') ? 8 : 7;
    if (room.engine || room.players.length >= maxP) {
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

  toggleExpansion(client, expansionId) {
    const info = this.clientRoom.get(client);
    if (!info || info.isSpectator) return;
    const room = this.rooms.get(info.code);
    if (!room || room.hostId !== info.playerId || room.engine || expansionId === 'base') return;
    const set = new Set(room.enabledExpansions);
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
    for (const k of ['isPrivate', 'blockStrangers', 'allowSpectators', 'spectatorsHearVoice']) {
      if (typeof patch[k] === 'boolean') room.settings[k] = patch[k];
    }
    if (['full', 'basic'].includes(patch.ruleMode)) room.settings.ruleMode = patch.ruleMode;
    if ([20, 25, 30, 45, 60].includes(Number(patch.turnTimeoutSec))) room.settings.turnTimeoutSec = Number(patch.turnTimeoutSec);
    this.broadcast(room);
  }

  addBot(client) {
    const info = this.clientRoom.get(client);
    if (!info || info.isSpectator) return;
    const room = this.rooms.get(info.code);
    const maxP = room?.enabledExpansions.includes('dodge_city') ? 8 : 7;
    if (!room || room.hostId !== info.playerId || room.engine || room.players.length >= maxP) return;
    const botIdx = room.players.filter((p) => p.isBot).length + 1;
    room.players.push({
      id: `bot_${Date.now()}_${botIdx}`,
      userId: null,
      username: `bot_${botIdx}`,
      name: `Máy ${botIdx}`,
      avatarId: 'av_pirate_01',
      isBot: true,
      ready: true,
      client: null,
    });
    this.broadcast(room);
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

  inviteFriend(client, targetUserId) {
    const info = this.clientRoom.get(client);
    if (!info || !targetUserId) return;
    const room = this.rooms.get(info.code);
    if (!room) return;
    const sender = room.players.find((p) => p.id === info.playerId);
    const targetAcc = hubStore.getAccount(targetUserId);
    if (targetAcc?.settings?.invitePref === 'none') {
      return client.sendJson({ type: 'error', message: 'Người chơi này đã tắt lời mời vào phòng.' });
    }
    for (const c of this.clients) {
      if (c.userId === targetUserId) {
        c.sendJson({
          type: 'room_invite',
          roomCode: room.code,
          fromName: sender?.name || 'Thuyền trưởng',
          gameId: room.gameId,
        });
      }
    }
  }

  startGame(client) {
    const info = this.clientRoom.get(client);
    if (!info || info.isSpectator) return { error: 'Bạn chưa ở trong phòng.' };
    const room = this.rooms.get(info.code);
    if (!room || room.hostId !== info.playerId) return { error: 'Chỉ chủ phòng mới được bắt đầu.' };
    const minP = room.enabledExpansions.includes('dodge_city') ? 3 : 4;
    if (room.players.length < minP) {
      return {
        error: `Cần tối thiểu ${minP} người trong phòng để bắt đầu (hiện có ${room.players.length}/${minP}). Hãy mời bạn bè hoặc bấm "+ Bot AI" nếu muốn tập luyện.`,
      };
    }
    const notReady = room.players.filter((p) => !p.isBot && p.id !== room.hostId && !p.ready);
    if (notReady.length > 0) {
      return { error: `Còn ${notReady.length} người chơi chưa bấm Sẵn sàng.` };
    }
    room.matchSaved = false;
    room.engine = new GameEngine(this.catalog, room.players, room.enabledExpansions);
    logger.matchEvent(room.code, 'match_started', { players: room.players.length, expansions: room.enabledExpansions });
    this._driveBots(room);
    this._syncResponseTimer(room);
    this._persistIfFinished(room);
    this.broadcast(room);
    return { ok: true };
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
    const info = this.clientRoom.get(client);
    if (!info) return;
    const room = this.rooms.get(info.code);
    if (!room) return;

    if (msg.type === 'chat_message') {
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
          text: String(msg.text || '').trim().slice(0, 60),
          at: Date.now(),
        };
      }
      if (saved && scope === 'world') this.broadcastWorldChat();
      if (saved && scope === 'room') this.broadcast(room);
      return;
    }

    if (msg.type === 'room_interact') {
      const POKE_ACTIONS = {
        tomato: { emoji: '🍅', labelVi: 'ném cà chua vào' },
        rose:   { emoji: '🌹', labelVi: 'tặng hoa hồng cho' },
        rum:    { emoji: '🍺', labelVi: 'cụng ly Rum với' },
        cannon: { emoji: '💣', labelVi: 'bắn pháo trêu' },
        egg:    { emoji: '🥚', labelVi: 'ném trứng vào' },
        cheer:  { emoji: '👏', labelVi: 'cổ vũ cho' },
      };
      const act = POKE_ACTIONS[msg.actionId];
      if (!act) return;
      const now = Date.now();
      room.interactCooldowns = room.interactCooldowns || {};
      if (now - (room.interactCooldowns[info.playerId] || 0) < 1200) return;
      const sender = room.players.find((p) => p.id === info.playerId) || room.spectators.find((s) => s.id === info.playerId);
      const target = room.players.find((p) => p.id === msg.targetId);
      if (!sender || !target) return;
      room.interactCooldowns[info.playerId] = now;
      const evPayload = {
        type: 'room_interaction',
        roomCode: room.code,
        fromId: sender.id,
        fromName: sender.name,
        targetId: target.id,
        targetName: target.name,
        actionId: msg.actionId,
        emoji: act.emoji,
        labelVi: act.labelVi,
        at: now,
      };
      for (const rec of [...room.players, ...room.spectators]) {
        if (rec.client) {
          try { rec.client.sendJson(evPayload); } catch {}
        }
      }
      return;
    }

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

    let res = { ok: false };
    if (msg.type === 'play_card') {
      res = room.engine.playCard(info.playerId, msg.cardUid, msg.targetId, msg.choice || null);
    } else if (msg.type === 'respond_attack') {
      const cardUid = msg.dodgeCardUid || msg.cardUid || null;
      res = room.engine.respondAttack(info.playerId, cardUid, !cardUid);
    } else if (msg.type === 'barrel_check') {
      res = room.engine.useBarrelCheck(info.playerId);
    } else if (msg.type === 'use_sid_heal') {
      res = room.engine.useSidHeal(info.playerId, msg.uid1, msg.uid2);
    } else if (msg.type === 'choose_draw') {
      res = room.engine.resolveDrawChoice(info.playerId, msg.choice || msg);
    } else if (msg.type === 'save_death') {
      res = room.engine.respondSaveDeath(info.playerId, msg.action || 'accept_death', msg);
    } else if (msg.type === 'end_turn') {
      res = room.engine.endTurn(info.playerId, msg.discardUids || []);
    }

    if (!res.ok && res.error) {
      client.sendJson({ type: 'error', message: res.error });
    }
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

  _syncResponseTimer(room) {
    // 1. Always clear response timer first; re-arm if awaiting_response
    if (room.responseTimer) {
      clearTimeout(room.responseTimer);
      room.responseTimer = null;
    }
    room.responseDeadlineAt = null;

    if (!room.engine || room.engine.phase === 'finished') {
      this._clearTimers(room);
      return;
    }

    if (room.engine.phase === 'awaiting_response' && room.engine.pending?.targetId) {
      // Pause turn timer during reaction window so defender has 12s without draining attacker's clock
      if (room.turnTimer) {
        clearTimeout(room.turnTimer);
        room.turnTimer = null;
      }
      room.turnDeadlineAt = null;
      room._turnTimerKey = null;

      const targetId = room.engine.pending.targetId;
      room.responseDeadlineAt = Date.now() + 12000;
      room.responseTimer = setTimeout(() => {
        room.responseTimer = null;
        if (!room.engine || room.engine.phase !== 'awaiting_response' || room.engine.pending?.targetId !== targetId) return;
        room.engine.forceResolvePendingTimeout();
        this._driveBots(room);
        this._syncResponseTimer(room);
        this._persistIfFinished(room);
        this.broadcast(room);
      }, 12000);
      return;
    }

    // 2. Server-authoritative Turn Timer during 'play' phase for human players (prevents AFK deadlock)
    const cur = room.engine.currentPlayer;
    if (room.engine.phase === 'play' && cur && cur.alive && !cur.isBot) {
      const turnKey = `${room.engine.roundNumber}:${cur.id}`;
      // Preserve existing countdown if the same player is still taking actions in the same turn
      if (room._turnTimerKey === turnKey && room.turnTimer && room.turnDeadlineAt && room.turnDeadlineAt > Date.now() + 500) {
        return;
      }
      if (room.turnTimer) {
        clearTimeout(room.turnTimer);
        room.turnTimer = null;
      }
      const timeoutSec = Math.max(15, Number(room.settings?.turnTimeoutSec || 30));
      const timeoutMs = timeoutSec * 1000;
      room._turnTimerKey = turnKey;
      room.turnDeadlineAt = Date.now() + timeoutMs;
      room.turnTimer = setTimeout(() => {
        room.turnTimer = null;
        room.turnDeadlineAt = null;
        room._turnTimerKey = null;
        if (!room.engine || room.engine.phase !== 'play' || room.engine.currentPlayer?.id !== cur.id) return;
        room.engine.forceEndTurnTimeout();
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
    const mergedPlayers = room.engine.players.map((ep) => {
      const rp = room.players.find((p) => p.id === ep.id);
      return { ...ep, userId: rp?.userId || null };
    });
    const match = hubStore.recordMatch({
      roomCode: room.code,
      gameId: room.gameId,
      expansions: room.enabledExpansions,
      winnerTeam: room.engine.winner?.team || 'unknown',
      winnerLabel: room.engine.winner?.labelVi || '',
      rounds: room.engine.roundNumber,
      players: mergedPlayers,
      events: room.engine.log || [],
    });
    logger.matchEvent(room.code, 'match_finished', { matchId: match.id, winnerTeam: match.winnerTeam, rounds: match.rounds });
  }

  _needsBotAction(room) {
    const eng = room?.engine;
    if (!eng || eng.phase === 'finished') return false;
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
    if (!this._needsBotAction(room)) return;
    // Calm, readable pacing per single bot action so weak phones & players never miss an animation!
    const delayMs = room.engine?.phase === 'awaiting_response' ? 1350 : 1550;
    room.botTimer = setTimeout(() => {
      room.botTimer = null;
      if (!this.rooms.has(room.code) || !room.engine || room.engine.phase === 'finished') return;
      const acted = runBotStep(room.engine);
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
    const room = this.rooms.get(info.code);
    if (!room) return;

    if (info.isSpectator) {
      room.spectators = room.spectators.filter((s) => s.id !== info.playerId);
    } else {
      const p = room.players.find((pl) => pl.id === info.playerId);
      if (p) {
        p.client = null;
        if (room.engine) {
          p.isBot = true;
          const ep = room.engine.players.find((x) => x.id === p.id);
          if (ep) ep.isBot = true;
          this._driveBots(room);
          this._syncResponseTimer(room);
          this._persistIfFinished(room);
        }
        else if (explicitLeave) {
          room.players = room.players.filter((pl) => pl.id !== info.playerId);
        } else {
          // 25s reconnect grace period for abrupt mobile disconnects
          const savedCode = room.code;
          const savedPid = info.playerId;
          setTimeout(() => {
            const liveRoom = this.rooms.get(savedCode);
            if (!liveRoom || liveRoom.engine) return;
            const ghost = liveRoom.players.find((pl) => pl.id === savedPid);
            if (ghost && !ghost.client) {
              liveRoom.players = liveRoom.players.filter((pl) => pl.id !== savedPid);
              this.broadcast(liveRoom);
              this.broadcastRoomsList();
            }
          }, 25000);
        }
      }
      if (room.hostId === info.playerId && room.players.length > 0) {
        const nextHost = room.players.find((pl) => pl.client) || room.players[0];
        room.hostId = nextHost.id;
      }
    }

    if (!room.players.some((pl) => pl.client) && room.spectators.length === 0) {
      this._clearTimers(room);
      this.rooms.delete(room.code);
    } else {
      this.broadcast(room);
    }
  }

  broadcast(room) {
    const now = Date.now();
    const activeBubbles = {};
    for (const [pid, b] of Object.entries(room.bubbles || {})) {
      if (now - b.at < 5500) activeBubbles[pid] = b;
    }
    room.bubbles = activeBubbles;
    const chatMessages = hubStore.getChatMessages('room', room.code, 40);
    const basePayload = {
      type: room.engine ? 'game_state' : 'room_state',
      roomCode: room.code,
      gameId: room.gameId,
      hostId: room.hostId,
      enabledExpansions: room.enabledExpansions,
      roomSettings: room.settings,
      players: room.players.map((pl) => {
        const acc = pl.userId ? hubStore.getAccount(pl.userId) : null;
        return {
          id: pl.id,
          userId: pl.userId || null,
          name: pl.name,
          username: pl.username,
          avatarId: pl.avatarId || acc?.profile?.avatarId || (pl.isBot ? 'av_pirate_01' : 'av_admiral_01'),
          frameId: pl.frameId || acc?.profile?.frameId || 'frame_default',
          nameplateId: pl.nameplateId || acc?.profile?.nameplateId || (pl.id === room.hostId ? 'np_captain_wood' : 'np_default'),
          bio: acc?.profile?.bio || (pl.isBot ? 'Thuyền viên Bot AI tinh nhuệ của Tụ Bàn.' : ''),
          stats: acc?.stats ? { wins: acc.stats.wins || 0, matches: acc.stats.matchesPlayed || acc.stats.matches || 0 } : null,
          isBot: pl.isBot,
          ready: pl.ready,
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
    };
    for (const p of room.players) {
      if (!p.client) continue;
      p.client.sendJson({
        ...basePayload,
        youId: p.id,
        isSpectator: false,
        game: room.engine ? room.engine.getPublicState(p.id) : null,
      });
    }
    for (const sp of room.spectators) {
      sp.client.sendJson({
        ...basePayload,
        youId: sp.id,
        isSpectator: true,
        game: room.engine ? room.engine.getPublicState(null) : null,
      });
    }
    this.broadcastRoomsList();
  }
}
