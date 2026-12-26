/**
 * API trực tiếp qua WebSocket (/ws): vào bàn, chuẩn bị ván và đánh bài.
 * Máy gửi { type, ... }. Máy chủ trả room_state hoặc game_state cho cả bàn, và { type: 'error', message } cho riêng người gửi.
 * Danh tính chỉ lấy từ mã phiên, không bao giờ tin userId do máy gửi lên.
 */
import { hubStore } from '../db/hubStore.js';
import { logger } from '../logger.js';
import { guestSeatId } from '../roomManager.js';
import { barOf, turnAway } from '../moderation.js';
import { getClientIp } from '../security/rateLimit.js';

const joined = (client, res) => client.sendJson(res.error ? { type: 'error', message: res.error } : { type: 'joined', ...res });
const complain = (client, res) => { if (res?.error) client.sendJson({ type: 'error', message: res.error }); };

/** Chuẩn bị bàn. Chỉ chủ bàn làm được những việc đánh dấu "chủ bàn". */
export const LOBBY = {
  create_room: { about: 'Lập bàn (gameId, isPrivate, enabledExpansions, options: lựa chọn riêng của trò, solo: đấu ngay với máy)', run: (rooms, c, m) => joined(c, rooms.createRoom(c, m)) },
  join_room: { about: 'Vào bàn theo mã (code)', run: (rooms, c, m) => joined(c, rooms.joinRoom(c, m.code, m)) },
  toggle_ready: { about: 'Sẵn sàng hoặc thôi', run: (rooms, c) => rooms.toggleReady(c) },
  add_bot: { about: 'Thêm máy, chủ bàn', run: (rooms, c) => rooms.addBot(c) },
  remove_bot: { about: 'Bớt máy, chủ bàn (botId)', run: (rooms, c, m) => rooms.kickPlayer(c, m.botId || m.targetId) },
  kick_player: { about: 'Mời ra khỏi bàn, chủ bàn (targetId)', run: (rooms, c, m) => rooms.kickPlayer(c, m.targetId || m.botId) },
  transfer_host: { about: 'Trao chìa khóa chủ phòng cho người khác, chủ bàn (targetId)', run: (rooms, c, m) => complain(c, rooms.transferHost(c, m.targetId)) },
  toggle_expansion: { about: 'Bật tắt bản mở rộng, chủ bàn (expansionId, on)', run: (rooms, c, m) => rooms.toggleExpansion(c, m.expansionId, typeof m.on === 'boolean' ? m.on : null) },
  update_room_settings: { about: 'Đổi cài đặt bàn, chủ bàn (settings)', run: (rooms, c, m) => rooms.updateRoomSettings(c, m.settings) },
  toggle_privacy: { about: 'Công khai hoặc riêng tư, chủ bàn', run: (rooms, c) => rooms.togglePrivacy(c) },
  invite_friend: { about: 'Mời bạn (targetUserId)', run: (rooms, c, m) => rooms.inviteFriend(c, m.targetUserId) },
  start_game: { about: 'Bắt đầu ván, chủ bàn', run: (rooms, c) => complain(c, rooms.startGame(c)) },
  rematch: { about: 'Mở ván mới sau khi hết trận: chủ bàn, hoặc cả hai bên cùng bấm ở trò đấu tay đôi', run: (rooms, c) => complain(c, rooms.rematch(c)) },
  absent_vote: { about: 'Trò hai người, đối thủ vắng quá lâu: nhận thắng hay chờ tiếp (yes)', run: (rooms, c, m) => rooms.voteAbsent(c, m.yes === true) },
  away: { about: 'Đang ẩn trang (on; tab: máy tính chỉ đổi tab), đang ở sảnh mà giữ ghế (hub), hay đã quay lại bàn', run: (rooms, c, m) => rooms.setAway(c, Boolean(m.on), Boolean(m.hub), Boolean(m.tab)) },
  hello: { about: 'Gắn phiên đăng nhập vào kết nối (token)', run: () => {} },
};

/** Việc trong bàn và trong trận, do RoomManager.handleAction xử lý. Danh sách này để tra cứu và kiểm thử. */
export const IN_ROOM = {
  opening_ready: 'Xem bài đầu trận xong',
  play_card: 'Đánh một lá (cardUid, targetId, choice)',
  use_in_play: 'Dùng lá viền xanh lá trước mặt (cardUid, targetId, choice)',
  use_ability: 'Dùng kỹ năng thuyền trưởng (uids, targetId)',
  respond_attack: 'Đáp trả đòn, hoặc chọn lá ở Chợ Nổi (cardUid)',
  barrel_check: 'Lật khiên',
  draw_luck: 'Tự tay rút lá xin quẻ đầu lượt (hầm giam, mìn, mồi câu, la bàn, thủy quái)',
  choose_draw: 'Chọn cách rút bài (choice)',
  save_death: 'Tự cứu khi sắp chìm (action)',
  use_sid_heal: 'Bỏ 2 lá hồi 1 máu (uid1, uid2)',
  end_turn: 'Hết lượt (discardUids)',
  bt_captain: 'Bắn Tàu: chọn thuyền trưởng lúc dàn trận (captainId)',
  bt_place: 'Bắn Tàu: đặt cả hạm đội (ships: id, x, y, rot)',
  bt_auto: 'Bắn Tàu: xếp hạm đội ngẫu nhiên',
  bt_ready: 'Bắn Tàu: chốt đội hình',
  bt_fire: 'Bắn Tàu: bắn một ô (x, y)',
  bt_skill: 'Bắn Tàu: dùng tuyệt kỹ (x, y, rot, shipId, dx, dy)',
  bt_resign: 'Bắn Tàu: xin thua',
  tk_play: 'Tắc Kè: đánh một lá (uid; color khi đổi màu; targetId khi tặng hay đổi bài; gift: lá tặng)',
  tk_draw: 'Tắc Kè: rút bài, hoặc rút phạt',
  tk_pass: 'Tắc Kè: giữ lá vừa rút, bỏ lượt',
  tk_doubt: 'Tắc Kè: nghi ngờ lá Cộng Bốn',
  tk_call: 'Tắc Kè: hô khi còn một lá',
  tk_catch: 'Tắc Kè: bắt người quên hô (targetId)',
  caro_place: 'Cờ Caro: đánh vào một ô (x, y từ 0 tới 14)',
  caro_ask: 'Cờ Caro: xin hòa hoặc xin đi lại (what: draw, undo)',
  caro_answer: 'Cờ Caro: trả lời lời xin của đối thủ (yes)',
  caro_resign: 'Cờ Caro: xin thua',
  keep_cards: 'Đang bấm giữ những lá nào cuối lượt, để hết giờ thì giữ đúng các lá đó (uids)',
  im_back: 'Lấy lại ghế từ máy',
  chat_message: 'Nhắn trong bàn hoặc kênh thế giới (scope, text)',
  room_interact: 'Ném đồ, tặng hoa (actionId, targetId)',
  voice_state: 'Vào hoặc rời kênh thoại, bật tắt mic (on, mic), kiểu nén máy này dùng được khi đi vòng (can: opus, ulaw)',
  voice_relay: 'Xin nghe vài người qua máy chủ vì không nối thẳng được (want)',
  voice_signal: 'Chuyển lời chào kết nối tiếng (to, data)',
  call_join: 'Gọi hoặc vào cuộc gọi của một kênh chat (channel: dm:<người>, group:<id>, clan:<id>)',
  call_leave: 'Gác máy',
  call_decline: 'Từ chối cuộc gọi riêng đang đổ chuông (channel)',
  dm_typing: 'Đang gõ tin riêng cho một người bạn (to)',
  back_to_room: 'Về phòng chờ sau trận',
  leave_room: 'Rời bàn',
};

const BURST = 40; // tối đa 40 tin dồn dập, hồi 20 tin mỗi giây
const REFILL = 20;

function signIn(rooms, client, token) {
  const id = hubStore.getUserByToken(token)?.user.id;
  if (!id || client.userId === id) return false;
  const bar = barOf({ userId: id });
  if (bar) { client.userId = id; turnAway(rooms, client, bar); return false; }
  client.denied = null;
  client.userId = id;
  return true;
}

export function connectSocket({ rooms, designSync }) {
  return (client, req) => {
    let query = new URLSearchParams();
    try { query = new URL(req?.url || '/ws', 'http://localhost').searchParams; } catch { /* địa chỉ hỏng: coi như khách */ }
    if (query.get('watch') === 'design') return designSync.addWatcher(client, rooms);
    client.ip = req ? getClientIp(req) : null;
    if (query.get('token')) signIn(rooms, client, query.get('token'));
    else client.guestId = guestSeatId(query.get('guestId'));

    rooms.registerClient(client);
    rooms.resumeSeat(client);
    rooms.calls.hello(client);
    client.sendJson(designSync.message(rooms)); // máy vừa nối lại sẽ tự lấy bản mới nếu đã lỡ

    let budget = BURST;
    let refilled = Date.now();
    client.on('message', (raw) => {
      const now = Date.now();
      budget = Math.min(BURST, budget + ((now - refilled) / 1000) * REFILL);
      refilled = now;
      // Lời chào kết nối tiếng tới dồn dập (máy nhiều cổng mạng gửi hàng chục tin một lúc) và có hạn mức riêng ở voice.js
      if (!raw.startsWith('{"type":"voice_signal"')) {
        if (budget < 1) return;
        budget -= 1;
      }
      let msg;
      try { msg = JSON.parse(raw); } catch { return client.sendJson({ type: 'error', message: 'Tin gửi lên bị hỏng.' }); }
      if (!msg || typeof msg !== 'object') return;
      if (msg.type === 'ping') return client.sendJson({ type: 'pong', now });
      try {
        if (typeof msg.away === 'boolean') Object.assign(client, { away: msg.away, hub: Boolean(msg.hub), tab: msg.away && Boolean(msg.tab) }); // gửi kèm hello, phải biết trước khi trả lại ghế
        if (typeof msg.token === 'string' && msg.token.trim() && signIn(rooms, client, msg.token.trim())) {
          client.guestId = null;
          rooms.broadcastPresence();
          rooms.resumeSeat(client);
          rooms.calls.hello(client);
        } else if (!client.userId && guestSeatId(msg.guestId) && client.guestId !== guestSeatId(msg.guestId)) {
          client.guestId = guestSeatId(msg.guestId);
          rooms.broadcastPresence();
          rooms.resumeSeat(client);
        }
        const safe = { ...msg, userId: client.userId || undefined, guestId: client.userId ? undefined : client.guestId || undefined };
        const bar = msg.type !== 'hello' && barOf({ userId: client.userId || client.denied, ip: client.ip });
        if (bar) return turnAway(rooms, client, bar);
        if (Object.hasOwn(LOBBY, msg.type)) LOBBY[msg.type].run(rooms, client, safe);
        else rooms.handleAction(client, msg);
      } catch (err) {
        logger.error('ws', 'message_failed', { type: String(msg.type).slice(0, 40), error: err.message, stack: String(err.stack).slice(0, 1500) });
        client.sendJson({ type: 'error', message: 'Máy chủ gặp lỗi ở thao tác này. Bạn thử lại nhé.' });
      }
    });
    client.on('binary', (buf) => rooms.voice.frame(client, buf));
    client.on('close', () => {
      rooms.calls.drop(client);
      rooms.unregisterClient(client);
      rooms.removeClient(client);
    });
  };
}
