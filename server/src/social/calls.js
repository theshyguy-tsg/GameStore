/**
 * Cuộc gọi thoại trong tin riêng, nhóm và hội.
 *
 * Mỗi cuộc gọi mang hình dạng của một bàn (code, players, spectators, settings) nên dùng thẳng kênh thoại ở voice.js.
 * Một máy chỉ ở một kênh thoại: vào cuộc gọi thì tạm rời thoại của bàn đang chơi, gác máy thì về lại bàn.
 * Không ghi âm. Cuộc gọi chỉ nằm trong bộ nhớ, kết thúc thì để lại một dòng trong khung chat.
 */
import { hubStore } from '../db/hubStore.js';
import { faceOf, nameOf, openChannel, post } from './groups.js';
import { MAX_VOICE } from '../voice.js';
import { faceUrl, push, ticketFor } from './webPush.js';

const RING_MS = 45_000; // gọi riêng không ai bắt máy
const GRACE_MS = 15_000; // rớt mạng thì giữ chỗ chừng này

export const lasting = (ms) => { const s = Math.max(1, Math.round(ms / 1000)); return s < 60 ? `${s} giây` : `${Math.floor(s / 60)} phút${s % 60 ? ` ${s % 60} giây` : ''}`; };

export class Calls {
  constructor(rooms) {
    this.rooms = rooms;
    this.live = new Map(); // khóa kênh -> cuộc gọi
  }

  /** Tên kênh theo mắt người xem: tin riêng thì là `dm:<người kia>`. */
  _seenBy(call, userId) { return call.kind === 'dm' ? `dm:${call.memberIds.find((id) => id !== userId)}` : call.key; }

  _view(call, userId) {
    return {
      type: 'call_state', channel: this._seenBy(call, userId), code: call.code, by: call.by, startedAt: call.startedAt, answeredAt: call.answeredAt,
      people: call.players.map((p) => ({ ...p.face, lost: !p.client })),
    };
  }

  _tell(call) {
    for (const id of call.memberIds) this.rooms.pushToUser(id, this._view(call, id));
  }

  /** Người vừa mở app: cho biết những cuộc gọi đang diễn ra ở kênh của họ. */
  hello(client) {
    if (!client.userId) return;
    for (const call of this.live.values()) if (call.memberIds.includes(client.userId)) client.sendJson(this._view(call, client.userId));
  }

  join(client, channel) {
    const me = client.userId;
    const at = openChannel(channel, me);
    if (!at) return this._refuse(client, String(channel).startsWith('dm:') ? 'Chỉ gọi được cho bạn bè.' : 'Bạn không ở trong kênh này.');
    let call = this.live.get(at.key);
    if (client.call && client.call !== call) this.leave(client);
    if (!call) {
      call = { key: at.key, code: `call:${at.key}`, kind: at.kind, id: at.id, name: at.name, memberIds: at.memberIds, players: [], spectators: [], settings: {}, by: me, startedAt: Date.now(), answeredAt: null, timer: null };
      this.live.set(at.key, call);
      if (call.kind === 'dm') {
        call.timer = setTimeout(() => this.end(call), RING_MS);
        const to = call.memberIds.find((id) => id !== me);
        // Đang đóng Tụ Bàn: điện thoại rung lên như có cuộc gọi, chạm vào là mở app và chuông vẫn còn
        if (!this.rooms.isWatching(to)) void push(to, { title: `${nameOf(me)} đang gọi`, body: 'Chạm để nghe máy', tag: `call:${me}`, channel: `dm:${me}`, kind: 'call', icon: faceUrl(faceOf(me).avatarId), ticket: ticketFor(to, `dm:${me}`) }, { ttl: 40, urgency: 'high' });
      }
    }
    const old = call.players.find((p) => p.id === me);
    if (!old && call.players.length >= MAX_VOICE) return this._refuse(client, `Cuộc gọi đã đủ ${MAX_VOICE} người.`);
    this.rooms.voice.setState(client, { on: false }); // rời thoại của bàn
    if (old) {
      clearTimeout(old.gone);
      if (old.client && old.client !== client) { old.client.call = null; old.client.sendJson({ type: 'call_left', channel: this._seenBy(call, me), why: 'moved' }); }
      old.client = client;
    } else call.players.push({ id: me, userId: me, client, face: faceOf(me) });
    client.call = call;
    if (call.players.length > 1 && !call.answeredAt) { call.answeredAt = Date.now(); clearTimeout(call.timer); }
    client.sendJson({ type: 'call_joined', channel: this._seenBy(call, me), code: call.code });
    this._tell(call);
  }

  _refuse(client, message) { client.sendJson({ type: 'call_left', why: 'refused', message }); }

  leave(client, why = 'left') {
    const { call } = client;
    if (call) this._drop(call, client.userId, why);
  }

  _drop(call, userId, why) {
    const p = call.players.find((x) => x.id === userId);
    if (!p) return;
    clearTimeout(p.gone);
    call.players = call.players.filter((x) => x !== p);
    if (p.client) { p.client.call = null; p.client.sendJson({ type: 'call_left', channel: this._seenBy(call, userId), why }); }
    if (!call.players.length || call.kind === 'dm') return this.end(call); // gọi riêng: một người gác máy là hết
    this.rooms.voice.refresh(call);
    this._tell(call);
  }

  /** Từ chối cuộc gọi riêng. Nhóm và hội thì chỉ tắt chuông ở máy mình. */
  decline(client, channel) {
    const at = openChannel(channel, client.userId);
    const call = at?.kind === 'dm' && this.live.get(at.key);
    if (call && !call.answeredAt && call.by !== client.userId) this.end(call, 'declined');
  }

  end(call, why = 'ended') {
    if (this.live.get(call.key) !== call) return;
    this.live.delete(call.key);
    clearTimeout(call.timer);
    const left = call.players;
    call.players = [];
    for (const p of left) {
      clearTimeout(p.gone);
      if (!p.client) continue;
      p.client.call = null;
      p.client.sendJson({ type: 'call_left', channel: this._seenBy(call, p.id), why: call.answeredAt || why !== 'ended' ? why : 'missed' });
    }
    this._tell(call);
    const ms = call.answeredAt ? Date.now() - call.answeredAt : 0;
    if (call.kind === 'dm') {
      const to = call.memberIds.find((id) => id !== call.by);
      const message = hubStore.addCallLog(call.by, to, Math.round(ms / 1000));
      for (const id of call.memberIds) this.rooms.pushToUser(id, { type: 'dm_received', message, sender: faceOf(call.by), recipient: faceOf(to) });
      if (!ms && !this.rooms.isWatching(to)) void push(to, { title: `Cuộc gọi nhỡ từ ${nameOf(call.by)}`, body: 'Chạm để nhắn lại', tag: `call:${call.by}`, channel: `dm:${call.by}`, kind: 'dm', icon: faceUrl(faceOf(call.by).avatarId), ticket: ticketFor(to, `dm:${call.by}`) }); // thay cho thông báo đang gọi
      return;
    }
    const message = post(call.key, { text: ms ? `Cuộc gọi đã kết thúc, dài ${lasting(ms)}.` : `${nameOf(call.by)} đã gọi nhưng chưa ai vào.` });
    for (const id of call.memberIds) this.rooms.pushToUser(id, { type: 'group_message', channel: call.key, message });
  }

  /** Rớt mạng: giữ chỗ một lúc để máy tự vào lại. */
  drop(client) {
    const { call } = client;
    const p = call?.players.find((x) => x.client === client);
    client.call = null;
    if (!p) return;
    p.client = null;
    p.gone = setTimeout(() => this._drop(call, p.id, 'left'), GRACE_MS);
    this.rooms.voice.refresh(call);
    this._tell(call);
  }

  /** Thành viên hay quan hệ vừa đổi: ai hết quyền thì ra khỏi cuộc gọi. */
  recheck() {
    for (const call of [...this.live.values()]) {
      const at = call.players.length && openChannel(this._seenBy(call, call.players[0].id), call.players[0].id);
      if (at) call.memberIds = at.memberIds;
      for (const p of [...call.players]) if (!openChannel(this._seenBy(call, p.id), p.id)) this._drop(call, p.id, 'left');
    }
  }

  /** Đang gõ: chỉ chuyển cho bạn bè, không lưu lại. */
  typing(client, to) {
    if (!client.userId || Date.now() - (client.typedAt || 0) < 1500 || !hubStore.areFriends(client.userId, to)) return;
    client.typedAt = Date.now();
    this.rooms.pushToUser(to, { type: 'dm_typing', by: client.userId });
  }

  handle(client, msg) {
    if (msg.type === 'dm_typing') { this.typing(client, String(msg.to || '')); return true; }
    if (!String(msg.type).startsWith('call_')) return false;
    if (!client.userId) this._refuse(client, 'Đăng nhập để gọi thoại.');
    else if (msg.type === 'call_join') this.join(client, msg.channel);
    else if (msg.type === 'call_leave') this.leave(client);
    else if (msg.type === 'call_decline') this.decline(client, msg.channel);
    return true;
  }
}
