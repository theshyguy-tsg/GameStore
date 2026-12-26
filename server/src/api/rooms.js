/** Bàn chơi: danh sách bàn, mời bạn, mẫu bàn đã lưu và cấu hình kênh thoại. Vào bàn và đánh bài xem socket.js. */
import { hubStore } from '../db/hubStore.js';
import { logger } from '../logger.js';
import { guestSeatId } from '../roomManager.js';
import { iceServers } from '../voice.js';

export default {
  id: 'rooms',
  nameVi: 'Bàn chơi',
  routes: {
    'GET /api/rooms': {
      who: 'all',
      about: 'Một trang bàn đang mở, bàn hợp với người xem đứng trước, kèm số người online (game, kind: public|private|open, q, offset, limit tối đa 50, guestId)',
      run: ({ rooms, query, me }) => {
        const gid = me ? null : guestSeatId(query.get('guestId'));
        return {
          ...rooms.hall.find(me || gid, { game: query.get('game') || '', kind: query.get('kind') || '', q: query.get('q') || '', offset: query.get('offset'), limit: query.get('limit') || undefined }),
          online: rooms.getOnlineCounts(),
        };
      },
    },
    'POST /api/rooms/invite': {
      who: 'user', limit: [12, 60, 'Mời quá nhanh.'], about: 'Mời một người vào bàn (roomCode, targetUserId)',
      run: ({ me, body, rooms }) => rooms.invite(String(body.roomCode || '').trim().toUpperCase(), me, String(body.targetUserId || '').trim()),
    },
    'POST /api/device-report': {
      who: 'all', limit: [6, 300, 'Gửi nhiều quá.'], maxBody: 6000, about: 'Người chơi gửi tình trạng đồ họa của máy mình để tìm lỗi',
      run({ me, body }) {
        const rec = hubStore.addDeviceReport({ ...body, userId: me });
        logger.info('client', 'device_report', {
          code: rec.code, userId: rec.userId, browser: rec.browser, screen: rec.screen, motion: rec.motion, level: rec.level, tier: rec.tier, calm: rec.calm, eco: rec.eco,
          gpu: rec.gpu, fps: rec.fps, images: rec.images, css: rec.css, badImages: rec.badImages, badCss: rec.badCss, build: rec.build,
        });
        return { code: rec.code };
      },
    },
    'GET /api/voice/config': { who: 'all', about: 'Máy chủ nối tiếng nói', run: () => iceServers() },
    'GET /api/presets': { who: 'user', about: 'Mẫu bàn đã lưu', run: ({ me }) => ({ items: hubStore.getRoomPresets(me) }) },
    'POST /api/presets': { who: 'user', about: 'Lưu mẫu bàn', run: ({ me, body }) => hubStore.saveRoomPreset(me, body) },
    'POST /api/presets/delete': { who: 'user', about: 'Xóa mẫu bàn (presetId)', run: ({ me, body }) => hubStore.deleteRoomPreset(me, body.presetId) },
  },
};
