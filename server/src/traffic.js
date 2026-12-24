/**
 * Đo lưu lượng: ai có mặt giờ nào, trong bao lâu, và đỉnh người trực tuyến từng giờ (giờ Việt Nam).
 * Chỉ ghi người đã có tài khoản hoặc tài khoản khách; người mới ghé xem sảnh chỉ được đếm trong số kết nối.
 */
import { dayOf } from './progression.js';

const VN_MS = 7 * 3600_000;
const vnHour = (at = Date.now()) => new Date(at + VN_MS).toISOString().slice(0, 13);

export class Traffic {
  constructor(rooms, hub) {
    this.rooms = rooms;
    this.hub = hub;
    this.lastTick = Date.now();
  }

  /** Có người vào hoặc ra: cập nhật đỉnh của giờ này. */
  sample() {
    const online = new Set([...this.rooms.clients].map((c) => c.userId).filter(Boolean));
    const connections = this.rooms.clients.size;
    const hour = vnHour();
    const { db } = this.hub;
    let row = db.trafficHours.findLast((h) => h.hour === hour);
    if (!row) {
      if (!connections) return online;
      row = { hour, users: 0, connections: 0 };
      db.trafficHours.push(row);
    }
    row.users = Math.max(row.users, online.size);
    row.connections = Math.max(row.connections, connections);
    for (const id of online) this._present(id, 0);
    return online;
  }

  /** Mỗi phút một lần: cộng thời gian có mặt trong app. */
  tick() {
    const seconds = Math.min(120, Math.round((Date.now() - this.lastTick) / 1000));
    this.lastTick = Date.now();
    for (const id of this.sample()) this._present(id, seconds);
  }

  _present(userId, seconds) {
    const user = this.hub.db.users.find((u) => u.id === userId);
    if (!user) return;
    const row = dayOf(this.hub, user);
    const h = Number(vnHour().slice(11));
    if (!row.hours.includes(h)) row.hours.push(h);
    row.online += seconds;
  }
}
