/** Tài khoản: đăng nhập khách, đăng nhập Google, phiên và thiết bị. */
import { hubStore } from '../db/hubStore.js';
import { shopService } from '../shop/shopService.js';
import { googleClientIds, googleWebId, verifyGoogleAccessToken, verifyGoogleIdToken } from '../mail/gmailService.js';
import { logger } from '../logger.js';
import { fail } from './http.js';

/**
 * Gõ email để thử tài khoản: chỉ khi mở thẳng trên chính máy chạy game và chưa có mã Google.
 * Khách qua cloudflared cũng tới từ 127.0.0.1, nên phải xét cả tên miền và các dòng do proxy thêm vào.
 */
export function allowsTypedEmail(req) {
  if (googleClientIds().length || process.env.NODE_ENV === 'production') return false;
  const h = req.headers;
  if (h['cf-connecting-ip'] || h['cf-ray'] || h['x-forwarded-for'] || h.forwarded) return false;
  const local = ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(req.socket?.remoteAddress);
  return local && /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(h.host || '');
}

/** Người đứng sau lần đăng nhập này, đã hỏi Google. Chỉ máy đang phát triển mới được gõ email. */
async function identify(req, body) {
  if (body.idToken || body.accessToken) {
    try {
      const who = await (body.idToken ? verifyGoogleIdToken(body.idToken) : verifyGoogleAccessToken(body.accessToken));
      return { ...who, verified: true };
    } catch (err) {
      logger.warn?.('auth', 'google_rejected', { reason: err.message });
      throw fail(401, err.cause ? 'Máy chủ chưa hỏi được Google. Thử lại sau ít phút.' : err.message);
    }
  }
  if (!allowsTypedEmail(req)) throw fail(403, 'Hãy đăng nhập bằng nút Google. Gõ địa chỉ Gmail không còn được chấp nhận.');
  const email = String(body.email || '').trim().toLowerCase();
  return { email, name: body.name || email.split('@')[0], sub: null, verified: false };
}

/** Một cửa cho mọi cách đăng nhập Google. Đang là khách thì tài khoản khách được nâng lên, không mất gì. */
async function google({ req, body, account, token, ip, agent }) {
  const who = await identify(req, body);
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(who.email || '')) throw fail(400, 'Vui lòng nhập đúng địa chỉ Gmail hợp lệ.');
  const guestId = account?.user.authProvider === 'guest' ? account.user.id : null;
  const result = guestId ? hubStore.upgradeGuestToGoogle(guestId, who) : hubStore.findOrCreateGoogleUser(who);
  if (result.error) return result;
  const { id } = result.account.user;
  if (guestId) shopService.mergeUser(guestId, id);
  hubStore.recordLoginAudit(id, 'google', { ip, userAgent: agent });
  logger.info('auth', guestId ? 'guest_upgraded_to_google' : 'google_login', { userId: id, verified: who.verified });
  return { ...result, token: result.token || token, upgraded: Boolean(guestId) };
}

export default {
  id: 'account',
  nameVi: 'Tài khoản',
  routes: {
    'GET /api/auth/config': {
      who: 'all', about: 'Có đăng nhập Google hay không',
      run({ req }) {
        const on = Boolean(googleWebId());
        return { googleOAuthEnabled: on, googleClientId: googleWebId() || null, mode: on ? 'google' : allowsTypedEmail(req) ? 'local_dev' : 'off' };
      },
    },
    'GET /api/auth/me': {
      who: 'all', about: 'Tài khoản của phiên này',
      run({ account }) {
        if (!account) throw fail(401, 'Chưa đăng nhập hoặc phiên đã hết hạn.');
        return { account };
      },
    },
    'POST /api/auth/guest': {
      who: 'all', limit: [10, 60], about: 'Vào chơi không cần đăng ký',
      run({ body, ip, agent }) {
        const result = hubStore.findOrCreateGuest(body.displayName);
        const { user } = result.account;
        hubStore.recordLoginAudit(user.id, 'guest', { ip, userAgent: agent });
        logger.info('auth', 'guest_login', { userId: user.id, username: user.username });
        return result;
      },
    },
    'POST /api/auth/google': { who: 'all', limit: [20, 60], about: 'Đăng nhập hoặc nâng tài khoản khách bằng Google', run: google },
    'POST /api/auth/upgrade-google': { who: 'all', limit: [20, 60], old: true, about: 'Giống /api/auth/google', run: google },
    'POST /api/auth/refresh': {
      who: 'all', about: 'Gia hạn phiên',
      run({ token }) {
        const refreshed = hubStore.refreshSession(token);
        if (!refreshed) throw fail(401, 'Phiên đăng nhập không hợp lệ hoặc đã hết hạn.');
        return refreshed;
      },
    },
    'POST /api/auth/logout': {
      who: 'all', about: 'Đăng xuất phiên này',
      run({ token }) {
        if (token) hubStore.revokeToken(token);
        logger.info('auth', 'logout', {});
        return {};
      },
    },
    'POST /api/sessions/revoke-others': {
      who: 'user', about: 'Đăng xuất mọi thiết bị khác',
      run({ me, token, rooms }) {
        const result = hubStore.revokeOtherSessions(me, token);
        hubStore.addNotification(me, { kind: 'security', title: 'Đã đăng xuất thiết bị khác', body: `Đã thu hồi ${result.removed} phiên đăng nhập khác.` });
        rooms.pushToUser(me, { type: 'session_revoked', keepSessionId: result.keepSessionId });
        logger.info('security', 'revoked_other_sessions', { userId: me, removed: result.removed });
        return result;
      },
    },
  },
};
