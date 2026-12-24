/** Bộ sao lưu của máy chủ đang chạy. Luật giữ, lịch và cách kiểm nằm ở db/backup.js. */
import path from 'node:path';
import { Backups } from '../db/backup.js';
import { DATA_ROOT, store } from '../db/store.js';
import { logger } from '../logger.js';
import { AVATAR_UPLOAD_DIR } from './avatarFiles.js';

export const backups = new Backups({ store, dir: path.join(DATA_ROOT, 'backups'), extraDir: AVATAR_UPLOAD_DIR, log: logger });
