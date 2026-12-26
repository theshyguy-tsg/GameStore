/** Tạm rời, rớt mạng, quay lại, cả bàn vắng, máy chủ khởi động lại. Dùng kết nối giả nên chạy trong vài giây. */
process.env.TUBAN_DB = ':memory:';
process.env.TUBAN_WAIT_MS = '300';
process.env.TUBAN_HOLD_MS = '150';
const assert = (await import('node:assert/strict')).default;
const { loadCatalog } = await import('./dataLoader.js');
const { RoomManager } = await import('./roomManager.js');

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const rooms = new RoomManager(loadCatalog());
const link = (userId) => {
  const c = { userId, inbox: [], lastSeen: Date.now(), closed: false, sendJson(m) { this.inbox.push(m); }, ping() {}, terminate() { this.closed = true; rooms.unregisterClient(this); rooms.removeClient(this); } };
  rooms.registerClient(c);
  return c;
};
const view = (c) => c.inbox.filter((m) => m.type === 'game_state' || m.type === 'room_state').at(-1);
const seat = (c, id) => view(c).players.find((p) => p.id === id);

const { hubStore } = await import('./db/hubStore.js');
const user = (name) => hubStore.createGuest?.({ displayName: name })?.user?.id || name;
const [anId, binhId] = [user('An'), user('Binh')];
let an = link(anId);
let binh = link(binhId);
const { code } = rooms.createRoom(an, { userId: anId, name: 'An', enabledExpansions: ['base'] });
rooms.joinRoom(binh, code, { userId: binhId, name: 'Bình' });
rooms.toggleReady(binh);
rooms.addBot(an); rooms.addBot(an);
assert.deepEqual(rooms.startGame(an), { ok: true });
const room = rooms.rooms.get(code);
rooms.handleAction(an, { type: 'opening_ready' });
rooms.handleAction(binh, { type: 'opening_ready' });
assert.equal(room.opening, null);

const chi = link(user('Chi')); // người thứ ba, vào chỗ một máy
const P = (id) => room.players.find((p) => p.id === id);
const chiSeat = room.players.find((p) => p.id.startsWith('bot_'));
const oldId = chiSeat.id;
Object.assign(chiSeat, { id: chi.userId, userId: chi.userId, client: chi, isBot: false, name: 'Chi' });
Object.assign(room.engine.players.find((p) => p.id === oldId), { id: chi.userId, isBot: false, name: 'Chi' });
rooms.clientRoom.set(chi, { code, playerId: chi.userId, isSpectator: false });
const turnOf = (id) => { room.engine.pending = null; room.engine.phase = 'play'; room.engine.players.forEach((p) => { p.alive = true; p.hp = p.maxHp; }); room.engine.turnIndex = room.engine.players.findIndex((p) => p.id === id); room.engine.turnSeq += 1; rooms._clearTimers(room); rooms._syncResponseTimer(room); rooms.broadcast(room); };
const wait = () => view(an).wait;

turnOf(anId);
rooms.setAway(binh, true);
assert.deepEqual([seat(an, binhId).link, seat(an, binhId).auto, seat(an, binhId).online, wait()], ['away', false, true, null]);
turnOf(binhId);
assert.deepEqual([wait().id, wait().phase, seat(an, binhId).auto], [binhId, 'back', false]);
assert.ok(!room.turnTimer && !room.botTimer, 'chờ người thì đồng hồ dừng, máy không đi');
rooms.setAway(binh, false);
assert.deepEqual([wait(), seat(an, binhId).link, Boolean(room.turnTimer)], [null, 'here', true]);
console.log('✓ Rời tab: tới lượt thì cả bàn chờ, về là đánh tiếp, máy không chen vào');

// Tới lượt mà còn mắc hầm giam: đang ở bàn thì chờ tự rút, đang vắng thì rút hộ ngay
const jailed = (id) => {
  const e = room.engine;
  turnOf(e.players[(e.players.findIndex((p) => p.id === id) - 1 + e.players.length) % e.players.length].id);
  e.players.forEach((p) => { p.inPlay = []; p.isBot = p.id.startsWith('bot_'); });
  e.players.find((p) => p.id === id).inPlay = [{ ...e.catalog.cards.find((c) => c.id === 'stockade'), uid: `jail-${Math.random()}`, suit: 'spades', rank: '4' }];
  e.endTurn(e.currentPlayer.id, e.currentPlayer.hand.map((c) => c.uid));
  rooms._syncResponseTimer(room); rooms.broadcast(room);
};
assert.equal(room.engine.askLuck, true);
jailed(binhId);
assert.deepEqual([room.engine.pending?.type, room.engine.pending?.targetId, Boolean(room.responseTimer)], ['luck', binhId, true]);
rooms.handleAction(binh, { type: 'draw_luck' });
if (room.engine.pending?.pair) rooms.handleAction(binh, { type: 'draw_luck', pick: 0 }); // thuyền trưởng lật hai lá thì còn phải chọn một
assert.notEqual(room.engine.pending?.type, 'luck');
assert.equal(P(binhId).idle || 0, 0);
{ // Thuyền trưởng lật hai lá: bấm lần đầu thấy hai lá, bấm lần nữa mới chọn
  const e = room.engine; const p = e.players.find((x) => x.id === binhId); const old = p.character;
  p.character = e.catalog.characters.find((c) => c.id === 'base_lucky_earl');
  jailed(binhId);
  rooms.handleAction(binh, { type: 'draw_luck' });
  assert.equal(e.pending?.pair?.length, 2);
  rooms.handleAction(binh, { type: 'draw_luck', pick: 1 });
  assert.notEqual(e.pending?.type, 'luck');
  rooms.setAway(binh, true); jailed(binhId);
  assert.notEqual(e.pending?.type, 'luck', 'vắng thì lật và chọn hộ luôn');
  rooms.setAway(binh, false); p.character = old;
}
rooms.setAway(binh, true);
jailed(binhId);
assert.notEqual(room.engine.pending?.type, 'luck', 'vắng thì không bắt cả bàn chờ bấm rút');
rooms.setAway(binh, false);
turnOf(binhId);
console.log('✓ Hầm giam: ngồi đó thì tự rút, đang vắng thì rút hộ');

rooms.setAway(binh, true);
const steps = room.engine.log.length;
assert.deepEqual([wait().phase, room.engine.log.length, P(binhId).isBot], ['back', steps, false], 'chưa hết giờ chờ thì máy chưa đụng vào');
await sleep(380);
assert.deepEqual([P(binhId).isBot, seat(an, binhId).auto, wait()], [true, true, null], 'hết giờ thì máy đi hộ, không cần ai bỏ phiếu');
assert.equal(seat(an, binhId).isBot, false, 'người vắng vẫn là người, không biến thành máy');
assert.ok(room.botTimer || room.engine.currentPlayer.id !== binhId, 'ván phải chạy tiếp');
turnOf(chi.userId); turnOf(binhId);
assert.equal(wait(), null, 'đang được đi hộ thì các lượt sau không bắt cả bàn chờ nữa');
rooms.setAway(binh, false);
assert.deepEqual([seat(an, binhId).link, seat(an, binhId).auto], ['here', false]);
console.log('✓ Hết giờ chờ thì máy đi hộ ngay, lượt sau khỏi chờ, về là cầm lại lái');

// Máy tính chỉ đổi tab: vẫn ngồi ở bàn, giữ đủ giờ, máy không đi hộ
turnOf(anId);
rooms.setAway(binh, true, false, true);
assert.equal(seat(an, binhId).link, 'here');
turnOf(binhId);
assert.deepEqual([wait(), Boolean(room.turnTimer), P(binhId).isBot], [null, true, false]);
await sleep(380);
assert.deepEqual([P(binhId).isBot, room.engine.currentPlayer.id], [false, binhId], 'đổi tab thì không ai đi hộ');
rooms.setAway(an, true, false, true); rooms.setAway(chi, true, false, true); // cả bàn cùng ở tab khác, đang tới lượt Bình
await sleep(250);
assert.equal(room.held, true, 'không ai nhìn thì đứng chờ, Bình không mất lượt');
rooms.setAway(binh, false);
assert.deepEqual([room.held, Boolean(room.turnTimer)], [false, true]);
rooms.setAway(binh, true, false, true); room.engine.players.find((p) => p.id.startsWith('bot_')) && turnOf(room.engine.players.find((p) => p.id.startsWith('bot_')).id);
await sleep(200);
assert.equal(room.held || false, false, 'lượt của máy thì vẫn chạy để còn gọi người về');
for (const c of [an, binh, chi]) rooms.setAway(c, false);
console.log('✓ Đổi tab trên máy tính: giữ nguyên ghế và đủ giờ lượt');

// Bấm "Về sảnh, giữ ghế": trang vẫn mở nhưng người không nhìn vào bàn
turnOf(anId);
rooms.setAway(binh, false, true);
assert.deepEqual([seat(an, binhId).link, seat(an, binhId).hub, wait()], ['away', true, null], 'chưa tới lượt thì cả bàn chơi bình thường');
turnOf(binhId);
assert.deepEqual([wait().id, wait().phase], [binhId, 'back']);
await sleep(380);
assert.deepEqual([wait(), seat(an, binhId).auto], [null, true]);
rooms.setAway(binh, true, true); rooms.setAway(binh, false, true); // khóa máy rồi mở lại, vẫn đang ở sảnh
assert.deepEqual([seat(an, binhId).link, seat(an, binhId).auto], ['away', true]);
rooms.setAway(binh, false, false);
assert.deepEqual([seat(an, binhId).link, seat(an, binhId).hub, seat(an, binhId).auto], ['here', false, false]);
console.log('✓ Ra sảnh giữ ghế: không làm cả bàn dừng, về bàn là chơi tiếp');

turnOf(binhId);
rooms._timedOut(room, binhId);
rooms._timedOut(room, binhId);
assert.equal(P(binhId).isBot, false);
turnOf(binhId);
assert.deepEqual([wait().id, wait().here], [binhId, true]);
rooms.handleAction(binh, { type: 'im_back' });
assert.deepEqual([wait(), P(binhId).idle], [null, 0]);
console.log('✓ Ngồi đó mà bỏ hai lượt liền thì bàn chờ, bấm một cái là chơi tiếp');

turnOf(binhId);
binh.terminate();
assert.deepEqual([seat(an, binhId).link, wait().id], ['lost', binhId]);
binh = link(binhId);
rooms.resumeSeat(binh);
assert.deepEqual([seat(an, binhId).link, wait()], ['here', null]);
binh.terminate();
await sleep(380);
assert.deepEqual([seat(an, binhId).auto, wait()], [true, null]);
rooms.removeClient(chi, true);
console.log('✓ Rớt mạng cũng vậy: vào lại kịp thì không mất lượt, không kịp thì máy đi hộ');

rooms.setAway(an, true);
await sleep(250);
assert.equal(room.held, true);
assert.ok(!room.botTimer && !room.turnTimer && !room.responseTimer, 'đứng yên thì không còn đồng hồ nào chạy');
const before = room.engine.log.length;
await sleep(200);
assert.equal(room.engine.log.length, before);
rooms.setAway(an, false);
assert.equal(room.held, false);
assert.equal(view(an).held, false);
console.log('✓ Cả bàn vắng thì trận đứng yên, có người về là chạy tiếp');

const ghost = binh = link(binhId);
rooms.resumeSeat(binh);
const fresh = link(binhId);
ghost.lastSeen = 0;
rooms.resumeSeat(fresh);
await sleep(1600);
assert.equal(room.players.find((p) => p.id === binhId).client, fresh);
console.log('✓ Đổi mạng: kết nối mới lấy lại ghế từ kết nối đã chết');

rooms.setAway(an, true);
const hidden = link(anId);
hidden.away = true;
an.terminate();
rooms.resumeSeat(hidden);
assert.equal(seat(hidden, anId).link, 'away');
console.log('✓ Tab đang ẩn tự nối lại vẫn báo tạm rời');

rooms.flush();
const again = new RoomManager(loadCatalog());
assert.deepEqual(again.restore(), [code]);
const back = again.rooms.get(code);
again._resume(back);
assert.equal(back.held, true);
assert.equal(again.rooms.has(code), true);
const an2 = { userId: anId, inbox: [], sendJson(m) { this.inbox.push(m); } };
again.registerClient(an2);
again.resumeSeat(an2);
assert.equal(back.held, false);
console.log('✓ Máy chủ khởi động lại: trận chờ người về rồi mới chạy tiếp');

// Một người chơi với máy: lỡ bấm thoát thì trận còn đó, người lạ không thấy, vào lại là đánh tiếp. Hai máy cùng tài khoản: máy mới cầm ghế, máy cũ được báo
{
  const lam = user('Lam');
  let one = link(lam);
  const solo = rooms.createRoom(one, { userId: lam, name: 'Lam', enabledExpansions: ['base'] }).code;
  for (let i = 0; i < 3; i += 1) rooms.addBot(one);
  assert.deepEqual(rooms.startGame(one), { ok: true });
  rooms.handleAction(one, { type: 'opening_ready' });
  const mine = (id) => rooms.listRooms('all', id).find((r) => r.code === solo);
  rooms.handleAction(one, { type: 'leave_room' });
  assert.deepEqual([rooms.rooms.has(solo), mine(lam)?.viewerSeat, mine(user('Khách lạ'))], [true, 'rejoin', undefined]);
  assert.equal(rooms.resumeSeat(link(lam)), null, 'đã tự bấm thoát thì không tự kéo vào');
  await sleep(200);
  assert.equal(rooms.rooms.get(solo).held, true, 'không ai xem thì trận đứng yên');
  assert.equal(rooms.joinRoom(one, solo, { userId: lam }).code, solo);
  assert.deepEqual([rooms.rooms.get(solo).held, rooms.rooms.get(solo).players.find((p) => p.id === lam).isBot], [false, false]);
  const two = link(lam);
  assert.equal(mine(lam).viewerSeat, 'active');
  rooms.joinRoom(two, solo, { userId: lam });
  assert.deepEqual(one.inbox.filter((m) => m.type === 'left_room').at(-1), { type: 'left_room', moved: true, code: solo });
  rooms.handleAction(one, { type: 'leave_room' }); // máy cũ bấm gì cũng không đá được máy mới
  one.terminate();
  assert.equal(rooms.rooms.get(solo).players.find((p) => p.id === lam).client, two);
  console.log('✓ Thoát nhầm thì vào lại được, hai máy cùng tài khoản không tranh ghế');
}
process.exit(0);
