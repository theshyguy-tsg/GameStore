import crypto from 'node:crypto';
import { getContent } from '../content/hubContent.js';

/**
 * Google OAuth 2.0 & Email Service (Resend or Gmail API)
 *
 * Mã ứng dụng Google, mỗi nền tảng một mã: Studio > Quản trị > Đăng nhập Google (shared/data/hub/login.json).
 * Biến môi trường GOOGLE_CLIENT_ID (web), GOOGLE_CLIENT_ID_ANDROID, GOOGLE_CLIENT_ID_IOS nếu có thì được ưu tiên; ghi "off" là tắt.
 *
 * Email sending (Option A — Resend, recommended for OTP & notifications):
 *   RESEND_API_KEY, MAIL_FROM
 *
 * Email sending (Option B — Gmail API):
 *   GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GMAIL_REFRESH_TOKEN, GMAIL_SENDER
 */
export function getMailConfig() {
  const hasResend = Boolean(process.env.RESEND_API_KEY);
  const hasGmail = Boolean(
    process.env.GOOGLE_CLIENT_ID &&
    process.env.GOOGLE_CLIENT_SECRET &&
    process.env.GMAIL_REFRESH_TOKEN &&
    process.env.GMAIL_SENDER
  );
  return {
    googleOAuthEnabled: googleClientIds().length > 0,
    mailProvider: hasResend ? 'resend' : (hasGmail ? 'gmail_api' : 'none'),
  };
}

/** Mọi mã ứng dụng Google của Tụ Bàn: web, Android, iOS. Vé đăng nhập phải do một trong số này xin. */
const pick = (env, saved) => { const v = process.env[env]?.trim() || saved; return v === 'off' ? '' : v; };
export const googleWebId = () => pick('GOOGLE_CLIENT_ID', getContent('login').web);
export const googleClientIds = () => [googleWebId(), pick('GOOGLE_CLIENT_ID_ANDROID', getContent('login').android), pick('GOOGLE_CLIENT_ID_IOS', getContent('login').ios)].filter(Boolean);

/**
 * Verify a Google Sign-In ID token against Google's tokeninfo endpoint.
 */
export async function verifyGoogleIdToken(idToken) {
  const clientIds = googleClientIds();
  if (!clientIds.length) throw new Error('Đăng nhập Google chưa được bật trên máy chủ này.');
  if (!idToken) throw new Error('Thiếu Google idToken.');

  const res = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(idToken)}`);
  if (!res.ok) throw new Error('Token Google không hợp lệ hoặc đã hết hạn.');
  const payload = await res.json();
  if (!clientIds.includes(payload.aud)) throw new Error('Vé đăng nhập này không phải của Tụ Bàn.');
  if (!['accounts.google.com', 'https://accounts.google.com'].includes(payload.iss)) throw new Error('Vé đăng nhập không phải do Google cấp.');
  if (payload.email_verified !== 'true' && payload.email_verified !== true) {
    throw new Error('Gmail này chưa được xác minh.');
  }
  return {
    sub: payload.sub,
    email: String(payload.email).toLowerCase(),
    name: payload.name || payload.email.split('@')[0],
    picture: payload.picture || null,
  };
}

/**
 * Vé từ nút "Tiếp tục với Google" của mình (cửa sổ Google trả access token). Phải hỏi Google vé này cấp cho ứng dụng nào:
 * không kiểm `aud` thì trang khác lấy vé của người dùng họ rồi vào được tài khoản của người đó ở đây.
 */
export async function verifyGoogleAccessToken(accessToken) {
  const clientIds = googleClientIds();
  if (!clientIds.length) throw new Error('Đăng nhập Google chưa được bật trên máy chủ này.');
  const res = await fetch('https://oauth2.googleapis.com/tokeninfo', { method: 'POST', body: new URLSearchParams({ access_token: String(accessToken) }) });
  if (!res.ok) throw new Error('Vé đăng nhập Google đã hết hạn, bấm đăng nhập lại nhé.');
  const info = await res.json();
  if (!clientIds.includes(info.aud)) throw new Error('Vé đăng nhập này không phải của Tụ Bàn.');
  if (!info.sub || !info.email || String(info.email_verified) !== 'true') throw new Error('Gmail này chưa được xác minh.');
  const me = await fetch('https://openidconnect.googleapis.com/v1/userinfo', { headers: { Authorization: `Bearer ${accessToken}` } }).then((r) => (r.ok ? r.json() : {}), () => ({}));
  const mine = me.sub === info.sub ? me : {};
  const email = info.email.toLowerCase();
  return { sub: info.sub, email, name: mine.name || email.split('@')[0], picture: mine.picture || null };
}

export function generateOtpCode() {
  return String(crypto.randomInt(100000, 999999));
}

export function hashOtp(code) {
  return crypto.createHash('sha256').update(`${code}:${process.env.OTP_SECRET || 'loan-bien-dev'}`).digest('hex');
}

async function getGmailAccessToken() {
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: process.env.GOOGLE_CLIENT_ID,
      client_secret: process.env.GOOGLE_CLIENT_SECRET,
      refresh_token: process.env.GMAIL_REFRESH_TOKEN,
      grant_type: 'refresh_token',
    }),
  });
  if (!res.ok) throw new Error('Không lấy được Gmail access token.');
  const data = await res.json();
  return data.access_token;
}

/**
 * Send email via Resend (preferred) or Gmail API.
 */
export async function sendMail({ to, subject, text, html }) {
  if (process.env.RESEND_API_KEY) {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: process.env.MAIL_FROM || 'Loạn Biển <onboarding@resend.dev>',
        to: [to],
        subject,
        text,
        html,
      }),
    });
    if (!res.ok) {
      const err = await res.text().catch(() => '');
      throw new Error(`Resend error (${res.status}): ${err.slice(0, 160)}`);
    }
    return { provider: 'resend', ok: true };
  }

  if (process.env.GMAIL_REFRESH_TOKEN && process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET) {
    const accessToken = await getGmailAccessToken();
    const sender = process.env.GMAIL_SENDER;
    const rawMime = [
      `From: Loạn Biển <${sender}>`,
      `To: ${to}`,
      `Subject: =?UTF-8?B?${Buffer.from(subject, 'utf8').toString('base64')}?=`,
      'MIME-Version: 1.0',
      html ? 'Content-Type: text/html; charset=UTF-8' : 'Content-Type: text/plain; charset=UTF-8',
      '',
      html || text || '',
    ].join('\r\n');
    const encoded = Buffer.from(rawMime, 'utf8').toString('base64url');
    const res = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/send', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ raw: encoded }),
    });
    if (!res.ok) {
      const err = await res.text().catch(() => '');
      throw new Error(`Gmail API error (${res.status}): ${err.slice(0, 160)}`);
    }
    return { provider: 'gmail_api', ok: true };
  }

  return { provider: 'none', ok: false, skipped: true };
}
