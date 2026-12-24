/** Trò chuyện: kênh thế giới và tin nhắn riêng. Chat trong bàn đi qua kết nối trực tiếp, xem socket.js. */
import { hubStore } from '../db/hubStore.js';
import { openChannel } from '../social/groups.js';
import { fail } from './http.js';

export default {
  id: 'chat',
  nameVi: 'Trò chuyện',
  routes: {
    'GET /api/chat/world': { who: 'all', about: '50 tin gần nhất của kênh thế giới', run: () => ({ messages: hubStore.getChatMessages('world', null, 50) }) },
    'GET /api/chat/history': {
      who: 'all', limit: [60, 60, 'Tải lịch sử quá nhanh.'], about: 'Tin cũ hơn của một kênh (channel là world, room, dm:<id>, group:<id> hoặc clan:<id>; before là mã tin đang có, limit)',
      run({ me, query, rooms }) {
        const [scope, peerId] = (query.get('channel') || 'world').split(':');
        const page = { scope, me, before: query.get('before') || null, limit: query.get('limit') || 40 };
        if (scope === 'world') return hubStore.getChatHistory(page);
        if (!me) throw fail(401, 'Đăng nhập để xem lại tin cũ.');
        if (scope === 'dm') return hubStore.getChatHistory({ ...page, peerId });
        if (scope === 'group' || scope === 'clan') {
          if (!openChannel(`${scope}:${peerId}`, me)) throw fail(403, 'Bạn không ở trong kênh này.');
          return hubStore.getChatHistory({ ...page, roomCode: peerId });
        }
        const roomCode = scope === 'room' ? rooms.seatedAt(me) : null; // chỉ người đang ngồi ở bàn mới đọc được chat của bàn
        if (!roomCode) throw fail(403, 'Bạn không ở bàn này.');
        return hubStore.getChatHistory({ ...page, roomCode });
      },
    },
    'POST /api/chat/world': {
      who: 'user', about: 'Gửi tin lên kênh thế giới (text)',
      run({ me, account, body, rooms }) {
        const message = hubStore.addChatMessage({ scope: 'world', userId: me, displayName: account.profile.displayName, text: body.text });
        if (message) rooms.broadcastWorldChat();
        return { ok: Boolean(message), message };
      },
    },
    'GET /api/dm/conversations': { who: 'user', about: 'Các cuộc trò chuyện riêng', run: ({ me }) => ({ items: hubStore.getDmConversations(me) }) },
    'GET /api/dm/messages': { who: 'user', about: 'Tin nhắn với một người (peerId, limit)', run: ({ me, query }) => ({ items: hubStore.getDirectMessages(me, query.get('peerId') || '', Number(query.get('limit') || 50)) }) },
    'POST /api/dm/send': {
      who: 'user', limit: [20, 60, 'Gửi tin quá nhanh.'], about: 'Nhắn riêng (toUserId, text)',
      run({ me, account, body, rooms }) {
        const out = hubStore.sendDirectMessage(me, body.toUserId, body.text);
        if (!out.error) {
          const recipient = hubStore.getAccount(body.toUserId);
          const payload = {
            type: 'dm_received',
            message: out.message,
            sender: {
              id: me,
              username: account?.user?.username || '',
              displayName: account?.profile?.displayName || account?.user?.username || 'Người chơi',
              avatarId: account?.profile?.avatarId || 'av_navy_01',
            },
            recipient: recipient ? {
              id: recipient.user.id,
              username: recipient.user.username || '',
              displayName: recipient.profile?.displayName || recipient.user.username || 'Người chơi',
              avatarId: recipient.profile?.avatarId || 'av_navy_01',
            } : null,
          };
          for (const id of [body.toUserId, me]) rooms.pushToUser(id, payload);
        }
        return out;
      },
    },
  },
};
