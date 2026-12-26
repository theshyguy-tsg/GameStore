/**
 * Kiểm các nút của phòng và đồng hồ trong trận: node server/src/roomActionsTest.js
 * Dữ liệu nằm trong bộ nhớ, thời gian được tua bằng đồng hồ giả.
 */
import assert from 'node:assert/strict';
import { mock } from 'node:test';

process.env.TUBAN_DB = ':memory:';
const { loadCatalog } = await import('./dataLoader.js');
const { RoomManager, guestSeatId } = await import('./roomManager.js');
const { hubStore } = await import('./db/hubStore.js');
const catalog = loadCatalog();
mock.timers.enable({ apis: ['setTimeout', 'setInterval', 'Date'], now: Date.now() });

function join(rooms, name, code) {
  const { user } = hubStore.findOrCreateGuest(name).account;
  const c = { name, id: user.id, userId: user.id, box: [], lastSeen: Date.now(), closed: false, sendJson(m) { this.box.push(m); }, ping() {}, terminate() {} };
  c.find = (type) => c.box.findLast((m) => m.type === type);
  c.state = () => c.box.findLast((m) => m.type === 'game_state' || m.type === 'room_state');
  rooms.registerClient(c);
  c.res = code ? rooms.joinRoom(c, code, { userId: user.id, name }) : rooms.createRoom(c, { userId: user.id, name, enabledExpansions: ['base'] });
  return c;
}
function lobby(people = 2, bots = 0) {
  const rooms = new RoomManager(catalog);
  const host = join(rooms, 'An');
  const { code } = host.res;
  const guests = ['Bình', 'Cường', 'Dung', 'Em'].slice(0, people - 1).map((n) => join(rooms, n, code));
  for (let i = 0; i < bots; i += 1) rooms.addBot(host);
  return { rooms, host, guests, all: [host, ...guests], code, room: rooms.rooms.get(code) };
}
/** Vào trận và đưa lượt về cho chủ phòng, ai cũng là người thật và không có kỹ năng. */
function match(people = 4) {
  const t = lobby(people);
  t.guests.forEach((g) => t.rooms.toggleReady(g));
  const r = t.rooms.startGame(t.host);
  assert.ok(!r?.error, r?.error);
  t.all.forEach((c) => t.rooms.handleAction(c, { type: 'opening_ready' }));
  const e = t.room.engine;
  const order = [t.host, ...t.guests].map((c) => e.players.find((p) => p.id === c.id));
  order.forEach((p, i) => Object.assign(p, { role: ['marshal', 'bandit', 'bandit', 'drifter', 'deputy'][i], character: { id: 'none', name: p.name, abilityVi: '' }, trueCharacter: null, hp: 4, maxHp: 4, inPlay: [], hand: [], quickdrawUsed: 0 }));
  Object.assign(e, { phase: 'play', pending: null, turnIndex: e.players.indexOf(order[0]) });
  t.rooms._syncResponseTimer(t.room);
  return { ...t, e, me: order[0], foe: order[1] };
}
let seq = 0;
const card = (id) => ({ ...catalog.cards.find((c) => c.id === id), instances: undefined, uid: `r${(seq += 1)}`, suit: 'clubs', rank: '10' });

const tests = {
  'Đuổi người, chỉ chủ phòng làm được'() {
    const { rooms, host, guests: [b, c], room } = lobby(3);
    rooms.kickPlayer(b, c.id); assert.equal(room.players.length, 3);
    rooms.kickPlayer(host, host.id); assert.equal(room.players.length, 3);
    rooms.kickPlayer(host, b.id);
    assert.equal(room.players.length, 2); assert.equal(b.find('left_room').kicked, true);
  },
  'Bật tắt bản mở rộng, cài đặt bàn, riêng tư'() {
    const { rooms, host, guests: [b], room } = lobby(2);
    rooms.toggleExpansion(b, 'dodge_city'); assert.deepEqual(room.enabledExpansions, ['base']);
    rooms.toggleExpansion(host, 'dodge_city'); assert.deepEqual(room.enabledExpansions, ['base', 'dodge_city']);
    rooms.toggleExpansion(host, 'gold_rush'); assert.deepEqual(room.enabledExpansions, ['base', 'dodge_city']);
    rooms.updateRoomSettings(host, { turnTimeoutSec: 45, allowSpectators: false }); rooms.updateRoomSettings(host, { turnTimeoutSec: 1 });
    rooms.updateRoomSettings(b, { turnTimeoutSec: 60 });
    assert.deepEqual([room.settings.turnTimeoutSec, room.settings.allowSpectators], [45, false]);
    rooms.togglePrivacy(host); assert.equal(room.settings.isPrivate, true);
  },
  'Tám người thì không tắt được Cảng Bí Mật'() {
    const { rooms, host, room } = lobby(1, 0);
    rooms.toggleExpansion(host, 'dodge_city'); for (let i = 0; i < 9; i += 1) rooms.addBot(host);
    assert.equal(room.players.length, 8);
    rooms.toggleExpansion(host, 'dodge_city');
    assert.ok(room.enabledExpansions.includes('dodge_city') && host.find('error'));
  },
  'Chặn người lạ và cấm xem'() {
    const { rooms, host, code } = lobby(1);
    rooms.updateRoomSettings(host, { blockStrangers: true });
    assert.ok(join(rooms, 'Lạ', code).res.error);
    const m = match(4); m.rooms.updateRoomSettings(m.host, { allowSpectators: false });
    assert.ok(join(m.rooms, 'Khán', m.code).res.error);
  },
  'Người xem không thấy bài trên tay ai và không đánh được'() {
    const { rooms, code, e, me } = match(4); const x = card('dodge'); me.hand.push(x);
    const s = join(rooms, 'Khán', code);
    assert.equal(s.state().isSpectator, true); assert.ok(!JSON.stringify(s.state().game).includes(x.uid));
    const turn = e.turnSeq; rooms.handleAction(s, { type: 'end_turn' }); assert.equal(e.turnSeq, turn);
  },
  'Đánh, né, kết thúc lượt qua lệnh phòng; bấm đúp chỉ tính một lần'() {
    const { rooms, host, guests: [b], e, me, foe } = match(4);
    const [q, d] = [card('quickdraw'), card('dodge')]; me.hand.push(q, card('mail_coach')); foe.hand.push(d);
    e.players = [me, foe, ...e.players.filter((p) => p !== me && p !== foe)]; e.turnIndex = 0;
    const draw = { type: 'play_card', cardUid: me.hand[1].uid, actionId: 'x1' };
    rooms.handleAction(host, draw); rooms.handleAction(host, draw); assert.equal(me.hand.length, 3); assert.equal(host.find('error'), undefined);
    rooms.handleAction(host, { type: 'play_card', cardUid: q.uid, targetId: foe.id });
    rooms.handleAction(b, { type: 'respond_attack', dodgeCardUid: d.uid });
    assert.deepEqual([foe.hp, e.phase], [4, 'play']);
    rooms.handleAction(b, { type: 'end_turn' }); assert.ok(b.find('error'));
    rooms.handleAction(host, { type: 'end_turn' }); assert.equal(e.currentPlayer.id, foe.id);
  },
  'Bị bắn mà không trả lời: 12 giây sau tự nhận 1 máu'() {
    const { rooms, host, e, me, foe } = match(4); const q = card('quickdraw'); me.hand.push(q);
    e.players = [me, foe, ...e.players.filter((p) => p !== me && p !== foe)]; e.turnIndex = 0;
    rooms.handleAction(host, { type: 'play_card', cardUid: q.uid, targetId: foe.id });
    mock.timers.tick(e.fx.at(-1).ms); // cả bàn xem xong lá Khai Hỏa! rồi 12 giây mới bắt đầu chạy
    mock.timers.tick(11900); assert.equal(foe.hp, 4);
    mock.timers.tick(200); assert.deepEqual([foe.hp, e.phase], [3, 'play']);
  },
  'Hết giờ lượt: tự sang tàu kế, treo hai lần thì bàn chờ chứ máy không chen vào'() {
    const { rooms, host, room, e } = match(4); const limit = room.settings.turnTimeoutSec * 1000;
    const seq0 = e.turnSeq; mock.timers.tick(limit + 1500); assert.ok(e.turnSeq > seq0);
    const seat = room.players.find((p) => p.id === host.id); assert.equal(seat.idle, 1);
    for (let i = 0; i < 1500 && !room.wait && e.phase !== 'finished'; i += 1) mock.timers.tick(1000);
    const who = room.players.find((p) => p.id === room.wait?.id); assert.deepEqual([who.isBot, who.idle], [false, 2]);
    rooms.handleAction(who.client, { type: 'im_back' }); assert.deepEqual([room.wait, who.idle], [null, 0]);
  },
  'Nhắn tin trong bàn và ném đồ, có khoảng nghỉ'() {
    const { rooms, host, guests: [b], room } = lobby(2);
    rooms.handleAction(host, { type: 'chat_message', text: 'chào bàn' });
    assert.ok(JSON.stringify(b.state()).includes('chào bàn'));
    rooms.handleAction(host, { type: 'room_interact', actionId: 'rose', targetId: b.id }); rooms.handleAction(host, { type: 'room_interact', actionId: 'rose', targetId: b.id });
    assert.equal(b.box.filter((m) => m.type === 'room_interaction').length, 1);
    assert.equal(room.code, host.res.code);
  },
  'Mã ghế của khách hiện trong bàn không dùng để vào lại ghế được'() {
    const secret = 'g_aaaabbbbcccc1111'; const seat = guestSeatId(secret);
    assert.match(seat, /^g_[a-f0-9]{24}$/);
    assert.equal(guestSeatId(secret), seat); // cùng máy thì về đúng ghế cũ
    assert.notEqual(guestSeatId(seat), seat); // người khác gửi lại mã nhìn thấy thì ra một ghế khác
    assert.equal(guestSeatId('linh tinh'), null);
  },
  'Hồ sơ mini: trận, MVP, danh hiệu đếm đúng từ trận đã lưu'() {
    const a = hubStore.findOrCreateGuest('Mai').account.user; const b = hubStore.findOrCreateGuest('Nam').account.user;
    const seat = (u, role, dealt) => ({ id: u.id, userId: u.id, name: u.username, role, character: { id: 'base_wild_willy', name: 'W' }, alive: dealt > 0, hp: dealt ? 3 : 0, maxHp: 4, tally: { dealt, fired: dealt } });
    const match = hubStore.recordMatch({ roomCode: 'TEST', gameId: 'loan_bien', expansions: ['base'], winnerTeam: 'law', winnerLabel: '', rounds: 3, players: [seat(a, 'marshal', 6), seat(b, 'bandit', 0)] });
    const { gameStats: g, total } = hubStore.getUserContextSummary(a.id, { scope: 'game', gameId: 'loan_bien' });
    assert.deepEqual([g.matches, g.wins, total.winRate, g.roles[0].role, g.characters[0].characterId], [1, 1, 100, 'marshal', 'base_wild_willy']);
    const mvp = match.players.find((p) => p.isMvp); assert.equal(g.mvpCount, mvp?.userId === a.id ? 1 : 0); assert.ok(mvp);
    assert.equal(hubStore.getAwardsLeaderboard({}).find((r) => r.userId === mvp.userId)?.count, 1);
    assert.equal(g.topAwards.length, match.players[0].awards.length);
  },
  'Chủ phòng rời bàn thì người khác lên thay'() {
    const { rooms, host, guests: [b], room } = lobby(3);
    rooms.handleAction(host, { type: 'leave_room' });
    assert.deepEqual([room.hostId, room.players.length], [b.id, 2]);
  },
  'Rời giữa trận: máy chơi hộ, vào lại lấy lại ghế'() {
    const { rooms, guests: [b], room, code } = match(4);
    rooms.handleAction(b, { type: 'leave_room' });
    const seat = room.players.find((p) => p.id === b.id); assert.equal(seat.isBot, true);
    rooms.joinRoom(b, code, { userId: b.id }); assert.equal(seat.isBot, false);
  },
  'Chưa đủ người hoặc chưa sẵn sàng thì không bắt đầu được; chơi lại sau khi hết trận'() {
    const t = lobby(2); assert.ok(t.rooms.startGame(t.host).error); assert.ok(t.rooms.startGame(t.guests[0]).error);
    const m = match(4); assert.ok(m.rooms.rematch(m.host).error);
    m.e.phase = 'finished'; m.e.winner = { team: 'law', labelVi: '' }; m.rooms._persistIfFinished(m.room);
    assert.ok(m.rooms.rematch(m.guests[0]).error); assert.equal(m.rooms.rematch(m.host).ok, true); assert.equal(m.room.engine, null);
  },
  'Đổi tên, ảnh đại diện giữa trận thì cả bàn thấy'() {
    const { rooms, host, guests: [b] } = match(4); hubStore.updateProfile(host.id, { displayName: 'An Mới' });
    rooms.syncPlayerProfile(host.id, hubStore.getAccount(host.id));
    assert.equal(b.state().game.players.find((p) => p.id === host.id).name, 'An Mới');
  },
  'Trao chìa khóa chủ phòng: chỉ chủ phòng trao, chỉ người thật đang có mặt nhận'() {
    const { rooms, host, guests: [b, c], room } = lobby(3, 1); const bot = room.players.find((p) => p.isBot);
    assert.ok(rooms.transferHost(b, c.id).error); assert.ok(rooms.transferHost(host, host.id).error);
    assert.ok(rooms.transferHost(host, bot.id).error); assert.ok(rooms.transferHost(host, 'ai-do').error);
    assert.equal(rooms.transferHost(host, b.id).ok, true);
    assert.deepEqual([room.hostId, room.players.find((p) => p.id === b.id).ready, c.state().hostId], [b.id, true, b.id]);
    rooms.toggleExpansion(host, 'dodge_city'); assert.deepEqual(room.enabledExpansions, ['base']);
    rooms.toggleExpansion(b, 'dodge_city'); assert.deepEqual(room.enabledExpansions, ['base', 'dodge_city']);
  },
  'Giờ lượt mặc định 60 giây, chủ phòng đổi được'() {
    const { rooms, host, room } = match(4); const left = () => Math.round((host.state().turnDeadlineAt - Date.now()) / 1000);
    rooms.broadcast(room); assert.equal(room.settings.turnTimeoutSec, 60); assert.ok(Math.abs(left() - 60) <= 1, String(left()));
    rooms.updateRoomSettings(host, { turnTimeoutSec: 120 }); assert.equal(host.state().roomSettings.turnTimeoutSec, 120);
    room.settings.turnTimeoutSec = 30; rooms.broadcast(room); assert.equal(host.state().roomSettings.turnTimeoutSec, 60); // bàn cũ
  },
  'Bật bản mở rộng gửi hai lần vẫn là bật'() {
    const { rooms, host, room } = lobby(1);
    rooms.toggleExpansion(host, 'high_noon', true); rooms.toggleExpansion(host, 'high_noon', true); assert.ok(room.enabledExpansions.includes('high_noon'));
    rooms.toggleExpansion(host, 'high_noon', false); rooms.toggleExpansion(host, 'high_noon', false); assert.deepEqual(room.enabledExpansions, ['base']);
  },
  'Năm ván liền trong một phòng: ván nào cũng còn đủ bản mở rộng'() {
    const on = ['dodge_city', 'high_noon', 'hidden_chart', 'sea_monsters'];
    const { rooms, host, guests: [b], room } = lobby(2, 3); on.forEach((id) => rooms.toggleExpansion(host, id, true));
    for (let k = 1; k <= 5; k += 1) {
      if (!room.engine) { if (!room.players.find((p) => p.id === b.id).ready) rooms.toggleReady(b); assert.ok(!rooms.startGame(host)?.error); }
      const e = room.engine;
      const ids = new Set(catalog.cards.filter((c) => c.expansion === 'hidden_chart').map((c) => c.id));
      const all = [...e.deck, ...e.discardPile, ...e.players.flatMap((p) => [...p.hand, ...p.inPlay])];
      assert.ok(all.some((c) => ids.has(c.id)), `ván ${k} thiếu lá Hải Đồ`);
      assert.deepEqual([e.eventDeck.length, e.monsterDeck.length], [catalog.events.high_noon.length, catalog.events.sea_monsters.length], `ván ${k}`);
      assert.deepEqual(host.state().game.enabledExpansions.slice().sort(), ['base', ...on].sort());
      e.phase = 'finished'; e.winner = { team: 'law', labelVi: '' }; rooms._persistIfFinished(room);
      if (k % 2) assert.ok(!rooms.rematch(host)?.error); else { rooms.handleAction(host, { type: 'back_to_room' }); }
    }
  },
  'Máy tự đánh đợi diễn xong mới đi tiếp'() {
    const { rooms, room, e, me } = match(4); e.players.filter((p) => p !== me).forEach((p) => { p.isBot = true; room.players.find((x) => x.id === p.id).isBot = true; });
    e.turnIndex = e.players.findIndex((p) => p !== me); e._drawCheck(e.currentPlayer, () => true, 'Thử'); const n = e.fx.at(-1).n;
    rooms._driveBots(room); mock.timers.tick(e.fx.at(-1).ms); const before = [e.turnSeq, e.fx.at(-1).n];
    assert.deepEqual(before, [e.turnSeq, n]); mock.timers.tick(4500); assert.ok(e.turnSeq > before[0] || e.fx.at(-1).n > n || e.phase !== 'play');
  },
  'Người mới vào xem được mời qua lời mời bạn'() {
    const { rooms, host, room } = lobby(1); const { user } = hubStore.findOrCreateGuest('Mời').account;
    assert.equal(rooms.invite(room.code, host.id, user.id).ok, true); assert.ok(room.invited.includes(user.id));
    assert.ok(rooms.invite(room.code, 'ai-do', user.id).error);
  },
};
let failed = 0;
for (const [name, fn] of Object.entries(tests)) {
  try { fn(); console.log(`✓ ${name}`); } catch (err) { failed += 1; console.log(`✗ ${name}\n  ${err.message.split('\n').slice(0, 6).join(' ')}\n  ${err.stack.split('\n').find((l) => /\.js:\d+/.test(l) && !l.includes('assert')) || ''}`); }
}
process.exit(failed ? 1 : 0);
