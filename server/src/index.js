import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadCatalog } from './dataLoader.js';
import { loadGameModules } from './gameRegistry.js';
import { attachWebSocket, keepAlive } from './wsServer.js';
import { createStatic } from './staticFiles.js';
import { DesignSync } from './designSync.js';
import { RoomManager } from './roomManager.js';
import { Realtime } from './realtime.js';
import { watchModeration } from './moderation.js';
import { sepay, vipEvents } from './shop/shopService.js';
import { store } from './db/store.js';
import { AVATAR_UPLOAD_DIR } from './storage/avatarFiles.js';
import { sweepVoiceNotes } from './storage/voiceNotes.js';
import { backups } from './storage/backups.js';
import { createApi } from './api/router.js';
import { connectSocket } from './api/socket.js';
import { hubStore } from './db/hubStore.js';
import { shopService } from './shop/shopService.js';
import { logger, rotateLog } from './logger.js';
import { Traffic } from './traffic.js';
import { studioGate } from './studioGate.js';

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
const designSync = new DesignSync(catalog);
const gameModules = loadGameModules();
const rooms = new RoomManager(catalog);
const realtime = new Realtime(rooms);
const traffic = new Traffic(rooms, hubStore);
rooms.onTraffic = () => traffic.sample();
designSync.watch(rooms);
const api = createApi({ rooms, catalog, gameModules });

const serveStatic = createStatic(WEB_DIR);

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

  if (pathname.startsWith('/api/') || pathname === '/health') return api(req, res, url);

  if (studioGate(req, res, url)) return;
  if (await serveStatic(req, res, pathname).catch(() => false)) return;
  if (res.headersSent) return;
  res.statusCode = 404;
  res.end('Not found');
});

attachWebSocket(server, connectSocket({ rooms, designSync }));

const restoredRooms = rooms.restore();
if (restoredRooms.length) logger.info('room', 'rooms_restored', { codes: restoredRooms });
realtime.watchContent();
setInterval(() => sepay.catchUp(), 60_000).unref(); // bù đơn nạp khi tin báo của SePay không tới được
setTimeout(() => sepay.catchUp({ force: true }), 5000).unref();
vipEvents.changed = () => rooms.broadcastAll({ type: 'vip_updated' });
watchModeration(rooms);

keepAlive(() => rooms.clients);

let stopping = false;
/** Ghi mọi thứ xuống đĩa rồi mới thoát. Bàn đang chơi mở lại đúng chỗ khi máy chủ lên lại. */
function shutdown(code, notice) {
  if (stopping) return;
  stopping = true;
  const step = (fn) => { try { fn(); } catch (err) { logger.fatal('ops', 'shutdown_step', { error: err.message }); } };
  if (notice) step(() => rooms.broadcastAll({ type: 'server_restarting' }));
  step(() => rooms.clock.commit());
  step(() => rooms.flush());
  step(() => store.saveAll());
  step(() => store.close());
  setTimeout(() => process.exit(code), 150);
}
for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP', 'SIGBREAK']) process.on(signal, () => shutdown(0, true));
if (process.channel) process.on('disconnect', () => shutdown(0, true)); // người gác đã đóng
process.on('uncaughtException', (err) => {
  logger.fatal('ops', 'crash', { error: err.message, stack: String(err.stack).slice(0, 2000) });
  console.error(err);
  shutdown(1, true);
});
process.on('unhandledRejection', (err) => logger.error('ops', 'unhandled_rejection', { error: err?.message || String(err), stack: String(err?.stack || '').slice(0, 2000) }));

const mergedGold = shopService.mergeLegacyGold();
if (mergedGold.length) logger.info('shop', 'legacy_gold_merged', { accounts: mergedGold.length });

server.listen(PORT, () => {
  try {
    const clean = hubStore.cleanupExpired();
    sweepVoiceNotes();
    backups.tick('boot'); // chỉ chụp khi bản gần nhất đã quá 6 giờ, xem db/backup.js
    logger.info('ops', 'startup_maintenance', { removedSessions: clean.removedSessions, backups: backups.info().count });
  } catch (err) {
    logger.info('ops', 'startup_maintenance_error', { error: err.message });
  }
  setInterval(() => {
    rooms.clock.commit();
    traffic.tick();
    store.saveAll();
  }, 60_000).unref();
  setInterval(() => {
    try {
      rotateLog();
      const clean = hubStore.cleanupExpired();
      const orphans = hubStore.cleanupOrphanAvatars(AVATAR_UPLOAD_DIR);
      const voice = sweepVoiceNotes();
      hubStore.sweepVanished();
      if (clean.removedSessions > 0 || orphans.removed > 0 || voice.removed > 0) {
        logger.info('ops', 'auto_cleanup', { ...clean, orphanAvatars: orphans.removed, voiceNotes: voice });
      }
    } catch {}
  }, 60 * 60 * 1000).unref();
  setInterval(() => backups.tick(), 10 * 60_000).unref();

  hubStore.announceLaunches(gameModules);
  logger.info('hub', 'server_started', { port: PORT, games: gameModules.length });
  console.log(`Loạn Biển Hub running at http://localhost:${PORT}`);
  console.log(`  - Web Hub UI:  http://localhost:${PORT}/`);
  console.log(`  - Games API:   http://localhost:${PORT}/api/games`);
  console.log(`  - Catalog API: http://localhost:${PORT}/api/catalog`);
  console.log(`  - Logs API:    http://localhost:${PORT}/api/logs`);
  console.log(`  - WebSocket:   ws://localhost:${PORT}/ws`);
});
