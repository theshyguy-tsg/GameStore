/** Trò chuyện: kênh thế giới và tin nhắn riêng. Chat trong bàn đi qua kết nối trực tiếp, xem socket.js. */
import { hubStore } from '../db/hubStore.js';
import { openChannel } from '../social/groups.js';
import { changePair, isPaired, pairView, vanishFor } from '../social/pairs.js';
import { faceUrl, publicKey, push, readTicket, subscribe, ticketFor, unsubscribe } from '../social/webPush.js';
import { sayInGroup } from './groups.js';
import { barOf, barText, muteText } from '../moderation.js';
import { LIMITS, readVoiceNote, saveVoiceNote } from '../storage/voiceNotes.js';
import { fail } from './http.js';

const faceOf = (a) => a && { id: a.user.id, username: a.user.username || '', displayName: a.profile?.displayName || a.user.username || 'Người chơi', avatarId: a.profile?.avatarId || 'av_navy_01' };
/** Đẩy tin riêng vừa gửi tới mọi máy của hai người. Người nhận không mở Tụ Bàn thì gửi thông báo tới điện thoại. */
function tell(rooms, account, to, out) {
  if (out.error) return out;
  const me = account.user.id;
  for (const id of [to, me]) rooms.pushToUser(id, { type: 'dm_received', message: out.message, sender: faceOf(account), recipient: faceOf(hubStore.getAccount(to)) || null });
  if (!rooms.isWatching(to)) {
    const m = out.message;
    const hush = isPaired(me, to);
    const body = hush ? 'Bạn có tin nhắn mới' : m.kind === 'voice' ? `Đoạn ghi âm ${m.secs} giây` : m.text.slice(0, 120);
    void push(to, { title: faceOf(account).displayName, body, tag: `dm:${me}`, channel: `dm:${me}`, kind: 'dm', icon: faceUrl(faceOf(account).avatarId), ticket: ticketFor(to, `dm:${me}`), hush }, { urgency: 'high' });
  }
  return out;
}
/** Nhắn riêng: đường trong app và nút Trả lời trên thông báo cùng đi qua đây. */
function sayToFriend({ me, account, to, text, rooms }) {
  const muted = muteText(me);
  if (muted) throw fail(403, muted);
  return tell(rooms, account, to, hubStore.sendDirectMessage(me, to, text, ...manner(me, to)));
}
/** Tin gửi trong góc hẹn hò: có thể tự biến mất, và thư báo không ghi nội dung. */
const manner = (me, to) => { const vanishAt = vanishFor(me, to); return [vanishAt ? { vanishAt } : {}, { hush: isPaired(me, to) }]; };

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
        const muted = muteText(me);
        if (muted) throw fail(403, muted);
        const message = hubStore.addChatMessage({ scope: 'world', userId: me, displayName: account.profile.displayName, text: body.text });
        if (message) rooms.broadcastWorldChat();
        return { ok: Boolean(message), message };
      },
    },
    'GET /api/dm/conversations': { who: 'user', about: 'Các cuộc trò chuyện riêng', run: ({ me }) => ({ items: hubStore.getDmConversations(me).map((c) => ({ ...c, pair: pairView(me, c.peerId) })) }) },
    'GET /api/dm/messages': { who: 'user', about: 'Tin nhắn với một người (peerId, limit)', run: ({ me, query, rooms }) => { const peer = query.get('peerId') || ''; return { items: hubStore.getDirectMessages(me, peer, Number(query.get('limit') || 50), () => rooms.pushToUser(peer, { type: 'dm_seen', by: me })), pair: pairView(me, peer) }; } },
    'POST /api/dm/send': {
      who: 'user', limit: [20, 60, 'Gửi tin quá nhanh.'], about: 'Nhắn riêng (toUserId, text)',
      run: ({ me, account, body, rooms }) => sayToFriend({ me, account, to: body.toUserId, text: body.text, rooms }),
    },
    'POST /api/push/act': {
      who: 'all', limit: [30, 60, 'Bạn thao tác quá nhanh.'], about: 'Nút trên thông báo điện thoại (ticket trong thông báo; act: reply kèm text, like, decline). Không cần phiên đăng nhập',
      run({ body, rooms }) {
        const at = readTicket(body.ticket);
        const account = at && hubStore.getAccount(at.userId);
        if (!account) throw fail(401, 'Thông báo này đã cũ, hãy mở Tụ Bàn để nhắn.');
        const bar = barOf({ userId: at.userId });
        if (bar) throw fail(403, barText(bar));
        const [kind, id] = at.channel.split(':');
        if (body.act === 'decline') { if (kind === 'dm') rooms.calls.decline({ userId: at.userId }, at.channel); return {}; }
        const text = body.act === 'like' ? '👍' : String(body.text || '');
        if (kind !== 'dm') { const out = sayInGroup({ me: at.userId, channel: at.channel, text, rooms }); return out.error ? out : { text: out.message.text }; }
        const out = sayToFriend({ me: at.userId, account, to: id, text, rooms });
        if (out.error) return out;
        hubStore.getDirectMessages(at.userId, id, 1, () => rooms.pushToUser(id, { type: 'dm_seen', by: at.userId })); // đã trả lời tức là đã đọc
        return { text: out.message.text };
      },
    },
    'POST /api/dm/pair': {
      who: 'user', limit: [20, 60, 'Bạn bấm hơi nhanh, chờ một chút nhé.'], about: 'Góc hẹn hò với một người bạn (peerId, act: ask, accept, decline, end, set; kèm tone, vanish khi set)',
      run({ me, account, body, rooms }) {
        const peer = String(body.peerId || '');
        const out = changePair(me, peer, body.act, body);
        if (out.error) return out;
        // Mỗi lần đổi đều để lại một dòng trong khung chat cho cả hai cùng biết
        const message = out.note ? hubStore.addDmNote(me, peer, out.note, { quiet: body.act !== 'ask' }) : null;
        for (const [id, other] of [[me, peer], [peer, me]]) {
          rooms.pushToUser(id, { type: 'dm_pair', peerId: other, pair: pairView(id, other) });
          if (message) rooms.pushToUser(id, { type: 'dm_received', message, sender: faceOf(account), recipient: faceOf(hubStore.getAccount(peer)) });
        }
        if (body.act === 'ask' && !rooms.isWatching(peer)) void push(peer, { title: faceOf(account).displayName, body: 'gửi cho bạn một lời mời riêng', tag: `dm:${me}`, channel: `dm:${me}`, kind: 'dm' });
        return { ok: true, pair: pairView(me, peer) };
      },
    },
    'GET /api/push/key': { who: 'user', about: 'Khóa công khai để trình duyệt xin nhận thông báo đẩy', run: () => ({ key: publicKey() }) },
    'POST /api/push/on': { who: 'user', limit: [20, 600, 'Thử lại sau ít phút nhé.'], about: 'Máy này nhận thông báo đẩy (sub: { endpoint, keys })', run: ({ me, body }) => subscribe(me, body.sub) },
    'POST /api/push/off': { who: 'user', limit: [20, 600, 'Thử lại sau ít phút nhé.'], about: 'Máy này thôi nhận thông báo đẩy (endpoint)', run: ({ body }) => unsubscribe(String(body.endpoint || '')) },
    'POST /api/dm/voice': {
      who: 'user', limit: [12, 60, 'Gửi ghi âm quá nhanh.'], binary: true, maxBody: LIMITS.BYTES, about: 'Gửi đoạn ghi âm cho một người bạn (to, secs, wave trên địa chỉ; thân là file tiếng đã nén)',
      run({ me, account, body, query, rooms }) {
        const muted = muteText(me);
        if (muted) throw fail(403, muted);
        const to = query.get('to') || '';
        if (!hubStore.areFriends(me, to)) throw fail(403, 'Chỉ gửi ghi âm được cho bạn bè.');
        if (hubStore.isBlockedBetween(me, to)) throw fail(403, 'Không thể gửi tin nhắn do có thiết lập chặn.');
        const secs = Math.round(Number(query.get('secs')));
        if (!(secs >= 1 && secs <= LIMITS.SECS)) throw fail(400, `Đoạn ghi âm dài tối đa ${LIMITS.SECS} giây.`);
        const wave = String(query.get('wave') || '').replace(/[^0-9a-f]/g, '').slice(0, 36);
        return tell(rooms, account, to, hubStore.sendDirectMessage(me, to, 'Đoạn ghi âm', { kind: 'voice', note: saveVoiceNote(me, body), secs, wave, ...manner(me, to)[0] }, manner(me, to)[1]));
      },
    },
    'GET /api/dm/voice/:id': {
      who: 'user', limit: [120, 60, 'Tải ghi âm quá nhanh.'], file: true, about: 'Tải một đoạn ghi âm; chỉ hai người trong cuộc trò chuyện tải được',
      run({ me, params }) {
        if (!hubStore.hasVoiceNote(me, params.id)) throw fail(404, 'Không tìm thấy đoạn ghi âm.');
        const found = readVoiceNote(params.id);
        if (!found) throw fail(410, `Đoạn ghi âm đã hết hạn. Mỗi đoạn được giữ ${LIMITS.DAYS} ngày.`);
        return found;
      },
    },
  },
};
