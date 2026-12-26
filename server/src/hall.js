/**
 * Sảnh nhìn từ máy chủ: bao nhiêu người đang có mặt, bàn nào đang mở, ai được báo.
 *
 * Trước đây mỗi lần một người vào bàn là gửi lại cả danh sách cho mọi người. Đo với 1000 người và 150 bàn: 54 MB cho một lần, 20 người vào cùng lúc
 * thì máy chủ đứng 4 giây. Ba điều giữ cho sảnh nhẹ, đừng bỏ:
 *   1. Mỗi người chỉ nhận PAGE bàn hợp nhất với họ. Muốn xem thêm, lọc hay tìm thì hỏi GET /api/rooms.
 *   2. Phần chung chỉ đóng gói một lần rồi gửi cho mọi người. Chỉ ai có ghế hoặc có bạn đang ngồi mới có bản riêng.
 *   3. Càng đông càng gom nhiều thay đổi vào một lần gửi (`gap`). Người đang trong ván thì không gửi, ra sảnh mới gửi.
 * Không gửi danh sách ai đang có mặt: trạng thái của bạn bè đi đường riêng (realtime.js).
 */
import { store } from './db/store.js';

export const PAGE = 20;
const fold = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();
const isFriend = (f) => f.status === 'accepted';

export class Hall {
  /** `viewerOf(client)`: mã người xem. `busy(client)`: đang trong ván, chưa cần tin của sảnh. */
  constructor(rooms, { viewerOf, busy, hidden }) {
    Object.assign(this, { rooms, viewerOf, busy, hidden, seen: {}, sent: '', counts: '', stale: new WeakSet(), jobs: {} });
  }

  /** Khoảng cách ngắn nhất giữa hai lần gửi. Ít người thì gửi ngay như thường. */
  gap() { const n = this.rooms.clients.size; return n > 400 ? 1500 : n > 80 ? 600 : 0; }
  _soon(name, run) {
    const job = (this.jobs[name] ||= { at: 0, timer: null }); const gap = this.gap(); const left = job.at + gap - Date.now();
    if (job.timer) return;
    if (!gap || left <= 0) { job.at = Date.now(); return run(); }
    job.timer = setTimeout(() => { job.timer = null; job.at = Date.now(); run(); }, left);
    job.timer.unref?.();
  }

  /* ---------- Ai đang có mặt ---------- */
  presence() { this._soon('presence', () => this._presence()); }
  _presence() {
    const { rooms } = this; const now = {}; const seat = new Map();
    for (const room of rooms.rooms.values()) for (const p of room.players) if (p.userId && p.client && !seat.has(p.userId)) seat.set(p.userId, room);
    for (const c of rooms.clients) if (c.userId && !now[c.userId]) now[c.userId] = seat.has(c.userId) ? JSON.stringify(rooms.presenceOf(c.userId)) : 'online';
    for (const id of new Set([...Object.keys(now), ...Object.keys(this.seen)])) if (now[id] !== this.seen[id]) rooms.onPresence?.(id);
    this.seen = now;
    rooms.onTraffic?.();
    const text = JSON.stringify({ type: 'presence_update', ...rooms.getOnlineCounts() });
    if (text === this.counts) return;
    this.counts = text;
    for (const c of rooms.clients) this._text(c, text, 'presence_update');
  }
  _text(c, text, type) { try { if (c.sendText) c.sendText(text, type); else c.sendJson(JSON.parse(text)); } catch { /* kết nối vừa đóng */ } }

  /* ---------- Bàn đang mở ---------- */
  /** Bàn còn chỗ đứng trước, trong đó bàn sắp đủ người lên đầu vì vào là chơi được sớm nhất; rồi bàn xem được; bàn cần mã ở cuối. */
  _order(list) {
    const rank = { active: 0, rejoin: 0, join: 1, spectate: 2, locked: 3 };
    return list.map((r, i) => [r, i]).sort(([a, i], [b, j]) => rank[a.viewerSeat] - rank[b.viewerSeat] || Number(Boolean(b.friend)) - Number(Boolean(a.friend)) || (a.viewerSeat === 'join' ? (a.maxPlayers - a.playerCount) - (b.maxPlayers - b.playerCount) : 0) || j - i).map(([r]) => r);
  }
  _stats(list) {
    const kinds = {}; let locked = 0; let open = 0;
    for (const r of list) { kinds[r.gameId] = (kinds[r.gameId] || 0) + 1; if (r.isPrivate) locked += 1; if (r.viewerSeat === 'join') open += 1; }
    return { total: list.length, kinds, locked, open };
  }
  /** Người xem -> mã công khai của những bàn có bạn họ đang ngồi. Đi qua danh sách bạn bè đúng một lần cho cả sảnh. */
  _friendRooms(only = null) {
    const at = new Map(); for (const room of this.rooms.rooms.values()) for (const p of room.players) if (p.userId && p.client) at.set(p.userId, room.publicId);
    const out = new Map(); const add = (me, friend) => { if (at.has(friend) && (!only || only === me)) { if (!out.has(me)) out.set(me, new Set()); out.get(me).add(at.get(friend)); } };
    if (at.size) for (const f of store.db.friendships) if (isFriend(f)) { add(f.fromUserId, f.toUserId); add(f.toUserId, f.fromUserId); }
    return out;
  }
  _live() { return this.rooms.listRooms('all').filter((r) => r.status !== 'finished'); }
  /** Bản riêng của một người: ghế của mình và bàn có bạn bè đứng trước, còn lại là phần chung. */
  _forViewer(viewer, base, friends) {
    const mine = this.rooms.listRooms('all', viewer, { only: viewer });
    const own = new Set(mine.map((r) => r.publicId)); const pals = friends.get(viewer);
    const rest = base.filter((r) => !own.has(r.publicId)).map((r) => (pals?.has(r.publicId) ? { ...r, friend: true } : r));
    return this._order([...mine, ...rest]);
  }

  list() { this._soon('list', () => this._list()); }
  _list() {
    const { rooms } = this; const base = this._order(this._live()); const stats = this._stats(base);
    const seats = [...rooms.rooms.values()].map((r) => `${r.publicId}:${r.settings.isPrivate ? 1 : 0}:${r.players.map((p) => `${p.id}=${p.client ? 1 : 0}${p.left ? 'L' : ''}`).join(',')}`).join('|');
    const sig = `${JSON.stringify(base)}::${seats}`;
    if (sig === this.sent) return; // mỗi nước đi trong trận không làm đổi danh sách
    this.sent = sig;
    const shared = JSON.stringify({ type: 'rooms_list_update', rooms: base.slice(0, PAGE), ...stats }); const friends = this._friendRooms();
    const seated = new Set(); for (const room of rooms.rooms.values()) for (const p of room.players) { seated.add(p.id); if (p.userId) seated.add(p.userId); }
    for (const c of rooms.clients) {
      if (this.busy(c) || this.hidden(c)) { this.stale.add(c); continue; }
      const v = this.viewerOf(c);
      if (v && (seated.has(v) || friends.has(v))) c.sendJson({ type: 'rooms_list_update', rooms: this._forViewer(v, base, friends).slice(0, PAGE), ...stats });
      else this._text(c, shared, 'rooms_list_update');
    }
    this.presence();
  }
  /** Vừa ra khỏi ván hay vừa mở lại màn hình: gửi bù danh sách đã bỏ qua. */
  catchUp(c) {
    if (!this.stale.has(c) || this.busy(c) || this.hidden(c)) return;
    this.stale.delete(c);
    const { rooms, ...more } = this.find(this.viewerOf(c)); c.sendJson({ type: 'rooms_list_update', rooms, ...more });
  }

  /** Một trang bàn cho một người. `game`: trò. `kind`: 'public' | 'private' | 'open' (còn chỗ). `q`: tên chủ bàn hoặc mã. */
  find(viewer = null, { game = '', kind = '', q = '', offset = 0, limit = PAGE } = {}) {
    const base = this._live(); const stats = this._stats(base); const all = viewer ? this._forViewer(viewer, base, this._friendRooms(viewer)) : this._order(base); const word = fold(q).trim();
    const hit = all.filter((r) => (!game || r.gameId === game) && (!kind || (kind === 'open' ? r.viewerSeat === 'join' : kind === 'private' ? r.isPrivate : !r.isPrivate)) && (!word || fold(r.hostName).includes(word) || (r.code && fold(r.code).startsWith(word))));
    const from = Math.max(0, Math.floor(Number(offset)) || 0); const size = Math.max(1, Math.min(50, Math.floor(Number(limit)) || PAGE));
    return { rooms: hit.slice(from, from + size), found: hit.length, ...stats };
  }
}
