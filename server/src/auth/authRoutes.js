import { hubStore } from '../db/hubStore.js';
import { verifyGoogleIdToken } from '../mail/gmailService.js';
import { checkRateLimit, getClientIp } from '../security/rateLimit.js';
import { logger } from '../logger.js';

export function readJsonBody(req, maxBytes = 100_000) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > maxBytes) {
        req.destroy();
        reject(new Error('Body too large'));
      }
    });
    req.on('end', () => {
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new Error('Invalid JSON'));
      }
    });
    req.on('error', reject);
  });
}

export function extractToken(req) {
  const auth = req.headers.authorization || '';
  if (auth.startsWith('Bearer ')) return auth.slice(7).trim();
  return null;
}

export async function handleAuthRoutes(req, res, pathname) {
  if (req.method === 'GET' && pathname === '/api/auth/config') {
    res.end(JSON.stringify({
      ok: true,
      googleOAuthEnabled: Boolean(process.env.GOOGLE_CLIENT_ID),
      googleClientId: process.env.GOOGLE_CLIENT_ID || null,
      mode: process.env.GOOGLE_CLIENT_ID ? 'oauth_verified' : 'local_dev_gmail',
      databaseMode: process.env.DATABASE_URL ? 'postgres' : 'local_json',
    }));
    return true;
  }

  if (req.method === 'POST' && pathname === '/api/auth/refresh') {
    const refreshed = hubStore.refreshSession(extractToken(req));
    if (!refreshed) {
      res.statusCode = 401;
      res.end(JSON.stringify({ ok: false, error: 'Phiên đăng nhập không hợp lệ hoặc đã hết hạn.' }));
      return true;
    }
    res.end(JSON.stringify({ ok: true, ...refreshed }));
    return true;
  }

  if (req.method === 'POST' && pathname === '/api/auth/guest') {
    const ip = getClientIp(req);
    const rl = checkRateLimit(`guest:${ip}`, 10, 60_000);
    if (!rl.allowed) {
      res.statusCode = 429;
      res.end(JSON.stringify({ ok: false, error: `Bạn thao tác quá nhanh. Thử lại sau ${rl.retryAfterSec}s.` }));
      return true;
    }
    const body = await readJsonBody(req);
    const result = hubStore.findOrCreateGuest(body.displayName);
    hubStore.recordLoginAudit(result.account.user.id, 'guest', {
      ip,
      userAgent: req.headers['user-agent'] || '',
    });
    logger.info('auth', 'guest_login', { userId: result.account.user.id, username: result.account.user.username });
    res.end(JSON.stringify({ ok: true, ...result }));
    return true;
  }

  if (req.method === 'POST' && pathname === '/api/auth/upgrade-google') {
    const token = extractToken(req);
    const account = hubStore.getUserByToken(token);
    if (!account) {
      res.statusCode = 401;
      res.end(JSON.stringify({ ok: false, error: 'Cần đăng nhập trước.' }));
      return true;
    }
    const body = await readJsonBody(req);
    const verified = await verifyGoogleIdToken(body.idToken);
    const merged = hubStore.upgradeGuestToGoogle(account.user.id, verified);
    if (merged?.error) {
      res.statusCode = 400;
      res.end(JSON.stringify({ ok: false, error: merged.error }));
      return true;
    }
    logger.info('auth', 'guest_upgraded_to_google', { fromUserId: account.user.id, email: verified.email });
    res.end(JSON.stringify({ ok: true, token: merged.token || token, account: merged.account, upgraded: true }));
    return true;
  }

  if (req.method === 'POST' && pathname === '/api/auth/google') {
    const body = await readJsonBody(req);
    let email;
    let name;
    let sub;
    let mode;

    if (body.idToken) {
      const verified = await verifyGoogleIdToken(body.idToken);
      email = verified.email;
      name = verified.name;
      sub = verified.sub;
      mode = 'oauth_verified';
    } else if (!process.env.GOOGLE_CLIENT_ID && process.env.NODE_ENV !== 'production') {
      email = String(body.email || '').trim().toLowerCase();
      name = body.name || email.split('@')[0];
      sub = body.sub;
      mode = 'local_dev_gmail';
    } else {
      res.statusCode = 403;
      res.end(JSON.stringify({ ok: false, error: 'Môi trường production yêu cầu xác thực Google OAuth (idToken) hợp lệ.' }));
      return true;
    }

    if (!email || !email.includes('@')) {
      res.statusCode = 400;
      res.end(JSON.stringify({ ok: false, error: 'Vui lòng nhập đúng địa chỉ Gmail hợp lệ.' }));
      return true;
    }
    const result = hubStore.findOrCreateGoogleUser({ email, name, sub });
    hubStore.recordLoginAudit(result.account.user.id, 'google', {
      ip: req.headers['cf-connecting-ip'] || req.socket?.remoteAddress || 'local',
      userAgent: req.headers['user-agent'] || '',
    });
    logger.info('auth', 'google_login', { userId: result.account.user.id, email, mode });
    res.end(JSON.stringify({ ok: true, mode, ...result }));
    return true;
  }

  if (req.method === 'GET' && pathname === '/api/auth/me') {
    const account = hubStore.getUserByToken(extractToken(req));
    if (!account) {
      res.statusCode = 401;
      res.end(JSON.stringify({ ok: false, error: 'Chưa đăng nhập hoặc phiên đã hết hạn.' }));
      return true;
    }
    res.end(JSON.stringify({ ok: true, account }));
    return true;
  }

  if (req.method === 'POST' && pathname === '/api/auth/logout') {
    const token = extractToken(req);
    if (token) hubStore.revokeToken(token);
    logger.info('auth', 'logout', {});
    res.end(JSON.stringify({ ok: true }));
    return true;
  }

  return false;
}
