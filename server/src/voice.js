/**
 * Kênh thoại của từng bàn: ai đang nghe, ai đang mở mic, và chuyển lời chào kết nối giữa hai máy.
 *
 * Tiếng đi thẳng giữa máy của người chơi (WebRTC). Hai máy không nối thẳng được thì người nghe xin đi vòng: máy chủ
 * chuyển từng gói tiếng (tin nhị phân của WebSocket) tới đúng người xin, không giải nén và không ghi lại.
 * Máy chủ quyết định ai được nghe, ai được nói; người xem theo cài đặt của chủ phòng. Kênh thoại không lưu vào cơ sở dữ liệu.
 */
import { hubStore } from './db/hubStore.js';
import { logger } from './logger.js';
import { muteText } from './moderation.js';

export const MAX_VOICE = 16; // mỗi người nói gửi tiếng tới từng người nghe, nên phải có trần
const MAX_SIGNAL_BYTES = 24_000;
const SIGNALS_PER_10S = 400;
const MARK = 0xa1; // byte đầu của gói tiếng, xem web-preview/features/voice-relay.js
const OPUS = 1;
const MAX_FRAME = 1500;
const FRAMES_PER_S = 160; // 40 ms một gói, nhiều nhất hai kiểu nén, còn dư cho lúc mạng dồn gói
const CAN = new Set(['opus', 'ulaw']);

export class VoiceChannels {
  constructor(rooms) {
    this.rooms = rooms;
    this.members = new WeakMap(); // bàn -> Map(id người -> { client, mic, sid })
    this.sent = new WeakMap(); // bàn -> bản gần nhất đã gửi
    this.quota = new WeakMap(); // máy -> { from, n }
    this.nextSid = 1;
  }

  _where(client) {
    if (client.call) return { info: { code: client.call.code, playerId: client.userId }, room: client.call };
    const info = this.rooms.clientRoom.get(client);
    const room = info && this.rooms.rooms.get(info.code);
    return room ? { info, room } : null;
  }

  _people(room) {
    return [...room.players.filter((p) => p.client), ...room.spectators];
  }

  /** Người chơi luôn nghe và nói được. Người xem theo cài đặt của bàn. */
  _rights(room, id) {
    const free = !muteText(id); // đang bị khóa chat thì vẫn nghe được, không nói được
    if (room.players.some((p) => p.id === id)) return { hear: true, speak: free };
    const hear = room.settings.spectatorsHearVoice !== false;
    return { hear, speak: hear && room.settings.spectatorsSpeak === true && free };
  }

  setState(client, { on, mic, can }) {
    const at = this._where(client);
    if (!at) return;
    const { room, info: { playerId: id } } = at;
    // Trang mở từ trước khi có đường dự phòng không gửi `can`. Tin này bản cũ cũng hiện được, bản mới không bao giờ nhận.
    if (mic && can === undefined && !client.toldOld) {
      client.toldOld = true;
      client.sendJson({ type: 'voice_refused', what: 'old', message: 'Trang đang là bản cũ. Tải lại trang để mọi người nghe được bạn, ghế của bạn vẫn giữ.' });
    }
    const list = this.members.get(room) || new Map();
    this.members.set(room, list);
    const rights = this._rights(room, id);
    if (!on) list.delete(id);
    else if (!rights.hear) return this._refuse(client, 'Chủ phòng không mở tiếng cho người xem.');
    else {
      const old = list.get(id)?.client === client ? list.get(id) : null;
      if (!old && !list.has(id) && list.size >= MAX_VOICE) return this._refuse(client, `Kênh thoại đã đủ ${MAX_VOICE} người.`);
      if (mic && !rights.speak) client.sendJson({ type: 'voice_refused', what: 'mic', message: muteText(id) || 'Người xem ở bàn này chỉ được nghe.' });
      list.set(id, { client, mic: Boolean(mic) && rights.speak, sid: old?.sid || this.nextSid++, can: CAN.has(can) ? can : null, want: old?.want || new Set(), feed: old?.feed || '', to: [] });
    }
    this.refresh(room);
  }

  _refuse(client, message) {
    client.sendJson({ type: 'voice_refused', what: 'on', message });
  }

  /** Bỏ người đã rời hoặc hết quyền rồi báo cả bàn nếu có thay đổi. Gọi sau mỗi lần phòng đổi. */
  refresh(room) {
    const list = this.members.get(room);
    if (!list) return;
    const here = new Map(this._people(room).map((p) => [p.id, p]));
    for (const [id, m] of list) {
      const rights = this._rights(room, id);
      if (here.get(id)?.client !== m.client || !rights.hear) list.delete(id);
      else if (m.mic && !rights.speak) m.mic = false;
    }
    this._route(list, here);
    const all = [...list].map(([id, m]) => ({ id, sid: m.sid, mic: m.mic, relay: Boolean(m.can), userId: here.get(id).userId || null }));
    const key = JSON.stringify([all, [...here.keys()]]);
    if (this.sent.get(room) === key) return;
    this.sent.set(room, key);
    for (const p of here.values()) if (p.userId) this.onEars?.(p.userId); // bạn bè ngoài sảnh thấy ai vừa mở hay tắt loa
    for (const p of here.values()) {
      const members = all.filter((m) => !this._blocked(p.userId, m.userId)).map(({ id, sid, mic, relay }) => ({ id, sid, mic, relay }));
      p.client.sendJson({ type: 'voice_members', roomCode: room.code, youId: p.id, rights: this._rights(room, p.id), members });
    }
  }

  /** Ai đang cần nghe ai qua máy chủ. Người nói chỉ gửi tiếng lên khi có người cần, đúng kiểu nén họ mở được. */
  _route(list, here) {
    for (const [id, m] of list) {
      m.to = [];
      if (m.mic && m.can) {
        for (const [other, l] of list) {
          if (other === id || !l.can || !l.want.has(id) || this._blocked(here.get(id).userId, here.get(other).userId)) continue;
          m.to.push({ client: l.client, opus: m.can === 'opus' && l.can === 'opus' });
        }
      }
      const feed = { opus: m.to.some((t) => t.opus), ulaw: m.to.some((t) => !t.opus) };
      const key = `${feed.opus}${feed.ulaw}`;
      if (m.feed === key || (!m.feed && !m.to.length)) continue;
      m.feed = key;
      m.client.sendJson({ type: 'voice_feed', ...feed });
    }
  }

  relay(client, { want }) {
    const at = this._where(client);
    const list = at && this.members.get(at.room);
    const me = list?.get(at.info.playerId);
    if (me?.client !== client || !Array.isArray(want)) return;
    me.want = new Set(want.filter((id) => typeof id === 'string').slice(0, MAX_VOICE));
    this._route(list, new Map(this._people(at.room).map((p) => [p.id, p])));
  }

  /** Một gói tiếng từ người nói: gắn mã người nói rồi chuyển cho những ai đang xin nghe đường này. */
  frame(client, buf) {
    if (buf.length < 4 || buf.length > MAX_FRAME || buf[0] !== MARK) return;
    const at = this._where(client);
    const me = at && this.members.get(at.room)?.get(at.info.playerId);
    if (me?.client !== client || !me.mic || !me.to.length) return;
    const now = Date.now();
    if (now - (me.second || 0) >= 1000) { me.second = now; me.frames = 0; }
    if (++me.frames > FRAMES_PER_S) return;
    const out = Buffer.allocUnsafe(buf.length + 4);
    out[0] = MARK;
    out[1] = buf[1];
    out.writeUInt32BE(me.sid, 2);
    buf.copy(out, 6, 2);
    const opus = (buf[1] & OPUS) !== 0;
    for (const t of me.to) if (t.opus === opus) t.client.sendBinary(out);
  }

  /** Có người vừa chặn hoặc bỏ chặn nhau: gửi lại danh sách của mọi bàn. */
  recheck() {
    this.sent = new WeakMap();
    for (const room of this.rooms.rooms.values()) this.refresh(room);
    this.rooms.calls.recheck();
    for (const call of this.rooms.calls.live.values()) this.refresh(call);
  }

  _blocked(a, b) {
    return Boolean(a && b && a !== b && hubStore.isBlocked(a, b));
  }

  /** Chuyển lời chào kết nối cho đúng một người cùng kênh. */
  signal(client, { to, data }) {
    const at = this._where(client);
    const list = at && this.members.get(at.room);
    const from = at?.info.playerId;
    const target = list?.get(to);
    if (!target || to === from || list.get(from)?.client !== client) return;
    const now = Date.now();
    const q = this.quota.get(client);
    const use = q && now - q.from < 10_000 ? q : { from: now, n: 0 };
    this.quota.set(client, use);
    if (++use.n > SIGNALS_PER_10S) return;
    if (!data || typeof data !== 'object' || JSON.stringify(data).length > MAX_SIGNAL_BYTES) return;
    const user = (id) => this._people(at.room).find((p) => p.id === id)?.userId;
    if (this._blocked(user(from), user(to))) return;
    target.client.sendJson({ type: 'voice_signal', from, sid: list.get(from).sid, data });
  }

  handle(client, msg) {
    if (msg.type === 'voice_state') this.setState(client, msg);
    else if (msg.type === 'voice_signal') this.signal(client, msg);
    else if (msg.type === 'voice_relay') this.relay(client, msg);
    else return false;
    return true;
  }
}

/* ---------- Địa chỉ giúp hai máy tìm thấy nhau ---------- */
const STUN = [{ urls: ['stun:stun.cloudflare.com:3478', 'stun:stun.l.google.com:19302'] }];
let relay = { until: 0, servers: [] };

/**
 * Hai máy cùng ở mạng bình thường chỉ cần STUN. Mạng 4G hay công ty chặn thì phải đi vòng qua TURN.
 * Khai TURN_KEY_ID và TURN_KEY_TOKEN (Cloudflare Realtime, mục TURN) trong .env là tự bật; mã cho người chơi chỉ sống vài giờ.
 */
export async function iceServers() {
  const { TURN_KEY_ID, TURN_KEY_TOKEN } = process.env;
  if (!TURN_KEY_ID || !TURN_KEY_TOKEN) return { iceServers: STUN, relay: false };
  if (Date.now() > relay.until) {
    try {
      const res = await fetch(`https://rtc.live.cloudflare.com/v1/turn/keys/${encodeURIComponent(TURN_KEY_ID)}/credentials/generate-ice-servers`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${TURN_KEY_TOKEN}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ ttl: 6 * 3600 }),
        signal: AbortSignal.timeout(5000),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const servers = [].concat((await res.json()).iceServers || []);
      // Trình duyệt chặn cổng 53 và chờ rất lâu trước khi bỏ qua
      relay = { until: Date.now() + 3 * 3600_000, servers: servers.map((s) => ({ ...s, urls: [].concat(s.urls).filter((u) => !/:53(\?|$)/.test(u)) })) };
    } catch (err) {
      logger.warn('voice', 'turn_unavailable', { error: err.message });
      relay = { until: Date.now() + 60_000, servers: [] };
    }
  }
  return { iceServers: relay.servers.length ? relay.servers : STUN, relay: relay.servers.length > 0 };
}
