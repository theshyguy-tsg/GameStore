import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadCardContent } from './dataLoader.js';
import { logger } from './logger.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DESIGN_DIR = path.resolve(__dirname, '../../web-preview/games/loan-bien/card/design');
const MAX_WATCHERS = 20;
const PAGE = path.resolve(__dirname, '../../web-preview/index.html');
let page = { at: 0, app: '' };
/** Số phiên bản của trang đang phục vụ, để trang mở từ lâu biết mình đã cũ. */
function appVersion() {
  try {
    const at = fs.statSync(PAGE).mtimeMs;
    if (at !== page.at) page = { at, app: /app\.js\?v=([0-9a-z]+)/.exec(fs.readFileSync(PAGE, 'utf8'))?.[1] || '' };
  } catch { /* đang được ghi: dùng số cũ */ }
  return page.app;
}

/**
 * Đồng bộ thiết kế lá đã duyệt từ Studio sang game đang chạy.
 *
 * Studio chỉ ghi file; server theo dõi thư mục design/ rồi đẩy `design_updated` qua WebSocket.
 * Cố ý KHÔNG mở API ghi ở đây: cổng này có thể công khai ra internet, Studio thì không.
 */
export class DesignSync {
  constructor(catalog) {
    this.catalog = catalog;
    this.watchers = new Set();
    this.revision = 0;
    this.load();
  }

  /** Trả về false và giữ nguyên bản đang chạy nếu file thiếu hoặc hỏng. */
  load() {
    try {
      this.revision = loadCardContent(this.catalog);
      return true;
    } catch (err) {
      logger.log('error', 'design', 'load_failed', { error: err.message });
      return false;
    }
  }

  message(rooms) {
    return { type: 'design_updated', revision: this.revision, app: appVersion(), connections: rooms.clients.size };
  }

  /** Kết nối chỉ nghe tin thiết kế (Studio dùng), không tính là người chơi. */
  addWatcher(client, rooms) {
    if (this.watchers.size >= MAX_WATCHERS) {
      client.close();
      return;
    }
    this.watchers.add(client);
    client.on('close', () => this.watchers.delete(client));
    client.sendJson(this.message(rooms));
  }

  watch(rooms) {
    let timer = null;
    fs.watch(DESIGN_DIR, () => {
      clearTimeout(timer);
      timer = setTimeout(() => this.reload(rooms), 120);
    });
  }

  reload(rooms) {
    const before = this.revision;
    if (!this.load() || this.revision === before) return;
    const msg = this.message(rooms);
    rooms.broadcastAll(msg);
    for (const w of this.watchers) w.sendJson(msg);
    for (const room of rooms.rooms.values()) {
      if (!room.engine) continue;
      room.engine.refreshCardText();
      rooms.broadcast(room);
    }
    logger.info('design', 'updated', { revision: this.revision, connections: rooms.clients.size });
  }
}
