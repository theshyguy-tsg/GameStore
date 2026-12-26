/**
 * Lightweight in-memory security helpers:
 * - Sliding-window rate limiter (per key)
 * - Real binary image magic-byte verification (prevents spoofed MIME uploads)
 * - Admin / owner check (via ADMIN_EMAILS env or default owner email)
 */
import { OWNER_EMAIL } from '../profile/identity.js';

const buckets = new Map();

export function getClientIp(req) {
  const cf = req.headers?.['cf-connecting-ip'];
  if (cf) return String(cf).trim();
  const xff = req.headers?.['x-forwarded-for'];
  if (xff) return String(xff).split(',')[0].trim();
  return req.socket?.remoteAddress || 'local';
}

export function checkRateLimit(key, maxRequests, windowMs) {
  const now = Date.now();
  const cutoff = now - windowMs;
  let arr = buckets.get(key);
  if (!arr) {
    arr = [];
    buckets.set(key, arr);
  }
  while (arr.length && arr[0] <= cutoff) arr.shift();
  if (arr.length >= maxRequests) {
    const retryAfterSec = Math.max(1, Math.ceil((arr[0] + windowMs - now) / 1000));
    return { allowed: false, retryAfterSec };
  }
  arr.push(now);
  return { allowed: true, remaining: maxRequests - arr.length };
}

// Periodically prune stale buckets to prevent memory leak
setInterval(() => {
  const cutoff = Date.now() - 10 * 60 * 1000;
  for (const [k, arr] of buckets.entries()) {
    while (arr.length && arr[0] <= cutoff) arr.shift();
    if (arr.length === 0) buckets.delete(k);
  }
}, 5 * 60 * 1000).unref();

/**
 * Verify actual binary magic bytes match declared image format.
 */
export function verifyImageMagicBytes(buf, ext) {
  if (!Buffer.isBuffer(buf) || buf.length < 12) return false;
  if (ext === 'png') {
    return buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47
      && buf[4] === 0x0d && buf[5] === 0x0a && buf[6] === 0x1a && buf[7] === 0x0a;
  }
  if (ext === 'jpg') {
    return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  }
  if (ext === 'gif') {
    const hdr = buf.subarray(0, 6).toString('ascii');
    return hdr === 'GIF87a' || hdr === 'GIF89a';
  }
  if (ext === 'webp') {
    return buf.subarray(0, 4).toString('ascii') === 'RIFF'
      && buf.subarray(8, 12).toString('ascii') === 'WEBP';
  }
  return false;
}

export function isAdminAccount(account) {
  if (!account?.user) return false;
  if (account.user.role === 'admin') return true;
  if (account.user.authProvider !== 'google' || !account.user.verifiedAt || !account.user.email) return false;
  const raw = process.env.ADMIN_EMAILS || OWNER_EMAIL; // chưa khai thì chỉ có chủ game
  const email = String(account.user.email).toLowerCase();
  const list = raw.split(',').map((s) => s.trim().toLowerCase()).filter(Boolean);
  return list.includes(email);
}
