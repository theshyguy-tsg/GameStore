/** Vận hành: chỉ chủ game dùng được. Số liệu máy chủ, sao lưu, tố cáo, mã quà, nhật ký. */
import os from 'node:os';
import { hubStore } from '../db/hubStore.js';
import { avatarDiskStats, AVATAR_UPLOAD_DIR } from '../storage/avatarFiles.js';
import { backups } from '../storage/backups.js';
import { logger } from '../logger.js';
import { runSimulation } from '../simulator.js';
import { fail } from './http.js';

const MB = (n) => Number((n / (1024 * 1024)).toFixed(1));

function telemetry({ rooms }) {
  const mem = process.memoryUsage();
  return {
    telemetry: {
      uptimeSec: Math.round(process.uptime()),
      nodeVersion: process.version,
      cpuCount: os.cpus().length,
      memoryMB: { rss: MB(mem.rss), heapUsed: MB(mem.heapUsed) },
      avatarDisk: avatarDiskStats(),
      backups: backups.info(),
      db: hubStore.getDbStats(),
      live: rooms.getTelemetrySnapshot(),
      databaseMode: process.env.DATABASE_URL ? 'neon_postgres' : 'sqlite',
    },
  };
}

function backup() {
  const cleanup = hubStore.cleanupExpired();
  const orphans = hubStore.cleanupOrphanAvatars(AVATAR_UPLOAD_DIR);
  const file = backups.take('manual');
  logger.info('ops', 'manual_backup_created', { filename: file.filename, removedSessions: cleanup.removedSessions, orphanAvatars: orphans.removed });
  return { backup: file, cleanup, orphans };
}

export default {
  id: 'ops',
  nameVi: 'Vận hành',
  routes: {
    'GET /api/ops/telemetry': { who: 'admin', about: 'Sức khỏe máy chủ', run: telemetry },
    'POST /api/ops/backup': { who: 'admin', limit: [3, 60, 'Vừa sao lưu xong.'], about: 'Dọn dẹp và sao lưu ngay', run: backup },
    'GET /api/ops/reports': { who: 'admin', about: 'Tố cáo đang chờ', run: () => ({ items: hubStore.listReports(50) }) },
    'POST /api/ops/reports/resolve': {
      who: 'admin', about: 'Xử lý tố cáo (reportId, status)',
      run({ body }) {
        const out = hubStore.resolveReport(body.reportId, body.status);
        if (out.error) throw fail(404, out.error);
        return out;
      },
    },
    'GET /api/ops/device-reports': {
      who: 'admin', about: 'Báo cáo đồ họa thiết bị từ người chơi (status, limit)',
      run: ({ query }) => ({ items: hubStore.listDeviceReports({ status: query.get('status') || null, limit: Number(query.get('limit') || 50) }) }),
    },
    'POST /api/ops/device-reports/resolve': {
      who: 'admin', about: 'Cập nhật trạng thái báo cáo đồ họa (code, status, note)',
      run({ body }) {
        const out = hubStore.resolveDeviceReport(body.code, body.status || 'resolved', body.note || '');
        if (out.error) throw fail(400, out.error);
        return out;
      },
    },
    'GET /api/ops/announcements': {
      who: 'admin', about: 'Danh sách tin tức/thông báo chung toàn sảnh',
      run: () => ({ items: hubStore.listAnnouncements() }),
    },
    'POST /api/ops/announcements/save': {
      who: 'admin', about: 'Tạo hoặc cập nhật thông báo chung (id, title, preview, status, date)',
      run({ me, body }) {
        const out = hubStore.upsertAnnouncement(body, me);
        if (out.error) throw fail(400, out.error);
        return out;
      },
    },
    'POST /api/ops/announcements/delete': {
      who: 'admin', about: 'Xóa thông báo chung (id)',
      run({ body }) {
        const out = hubStore.deleteAnnouncement(body.id);
        if (out.error) throw fail(404, out.error);
        return out;
      },
    },
    'GET /api/ops/bans': {
      who: 'admin', about: 'Danh sách lệnh cấm tài khoản / IP (active, type, limit)',
      run: ({ query }) => ({ items: hubStore.listBans({ activeOnly: query.get('active') === '1', type: query.get('type') || null, limit: Number(query.get('limit') || 100) }) }),
    },
    'POST /api/ops/bans/create': {
      who: 'admin', about: 'Cấm tài khoản hoặc IP (type, target, reason, durationHours)',
      run({ me, body }) {
        const out = hubStore.createBan({ type: body.type, target: body.target, reason: body.reason, durationHours: body.durationHours, createdBy: me });
        if (out.error) throw fail(400, out.error);
        return out;
      },
    },
    'POST /api/ops/bans/lift': {
      who: 'admin', about: 'Gỡ lệnh cấm (id)',
      run({ me, body }) {
        const out = hubStore.liftBan(body.id, me);
        if (out.error) throw fail(404, out.error);
        return out;
      },
    },
    'GET /api/ops/warnings': {
      who: 'admin', about: 'Lịch sử nhắc nhở người chơi (userId, limit)',
      run: ({ query }) => ({ items: hubStore.listWarnings({ userId: query.get('userId') || null, limit: Number(query.get('limit') || 100) }) }),
    },
    'POST /api/ops/warnings/create': {
      who: 'admin', about: 'Gửi nhắc nhở/cảnh cáo (userId, reason)',
      run({ me, body }) {
        const out = hubStore.addWarning({ userId: body.userId, reason: body.reason, createdBy: me });
        if (out.error) throw fail(400, out.error);
        return out;
      },
    },
    'POST /api/ops/economy/sapphire': {
      who: 'admin', about: 'Điều chỉnh số dư Lam Ngọc/Sapphire (userId, delta, reason, refId)',
      run({ body }) {
        const delta = Number(body.delta);
        if (!Number.isSafeInteger(delta) || delta === 0) throw fail(400, 'Số Lam Ngọc thay đổi phải là số nguyên khác 0.');
        const balance = hubStore.adjustSapphire(String(body.userId || '').trim(), delta, String(body.reason || 'admin_adjust').slice(0, 120), body.refId || null);
        return { balance };
      },
    },
    'GET /api/ops/gift': { who: 'admin', about: 'Mã quà đã tạo', run: () => ({ items: hubStore.listGiftCodes() }) },
    'POST /api/ops/gift/create': {
      who: 'admin', about: 'Tạo mã quà (code, rewardCoins, maxUses, expiresAt)',
      run: ({ me, body }) => hubStore.createGiftCode({ code: body.code, rewardCoins: body.rewardCoins, maxUses: body.maxUses, expiresAt: body.expiresAt, createdBy: me }),
    },
    'GET /api/logs': { who: 'admin', about: '100 dòng nhật ký gần nhất', run: () => ({ logs: logger.getRecent(100) }) },
    'GET /api/simulate': {
      who: 'admin', limit: [2, 60, 'Vừa chạy mô phỏng.'], about: 'Cho máy tự đánh để đo cân bằng (matches, players)',
      run: ({ catalog, query }) => ({ report: runSimulation(catalog, { matches: Number(query.get('matches') || 20), playerCount: Number(query.get('players') || 6) }) }),
    },
  },
};
