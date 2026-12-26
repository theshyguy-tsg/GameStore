/** Nội dung: danh sách game, dữ liệu lá bài, băng rôn, hướng dẫn và hòm thư. Phần lớn đọc từ shared/data. */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { hubStore } from '../db/hubStore.js';
import { getContent, guideSlugs } from '../content/hubContent.js';
import { cssVarsOf } from '../content/hubSchema.js';
import { fail } from './http.js';

const HUB_DATA = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../shared/data/hub');
const read = (file, fallback) => {
  try { return JSON.parse(fs.readFileSync(path.join(HUB_DATA, file), 'utf8')); } catch { return fallback; }
};

function banners() {
  const raw = read('banners.json', {});
  const now = Date.now();
  const slides = (raw.slides || [])
    .filter((s) => s && s.active !== false)
    .filter((s) => (!s.startAt || Date.parse(s.startAt) <= now) && (!s.endAt || Date.parse(s.endAt) >= now))
    .sort((a, b) => (b.priority || 0) - (a.priority || 0));
  return { version: raw.version || 1, autoPlayMs: raw.autoPlayMs || 6500, slides };
}

export default {
  id: 'content',
  nameVi: 'Nội dung',
  routes: {
    'GET /health': {
      who: 'all', about: 'Máy chủ còn sống không',
      run: ({ gameModules, catalog }) => ({ service: 'loan-bien-hub', upSeconds: Math.round(process.uptime()), games: gameModules.length, expansions: catalog.expansions.length }),
    },
    'GET /api/games': { who: 'all', about: 'Các game trên kệ', run: ({ gameModules }) => ({ games: gameModules }) },
    'GET /api/catalog': { who: 'all', raw: true, about: 'Lá bài, thuyền trưởng, bản mở rộng của Loạn Biển', run: ({ catalog }) => catalog },
    'GET /api/config/banners': { who: 'all', about: 'Băng rôn ở sảnh', run: banners },
    'GET /api/config/boxes': { who: 'all', about: 'Kiểu hộp game', run: () => read('box-variants.json', { version: 1, variants: ['base', 'hot', 'new', 'soon'], games: {} }) },
    'GET /api/config/ui': { who: 'all', about: 'Màu và cỡ do Studio duyệt', run: () => { const ui = getContent('ui'); return { vars: cssVarsOf('ui', ui), look: ui.look, guides: guideSlugs() }; } },
    'GET /api/guide': {
      who: 'all', about: 'Hướng dẫn của một game (game)',
      run({ query }) {
        const slug = query.get('game') || '';
        if (!guideSlugs().includes(slug)) throw fail(404, 'Game này chưa có hướng dẫn.');
        return { guide: getContent(`guide.${slug}`) };
      },
    },
    'GET /api/announcements': {
      who: 'all', about: 'Tin tức / thông báo chung đang hiển thị',
      run: () => ({ items: hubStore.listAnnouncements({ onlyActive: true, seedItems: read('inbox.json', {}).items || [] }) }),
    },
    'GET /api/inbox': {
      who: 'all', about: 'Tin chung (DB), kèm thông báo riêng nếu đã đăng nhập',
      run: ({ me }) => ({
        news: hubStore.listAnnouncements({ onlyActive: true, seedItems: read('inbox.json', {}).items || [] }),
        notifications: me ? hubStore.getNotifications(me) : [],
      }),
    },
    'POST /api/notifications/read': { who: 'user', about: 'Đánh dấu đã đọc vài thư (ids)', run: ({ me, body }) => ({ count: hubStore.markNotificationsRead(me, body.ids) }) },
    'POST /api/notifications/delete': { who: 'user', about: 'Xóa thư: một vài lá (ids), hoặc mọi lá đã đọc (read: true)', run: ({ me, body }) => ({ items: hubStore.deleteNotifications(me, body) }) },
    'POST /api/notifications/read-all': { who: 'user', about: 'Đánh dấu đã đọc hết', run: ({ me }) => ({ count: hubStore.markAllNotificationsRead(me) }) },
  },
};
