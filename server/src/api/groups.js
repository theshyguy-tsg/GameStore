/** Nhóm chat và kênh của hội: danh sách, tin nhắn, lập nhóm, thêm bớt người. Gọi thoại đi qua kết nối trực tiếp, xem socket.js. */
import { hubStore } from '../db/hubStore.js';
import { addMembers, createGroup, groupsView, markRead, openChannel, post, removeMember, renameGroup } from '../social/groups.js';
import { muteText } from '../moderation.js';
import { faceUrl, push, ticketFor } from '../social/webPush.js';
import { fail } from './http.js';

/** Gửi một tin tới mọi người trong kênh đang mở app. */
export function tellChannel(rooms, channel, message) {
  if (!message) return;
  const [kind, id] = channel.split(':');
  const row = (kind === 'group' ? hubStore.db.chatGroups : hubStore.db.clans).find((x) => x.id === id);
  for (const userId of row?.memberIds || []) rooms.pushToUser(userId, { type: 'group_message', channel, message });
}
const must = (channel, me) => {
  const at = openChannel(channel, me);
  if (!at || at.kind === 'dm') throw fail(403, 'Bạn không ở trong kênh này.');
  return at;
};
/** Nhắn vào nhóm hoặc hội. Ai không mở Tụ Bàn thì nhận thông báo, tên nhóm ở đầu, tên người nói trước câu nói. */
export function sayInGroup({ me, channel, text, rooms }) {
  const at = must(channel, me);
  const muted = muteText(me);
  if (muted) throw fail(403, muted);
  const message = post(channel, { userId: me, text });
  if (!message) return { error: 'Nội dung tin nhắn không được để trống.' };
  markRead(me, channel);
  tellChannel(rooms, channel, message);
  for (const id of at.memberIds) {
    if (id !== me && !rooms.isWatching(id)) void push(id, { title: at.name, body: `${message.displayName}: ${message.text.slice(0, 120)}`, tag: channel, channel, kind: 'group', icon: faceUrl(message.avatarId), ticket: ticketFor(id, channel) });
  }
  return { message };
}
/** Làm một việc của nhóm rồi báo dòng tin của nó cho những người còn trong nhóm. */
const change = (fn) => ({ me, body, rooms }) => {
  const out = fn(me, body);
  const channel = out.channel || `group:${body.groupId}`;
  tellChannel(rooms, channel, out.message);
  rooms.calls.recheck();
  return out.error ? out : { ok: true, channel, items: groupsView(me) };
};

export default {
  id: 'groups',
  nameVi: 'Nhóm chat',
  routes: {
    'GET /api/groups': { who: 'user', about: 'Nhóm và hội của mình, kèm thành viên, số tin chưa đọc', run: ({ me }) => ({ items: groupsView(me) }) },
    'GET /api/groups/messages': {
      who: 'user', about: '60 tin gần nhất của một kênh, đồng thời đánh dấu đã đọc (channel là group:<id> hoặc clan:<id>)',
      run({ me, query }) {
        const channel = query.get('channel') || '';
        const at = must(channel, me);
        markRead(me, channel);
        return hubStore.getChatHistory({ scope: at.kind, roomCode: at.id, me, limit: 60 });
      },
    },
    'POST /api/groups/read': { who: 'user', about: 'Đánh dấu đã đọc (channel)', run({ me, body }) { must(body.channel, me); markRead(me, body.channel); return {}; } },
    'POST /api/groups/send': {
      who: 'user', limit: [30, 60, 'Gửi tin quá nhanh.'], about: 'Nhắn vào nhóm hoặc hội (channel, text)',
      run: ({ me, body, rooms }) => sayInGroup({ me, channel: body.channel, text: body.text, rooms }),
    },
    'POST /api/groups/create': { who: 'user', limit: [6, 600, 'Lập nhóm quá nhanh.'], about: 'Lập nhóm với bạn bè (name, memberIds)', run: change(createGroup) },
    'POST /api/groups/add': { who: 'user', limit: [20, 600, 'Thêm người quá nhanh.'], about: 'Thêm bạn vào nhóm (groupId, memberIds)', run: change(addMembers) },
    'POST /api/groups/rename': { who: 'user', about: 'Đổi tên nhóm, trưởng nhóm (groupId, name)', run: change(renameGroup) },
    'POST /api/groups/leave': { who: 'user', about: 'Rời nhóm (groupId)', run: change((me, { groupId }) => removeMember(me, { groupId })) },
    'POST /api/groups/kick': { who: 'user', about: 'Mời một người ra, trưởng nhóm (groupId, userId)', run: change((me, { groupId, userId }) => removeMember(me, { groupId, userId: String(userId || '') })) },
  },
};
