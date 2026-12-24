/** Trò chuyện: kênh thế giới và tin nhắn riêng. Chat trong bàn đi qua kết nối trực tiếp, xem socket.js. */
import { hubStore } from '../db/hubStore.js';

export default {
  id: 'chat',
  nameVi: 'Trò chuyện',
  routes: {
    'GET /api/chat/world': { who: 'all', about: '50 tin gần nhất của kênh thế giới', run: () => ({ messages: hubStore.getChatMessages('world', null, 50) }) },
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
      run({ me, body, rooms }) {
        const out = hubStore.sendDirectMessage(me, body.toUserId, body.text);
        if (!out.error) for (const id of [body.toUserId, me]) rooms.pushToUser(id, { type: 'dm_received', message: out.message });
        return out;
      },
    },
  },
};
