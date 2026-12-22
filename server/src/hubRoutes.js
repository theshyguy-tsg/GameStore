import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { hubStore } from './db/hubStore.js';
import { extractToken, readJsonBody } from './auth/authRoutes.js';
import { shopService } from './shop/shopService.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const BANNERS_CONFIG_PATH = path.resolve(__dirname, '../../shared/data/hub/banners.json');
const BOX_VARIANTS_PATH = path.resolve(__dirname, '../../shared/data/hub/box-variants.json');

function loadBoxVariants() {
  try {
    if (!fs.existsSync(BOX_VARIANTS_PATH)) return { version: 1, variants: ['base', 'hot', 'new', 'soon'], games: {} };
    return JSON.parse(fs.readFileSync(BOX_VARIANTS_PATH, 'utf8'));
  } catch {
    return { version: 1, variants: ['base', 'hot', 'new', 'soon'], games: {} };
  }
}

function loadHubBanners() {
  try {
    if (!fs.existsSync(BANNERS_CONFIG_PATH)) return { version: 1, autoPlayMs: 6500, slides: [] };
    const raw = JSON.parse(fs.readFileSync(BANNERS_CONFIG_PATH, 'utf8'));
    const now = Date.now();
    const slides = (raw.slides || [])
      .filter((s) => s && s.active !== false)
      .filter((s) => (!s.startAt || Date.parse(s.startAt) <= now) && (!s.endAt || Date.parse(s.endAt) >= now))
      .sort((a, b) => (b.priority || 0) - (a.priority || 0));
    return { version: raw.version || 1, autoPlayMs: raw.autoPlayMs || 6500, slides };
  } catch {
    return { version: 1, autoPlayMs: 6500, slides: [] };
  }
}

export function createHubRoutes(rooms) {
  return async function handleHubRoutes(req, res, pathname, url) {
    if (req.method === 'GET' && pathname === '/api/config/banners') {
      res.end(JSON.stringify({ ok: true, ...loadHubBanners() }));
      return true;
    }

    if (req.method === 'GET' && pathname === '/api/config/boxes') {
      res.end(JSON.stringify({ ok: true, ...loadBoxVariants() }));
      return true;
    }

    if (req.method === 'GET' && pathname === '/api/rooms') {
      const status = url.searchParams.get('status') || 'all';
      res.end(JSON.stringify({ ok: true, rooms: rooms.listRooms(status) }));
      return true;
    }

    if (req.method === 'GET' && pathname === '/api/leaderboard') {
      res.end(JSON.stringify({ ok: true, entries: hubStore.getLeaderboard(20) }));
      return true;
    }

    if (req.method === 'GET' && pathname === '/api/chat/world') {
      res.end(JSON.stringify({ ok: true, messages: hubStore.getChatMessages('world', null, 50) }));
      return true;
    }

    // Authenticated routes below
    if (pathname === '/api/chat/world' && req.method === 'POST') {
      const account = hubStore.getUserByToken(extractToken(req));
      if (!account) { res.statusCode = 401; res.end(JSON.stringify({ ok: false, error: 'Cần đăng nhập.' })); return true; }
      const body = await readJsonBody(req);
      const msg = hubStore.addChatMessage({
        scope: 'world',
        userId: account.user.id,
        displayName: account.profile.displayName,
        text: body.text,
      });
      res.end(JSON.stringify({ ok: Boolean(msg), message: msg }));
      return true;
    }

    if (pathname === '/api/friends' && req.method === 'GET') {
      const account = hubStore.getUserByToken(extractToken(req));
      if (!account) { res.statusCode = 401; res.end(JSON.stringify({ ok: false, error: 'Cần đăng nhập.' })); return true; }
      res.end(JSON.stringify({ ok: true, ...hubStore.getFriendsData(account.user.id) }));
      return true;
    }

    if (pathname === '/api/friends/search' && req.method === 'GET') {
      const account = hubStore.getUserByToken(extractToken(req));
      if (!account) { res.statusCode = 401; res.end(JSON.stringify({ ok: false, error: 'Cần đăng nhập.' })); return true; }
      const q = url.searchParams.get('q') || '';
      res.end(JSON.stringify({ ok: true, users: hubStore.searchUsers(q, account.user.id) }));
      return true;
    }

    if (pathname === '/api/rooms/invite' && req.method === 'POST') {
      const account = hubStore.getUserByToken(extractToken(req));
      if (!account) { res.statusCode = 401; res.end(JSON.stringify({ ok: false, error: 'Cần đăng nhập.' })); return true; }
      const body = await readJsonBody(req);
      const code = String(body.roomCode || '').trim().toUpperCase();
      const targetUserId = String(body.targetUserId || '').trim();
      const room = rooms.rooms.get(code);
      if (!room) { res.statusCode = 404; res.end(JSON.stringify({ ok: false, error: 'Phòng không còn tồn tại.' })); return true; }
      const targetAcc = hubStore.getAccount(targetUserId);
      if (!targetAcc) { res.statusCode = 404; res.end(JSON.stringify({ ok: false, error: 'Không tìm thấy người chơi này.' })); return true; }
      const fromName = account.profile?.displayName || account.user.username;
      rooms.pushToUser(targetUserId, {
        type: 'room_invite',
        roomCode: code,
        fromUserId: account.user.id,
        fromName,
        gameId: room.gameId || 'loan_bien',
        gameName: 'Loạn Biển',
      });
      res.end(JSON.stringify({ ok: true, invitedName: targetAcc.profile?.displayName || targetAcc.user.username }));
      return true;
    }

    if (pathname === '/api/friends/request' && req.method === 'POST') {
      const account = hubStore.getUserByToken(extractToken(req));
      if (!account) { res.statusCode = 401; res.end(JSON.stringify({ ok: false, error: 'Cần đăng nhập.' })); return true; }
      const body = await readJsonBody(req);
      const result = hubStore.sendFriendRequest(account.user.id, body.username);
      if (result.error) { res.statusCode = 400; res.end(JSON.stringify({ ok: false, error: result.error })); return true; }
      res.end(JSON.stringify(result));
      return true;
    }

    if (pathname === '/api/friends/respond' && req.method === 'POST') {
      const account = hubStore.getUserByToken(extractToken(req));
      if (!account) { res.statusCode = 401; res.end(JSON.stringify({ ok: false, error: 'Cần đăng nhập.' })); return true; }
      const body = await readJsonBody(req);
      const result = hubStore.respondFriendRequest(account.user.id, body.requestId, Boolean(body.accept));
      if (result.error) { res.statusCode = 400; res.end(JSON.stringify({ ok: false, error: result.error })); return true; }
      res.end(JSON.stringify(result));
      return true;
    }

    if (pathname === '/api/daily' && req.method === 'GET') {
      const account = hubStore.getUserByToken(extractToken(req));
      if (!account) { res.statusCode = 401; res.end(JSON.stringify({ ok: false, error: 'Cần đăng nhập.' })); return true; }
      res.end(JSON.stringify({ ok: true, daily: hubStore.getDailyStatus(account.user.id) }));
      return true;
    }

    if (pathname === '/api/daily/claim' && req.method === 'POST') {
      const account = hubStore.getUserByToken(extractToken(req));
      if (!account) { res.statusCode = 401; res.end(JSON.stringify({ ok: false, error: 'Cần đăng nhập.' })); return true; }
      const result = hubStore.claimDaily(account.user.id);
      if (result.error) { res.statusCode = 400; res.end(JSON.stringify({ ok: false, error: result.error })); return true; }
      res.end(JSON.stringify(result));
      return true;
    }

    if (pathname === '/api/matches' && req.method === 'GET') {
      const account = hubStore.getUserByToken(extractToken(req));
      if (!account) { res.statusCode = 401; res.end(JSON.stringify({ ok: false, error: 'Cần đăng nhập.' })); return true; }
      res.end(JSON.stringify({ ok: true, matches: hubStore.getRecentMatches(account.user.id, 10) }));
      return true;
    }

    // === Per-Game Cosmetic Shop APIs ===
    if (pathname === '/api/shop/games' && req.method === 'GET') {
      res.end(JSON.stringify({ ok: true, games: shopService.listGames() }));
      return true;
    }

    if (pathname === '/api/shop/catalog' && req.method === 'GET') {
      const gameSlug = url.searchParams.get('game') || 'loan-bien';
      const catalog = shopService.getCatalog(gameSlug);
      if (!catalog) { res.statusCode = 404; res.end(JSON.stringify({ ok: false, error: 'Không tìm thấy cửa hàng cho game này.' })); return true; }
      res.end(JSON.stringify({ ok: true, catalog }));
      return true;
    }

    if (pathname === '/api/shop/loadout' && req.method === 'GET') {
      const account = hubStore.getUserByToken(extractToken(req));
      if (!account) { res.statusCode = 401; res.end(JSON.stringify({ ok: false, error: 'Cần đăng nhập.' })); return true; }
      const gameSlug = url.searchParams.get('game') || null;
      res.end(JSON.stringify({ ok: true, loadout: shopService.getUserLoadout(account.user.id, gameSlug) }));
      return true;
    }

    if (pathname === '/api/shop/purchase' && req.method === 'POST') {
      const account = hubStore.getUserByToken(extractToken(req));
      if (!account) { res.statusCode = 401; res.end(JSON.stringify({ ok: false, error: 'Cần đăng nhập.' })); return true; }
      try {
        const body = await readJsonBody(req);
        const result = shopService.purchaseSkin(account.user.id, body.skinId, body.currency || 'gold');
        res.end(JSON.stringify(result));
      } catch (err) {
        res.statusCode = err.status || 400;
        res.end(JSON.stringify({ ok: false, error: err.message }));
      }
      return true;
    }

    if (pathname === '/api/shop/equip' && req.method === 'POST') {
      const account = hubStore.getUserByToken(extractToken(req));
      if (!account) { res.statusCode = 401; res.end(JSON.stringify({ ok: false, error: 'Cần đăng nhập.' })); return true; }
      try {
        const body = await readJsonBody(req);
        const result = shopService.equipSkin(account.user.id, body.gameId, body.slot, body.skinId);
        res.end(JSON.stringify(result));
      } catch (err) {
        res.statusCode = err.status || 400;
        res.end(JSON.stringify({ ok: false, error: err.message }));
      }
      return true;
    }

    return false;
  };
}
