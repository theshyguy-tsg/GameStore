/** Bạn bè: danh sách, lời mời, tìm người, chặn và tố cáo. */
import { hubStore } from '../db/hubStore.js';
import { friendsView } from '../realtime.js';

export default {
  id: 'friends',
  nameVi: 'Bạn bè',
  routes: {
    'GET /api/friends': { who: 'user', about: 'Bạn bè, lời mời và ai đang online', run: ({ me, rooms }) => friendsView(rooms, me) },
    'GET /api/friends/search': { who: 'user', about: 'Tìm người chơi theo tên (q)', run: ({ me, query }) => ({ users: hubStore.searchUsers(query.get('q') || '', me) }) },
    'POST /api/friends/request': { who: 'user', about: 'Gửi lời mời kết bạn (username)', run: ({ me, body }) => hubStore.sendFriendRequest(me, body.username) },
    'POST /api/friends/respond': { who: 'user', about: 'Nhận hoặc từ chối lời mời (requestId, accept)', run: ({ me, body }) => hubStore.respondFriendRequest(me, body.requestId, Boolean(body.accept)) },
    'POST /api/friends/remove': { who: 'user', about: 'Hủy kết bạn (userId)', run: ({ me, body }) => hubStore.removeFriend(me, String(body.userId || '')) },
    'GET /api/users/blocked': { who: 'user', about: 'Những người mình đã chặn', run: ({ me }) => ({ items: hubStore.getBlockedUsers(me) }) },
    'POST /api/users/block': { who: 'user', about: 'Chặn một người (targetUserId)', run: ({ me, body }) => hubStore.blockUser(me, body.targetUserId) },
    'POST /api/users/unblock': { who: 'user', about: 'Bỏ chặn (targetUserId)', run: ({ me, body }) => hubStore.unblockUser(me, body.targetUserId) },
    'POST /api/reports': {
      who: 'user', limit: [5, 600, 'Gửi báo cáo quá nhanh.'], about: 'Tố cáo một người chơi (targetUserId, reason, detail)',
      run: ({ me, body }) => hubStore.createReport({ reporterId: me, targetUserId: body.targetUserId, reason: body.reason, detail: body.detail }),
    },
  },
};
