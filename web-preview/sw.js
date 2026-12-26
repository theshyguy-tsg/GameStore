/**
 * Chạy nền cho Tụ Bàn khi mở như ứng dụng. Chỉ làm ba việc:
 *  1. Mở trang mà mất mạng hoặc máy chủ đang tắt (lỗi 502 của Cloudflare) thì hiện offline.html, có mạng lại là tự vào.
 *  2. Giữ sẵn hình của khung giao diện (assets/platform, có ?v=) nên lần sau mở nhanh hơn.
 *  3. Hiện thông báo: tin nhắn, cuộc gọi, lời mời do máy chủ đẩy tới (features/push.js), và thông báo thoại lúc chạy nền.
 * Script, CSS, API, thoại và socket không đi qua đây, nên sửa file là người chơi vẫn nhận bản mới ngay.
 * Số phiên bản nằm ở địa chỉ đăng ký (/sw.js?v=…, features/install.js): đưa bản mới lên thì bộ cũ tự dọn.
 */
const V = new URL(self.location.href).searchParams.get('v') || '0';
const CACHE = `tu-ban-${V}`;
const OFFLINE = '/offline.html';
const KEEP = [OFFLINE, `/assets/platform/themes/sao/brand/logo.webp?v=${V}`, '/assets/platform/hub/ui_cabinet_frame_9s.webp', '/assets/platform/hub/hub_walnut_grain_h.webp'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(KEEP.map((u) => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith('tu-ban-') && k !== CACHE) await caches.delete(k);
    await self.registration.navigationPreload?.enable();
    await self.clients.claim();
  })());
});

async function page(e) {
  try {
    const res = (await e.preloadResponse) || await fetch(e.request);
    if (res.status < 500) return res;
  } catch { /* mất mạng */ }
  return (await caches.match(OFFLINE)) || Response.error();
}
async function picture(req) {
  const c = await caches.open(CACHE);
  const hit = await c.match(req);
  if (hit) return hit;
  const res = await fetch(req);
  if (res.status === 200 && res.type === 'basic') c.put(req, res.clone()).catch(() => {}); // máy hết chỗ thì thôi
  return res;
}
self.addEventListener('fetch', (e) => {
  const { request: r } = e;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (u.origin !== self.location.origin) return;
  if (r.mode === 'navigate') { if (u.pathname.split('/')[1] !== 'api') e.respondWith(page(e)); return; }
  const shell = KEEP.includes(u.pathname) || (u.pathname.startsWith('/assets/platform/') && u.searchParams.has('v'));
  if (shell && /\.(webp|png)$/.test(u.pathname) && !r.headers.has('range')) e.respondWith(picture(r));
});

/** Ảnh người gửi cắt tròn. Vẽ không được thì dùng ảnh gốc. */
async function roundFace(url) {
  if (!url) return '/assets/platform/brand/icon_app_192.png';
  try {
    const pic = await createImageBitmap(await (await fetch(url)).blob());
    const size = 192;
    const side = Math.min(pic.width, pic.height);
    const art = new OffscreenCanvas(size, size);
    const c = art.getContext('2d');
    c.beginPath(); c.arc(size / 2, size / 2, size / 2, 0, 7); c.clip();
    c.drawImage(pic, (pic.width - side) / 2, 0, side, side, 0, 0, size, size); // giữ phần trên, nơi có khuôn mặt
    const bytes = new Uint8Array(await (await art.convertToBlob({ type: 'image/png' })).arrayBuffer());
    let text = '';
    for (let i = 0; i < bytes.length; i += 8192) text += String.fromCharCode(...bytes.subarray(i, i + 8192));
    return `data:image/png;base64,${btoa(text)}`;
  } catch { return url; }
}
/** Hiện hoặc sửa thông báo của một cuộc trò chuyện. `quiet`: chỉ sửa chữ, không rung lại. */
async function say(n, { lines, count = 1, call = false, quiet = false, icon = null }) {
  const face = icon || await roundFace(n.icon);
  const chat = ['dm', 'group'].includes(n.kind) && n.ticket;
  await self.registration.showNotification(n.title || 'Tụ Bàn', {
    body: lines.filter(Boolean).join('\n') || 'Bạn có tin mới',
    icon: face, badge: '/assets/platform/brand/icon_push_badge.png', tag: n.tag || 'tu-ban', timestamp: n.at || Date.now(),
    renotify: !quiet, silent: quiet, requireInteraction: call, ...(quiet ? {} : { vibrate: call ? [500, 250, 500, 250, 500, 250, 500] : [120, 60, 120] }),
    actions: call ? [{ action: 'answer', title: 'Nghe' }, { action: 'decline', title: 'Từ chối' }]
      : chat ? [{ action: 'like', title: 'Thích' }, { action: 'reply', type: 'text', title: 'Trả lời', placeholder: 'Nhắn lại…' }] : [],
    data: { channel: n.channel || '', kind: n.kind || '', note: { ...n, icon: '' }, lines, count, face },
  });
}
/** Nút Thích, Trả lời, Từ chối: gửi thẳng lên máy chủ bằng vé trong thông báo, không mở app. */
async function act(shown, action, text) {
  const { note, lines = [], count, face } = shown.data;
  const res = await fetch('/api/push/act', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ticket: note.ticket, act: action, text }) }).then((r) => r.json()).catch(() => ({}));
  if (action === 'decline') return undefined;
  const mine = res.ok ? `Bạn: ${res.text}` : res.error || 'Chưa gửi được, hãy mở Tụ Bàn để nhắn lại.';
  return say(note, { lines: [...lines, mine].slice(-6), count, quiet: true, icon: face });
}

self.addEventListener('push', (e) => {
  let n = {};
  try { n = e.data.json(); } catch { /* tin rỗng */ }
  e.waitUntil((async () => {
    const pages = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    if (pages.some((c) => c.visibilityState === 'visible')) return; // đang mở Tụ Bàn thì trang tự báo
    const call = n.kind === 'call';
    // Nhắn liền nhiều câu thì gộp vào một thông báo, mỗi câu một dòng, như các ứng dụng nhắn tin
    const old = call ? null : (await self.registration.getNotifications({ tag: n.tag }))[0];
    const count = (old?.data?.count || 0) + 1;
    const lines = n.hush ? [count > 1 ? `${count} tin nhắn mới` : n.body] : [...(old?.data?.lines || []), n.body].slice(-6);
    await say(n, { lines, count, call });
  })());
});

self.addEventListener('notificationclick', (e) => {
  // Nút trên thông báo thoại: chuyển lời cho trang đang chạy nền, không kéo người chơi về
  if (e.notification.data?.voice && e.action) {
    e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => list.forEach((c) => c.postMessage({ type: 'voice', action: e.action }))));
    if (e.action === 'off') e.notification.close();
    return;
  }
  // Trình duyệt không có ô gõ ngay trên thông báo thì `reply` trống: mở app đúng cuộc trò chuyện
  if (e.notification.data?.note?.ticket && (e.action === 'like' || e.action === 'decline' || (e.action === 'reply' && e.reply))) {
    if (e.action === 'decline') e.notification.close();
    e.waitUntil(act(e.notification, e.action, e.reply || ''));
    return;
  }
  e.notification.close();
  const { channel = '' } = e.notification.data || {};
  const answer = e.action === 'answer';
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
    const at = list[0];
    if (!at) return self.clients.openWindow(channel ? `/?chat=${encodeURIComponent(channel)}${answer ? '&nghe=1' : ''}` : '/');
    if (channel) at.postMessage({ type: 'chat', channel, answer });
    return at.focus();
  }));
});
