/** Hồ sơ: tên, ảnh đại diện, cài đặt cá nhân và bảng số liệu của mình. */
import { hubStore } from '../db/hubStore.js';
import { HALL_SHOP, shopService } from '../shop/shopService.js';
import { saveAvatar } from '../storage/avatarFiles.js';
import { isAdminAccount } from '../security/rateLimit.js';
import { logger } from '../logger.js';
import { fail } from './http.js';

export default {
  id: 'profile',
  nameVi: 'Hồ sơ và cài đặt',
  routes: {
    'GET /api/profile': { who: 'user', about: 'Hồ sơ của mình', run: ({ account }) => ({ profile: account.profile, user: account.user }) },
    'GET /api/users/:id/summary': {
      who: 'all', limit: [90, 60, 'Xem hồ sơ quá nhanh.'], about: 'Thẻ mini-profile theo ngữ cảnh (scope=world|game, game=<slug>)',
      run({ me, params, query }) {
        const scope = query.get('scope') === 'game' ? 'game' : 'world';
        const gameId = query.get('game') || null;
        const summary = hubStore.getUserContextSummary(params.id, { scope, gameId, viewerId: me });
        if (!summary) throw fail(404, 'Không tìm thấy người chơi này.');
        return { summary: { ...summary, skins: shopService.publicLoadout(params.id, HALL_SHOP) } };
      },
    },
    'POST /api/users/like': { who: 'user', limit: [40, 60, 'Bấm thích quá nhanh.'], about: 'Thích hoặc bỏ thích hồ sơ một người (userId, on)', run: ({ me, body }) => hubStore.likeProfile(me, String(body.userId || ''), body.on !== false) },
    'PUT /api/profile': {
      who: 'user', limit: [15, 300, 'Bạn sửa hồ sơ quá nhanh.'], about: 'Đổi tên, tên người dùng, khung, ảnh có sẵn',
      run({ me, body, rooms }) {
        const { customAvatarUrl, ...patch } = body; // ảnh riêng chỉ vào được qua /api/profile/avatar, nơi kiểm nội dung tệp
        const updated = hubStore.updateProfile(me, patch);
        if (updated?.error) throw fail(409, updated.error, { field: updated.field });
        if (updated) rooms.syncPlayerProfile(me, updated);
        logger.info('profile', 'profile_updated', { userId: me });
        return { account: updated };
      },
    },
    'GET /api/avatars': { who: 'all', about: 'Ảnh đại diện có sẵn', run: () => ({ items: hubStore.getAvatarItems() }) },
    'POST /api/profile/avatar': {
      who: 'user', limit: [6, 300, 'Bạn đổi ảnh quá nhanh.'], maxBody: 3_500_000, about: 'Tải ảnh riêng, chỉ tài khoản Google',
      async run({ me, account, body, rooms }) {
        if (account.user.authProvider !== 'google') throw fail(403, 'Tài khoản Khách không thể tải ảnh riêng. Hãy đăng nhập Gmail để mở khóa tính năng này.');
        const { url, ...file } = await saveAvatar(me, body.dataUrl);
        hubStore.recordAvatarUpload({ userId: me, url, ...file });
        const updated = hubStore.updateProfile(me, { avatarId: `custom:${url}`, customAvatarUrl: url });
        if (updated?.error) throw fail(409, updated.error, { field: updated.field });
        if (updated) rooms.syncPlayerProfile(me, updated);
        logger.info('profile', 'custom_avatar_uploaded', { userId: me, ...file });
        return { account: updated, avatarUrl: url, storageMode: file.storageMode };
      },
    },
    'GET /api/settings': { who: 'user', about: 'Cài đặt của mình', run: ({ account }) => ({ settings: account.settings }) },
    'PUT /api/settings': {
      who: 'user', about: 'Lưu cài đặt',
      run({ me, body, rooms }) {
        const settings = hubStore.updateSettings(me, body);
        const updated = hubStore.getAccountBundle(me);
        if (updated) rooms.syncPlayerProfile(me, updated);
        logger.info('settings', 'audio_voice_updated', { userId: me, noiseSuppression: settings.noiseSuppression });
        return { settings };
      },
    },
    'GET /api/dashboard': {
      who: 'user', about: 'Số liệu, phiên đăng nhập và nhật ký của mình',
      run({ me, account, token, ip, agent, rooms }) {
        hubStore.touchSession(token, { ip, userAgent: agent });
        return { dashboard: hubStore.getPlayerDashboard(me, token), live: rooms.getTelemetrySnapshot(), isAdmin: isAdminAccount(account) };
      },
    },
  },
};
