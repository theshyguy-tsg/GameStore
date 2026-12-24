import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const LOG_DIR = path.resolve(__dirname, '../logs');
const LOG_FILE = path.join(LOG_DIR, 'events.jsonl');
/** Bàn thử chạy trên cơ sở dữ liệu trong bộ nhớ thì không ghi chung nhật ký với game thật. */
const SILENT = process.env.TUBAN_DB === ':memory:';

fs.mkdirSync(LOG_DIR, { recursive: true });

const MAX_LOG_BYTES = 20 * 1024 * 1024;
/** Nhật ký quá lớn thì cất sang events.1.jsonl, giữ đúng một bản cũ. */
export function rotateLog() {
  try { if (fs.statSync(LOG_FILE).size > MAX_LOG_BYTES) fs.renameSync(LOG_FILE, LOG_FILE.replace('.jsonl', '.1.jsonl')); } catch {}
}
if (!SILENT) rotateLog();

class StructuredLogger {
  constructor() {
    this.recent = [];
    this.maxRecent = 200;
  }

  log(level, service, action, metadata = {}) {
    const entry = {
      ts: new Date().toISOString(),
      level,
      service,
      action,
      metadata,
    };
    this.recent.push(entry);
    if (this.recent.length > this.maxRecent) this.recent.shift();
    if (!SILENT) fs.appendFile(LOG_FILE, JSON.stringify(entry) + '\n', () => {});
    return entry;
  }

  info(service, action, metadata) {
    return this.log('info', service, action, metadata);
  }

  warn(service, action, metadata) {
    return this.log('warn', service, action, metadata);
  }

  /** Ghi ngay xuống đĩa: dùng khi tiến trình sắp thoát. */
  fatal(service, action, metadata) {
    try { fs.appendFileSync(LOG_FILE, `${JSON.stringify({ ts: new Date().toISOString(), level: 'fatal', service, action, metadata })}\n`); } catch {}
  }

  error(service, action, metadata) {
    return this.log('error', service, action, metadata);
  }

  matchEvent(roomCode, eventType, payload = {}) {
    return this.log('info', 'game_engine', eventType, { roomCode, ...payload });
  }

  getRecent(limit = 50) {
    return this.recent.slice(-limit);
  }
}

export const logger = new StructuredLogger();
