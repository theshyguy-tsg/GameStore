/**
 * Cửa vào Studio từ xa: /studio/ trên tên miền của game.
 *
 * Studio (cổng 8081) vẫn chỉ nghe trên chính máy này. Máy chủ game đứng giữa: xét người trước, đúng quản trị viên mới chuyển tiếp.
 *   POST /studio/vao   game gửi mã phiên; đúng quản trị viên thì đặt cookie riêng, chỉ gửi kèm các đường /studio
 *   POST /studio/ra    đóng cửa ngay
 *   còn lại            phải có cookie; mỗi lần đều xét lại phiên và quyền, nên đăng xuất hay mất quyền là hết vào được
 *
 * Mọi lần ghi từ xa đều vào nhật ký. Studio nhận thêm dòng `x-tuban-xa` để biết đang mở từ xa và tự khóa phần nhạy cảm.
 */
import crypto from 'node:crypto';
import http from 'node:http';
import { hubStore } from './db/hubStore.js';
import { logger } from './logger.js';
import { barOf } from './moderation.js';
import { extractToken } from './api/http.js';
import { checkRateLimit, getClientIp, isAdminAccount } from './security/rateLimit.js';

const PORT = Number(process.env.STUDIO_PORT || 8081);
const COOKIE = 'tb_studio';
const HOURS = 12;
const MAX_PASSES = 20;
const passes = new Map(); // băm của cookie -> { token, until }
const hash = (v) => crypto.createHash('sha256').update(v).digest('hex');

const readCookie = (req) => String(req.headers.cookie || '').split(';').map((x) => x.trim()).find((x) => x.startsWith(`${COOKIE}=`))?.slice(COOKIE.length + 1) || '';
const setCookie = (req, value, seconds) => `${COOKIE}=${value}; Path=/studio; HttpOnly; SameSite=Strict; Max-Age=${seconds}${req.headers['x-forwarded-proto'] === 'https' ? '; Secure' : ''}`;

/** Quản trị viên đứng sau mã phiên này, hoặc null. */
function adminOf(token, ip) {
  const account = hubStore.getUserByToken(token);
  return isAdminAccount(account) && !barOf({ userId: account.user.id, ip }) ? account.user : null;
}
function whoIs(req) {
  const key = hash(readCookie(req));
  const pass = passes.get(key);
  if (!pass) return null;
  const user = pass.until > Date.now() ? adminOf(pass.token, getClientIp(req)) : null;
  if (!user) passes.delete(key);
  return user;
}
/** Trang khác không được mượn cookie để ghi hộ. */
function sameSite(req) {
  const site = req.headers['sec-fetch-site'];
  if (site && site !== 'same-origin') return false;
  const { origin } = req.headers;
  if (!origin) return true;
  try { return new URL(origin).host === req.headers.host; } catch { return false; }
}

const PAGE = (title, text) => `<!doctype html><html lang="vi"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${title}</title>
<style>:root{color-scheme:dark only}body{margin:0;min-height:100dvh;display:grid;place-items:center;padding:24px;box-sizing:border-box;background:#0e1117;color:#f1ede4;font:500 16px/1.6 system-ui,sans-serif}main{max-width:420px}h1{margin:0 0 8px;font-size:22px}p{margin:0 0 20px;color:#b3bdcc}a{display:inline-block;padding:11px 20px;border-radius:8px;background:#f3c86b;color:#1d1405;font-weight:700;text-decoration:none}</style>
<main><h1>${title}</h1><p>${text}</p><a href="/">Về Tụ Bàn</a></main></html>`;

export function studioGate(req, res, url) {
  if (url.pathname !== '/studio' && !url.pathname.startsWith('/studio/')) return false;
  for (const h of ['Access-Control-Allow-Origin', 'Access-Control-Allow-Headers', 'Access-Control-Allow-Methods']) res.removeHeader(h);
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Robots-Tag', 'noindex');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Referrer-Policy', 'same-origin');
  res.setHeader('X-Content-Type-Options', 'nosniff');

  const json = (status, body) => { res.statusCode = status; res.setHeader('Content-Type', 'application/json; charset=utf-8'); res.end(JSON.stringify(body)); return true; };
  const refuse = (status, title, text) => {
    if (req.method !== 'GET' || !String(req.headers.accept || '').includes('text/html')) return json(status, { ok: false, error: text });
    res.statusCode = status; res.setHeader('Content-Type', 'text/html; charset=utf-8'); res.end(PAGE(title, text)); return true;
  };

  const path = url.pathname.slice('/studio'.length);
  if (!path) { res.writeHead(302, { Location: '/studio/' }); res.end(); return true; }
  const ip = getClientIp(req);

  if (!['GET', 'HEAD', 'POST'].includes(req.method)) return json(405, { ok: false, error: 'Không có thao tác này.' });
  if (req.method === 'POST' && !sameSite(req)) return json(403, { ok: false, error: 'Yêu cầu không đến từ Tụ Bàn.' });

  if (path === '/vao' && req.method === 'POST') {
    if (!checkRateLimit(`studio:${ip}`, 10, 60_000).allowed) return json(429, { ok: false, error: 'Bạn thử quá nhanh, chờ một phút.' });
    const token = extractToken(req);
    const user = adminOf(token, ip);
    if (!user) { logger.warn?.('security', 'studio_refused', { userId: hubStore.getUserByToken(token)?.user.id || null }); return json(403, { ok: false, error: 'Chỉ quản trị viên mới vào được Studio.' }); }
    for (const [k, p] of passes) if (p.until < Date.now()) passes.delete(k);
    while (passes.size >= MAX_PASSES) passes.delete(passes.keys().next().value);
    const key = crypto.randomBytes(32).toString('base64url');
    passes.set(hash(key), { token, until: Date.now() + HOURS * 3600_000 });
    res.setHeader('Set-Cookie', setCookie(req, key, HOURS * 3600));
    logger.info('security', 'studio_opened', { userId: user.id });
    return json(200, { ok: true, url: '/studio/' });
  }
  if (path === '/ra' && req.method === 'POST') {
    passes.delete(hash(readCookie(req)));
    res.setHeader('Set-Cookie', setCookie(req, '', 0));
    return json(200, { ok: true });
  }

  const user = whoIs(req);
  if (!user) return refuse(401, 'Cần mở từ trong game', 'Đăng nhập tài khoản quản trị trong Tụ Bàn, mở Hồ sơ rồi bấm nút Quản trị.');
  if (req.method === 'POST') logger.info('security', 'studio_write', { userId: user.id, path });

  const headers = { host: `localhost:${PORT}`, 'x-tuban-xa': '1' };
  for (const h of ['accept', 'content-type', 'content-length', 'range']) if (req.headers[h]) headers[h] = req.headers[h];
  const up = http.request({ host: '127.0.0.1', port: PORT, method: req.method, path: path + url.search, headers }, (r) => {
    res.statusCode = r.statusCode;
    for (const h of ['content-type', 'content-length', 'content-range', 'accept-ranges', 'location']) if (r.headers[h]) res.setHeader(h, h === 'location' && r.headers[h].startsWith('/') ? `/studio${r.headers[h]}` : r.headers[h]);
    res.flushHeaders();
    r.pipe(res);
    r.on('error', () => res.destroy());
  });
  up.on('error', () => { if (res.headersSent) res.destroy(); else refuse(502, 'Studio đang tắt', 'Máy chủ game vẫn chạy nhưng Studio chưa mở. Chờ nửa phút rồi thử lại.'); });
  res.on('close', () => up.destroy());
  req.pipe(up);
  return true;
}
