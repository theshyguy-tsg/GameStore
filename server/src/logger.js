import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const LOG_DIR = path.resolve(__dirname, '../logs');
const LOG_FILE = path.join(LOG_DIR, 'events.jsonl');

fs.mkdirSync(LOG_DIR, { recursive: true });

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
    fs.appendFile(LOG_FILE, JSON.stringify(entry) + '\n', () => {});
    return entry;
  }

  info(service, action, metadata) {
    return this.log('info', service, action, metadata);
  }

  warn(service, action, metadata) {
    return this.log('warn', service, action, metadata);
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
