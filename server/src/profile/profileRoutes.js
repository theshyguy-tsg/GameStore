import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { hubStore } from '../db/hubStore.js';
import { extractToken, readJsonBody } from '../auth/authRoutes.js';
import { isR2Enabled, uploadAvatarToR2 } from '../storage/r2Storage.js';
import { checkRateLimit, verifyImageMagicBytes } from '../security/rateLimit.js';
import { logger } from '../logger.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const AVATAR_UPLOAD_DIR = path.resolve(__dirname, '../../../web-preview/assets/uploads/avatars');
const MAX_AVATAR_BYTES = 2 * 1024 * 1024;
const ALLOWED_MIME = {
  png: 'png',
  jpeg: 'jpg',
  jpg: 'jpg',
  gif: 'gif',
  webp: 'webp',
};

export async function handleProfileRoutes(req, res, pathname, rooms = null) {
  if (req.method === 'GET' && pathname === '/api/avatars') {
    res.end(JSON.stringify({ ok: true, items: hubStore.getAvatarItems() }));
    return true;
  }

  if (req.method === 'POST' && pathname === '/api/profile/avatar') {
    const account = hubStore.getUserByToken(extractToken(req));
    if (!account) {
      res.statusCode = 401;
      res.end(JSON.stringify({ ok: false, error: 'Cần đăng nhập.' }));
      return true;
    }
    if (account.user.authProvider !== 'google') {
      res.statusCode = 403;
      res.end(JSON.stringify({ ok: false, error: 'Tài khoản Khách không thể tải ảnh riêng. Hãy đăng nhập Gmail để mở khóa tính năng này.' }));
      return true;
    }
    const rl = checkRateLimit(`avatar:${account.user.id}`, 6, 5 * 60_000);
    if (!rl.allowed) {
      res.statusCode = 429;
      res.end(JSON.stringify({ ok: false, error: `Bạn đổi ảnh quá nhanh. Thử lại sau ${rl.retryAfterSec}s.` }));
      return true;
    }
    const body = await readJsonBody(req, 3_500_000);
    const dataUrl = String(body.dataUrl || '');
    const m = dataUrl.match(/^data:image\/(png|jpeg|jpg|gif|webp);base64,([A-Za-z0-9+/=]+)$/);
    if (!m) {
      res.statusCode = 400;
      res.end(JSON.stringify({ ok: false, error: 'Định dạng ảnh không hợp lệ (chỉ hỗ trợ PNG, JPG, GIF, WEBP).' }));
      return true;
    }
    const ext = ALLOWED_MIME[m[1]];
    const buf = Buffer.from(m[2], 'base64');
    if (!buf.length || buf.length > MAX_AVATAR_BYTES) {
      res.statusCode = 400;
      res.end(JSON.stringify({ ok: false, error: 'Ảnh vượt quá dung lượng tối đa 2 MB.' }));
      return true;
    }
    if (!verifyImageMagicBytes(buf, ext)) {
      res.statusCode = 400;
      res.end(JSON.stringify({ ok: false, error: 'Nội dung tệp ảnh không hợp lệ hoặc bị giả mạo định dạng.' }));
      return true;
    }
    let avatarUrl;
    let storageMode = 'local_disk';
    if (isR2Enabled()) {
      const contentType = ext === 'jpg' ? 'image/jpeg' : `image/${ext}`;
      const uploaded = await uploadAvatarToR2({ userId: account.user.id, buffer: buf, ext, contentType });
      avatarUrl = uploaded.url;
      storageMode = 'cloudflare_r2';
    } else {
      fs.mkdirSync(AVATAR_UPLOAD_DIR, { recursive: true });
      const safeUser = String(account.user.id).replace(/[^a-zA-Z0-9_-]/g, '');
      const filename = `${safeUser}_${Date.now()}.${ext}`;
      const targetPath = path.join(AVATAR_UPLOAD_DIR, filename);

      // Clean up previous custom upload owned by this user
      try {
        const prevFiles = fs.readdirSync(AVATAR_UPLOAD_DIR);
        for (const f of prevFiles) {
          if (f.startsWith(`${safeUser}_`) && f !== filename) {
            fs.unlinkSync(path.join(AVATAR_UPLOAD_DIR, f));
          }
        }
      } catch { /* ignore cleanup error */ }

      fs.writeFileSync(targetPath, buf);
      avatarUrl = `/assets/uploads/avatars/${filename}`;
    }

    hubStore.recordAvatarUpload({ userId: account.user.id, url: avatarUrl, storageMode, bytes: buf.length, ext });
    const updated = hubStore.updateProfile(account.user.id, { avatarId: `custom:${avatarUrl}`, customAvatarUrl: avatarUrl });
    if (rooms && updated) rooms.syncPlayerProfile(account.user.id, updated);
    logger.info('profile', 'custom_avatar_uploaded', { userId: account.user.id, bytes: buf.length, ext, storageMode });
    res.end(JSON.stringify({ ok: true, account: updated, avatarUrl, storageMode }));
    return true;
  }

  if (pathname === '/api/profile') {
    const account = hubStore.getUserByToken(extractToken(req));
    if (!account) {
      res.statusCode = 401;
      res.end(JSON.stringify({ ok: false, error: 'Cần đăng nhập.' }));
      return true;
    }
    if (req.method === 'GET') {
      res.end(JSON.stringify({ ok: true, profile: account.profile, user: account.user }));
      return true;
    }
    if (req.method === 'PUT') {
      const body = await readJsonBody(req);
      if (
        typeof body.username === 'string' &&
        body.username.trim().replace(/^@+/, '').toLowerCase() !== String(account.user.username || '').toLowerCase() &&
        account.user.authProvider !== 'google'
      ) {
        res.statusCode = 403;
        res.end(JSON.stringify({ ok: false, error: 'Tài khoản Khách không thể đổi ID (@handle). Hãy đăng nhập Gmail.' }));
        return true;
      }
      const updated = hubStore.updateProfile(account.user.id, body);
      if (updated?.error) {
        res.statusCode = 409;
        res.end(JSON.stringify({ ok: false, error: updated.error }));
        return true;
      }
      if (rooms && updated) rooms.syncPlayerProfile(account.user.id, updated);
      logger.info('profile', 'profile_updated', { userId: account.user.id });
      res.end(JSON.stringify({ ok: true, account: updated }));
      return true;
    }
  }

  if (pathname === '/api/settings') {
    const account = hubStore.getUserByToken(extractToken(req));
    if (!account) {
      res.statusCode = 401;
      res.end(JSON.stringify({ ok: false, error: 'Cần đăng nhập.' }));
      return true;
    }
    if (req.method === 'GET') {
      res.end(JSON.stringify({ ok: true, settings: account.settings }));
      return true;
    }
    if (req.method === 'PUT') {
      const body = await readJsonBody(req);
      const settings = hubStore.updateSettings(account.user.id, body);
      const updated = hubStore.getAccountBundle(account.user.id);
      if (rooms && updated) rooms.syncPlayerProfile(account.user.id, updated);
      logger.info('settings', 'audio_voice_updated', { userId: account.user.id, noiseSuppression: settings.noiseSuppression });
      res.end(JSON.stringify({ ok: true, settings }));
      return true;
    }
  }

  return false;
}
