/**
 * Thông báo đẩy: tin nhắn, cuộc gọi và lời mời vẫn tới điện thoại khi người chơi đã đóng Tụ Bàn.
 *
 * Máy người chơi xin quyền rồi gửi lên một địa chỉ nhận do hãng trình duyệt cấp (Google, Apple, Mozilla, Microsoft).
 * Máy chủ mã hóa nội dung bằng khóa riêng của từng máy (RFC 8291) rồi gửi tới địa chỉ đó, nên hãng chuyển hộ mà không đọc được.
 * Khóa của máy chủ (VAPID, RFC 8292) tự sinh một lần và nằm trong kho dữ liệu. Đổi khóa là mọi máy phải bật lại.
 * Chỉ gửi khi người đó không đang mở Tụ Bàn trên màn hình (roomManager.isWatching).
 */
import crypto from 'node:crypto';
import { store } from '../db/store.js';
import { logger } from '../logger.js';

const PER_USER = 6; // số máy tối đa của một người, máy cũ nhất nhường chỗ
/** Chỉ gửi tới máy chủ của các hãng trình duyệt, để không ai mượn máy chủ mình gõ cửa nơi khác. */
const HOSTS = [/^fcm\.googleapis\.com$/, /^updates\.push\.services\.mozilla\.com$/, /^[a-z0-9.-]+\.notify\.windows\.com$/, /^([a-z0-9-]+\.)?push\.apple\.com$/];
const b64 = (buf) => Buffer.from(buf).toString('base64url');
const raw = (s) => Buffer.from(String(s || ''), 'base64url');

let keys = null;
function vapid() {
  if (keys) return keys;
  let jwk = JSON.parse(store.getMeta('push_vapid') || 'null');
  if (!jwk) {
    jwk = crypto.generateKeyPairSync('ec', { namedCurve: 'P-256' }).privateKey.export({ format: 'jwk' });
    store.setMeta('push_vapid', JSON.stringify(jwk));
  }
  keys = { priv: crypto.createPrivateKey({ key: jwk, format: 'jwk' }), pub: b64(Buffer.concat([Buffer.from([4]), raw(jwk.x), raw(jwk.y)])) };
  return keys;
}
export const publicKey = () => vapid().pub;

/** Thẻ chứng minh thông báo do Tụ Bàn gửi, dùng được 12 giờ. */
const cards = new Map(); // hãng -> { value, until }
function cardFor(origin) {
  const old = cards.get(origin);
  if (old && old.until > Date.now()) return old.value;
  const { priv, pub } = vapid();
  const site = process.env.PUBLIC_ORIGIN || 'https://loanbien.k3mdenz.site';
  const body = `${b64(JSON.stringify({ typ: 'JWT', alg: 'ES256' }))}.${b64(JSON.stringify({ aud: origin, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: site }))}`;
  const value = `vapid t=${body}.${b64(crypto.sign('sha256', Buffer.from(body), { key: priv, dsaEncoding: 'ieee-p1363' }))}, k=${pub}`;
  cards.set(origin, { value, until: Date.now() + 11 * 3600_000 });
  return value;
}

const hkdf = (salt, ikm, info, len) => Buffer.from(crypto.hkdfSync('sha256', ikm, salt, info, len));
/** Mã hóa theo RFC 8291 (aes128gcm). `fixed` chỉ dùng khi kiểm thử với mẫu trong tài liệu. */
export function seal(text, { p256dh, auth }, fixed = {}) {
  const theirs = raw(p256dh);
  const ecdh = crypto.createECDH('prime256v1');
  if (fixed.priv) ecdh.setPrivateKey(raw(fixed.priv)); else ecdh.generateKeys();
  const ours = ecdh.getPublicKey();
  const salt = fixed.salt ? raw(fixed.salt) : crypto.randomBytes(16);
  const ikm = hkdf(raw(auth), ecdh.computeSecret(theirs), Buffer.concat([Buffer.from('WebPush: info\0'), theirs, ours]), 32);
  const cipher = crypto.createCipheriv('aes-128-gcm', hkdf(salt, ikm, 'Content-Encoding: aes128gcm\0', 16), hkdf(salt, ikm, 'Content-Encoding: nonce\0', 12));
  const head = Buffer.alloc(21);
  salt.copy(head);
  head.writeUInt32BE(4096, 16);
  head[20] = ours.length;
  return Buffer.concat([head, ours, cipher.update(Buffer.concat([Buffer.from(text), Buffer.from([2])])), cipher.final(), cipher.getAuthTag()]);
}

/** Địa chỉ nhận hợp lệ hay không: đúng hãng, đúng dạng khóa. */
function check(sub) {
  let url;
  try { url = new URL(sub?.endpoint); } catch { return null; }
  if (url.protocol !== 'https:' || url.port || url.username || url.href.length > 700 || !HOSTS.some((re) => re.test(url.hostname))) return null;
  const key = raw(sub.keys?.p256dh);
  if (key.length !== 65 || key[0] !== 4 || raw(sub.keys?.auth).length !== 16) return null;
  return { endpoint: url.href, p256dh: b64(key), auth: b64(raw(sub.keys.auth)) };
}

export function subscribe(userId, sub) {
  const ok = check(sub);
  if (!ok) return { error: 'Trình duyệt này chưa nhận được thông báo.' };
  const { db } = store;
  const rest = db.pushSubs.filter((s) => s.endpoint !== ok.endpoint); // cùng một máy đổi tài khoản thì theo người mới
  const mine = rest.filter((s) => s.userId === userId);
  const drop = new Set(mine.slice(0, Math.max(0, mine.length - PER_USER + 1)));
  db.pushSubs = [...rest.filter((s) => !drop.has(s)), { ...ok, userId, createdAt: new Date().toISOString() }];
  store.save();
  return { ok: true };
}
/** Tắt trên máy này. Không cần biết là của ai: ai giữ địa chỉ nhận thì người đó là chủ máy. */
export function unsubscribe(endpoint) {
  const { db } = store;
  const before = db.pushSubs.length;
  db.pushSubs = db.pushSubs.filter((s) => s.endpoint !== endpoint);
  if (db.pushSubs.length !== before) store.save();
  return { ok: true };
}

/* ---------- Vé trả lời: thông báo mang theo một mẩu quyền rất hẹp để bấm Thích, Trả lời, Từ chối mà không phải mở app ----------
 * Phần chạy nền của trình duyệt không đọc được phiên đăng nhập, nên vé ghi sẵn "người này, kênh này, tới giờ này" và ký bằng khóa của máy chủ.
 * Cầm vé chỉ nhắn được vào đúng một kênh trong một ngày, không đọc được gì. Vé nằm trong nội dung đã mã hóa cho riêng máy nhận. */
const TICKET_MS = 86_400_000;
let seal256 = null;
const sign = (body) => {
  if (!seal256) {
    seal256 = store.getMeta('push_ticket_key');
    if (!seal256) store.setMeta('push_ticket_key', seal256 = crypto.randomBytes(32).toString('base64url'));
  }
  return crypto.createHmac('sha256', seal256).update(body).digest('base64url');
};
export function ticketFor(userId, channel) {
  const body = b64(JSON.stringify({ u: userId, c: channel, e: Date.now() + TICKET_MS }));
  return `${body}.${sign(body)}`;
}
/** Trả về { userId, channel }, hoặc null nếu vé sai hay quá hạn. */
export function readTicket(ticket) {
  const [body, mac, rest] = String(ticket || '').split('.');
  if (!body || !mac || rest !== undefined) return null;
  const want = Buffer.from(sign(body));
  const got = Buffer.from(mac);
  if (want.length !== got.length || !crypto.timingSafeEqual(want, got)) return null;
  try {
    const { u, c, e } = JSON.parse(raw(body).toString('utf8'));
    return e > Date.now() ? { userId: u, channel: c } : null;
  } catch { return null; }
}

/** Ảnh đại diện dạng đường dẫn, để điện thoại hiện mặt người gửi. Cùng cách đổi với resolveAvatarSrc ở web-preview/app.js. */
const ROLE_FACE = { av_navy_01: 'deputy', av_pirate_01: 'bandit', av_navigator_01: 'drifter', av_admiral_01: 'marshal' };
export function faceUrl(avatarId) {
  const id = String(avatarId || '').replace(/^custom:/, '');
  if (/^\/assets\/[\w\-./]+$/.test(id) && !id.includes('..')) return id;
  if (/^(base|dc|wws|gr|vos|aad|gtr|pro)_[a-z0-9_]+$/.test(id)) return `/assets/games/loan-bien/characters/${id}.webp`;
  if (/^av_[a-z]+(_\d)?$/.test(id)) return `/assets/platform/avatars/${id}.webp`;
  return `/assets/games/loan-bien/roles/role_${ROLE_FACE[id] || 'marshal'}.webp`;
}

const net = { send: (url, init) => fetch(url, { ...init, redirect: 'error', signal: AbortSignal.timeout(10_000) }) };
/** Kiểm thử thay đường gửi thật. */
export const setSender = (fn) => { net.send = fn; };

/**
 * Gửi tới mọi máy của một người. `note`: { title, body, tag, channel, kind, icon, ticket, at, hush }, xem phần nhận ở web-preview/sw.js.
 * `ttl`: máy đang tắt thì hãng giữ hộ bao nhiêu giây. Không chờ kết quả và không bao giờ làm hỏng việc gọi nó.
 */
export async function push(userId, note, { ttl = 86_400, urgency = 'normal' } = {}) {
  const list = store.db.pushSubs.filter((s) => s.userId === userId);
  await Promise.all(list.map(async (s) => {
    try {
      const res = await net.send(s.endpoint, {
        method: 'POST',
        headers: { Authorization: cardFor(new URL(s.endpoint).origin), 'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream', TTL: String(ttl), Urgency: urgency },
        body: seal(JSON.stringify({ at: Date.now(), ...note }), s),
      });
      if (res.status === 404 || res.status === 410) unsubscribe(s.endpoint); // người chơi đã gỡ hoặc tắt quyền
      else if (res.status >= 400) logger.warn?.('push', `Hãng ${new URL(s.endpoint).hostname} trả mã ${res.status}`);
    } catch (err) { logger.warn?.('push', `Chưa gửi được thông báo: ${err.name}`); }
  }));
  return list.length;
}
