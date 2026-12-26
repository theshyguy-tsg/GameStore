/**
 * Bộ định tuyến API. Mỗi phần của game là một file trong thư mục này, xuất ra { id, nameVi, routes }.
 *
 * Một đường khai báo như sau, thứ tự kiểm tra luôn là: đăng nhập, quyền, giới hạn, rồi mới đọc thân và chạy.
 *   'POST /api/friends/request': { who: 'user', about: 'Gửi lời mời kết bạn', run: ({ account, body }) => ... }
 *
 *   who     'all' (ai cũng gọi được) · 'user' (cần đăng nhập) · 'admin' (chủ game)
 *   limit   [số lần, số giây, lời báo] tính theo tài khoản, hoặc theo địa chỉ mạng khi chưa đăng nhập
 *   run     trả về đối tượng để gửi đi. Có `error` thì thành lỗi 400. Cần mã khác thì `throw fail(mã, lời báo)`
 *   maxBody số byte tối đa của thân, mặc định 100 KB
 *   raw     gửi nguyên đối tượng, không thêm `ok`
 *   binary  thân gửi lên là dữ liệu thô, `body` là Buffer
 *   file    trả về { type, buffer } để gửi đi nguyên dạng, máy khách giữ lại được
 *   old     đường cũ còn giữ cho máy chưa cập nhật, đừng dùng cho màn hình mới
 */
import { hubStore } from '../db/hubStore.js';
import { checkRateLimit, getClientIp, isAdminAccount } from '../security/rateLimit.js';
import { extractToken, fail, readJsonBody, readRawBody } from './http.js';
import { barOf, barText } from '../moderation.js';
import account from './account.js';
import profile from './profile.js';
import friends from './friends.js';
import chat from './chat.js';
import rooms from './rooms.js';
import matches from './matches.js';
import missions from './missions.js';
import shop from './shop.js';
import clans from './clans.js';
import groups from './groups.js';
import content from './content.js';
import ops from './ops.js';

export const PARTS = [content, account, profile, friends, chat, rooms, matches, missions, shop, clans, groups, ops];

/** Mọi đường của mọi phần, dạng phẳng. Trùng đường là lỗi lập trình nên dừng ngay lúc khởi động. */
export function listRoutes() {
  const seen = new Set();
  return PARTS.flatMap((part) => Object.entries(part.routes).map(([key, def]) => {
    if (seen.has(key)) throw new Error(`Trùng đường API: ${key}`);
    seen.add(key);
    const [method, path] = key.split(' ');
    return { ...def, method, path, part: part.id };
  }));
}

function compile(routes) {
  const exact = new Map();
  const dynamic = [];
  for (const r of routes) {
    if (!r.path.includes(':')) exact.set(`${r.method} ${r.path}`, r);
    else dynamic.push({ r, re: new RegExp(`^${r.path.replace(/:(\w+)/g, '(?<$1>[a-zA-Z0-9-]+)')}$`) });
  }
  return (method, path) => {
    const hit = exact.get(`${method} ${path}`);
    if (hit) return { route: hit, params: {} };
    for (const { r, re } of dynamic) {
      const m = r.method === method && path.match(re);
      if (m) return { route: r, params: { ...m.groups } };
    }
    return null;
  };
}

/** `services`: những thứ dùng chung của máy chủ mà các phần cần tới ({ rooms, catalog, gameModules }). */
export function createApi(services) {
  const match = compile(listRoutes());

  async function answer(req, url) {
    const found = match(req.method === 'HEAD' ? 'GET' : req.method, url.pathname);
    if (!found) throw fail(404, 'Not found');
    const { route, params } = found;
    const token = extractToken(req);
    const who = hubStore.getUserByToken(token);
    if (route.who !== 'all' && !who) throw fail(401, 'Cần đăng nhập.');
    if (route.who === 'admin' && !isAdminAccount(who)) throw fail(403, 'Chỉ quản trị viên mới dùng được phần này.');
    const ip = getClientIp(req);
    if (route.who !== 'all') { const bar = barOf({ userId: who.user.id, ip }); if (bar) throw fail(403, barText(bar), { bar }); }
    if (route.limit) {
      const [max, seconds, say = 'Bạn thao tác quá nhanh.'] = route.limit;
      const rl = checkRateLimit(`${route.method} ${route.path}:${route.who === 'all' ? ip : who.user.id}`, max, seconds * 1000);
      if (!rl.allowed) throw fail(429, `${say} Thử lại sau ${rl.retryAfterSec} giây.`);
    }
    const body = ['POST', 'PUT'].includes(req.method) ? await (route.binary ? readRawBody : readJsonBody)(req, route.maxBody) : {};
    const out = await route.run({ ...services, req, account: who, me: who?.user.id || null, token, ip, agent: req.headers['user-agent'] || '', body, query: url.searchParams, params });
    if (out?.error) throw fail(400, out.error);
    if (route.file) return { file: out };
    return route.raw ? out : { ok: true, ...out };
  }

  return async function handle(req, res, url) {
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    try {
      const out = await answer(req, url);
      if (!out.file) return res.end(JSON.stringify(out));
      res.setHeader('Content-Type', out.file.type);
      res.setHeader('Content-Length', out.file.buffer.length);
      res.setHeader('Cache-Control', 'private, max-age=1209600, immutable');
      res.setHeader('Vary', 'Authorization');
      res.end(out.file.buffer);
    } catch (err) {
      res.statusCode = err.status || 400;
      res.end(JSON.stringify({ ok: false, error: err.message || 'Bad request', ...err.extra }));
    }
  };
}
