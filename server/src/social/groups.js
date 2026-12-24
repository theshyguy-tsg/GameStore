/**
 * Nhóm chat và chat của hội. Cả hai là một kênh: `group:<id>` hoặc `clan:<id>`, tin nằm chung bảng chatMessages (scope là group hoặc clan).
 * Người ngoài kênh không đọc, không gửi, không gọi được: mọi việc đều đi qua `openChannel`.
 */
import crypto from 'node:crypto';
import { hubStore } from '../db/hubStore.js';

export const GROUP_MAX = 16; // bằng số người một cuộc gọi chứa được
const GROUPS_PER_USER = 20;
const KEEP = 400; // số tin giữ lại cho mỗi kênh
const no = (error) => ({ error });
const now = () => new Date().toISOString();
const db = () => hubStore.db;

export const faceOf = (id) => {
  const p = db().profiles.find((x) => x.userId === id);
  const u = db().users.find((x) => x.id === id);
  return { id, username: u?.username || '', displayName: p?.displayName || u?.username || 'Người chơi', avatarId: p?.avatarId || 'av_navy_01' };
};
const nameOf = (id) => faceOf(id).displayName;

/** Kênh mà `me` được vào, hoặc null. Tin riêng cũng đi qua đây để gọi thoại dùng chung một cửa. */
export function openChannel(channel, me) {
  const [kind, id] = String(channel || '').split(':');
  if (!me || !id) return null;
  if (kind === 'dm') {
    if (id === me || !hubStore.areFriends(me, id) || hubStore.isBlocked(me, id)) return null;
    return { kind, id, key: `dm:${[me, id].sort().join('.')}`, memberIds: [me, id] };
  }
  const row = kind === 'group' ? db().chatGroups.find((g) => g.id === id) : kind === 'clan' ? db().clans.find((c) => c.id === id) : null;
  if (!row?.memberIds.includes(me)) return null;
  return { kind, id, key: `${kind}:${id}`, memberIds: row.memberIds, name: row.name, row };
}
const groupOf = (id, me) => openChannel(`group:${id}`, me)?.row;

/** Các kênh nhóm và hội của một người, kênh có tin mới đứng trước. */
export function groupsView(me) {
  const all = [
    ...db().chatGroups.filter((g) => g.memberIds.includes(me)).map((g) => ({ kind: 'group', row: g, ownerId: g.ownerId, max: GROUP_MAX })),
    ...db().clans.filter((c) => c.memberIds.includes(me)).map((c) => ({ kind: 'clan', row: c, ownerId: c.leaderId, max: 30 })),
  ];
  return all.map(({ kind, row, ownerId, max }) => {
    const channel = `${kind}:${row.id}`;
    const list = messagesOf(kind, row.id, me);
    const seen = db().chatReads.find((r) => r.userId === me && r.channel === channel)?.at || row.createdAt;
    const last = list.at(-1) || null;
    return {
      channel, kind, id: row.id, name: row.name, tag: row.tag || '', ownerId, max, createdAt: row.createdAt,
      members: row.memberIds.map(faceOf),
      unread: list.filter((m) => m.userId && m.userId !== me && m.createdAt > seen).length,
      lastMessage: last && { userId: last.userId, displayName: last.displayName, text: last.text, createdAt: last.createdAt },
    };
  }).sort((a, b) => (b.lastMessage?.createdAt || b.createdAt).localeCompare(a.lastMessage?.createdAt || a.createdAt));
}

const messagesOf = (kind, id, viewer) => hubStore._chatOf(kind, id, viewer);

export function markRead(me, channel) {
  const at = now();
  const row = db().chatReads.find((r) => r.userId === me && r.channel === channel);
  if (row) row.at = at; else db().chatReads.push({ userId: me, channel, at });
  hubStore._save();
}

/** Ghi một tin vào kênh. `userId` bỏ trống là dòng báo của hệ thống ("An đã rời nhóm"). */
export function post(channel, { userId = null, text }) {
  const [kind, id] = channel.split(':');
  const clean = String(text || '').trim().slice(0, 300);
  if (!clean) return null;
  const message = { id: crypto.randomUUID(), scope: kind, roomCode: id, userId, displayName: userId ? nameOf(userId) : '', text: clean, createdAt: now() };
  const list = db().chatMessages;
  list.push(message);
  const same = list.filter((m) => m.scope === kind && m.roomCode === id);
  if (same.length > KEEP) list.splice(list.indexOf(same[0]), 1);
  hubStore._save();
  return { ...message, avatarId: userId ? faceOf(userId).avatarId : null };
}

/** Bạn bè trong danh sách gửi lên, bỏ người lạ và người trùng. */
const friendsIn = (me, ids) => [...new Set(Array.isArray(ids) ? ids.map(String) : [])].filter((id) => id !== me && hubStore.areFriends(me, id) && !hubStore.isBlocked(me, id));
const cleanName = (name) => String(name || '').replace(/\s+/g, ' ').trim().slice(0, 32);
const tellAdded = (me, group, ids) => ids.forEach((id) => hubStore.addNotification(id, {
  kind: 'group', title: `${nameOf(me)} thêm bạn vào nhóm ${group.name}`, body: `Nhóm có ${group.memberIds.length} người. Bạn có thể nhắn tin, gọi thoại với cả nhóm, hoặc rời nhóm bất cứ lúc nào.`,
  data: { from: faceOf(me), channel: `group:${group.id}`, name: group.name, members: group.memberIds.length },
}));

export function createGroup(me, { name, memberIds }) {
  const ids = friendsIn(me, memberIds);
  if (!ids.length) return no('Hãy chọn ít nhất một người bạn.');
  if (ids.length + 1 > GROUP_MAX) return no(`Nhóm nhiều nhất ${GROUP_MAX} người.`);
  if (db().chatGroups.filter((g) => g.memberIds.includes(me)).length >= GROUPS_PER_USER) return no(`Mỗi người ở tối đa ${GROUPS_PER_USER} nhóm.`);
  const clean = cleanName(name) || [me, ...ids].slice(0, 3).map(nameOf).join(', ').slice(0, 32);
  const group = { id: crypto.randomUUID(), name: clean, ownerId: me, memberIds: [me, ...ids], createdAt: now() };
  db().chatGroups.push(group);
  tellAdded(me, group, ids);
  const message = post(`group:${group.id}`, { text: `${nameOf(me)} đã lập nhóm ${clean}.` });
  return { channel: `group:${group.id}`, message };
}

export function addMembers(me, { groupId, memberIds }) {
  const group = groupOf(groupId, me);
  if (!group) return no('Không tìm thấy nhóm này.');
  const ids = friendsIn(me, memberIds).filter((id) => !group.memberIds.includes(id));
  if (!ids.length) return no('Hãy chọn ít nhất một người bạn chưa ở trong nhóm.');
  if (group.memberIds.length + ids.length > GROUP_MAX) return no(`Nhóm nhiều nhất ${GROUP_MAX} người.`);
  group.memberIds = [...group.memberIds, ...ids];
  ids.forEach((id) => markRead(id, `group:${group.id}`)); // người mới không bị báo đầy tin cũ
  tellAdded(me, group, ids);
  return { message: post(`group:${group.id}`, { text: `${nameOf(me)} đã thêm ${ids.map(nameOf).join(', ')}.` }) };
}

export function renameGroup(me, { groupId, name }) {
  const group = groupOf(groupId, me);
  const clean = cleanName(name);
  if (!group) return no('Không tìm thấy nhóm này.');
  if (group.ownerId !== me) return no('Chỉ trưởng nhóm đổi được tên.');
  if (clean.length < 2) return no('Tên nhóm cần từ 2 ký tự.');
  group.name = clean;
  return { message: post(`group:${group.id}`, { text: `${nameOf(me)} đổi tên nhóm thành ${clean}.` }) };
}

/** Rời nhóm, hoặc trưởng nhóm mời một người ra. Trưởng nhóm rời thì người vào sớm nhất lên thay. Hết người thì xóa nhóm. */
export function removeMember(me, { groupId, userId = me }) {
  const group = groupOf(groupId, me);
  if (!group || !group.memberIds.includes(userId)) return no('Không tìm thấy nhóm này.');
  if (userId !== me && group.ownerId !== me) return no('Chỉ trưởng nhóm mời được người khác ra.');
  group.memberIds = group.memberIds.filter((id) => id !== userId);
  db().chatReads = db().chatReads.filter((r) => !(r.userId === userId && r.channel === `group:${group.id}`));
  if (!group.memberIds.length) {
    db().chatGroups = db().chatGroups.filter((g) => g !== group);
    db().chatMessages = db().chatMessages.filter((m) => !(m.scope === 'group' && m.roomCode === group.id));
    hubStore._save();
    return { message: null };
  }
  if (group.ownerId === userId) group.ownerId = group.memberIds[0];
  return { message: post(`group:${group.id}`, { text: userId === me ? `${nameOf(me)} đã rời nhóm.` : `${nameOf(userId)} đã được mời ra khỏi nhóm.` }) };
}

/* ---------- Hội ---------- */
/** Mời bạn vào hội: gửi một lá thư có nút Vào hội. */
export function inviteToClan(me, { userId }) {
  const clan = db().clans.find((c) => c.memberIds.includes(me));
  if (!clan) return no('Bạn chưa ở hội nào.');
  if (!hubStore.areFriends(me, userId) || hubStore.isBlocked(me, userId)) return no('Chỉ mời được bạn bè.');
  if (db().clans.some((c) => c.memberIds.includes(userId))) return no(`${nameOf(userId)} đã ở trong một hội.`);
  hubStore.addNotification(userId, {
    key: `clan:${clan.id}:${me}`, kind: 'clan_invite', title: `${nameOf(me)} mời bạn vào hội ${clan.name}`, body: `Hội [${clan.tag}] đang có ${clan.memberIds.length}/30 người. Vào hội để chat và gọi thoại cùng mọi người.`,
    data: { from: faceOf(me), clanId: clan.id, name: clan.name, tag: clan.tag, members: clan.memberIds.length },
  });
  return { ok: true, name: nameOf(userId) };
}

export function kickFromClan(me, { userId }) {
  const clan = db().clans.find((c) => c.leaderId === me);
  if (!clan || userId === me || !clan.memberIds.includes(userId)) return no('Chỉ trưởng hội mời được người khác ra.');
  clan.memberIds = clan.memberIds.filter((id) => id !== userId);
  return { channel: `clan:${clan.id}`, message: post(`clan:${clan.id}`, { text: `${nameOf(userId)} đã được mời ra khỏi hội.` }) };
}

/** Dòng báo người vào, người ra ở kênh của hội. */
export function clanNote(clanId, me, text) {
  if (!db().clans.some((c) => c.id === clanId)) return null;
  if (text === 'vào') markRead(me, `clan:${clanId}`);
  return post(`clan:${clanId}`, { text: text === 'lập' ? `${nameOf(me)} đã lập hội.` : `${nameOf(me)} đã ${text} hội.` });
}

export { nameOf };
