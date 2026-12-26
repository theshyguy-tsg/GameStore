/**
 * Nước đi không mất khi rớt mạng: giữ lại nước vừa bấm, nối lại xong thì gửi tiếp nếu bàn vẫn đứng đúng chỗ đó.
 *
 *  - Đang mất mạng mà bấm: giữ lại, có mạng là tự gửi.
 *  - Bấm xong mạng mới đứt, chưa thấy máy chủ trả lời: gửi lại kèm đúng mã cũ (`actionId`). Máy chủ đã nhận rồi thì tự bỏ bản sau, nên không bao giờ đánh hai lần.
 *  - Bàn đã sang lượt khác, hay chờ quá lâu: bỏ, không đánh nhầm sang tình huống mới.
 */
const KEEP_MS = 60_000;
/** Bàn đang đứng ở đâu. Đổi một chữ ở đây là nước cũ không còn đúng nữa. */
export function placeOf(room) {
  const g = room?.game; if (!g) return '';
  return JSON.stringify([room.roomCode, g.phase, g.turnPlayerId ?? g.turn ?? null, g.roundNumber ?? null, g.pending?.type ?? null, g.pending?.targetId ?? null, g.pending?.sourceId ?? null, Array.isArray(g.moves) ? g.moves.length : g.moves ?? null]);
}
export function createResend({ send, notify, restore = () => {}, now = () => Date.now() }) {
  let kept = null; let waiting = false; // waiting: vừa nối lại, chờ trạng thái bàn đầu tiên
  return {
    /** Vừa gửi đi (`offline: false`) hoặc bấm lúc đang mất mạng (`offline: true`). */
    keep(out, room, { offline = false } = {}) { kept = { out, place: placeOf(room), at: now(), offline }; if (offline) notify('Đang nối lại. Nước đi vừa rồi sẽ tự gửi khi có mạng.'); },
    /** Kết nối vừa đứt: trạng thái tới sau đó mới nói được nước vừa rồi có tới nơi hay chưa. */
    down() { waiting = true; },
    /** Có trạng thái bàn mới. Trả về true khi vừa gửi lại nước đang giữ. */
    onState(room) {
      if (!waiting) { if (kept && !kept.offline) kept = null; return false; }
      if (kept && room.paused) return false; // máy chủ vừa bật lại, còn chờ mọi người vào đủ
      waiting = false; const k = kept; if (!k) return false;
      if (k.place && k.place === placeOf(room) && now() - k.at < KEEP_MS) { kept = { ...k, offline: false }; send(k.out); return true; }
      kept = null; if (k.offline) { restore(); notify('Bàn đã sang lượt khác nên nước đi lúc mất mạng không được gửi.'); }
      return false;
    },
    /** Máy chủ từ chối nước này. */
    refused() { if (!waiting) kept = null; },
  };
}
