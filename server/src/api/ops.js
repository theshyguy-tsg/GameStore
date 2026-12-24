/** Vận hành: chỉ chủ game dùng được. Số liệu máy chủ, sao lưu, tố cáo, mã quà, nhật ký. */
import os from 'node:os';
import { hubStore } from '../db/hubStore.js';
import { avatarDiskStats, AVATAR_UPLOAD_DIR } from '../storage/avatarFiles.js';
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
      backups: hubStore.getBackupInfo(),
      db: hubStore.getDbStats(),
      live: rooms.getTelemetrySnapshot(),
      databaseMode: process.env.DATABASE_URL ? 'neon_postgres' : 'sqlite',
    },
  };
}

function backup() {
  const cleanup = hubStore.cleanupExpired();
  const orphans = hubStore.cleanupOrphanAvatars(AVATAR_UPLOAD_DIR);
  const file = hubStore.createBackupSnapshot('manual');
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
