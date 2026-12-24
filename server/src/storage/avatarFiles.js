/** Ảnh đại diện người chơi tự tải lên: kiểm nội dung, cất vào Cloudflare R2 hoặc đĩa của máy chủ. */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { isR2Enabled, uploadAvatarToR2 } from './r2Storage.js';
import { verifyImageMagicBytes } from '../security/rateLimit.js';
import { fail } from '../api/http.js';

export const AVATAR_UPLOAD_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../web-preview/assets/uploads/avatars');
const MAX_BYTES = 2 * 1024 * 1024;
const EXT = { png: 'png', jpeg: 'jpg', jpg: 'jpg', gif: 'gif', webp: 'webp' };

function decode(dataUrl) {
  const m = String(dataUrl || '').match(/^data:image\/(png|jpeg|jpg|gif|webp);base64,([A-Za-z0-9+/=]+)$/);
  if (!m) throw fail(400, 'Định dạng ảnh không hợp lệ (chỉ hỗ trợ PNG, JPG, GIF, WEBP).');
  const ext = EXT[m[1]];
  const buffer = Buffer.from(m[2], 'base64');
  if (!buffer.length || buffer.length > MAX_BYTES) throw fail(400, 'Ảnh vượt quá dung lượng tối đa 2 MB.');
  if (!verifyImageMagicBytes(buffer, ext)) throw fail(400, 'Nội dung tệp ảnh không hợp lệ hoặc bị giả mạo định dạng.');
  return { ext, buffer };
}

function saveToDisk(userId, ext, buffer) {
  fs.mkdirSync(AVATAR_UPLOAD_DIR, { recursive: true });
  const owner = String(userId).replace(/[^a-zA-Z0-9_-]/g, '');
  const filename = `${owner}_${Date.now()}.${ext}`;
  try { // mỗi người chỉ giữ một ảnh
    for (const f of fs.readdirSync(AVATAR_UPLOAD_DIR)) {
      if (f.startsWith(`${owner}_`) && f !== filename) fs.unlinkSync(path.join(AVATAR_UPLOAD_DIR, f));
    }
  } catch { /* dọn sau cũng được */ }
  fs.writeFileSync(path.join(AVATAR_UPLOAD_DIR, filename), buffer);
  return `/assets/uploads/avatars/${filename}`;
}

export async function saveAvatar(userId, dataUrl) {
  const { ext, buffer } = decode(dataUrl);
  const cloud = isR2Enabled();
  const url = cloud
    ? (await uploadAvatarToR2({ userId, buffer, ext, contentType: ext === 'jpg' ? 'image/jpeg' : `image/${ext}` })).url
    : saveToDisk(userId, ext, buffer);
  return { url, ext, bytes: buffer.length, storageMode: cloud ? 'cloudflare_r2' : 'local_disk' };
}

export function avatarDiskStats() {
  let fileCount = 0;
  let totalBytes = 0;
  try {
    for (const f of fs.readdirSync(AVATAR_UPLOAD_DIR)) {
      fileCount += 1;
      try { totalBytes += fs.statSync(path.join(AVATAR_UPLOAD_DIR, f)).size; } catch { /* vừa bị xóa */ }
    }
  } catch { /* chưa ai tải ảnh lên */ }
  return { fileCount, totalBytes, totalMB: Number((totalBytes / (1024 * 1024)).toFixed(2)) };
}
