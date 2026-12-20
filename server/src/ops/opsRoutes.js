import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { hubStore } from '../db/hubStore.js';
import { extractToken, readJsonBody } from '../auth/authRoutes.js';
import { checkRateLimit, getClientIp, isAdminAccount } from '../security/rateLimit.js';
import { logger } from '../logger.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const AVATAR_UPLOAD_DIR = path.resolve(__dirname, '../../../web-preview/assets/uploads/avatars');

function getAvatarDiskStats() {
  try {
    if (!fs.existsSync(AVATAR_UPLOAD_DIR)) return { fileCount: 0, totalBytes: 0, totalMB: 0 };
    const files = fs.readdirSync(AVATAR_UPLOAD_DIR);
    let totalBytes = 0;
    for (const f of files) {
      try { totalBytes += fs.statSync(path.join(AVATAR_UPLOAD_DIR, f)).size; } catch {}
    }
    return {
      fileCount: files.length,
      totalBytes,
      totalMB: Number((totalBytes / (1024 * 1024)).toFixed(2)),
    };
  } catch {
    return { fileCount: 0, totalBytes: 0, totalMB: 0 };
  }
}

export async function handleOpsRoutes(req, res, pathname, rooms) {
  if (req.method === 'GET' && pathname === '/api/dashboard') {
    const token = extractToken(req);
    const account = hubStore.getUserByToken(token);
    if (!account) {
      res.statusCode = 401;
      res.end(JSON.stringify({ ok: false, error: 'Cần đăng nhập.' }));
      return true;
    }
    hubStore.touchSession(token, {
      ip: getClientIp(req),
      userAgent: req.headers['user-agent'] || '',
    });
    const dashboard = hubStore.getPlayerDashboard(account.user.id, token);
    const live = rooms ? rooms.getTelemetrySnapshot() : { onlineConnections: 0, onlineUsers: 0, activeRooms: 0, activeGames: 0 };
    res.end(JSON.stringify({ ok: true, dashboard, live, isAdmin: isAdminAccount(account) }));
    return true;
  }

  if (req.method === 'POST' && pathname === '/api/sessions/revoke-others') {
    const token = extractToken(req);
    const account = hubStore.getUserByToken(token);
    if (!account) {
      res.statusCode = 401;
      res.end(JSON.stringify({ ok: false, error: 'Cần đăng nhập.' }));
      return true;
    }
    const result = hubStore.revokeOtherSessions(account.user.id, token);
    hubStore.addNotification(account.user.id, {
      kind: 'security',
      title: 'Đã đăng xuất thiết bị khác',
      body: `Đã thu hồi ${result.removed} phiên đăng nhập khác.`,
    });
    if (rooms) rooms.pushToUser(account.user.id, { type: 'session_revoked', keepSessionId: result.keepSessionId });
    logger.info('security', 'revoked_other_sessions', { userId: account.user.id, removed: result.removed });
    res.end(JSON.stringify({ ok: true, ...result }));
    return true;
  }

  if (req.method === 'POST' && pathname === '/api/notifications/read-all') {
    const account = hubStore.getUserByToken(extractToken(req));
    if (!account) {
      res.statusCode = 401;
      res.end(JSON.stringify({ ok: false, error: 'Cần đăng nhập.' }));
      return true;
    }
    const count = hubStore.markAllNotificationsRead(account.user.id);
    res.end(JSON.stringify({ ok: true, count }));
    return true;
  }

  if (req.method === 'GET' && pathname === '/api/users/blocked') {
    const account = hubStore.getUserByToken(extractToken(req));
    if (!account) {
      res.statusCode = 401;
      res.end(JSON.stringify({ ok: false, error: 'Cần đăng nhập.' }));
      return true;
    }
    res.end(JSON.stringify({ ok: true, items: hubStore.getBlockedUsers(account.user.id) }));
    return true;
  }

  if (req.method === 'POST' && pathname === '/api/users/block') {
    const account = hubStore.getUserByToken(extractToken(req));
    if (!account) {
      res.statusCode = 401;
      res.end(JSON.stringify({ ok: false, error: 'Cần đăng nhập.' }));
      return true;
    }
    const body = await readJsonBody(req);
    const out = hubStore.blockUser(account.user.id, body.targetUserId);
    if (out.error) { res.statusCode = 400; }
    res.end(JSON.stringify(out.error ? { ok: false, error: out.error } : out));
    return true;
  }

  if (req.method === 'POST' && pathname === '/api/users/unblock') {
    const account = hubStore.getUserByToken(extractToken(req));
    if (!account) {
      res.statusCode = 401;
      res.end(JSON.stringify({ ok: false, error: 'Cần đăng nhập.' }));
      return true;
    }
    const body = await readJsonBody(req);
    res.end(JSON.stringify(hubStore.unblockUser(account.user.id, body.targetUserId)));
    return true;
  }

  if (req.method === 'GET' && pathname === '/api/quests') {
    const account = hubStore.getUserByToken(extractToken(req));
    if (!account) { res.statusCode = 401; res.end(JSON.stringify({ ok: false, error: 'Cần đăng nhập.' })); return true; }
    res.end(JSON.stringify({ ok: true, items: hubStore.getDailyQuests(account.user.id) }));
    return true;
  }

  if (req.method === 'POST' && pathname === '/api/quests/claim') {
    const account = hubStore.getUserByToken(extractToken(req));
    if (!account) { res.statusCode = 401; res.end(JSON.stringify({ ok: false, error: 'Cần đăng nhập.' })); return true; }
    const body = await readJsonBody(req);
    const out = hubStore.claimQuest(account.user.id, body.questId);
    if (out.error) res.statusCode = 400;
    else if (rooms) rooms.syncPlayerProfile(account.user.id, hubStore.getAccount(account.user.id));
    res.end(JSON.stringify(out.error ? { ok: false, error: out.error } : out));
    return true;
  }

  if (req.method === 'GET' && pathname === '/api/achievements') {
    const account = hubStore.getUserByToken(extractToken(req));
    if (!account) { res.statusCode = 401; res.end(JSON.stringify({ ok: false, error: 'Cần đăng nhập.' })); return true; }
    res.end(JSON.stringify({ ok: true, items: hubStore.getAchievements(account.user.id) }));
    return true;
  }

  if (req.method === 'POST' && pathname === '/api/gift/redeem') {
    const account = hubStore.getUserByToken(extractToken(req));
    if (!account) { res.statusCode = 401; res.end(JSON.stringify({ ok: false, error: 'Cần đăng nhập.' })); return true; }
    const rl = checkRateLimit(`gift:${account.user.id}`, 8, 60_000);
    if (!rl.allowed) { res.statusCode = 429; res.end(JSON.stringify({ ok: false, error: `Thử lại sau ${rl.retryAfterSec}s.` })); return true; }
    const body = await readJsonBody(req);
    const out = hubStore.redeemGiftCode(account.user.id, body.code);
    if (out.error) res.statusCode = 400;
    else if (rooms) rooms.syncPlayerProfile(account.user.id, hubStore.getAccount(account.user.id));
    res.end(JSON.stringify(out.error ? { ok: false, error: out.error } : out));
    return true;
  }

  const replayMatch = pathname.match(/^\/api\/matches\/([a-zA-Z0-9-]+)\/replay$/);
  if (req.method === 'GET' && replayMatch) {
    const replay = hubStore.getMatchReplay(replayMatch[1]);
    if (!replay) { res.statusCode = 404; res.end(JSON.stringify({ ok: false, error: 'Không tìm thấy Replay trận đấu.' })); return true; }
    res.end(JSON.stringify({ ok: true, replay }));
    return true;
  }

  if (req.method === 'GET' && pathname === '/api/presets') {
    const account = hubStore.getUserByToken(extractToken(req));
    if (!account) { res.statusCode = 401; res.end(JSON.stringify({ ok: false, error: 'Cần đăng nhập.' })); return true; }
    res.end(JSON.stringify({ ok: true, items: hubStore.getRoomPresets(account.user.id) }));
    return true;
  }

  if (req.method === 'POST' && pathname === '/api/presets') {
    const account = hubStore.getUserByToken(extractToken(req));
    if (!account) { res.statusCode = 401; res.end(JSON.stringify({ ok: false, error: 'Cần đăng nhập.' })); return true; }
    const body = await readJsonBody(req);
    const out = hubStore.saveRoomPreset(account.user.id, body);
    if (out.error) res.statusCode = 400;
    res.end(JSON.stringify(out.error ? { ok: false, error: out.error } : out));
    return true;
  }

  if (req.method === 'POST' && pathname === '/api/presets/delete') {
    const account = hubStore.getUserByToken(extractToken(req));
    if (!account) { res.statusCode = 401; res.end(JSON.stringify({ ok: false, error: 'Cần đăng nhập.' })); return true; }
    const body = await readJsonBody(req);
    res.end(JSON.stringify(hubStore.deleteRoomPreset(account.user.id, body.presetId)));
    return true;
  }

  if (req.method === 'GET' && pathname === '/api/shop') {
    const account = hubStore.getUserByToken(extractToken(req));
    if (!account) { res.statusCode = 401; res.end(JSON.stringify({ ok: false, error: 'Cần đăng nhập.' })); return true; }
    res.end(JSON.stringify({ ok: true, items: hubStore.getShopCatalog(account.user.id), coins: account.user.coins }));
    return true;
  }

  if (req.method === 'POST' && pathname === '/api/shop/buy') {
    const account = hubStore.getUserByToken(extractToken(req));
    if (!account) { res.statusCode = 401; res.end(JSON.stringify({ ok: false, error: 'Cần đăng nhập.' })); return true; }
    const body = await readJsonBody(req);
    const out = hubStore.purchaseShopItem(account.user.id, body.itemId);
    if (out.error) res.statusCode = 400;
    else if (rooms) rooms.syncPlayerProfile(account.user.id, hubStore.getAccount(account.user.id));
    res.end(JSON.stringify(out.error ? { ok: false, error: out.error } : out));
    return true;
  }

  if (req.method === 'GET' && pathname === '/api/clans') {
    res.end(JSON.stringify({ ok: true, items: hubStore.listClans() }));
    return true;
  }

  if (req.method === 'GET' && pathname === '/api/clans/mine') {
    const account = hubStore.getUserByToken(extractToken(req));
    if (!account) { res.statusCode = 401; res.end(JSON.stringify({ ok: false, error: 'Cần đăng nhập.' })); return true; }
    res.end(JSON.stringify({ ok: true, clan: hubStore.getMyClan(account.user.id) }));
    return true;
  }

  if (req.method === 'POST' && pathname === '/api/clans/create') {
    const account = hubStore.getUserByToken(extractToken(req));
    if (!account) { res.statusCode = 401; res.end(JSON.stringify({ ok: false, error: 'Cần đăng nhập.' })); return true; }
    const body = await readJsonBody(req);
    const out = hubStore.createClan(account.user.id, body);
    if (out.error) res.statusCode = 400;
    res.end(JSON.stringify(out.error ? { ok: false, error: out.error } : out));
    return true;
  }

  if (req.method === 'POST' && pathname === '/api/clans/join') {
    const account = hubStore.getUserByToken(extractToken(req));
    if (!account) { res.statusCode = 401; res.end(JSON.stringify({ ok: false, error: 'Cần đăng nhập.' })); return true; }
    const body = await readJsonBody(req);
    const out = hubStore.joinClan(account.user.id, body.clanId);
    if (out.error) res.statusCode = 400;
    res.end(JSON.stringify(out.error ? { ok: false, error: out.error } : out));
    return true;
  }

  if (req.method === 'POST' && pathname === '/api/clans/leave') {
    const account = hubStore.getUserByToken(extractToken(req));
    if (!account) { res.statusCode = 401; res.end(JSON.stringify({ ok: false, error: 'Cần đăng nhập.' })); return true; }
    const out = hubStore.leaveClan(account.user.id);
    if (out.error) res.statusCode = 400;
    res.end(JSON.stringify(out.error ? { ok: false, error: out.error } : out));
    return true;
  }

  if (req.method === 'GET' && pathname === '/api/dm/conversations') {
    const account = hubStore.getUserByToken(extractToken(req));
    if (!account) { res.statusCode = 401; res.end(JSON.stringify({ ok: false, error: 'Cần đăng nhập.' })); return true; }
    res.end(JSON.stringify({ ok: true, items: hubStore.getDmConversations(account.user.id) }));
    return true;
  }

  if (req.method === 'GET' && pathname === '/api/dm/messages') {
    const account = hubStore.getUserByToken(extractToken(req));
    if (!account) { res.statusCode = 401; res.end(JSON.stringify({ ok: false, error: 'Cần đăng nhập.' })); return true; }
    const u = new URL(req.url || '/', 'http://localhost');
    const peerId = u.searchParams.get('peerId') || '';
    const limit = Number(u.searchParams.get('limit') || 50);
    res.end(JSON.stringify({ ok: true, items: hubStore.getDirectMessages(account.user.id, peerId, limit) }));
    return true;
  }

  if (req.method === 'POST' && pathname === '/api/dm/send') {
    const account = hubStore.getUserByToken(extractToken(req));
    if (!account) { res.statusCode = 401; res.end(JSON.stringify({ ok: false, error: 'Cần đăng nhập.' })); return true; }
    const rl = checkRateLimit(`dm:${account.user.id}`, 20, 60_000);
    if (!rl.allowed) { res.statusCode = 429; res.end(JSON.stringify({ ok: false, error: `Gửi tin quá nhanh. Thử lại sau ${rl.retryAfterSec}s.` })); return true; }
    const body = await readJsonBody(req);
    const out = hubStore.sendDirectMessage(account.user.id, body.toUserId, body.text);
    if (out.error) res.statusCode = 400;
    else if (rooms) {
      rooms.pushToUser(body.toUserId, { type: 'dm_received', message: out.message });
      rooms.pushToUser(account.user.id, { type: 'dm_received', message: out.message });
    }
    res.end(JSON.stringify(out.error ? { ok: false, error: out.error } : out));
    return true;
  }

  if (req.method === 'POST' && pathname === '/api/reports') {
    const account = hubStore.getUserByToken(extractToken(req));
    if (!account) {
      res.statusCode = 401;
      res.end(JSON.stringify({ ok: false, error: 'Cần đăng nhập.' }));
      return true;
    }
    const rl = checkRateLimit(`report:${account.user.id}`, 5, 10 * 60_000);
    if (!rl.allowed) {
      res.statusCode = 429;
      res.end(JSON.stringify({ ok: false, error: `Gửi báo cáo quá nhanh. Thử lại sau ${rl.retryAfterSec}s.` }));
      return true;
    }
    const body = await readJsonBody(req);
    const out = hubStore.createReport({
      reporterId: account.user.id,
      targetUserId: body.targetUserId,
      reason: body.reason,
      detail: body.detail,
    });
    if (out.error) { res.statusCode = 400; }
    res.end(JSON.stringify(out.error ? { ok: false, error: out.error } : out));
    return true;
  }

  // === Admin / Owner Only Ops Routes (RBAC enforced) ===
  if (pathname.startsWith('/api/ops/')) {
    const account = hubStore.getUserByToken(extractToken(req));
    if (!account) {
      res.statusCode = 401;
      res.end(JSON.stringify({ ok: false, error: 'Cần đăng nhập.' }));
      return true;
    }
    if (!isAdminAccount(account)) {
      res.statusCode = 403;
      res.end(JSON.stringify({ ok: false, error: 'Chỉ quản trị viên (Gmail chủ host) mới có quyền truy cập mục Hệ thống.' }));
      return true;
    }

    if (req.method === 'GET' && pathname === '/api/ops/telemetry') {
      const mem = process.memoryUsage();
      const avatarDisk = getAvatarDiskStats();
      const backups = hubStore.getBackupInfo();
      const live = rooms ? rooms.getTelemetrySnapshot() : { onlineConnections: 0, onlineUsers: 0, activeRooms: 0, activeGames: 0 };
      res.end(JSON.stringify({
        ok: true,
        telemetry: {
          uptimeSec: Math.round(process.uptime()),
          nodeVersion: process.version,
          cpuCount: os.cpus().length,
          memoryMB: {
            rss: Number((mem.rss / (1024 * 1024)).toFixed(1)),
            heapUsed: Number((mem.heapUsed / (1024 * 1024)).toFixed(1)),
          },
          avatarDisk,
          backups,
          db: hubStore.getDbStats(),
          live,
          databaseMode: process.env.DATABASE_URL ? 'neon_postgres' : 'local_json',
        },
      }));
      return true;
    }

    if (req.method === 'POST' && pathname === '/api/ops/backup') {
      const rl = checkRateLimit(`backup:${account.user.id}`, 3, 60_000);
      if (!rl.allowed) {
        res.statusCode = 429;
        res.end(JSON.stringify({ ok: false, error: `Chờ ${rl.retryAfterSec}s trước khi sao lưu lại.` }));
        return true;
      }
      const cleanup = hubStore.cleanupExpired();
      const orphans = hubStore.cleanupOrphanAvatars(AVATAR_UPLOAD_DIR);
      const backup = hubStore.createBackupSnapshot('manual');
      logger.info('ops', 'manual_backup_created', { filename: backup.filename, removedSessions: cleanup.removedSessions, orphanAvatars: orphans.removed });
      res.end(JSON.stringify({ ok: true, backup, cleanup, orphans }));
      return true;
    }

    if (req.method === 'GET' && pathname === '/api/ops/reports') {
      res.end(JSON.stringify({ ok: true, items: hubStore.listReports(50) }));
      return true;
    }

    if (req.method === 'POST' && pathname === '/api/ops/reports/resolve') {
      const body = await readJsonBody(req);
      const out = hubStore.resolveReport(body.reportId, body.status);
      if (out.error) res.statusCode = 404;
      res.end(JSON.stringify(out.error ? { ok: false, error: out.error } : out));
      return true;
    }

    if (req.method === 'GET' && pathname === '/api/ops/gift') {
      res.end(JSON.stringify({ ok: true, items: hubStore.listGiftCodes() }));
      return true;
    }

    if (req.method === 'POST' && pathname === '/api/ops/gift/create') {
      const body = await readJsonBody(req);
      const out = hubStore.createGiftCode({
        code: body.code,
        rewardCoins: body.rewardCoins,
        maxUses: body.maxUses,
        expiresAt: body.expiresAt,
        createdBy: account.user.id,
      });
      if (out.error) res.statusCode = 400;
      res.end(JSON.stringify(out.error ? { ok: false, error: out.error } : out));
      return true;
    }
  }

  return false;
}
