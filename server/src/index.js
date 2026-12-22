import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadCatalog } from './dataLoader.js';
import { loadGameModules } from './gameRegistry.js';
import { attachWebSocket } from './wsServer.js';
import { RoomManager } from './roomManager.js';
import { handleAuthRoutes, extractToken } from './auth/authRoutes.js';
import { handleProfileRoutes } from './profile/profileRoutes.js';
import { handleOpsRoutes, AVATAR_UPLOAD_DIR } from './ops/opsRoutes.js';
import { createHubRoutes } from './hubRoutes.js';
import { checkRateLimit, getClientIp, isAdminAccount } from './security/rateLimit.js';
import { hubStore } from './db/hubStore.js';
import { runSimulation } from './simulator.js';
import { logger } from './logger.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ENV_FILE = path.resolve(__dirname, '../.env');
if (fs.existsSync(ENV_FILE)) {
  for (const rawLine of fs.readFileSync(ENV_FILE, 'utf8').split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eq = line.indexOf('=');
    if (eq === -1) continue;
    const k = line.slice(0, eq).trim();
    const v = line.slice(eq + 1).trim().replace(/^["']|["']$/g, '');
    if (k && process.env[k] === undefined) process.env[k] = v;
  }
}
const WEB_DIR = path.resolve(__dirname, '../../web-preview');
const PORT = Number(process.env.PORT || 8080);

const catalog = loadCatalog();
const gameModules = loadGameModules();
const rooms = new RoomManager(catalog);
const handleHubRoutes = createHubRoutes(rooms);

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
};

function serveStatic(req, res, pathname) {
  const safePath = pathname === '/' ? '/index.html' : pathname;
  const fullPath = path.join(WEB_DIR, path.normalize(safePath).replace(/^(\.\.(\/|\\|$))+/, ''));
  if (!fullPath.startsWith(WEB_DIR) || !fs.existsSync(fullPath) || fs.statSync(fullPath).isDirectory()) {
    return false;
  }
  const ext = path.extname(fullPath);
  res.setHeader('Content-Type', MIME[ext] || 'application/octet-stream');
  if (ext === '.html' || ext === '.js' || ext === '.css' || ext === '.json') {
    res.setHeader('Cache-Control', 'no-store, must-revalidate');
  } else {
    res.setHeader('Cache-Control', 'public, max-age=0, must-revalidate');
  }
  const stream = fs.createReadStream(fullPath);
  stream.on('error', () => {
    if (!res.headersSent) res.statusCode = 500;
    res.end('Internal server error');
  });
  stream.pipe(res);
  return true;
}

const ALLOWED_ORIGINS = (process.env.ALLOWED_ORIGINS || '')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);

const server = http.createServer(async (req, res) => {
  const origin = req.headers.origin;
  if (ALLOWED_ORIGINS.length === 0) {
    res.setHeader('Access-Control-Allow-Origin', '*');
  } else if (origin && ALLOWED_ORIGINS.includes(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
  }
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, OPTIONS');

  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    res.end();
    return;
  }

  const url = new URL(req.url || '/', `http://localhost:${PORT}`);
  const pathname = url.pathname;

  if (pathname.startsWith('/api/') || pathname === '/health') {
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    try {
      if (pathname === '/health') {
        res.end(JSON.stringify({ ok: true, service: 'loan-bien-hub', games: gameModules.length, expansions: catalog.expansions.length }));
        return;
      }
      if (pathname === '/api/games') {
        res.end(JSON.stringify({ ok: true, games: gameModules }));
        return;
      }
      if (pathname === '/api/catalog') {
        res.end(JSON.stringify(catalog));
        return;
      }
      if (pathname === '/api/logs') {
        const account = hubStore.getUserByToken(extractToken(req));
        if (!isAdminAccount(account)) {
          res.statusCode = 403;
          res.end(JSON.stringify({ ok: false, error: 'Chỉ quản trị viên mới có quyền xem logs hệ thống.' }));
          return;
        }
        res.end(JSON.stringify({ logs: logger.getRecent(100) }));
        return;
      }
      if (pathname === '/api/simulate') {
        const account = hubStore.getUserByToken(extractToken(req));
        if (!isAdminAccount(account)) {
          res.statusCode = 403;
          res.end(JSON.stringify({ ok: false, error: 'Chỉ quản trị viên mới có quyền chạy mô phỏng.' }));
          return;
        }
        const rl = checkRateLimit(`simulate:${getClientIp(req)}`, 2, 60_000);
        if (!rl.allowed) {
          res.statusCode = 429;
          res.end(JSON.stringify({ ok: false, error: `Chờ ${rl.retryAfterSec}s trước khi chạy lại.` }));
          return;
        }
        const matches = Number(url.searchParams.get('matches') || 20);
        const players = Number(url.searchParams.get('players') || 6);
        const report = runSimulation(catalog, { matches, playerCount: players });
        res.end(JSON.stringify({ ok: true, report }));
        return;
      }
      if (pathname === '/api/voice/config') {
        res.end(JSON.stringify({
          ok: true,
          livekitConfigured: Boolean(process.env.LIVEKIT_URL),
          mode: process.env.LIVEKIT_URL ? 'livekit_sfu' : 'local_mic_test',
        }));
        return;
      }
      if (await handleAuthRoutes(req, res, pathname)) return;
      if (await handleProfileRoutes(req, res, pathname, rooms)) return;
      if (await handleOpsRoutes(req, res, pathname, rooms)) return;
      if (await handleHubRoutes(req, res, pathname, url)) return;

      res.statusCode = 404;
      res.end(JSON.stringify({ ok: false, error: 'Not found' }));
    } catch (err) {
      res.statusCode = 400;
      res.end(JSON.stringify({ ok: false, error: err.message || 'Bad request' }));
    }
    return;
  }

  if (serveStatic(req, res, pathname)) return;
  res.statusCode = 404;
  res.end('Not found');
});

attachWebSocket(server, (client, req) => {
  // Resolve authenticated user from WS handshake query (?token=...) if provided
  try {
    const wsUrl = new URL(req?.url || '/ws', `http://localhost:${PORT}`);
    const handshakeToken = wsUrl.searchParams.get('token');
    if (handshakeToken) {
      const acc = hubStore.getUserByToken(handshakeToken);
      if (acc?.user?.id) client.userId = acc.user.id;
    }
  } catch {
    // ignore malformed URL
  }
  rooms.registerClient(client);
  client.on('message', (raw) => {
    try {
      const msg = JSON.parse(raw);
      // Only trust session token, never raw msg.userId (prevents WS identity spoofing)
      if (typeof msg.token === 'string' && msg.token.trim()) {
        const acc = hubStore.getUserByToken(msg.token.trim());
        if (acc?.user?.id && client.userId !== acc.user.id) {
          client.userId = acc.user.id;
          rooms.broadcastPresence();
        }
      }
      const safeMsg = { ...msg, userId: client.userId || undefined };
      if (msg.type === 'create_room') {
        const res = rooms.createRoom(client, safeMsg);
        client.sendJson({ type: 'joined', ...res });
      } else if (msg.type === 'join_room') {
        const res = rooms.joinRoom(client, msg.code, safeMsg);
        if (res.error) client.sendJson({ type: 'error', message: res.error });
        else client.sendJson({ type: 'joined', ...res });
      } else if (msg.type === 'toggle_expansion') {
        rooms.toggleExpansion(client, msg.expansionId);
      } else if (msg.type === 'update_room_settings') {
        rooms.updateRoomSettings(client, msg.settings);
      } else if (msg.type === 'add_bot') {
        rooms.addBot(client);
      } else if (msg.type === 'remove_bot' || msg.type === 'kick_player') {
        rooms.kickPlayer(client, msg.botId || msg.targetId);
      } else if (msg.type === 'toggle_ready') {
        rooms.toggleReady(client);
      } else if (msg.type === 'toggle_privacy') {
        rooms.togglePrivacy(client);
      } else if (msg.type === 'invite_friend') {
        rooms.inviteFriend(client, msg.targetUserId);
      } else if (msg.type === 'start_game') {
        const res = rooms.startGame(client);
        if (res?.error) client.sendJson({ type: 'error', message: res.error });
      } else {
        rooms.handleAction(client, msg);
      }
    } catch {
      client.sendJson({ type: 'error', message: 'Invalid JSON payload' });
    }
  });

  client.on('close', () => {
    rooms.unregisterClient(client);
    rooms.removeClient(client);
  });
});

server.listen(PORT, () => {
  // Phase 3 Automation: initial cleanup + daily backup snapshot if none yet
  try {
    const clean = hubStore.cleanupExpired();
    const bInfo = hubStore.getBackupInfo();
    if (bInfo.count === 0) hubStore.createBackupSnapshot('boot');
    logger.info('ops', 'startup_maintenance', { removedSessions: clean.removedSessions, backups: hubStore.getBackupInfo().count });
  } catch (err) {
    logger.info('ops', 'startup_maintenance_error', { error: err.message });
  }
  setInterval(() => {
    try {
      const clean = hubStore.cleanupExpired();
      const orphans = hubStore.cleanupOrphanAvatars(AVATAR_UPLOAD_DIR);
      if (clean.removedSessions > 0 || orphans.removed > 0) {
        logger.info('ops', 'auto_cleanup', { ...clean, orphanAvatars: orphans.removed });
      }
    } catch {}
  }, 60 * 60 * 1000).unref();
  setInterval(() => {
    try {
      const b = hubStore.createBackupSnapshot('daily');
      logger.info('ops', 'auto_backup', b);
    } catch {}
  }, 24 * 60 * 60 * 1000).unref();

  logger.info('hub', 'server_started', { port: PORT, games: gameModules.length });
  console.log(`Loạn Biển Hub running at http://localhost:${PORT}`);
  console.log(`  - Web Hub UI:  http://localhost:${PORT}/`);
  console.log(`  - Games API:   http://localhost:${PORT}/api/games`);
  console.log(`  - Catalog API: http://localhost:${PORT}/api/catalog`);
  console.log(`  - Logs API:    http://localhost:${PORT}/api/logs`);
  console.log(`  - WebSocket:   ws://localhost:${PORT}/ws`);
});
