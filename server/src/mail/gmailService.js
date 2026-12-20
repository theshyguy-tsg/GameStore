import crypto from 'node:crypto';

/**
 * Google OAuth 2.0 & Email Service (Resend or Gmail API)
 *
 * Google OAuth env vars:
 *   GOOGLE_CLIENT_ID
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
    googleOAuthEnabled: Boolean(process.env.GOOGLE_CLIENT_ID),
    mailProvider: hasResend ? 'resend' : (hasGmail ? 'gmail_api' : 'none'),
  };
}

/**
 * Verify a Google Sign-In ID token against Google's tokeninfo endpoint.
 */
export async function verifyGoogleIdToken(idToken) {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  if (!clientId) throw new Error('GOOGLE_CLIENT_ID chưa được cấu hình.');
  if (!idToken) throw new Error('Thiếu Google idToken.');

  const res = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(idToken)}`);
  if (!res.ok) throw new Error('Token Google không hợp lệ hoặc đã hết hạn.');
  const payload = await res.json();
  if (payload.aud !== clientId) throw new Error('Token Google không khớp GOOGLE_CLIENT_ID.');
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
