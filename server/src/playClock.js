/**
 * Đồng hồ giờ chơi: đo ở máy chủ, chỉ chạy khi người thật đang nối mạng và trận đang diễn ra.
 *
 * Dừng khi: rớt mạng, rời bàn, hết trận, hoặc để hết giờ lượt của mình (treo máy). Chạy lại khi vào lại bàn hoặc
 * ra một nước đi. Mỗi quãng khép lại được cộng ngay vào tài khoản, nên bỏ trận giữa chừng vẫn giữ đủ giờ đã chơi.
 */
import { addPlayTime } from './progression.js';

export const isPlaying = (room) => Boolean(room.engine && room.engine.phase !== 'finished' && !room.paused && !room.held && !room.opening);

export class PlayClock {
  constructor(hub) {
    this.hub = hub;
    this.running = new Map(); // "mã bàn|người" -> { userId, gameId, since }
  }

  start(room, player) {
    const key = `${room.code}|${player?.id}`;
    if (!player?.userId || !player.client || !isPlaying(room) || this.running.has(key)) return;
    this.running.set(key, { userId: player.userId, gameId: room.gameId, since: Date.now() });
  }

  startRoom(room) {
    for (const p of room.players) this.start(room, p);
  }

  stop(room, playerId) {
    const key = `${room.code}|${playerId}`;
    this._add(this.running.get(key));
    this.running.delete(key);
  }

  stopRoom(room) {
    for (const p of room.players) this.stop(room, p.id);
  }

  /** Ghi phần đã chạy của mọi người: gọi mỗi phút và trước khi máy chủ tắt. */
  commit() {
    for (const run of this.running.values()) this._add(run);
  }

  _add(run) {
    if (!run) return;
    const now = Date.now();
    addPlayTime(this.hub, run.userId, run.gameId, (now - run.since) / 1000);
    run.since = now;
  }
}
