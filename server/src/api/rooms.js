/** Bàn chơi: danh sách bàn, mời bạn, mẫu bàn đã lưu và cấu hình kênh thoại. Vào bàn và đánh bài xem socket.js. */
import { hubStore } from '../db/hubStore.js';
import { logger } from '../logger.js';
import { iceServers } from '../voice.js';

export default {
  id: 'rooms',
  nameVi: 'Bàn chơi',
  routes: {
    'GET /api/rooms': { who: 'all', about: 'Các bàn công khai (status)', run: ({ rooms, query }) => ({ rooms: rooms.listRooms(query.get('status') || 'all') }) },
    'POST /api/rooms/invite': {
      who: 'user', limit: [12, 60, 'Mời quá nhanh.'], about: 'Mời một người vào bàn (roomCode, targetUserId)',
      run: ({ me, body, rooms }) => rooms.invite(String(body.roomCode || '').trim().toUpperCase(), me, String(body.targetUserId || '').trim()),
    },
    'POST /api/device-report': {
      who: 'all', limit: [6, 300, 'Gửi nhiều quá.'], maxBody: 6000, about: 'Người chơi gửi tình trạng đồ họa của máy mình để tìm lỗi',
      run: ({ me, body }) => {
        const code = Math.random().toString(36).slice(2, 7).toUpperCase();
        const text = (v) => String(v ?? '').slice(0, 160);
        const list = (v) => (Array.isArray(v) ? v.slice(0, 12).map(text) : []);
        logger.info('client', 'device_report', {
          code, userId: me, browser: text(body.browser), screen: text(body.screen), motion: text(body.motion), level: text(body.level), tier: text(body.tier), calm: Boolean(body.calm), eco: Boolean(body.eco),
          gpu: text(body.gpu), fps: Number(body.fps) || 0, images: Number(body.images) || 0, css: Number(body.css) || 0, badImages: list(body.badImages), badCss: list(body.badCss), build: text(body.build),
        });
        return { code };
      },
    },
    'GET /api/voice/config': { who: 'all', about: 'Máy chủ nối tiếng nói', run: () => iceServers() },
    'GET /api/presets': { who: 'user', about: 'Mẫu bàn đã lưu', run: ({ me }) => ({ items: hubStore.getRoomPresets(me) }) },
    'POST /api/presets': { who: 'user', about: 'Lưu mẫu bàn', run: ({ me, body }) => hubStore.saveRoomPreset(me, body) },
    'POST /api/presets/delete': { who: 'user', about: 'Xóa mẫu bàn (presetId)', run: ({ me, body }) => hubStore.deleteRoomPreset(me, body.presetId) },
  },
};
