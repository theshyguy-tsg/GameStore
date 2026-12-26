/** Đọc nội dung sảnh trong shared/data/hub. File đổi là lần đọc sau có bản mới; file hỏng thì giữ bản tốt gần nhất. */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { logger } from '../logger.js';
import { cleanDoc, docOf } from './hubSchema.js';

export const HUB_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../shared/data/hub');
const cache = new Map(); // tên -> { stamp, data }

export function getContent(name) {
  const file = path.join(HUB_DIR, docOf(name).file);
  const last = cache.get(name);
  const stamp = fs.statSync(file, { throwIfNoEntry: false })?.mtimeMs ?? 0;
  if (last?.stamp === stamp) return last.data;
  try {
    // File riêng của từng máy chủ (mã đăng nhập) không nằm trong kho mã: chưa có thì coi như để trống
    const text = !stamp && docOf(name).local ? '{}' : fs.readFileSync(file, 'utf8');
    const data = cleanDoc(name, JSON.parse(text));
    cache.set(name, { stamp, data });
    return data;
  } catch (err) {
    if (!last) throw err;
    logger.log('error', 'hub', 'content_invalid', { name, error: err.message });
    last.stamp = stamp;
    return last.data;
  }
}

/** Các game đã có cẩm nang. */
export const guideSlugs = () => fs.readdirSync(HUB_DIR).map((f) => /^guide\.([a-z0-9-]+)\.json$/.exec(f)?.[1]).filter(Boolean);
