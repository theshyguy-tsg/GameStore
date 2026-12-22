import { hubStore } from './db/hubStore.js';
import { extractToken, readJsonBody } from './auth/authRoutes.js';
import { checkRateLimit } from './security/rateLimit.js';

export function createHubRoutes(rooms) {
  return async function handleHubRoutes(req, res, pathname, url) {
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
      const rl = checkRateLimit(`worldchat:${account.user.id}`, 8, 15_000);
      if (!rl.allowed) {
        res.statusCode = 429;
        res.end(JSON.stringify({ ok: false, error: `Bạn nhắn quá nhanh. Thử lại sau ${rl.retryAfterSec}s.` }));
        return true;
      }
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

    return false;
  };
}
