/** Cờ Caro: luật, bàn đồng bộ giữa hai máy, xin hòa, đi lại, hết giờ, bỏ bàn, đánh lại, điểm hạng, bảng bạn bè, sống qua khởi động lại. */
process.env.TUBAN_DB = ':memory:';
process.env.TUBAN_WAIT_MS = '5000';
const { mock } = await import('node:test');
const assert = (await import('node:assert/strict')).default;
const { loadCatalog } = await import('./dataLoader.js');
const { RoomManager } = await import('./roomManager.js');
const { hubStore } = await import('./db/hubStore.js');
const { leaderboard, rankOf } = await import('./progression.js');
const { at, emptyBoard, winLine } = await import('./games/co-caro/rules.js');
const { chooseMove } = await import('./games/co-caro/ai.js');

/* Luật */
const board = (x, o = []) => { const b = emptyBoard(); for (const [a, c] of x) b[at(a, c)] = 1; for (const [a, c] of o) b[at(a, c)] = 2; return b; };
const row = (n, from = 3, y = 5) => Array.from({ length: n }, (_, i) => [from + i, y]);
assert.equal(winLine(board(row(4)), 4, 5, 'chan'), null);
assert.equal(winLine(board(row(5)), 5, 5, 'chan').length, 5);
assert.equal(winLine(board(row(5), [[2, 5]]), 5, 5, 'chan').length, 5, 'chặn một đầu vẫn thắng');
assert.equal(winLine(board(row(5), [[2, 5], [8, 5]]), 5, 5, 'chan'), null, 'chặn hai đầu chưa thắng');
assert.equal(winLine(board(row(5), [[2, 5], [8, 5]]), 5, 5, 'tu_do').length, 5);
assert.equal(winLine(board(row(5, 0), [[5, 5]]), 0, 5, 'chan').length, 5, 'mép bàn không tính là chặn');
assert.ok(winLine(board([[1, 1], [2, 2], [3, 3], [4, 4], [5, 5]]), 3, 3, 'chan') && winLine(board([[9, 1], [8, 2], [7, 3], [6, 4], [5, 5]]), 9, 1, 'chan'));
for (const level of ['vua', 'kho']) {
  const m = chooseMove(board(row(4), [[0, 0], [1, 0], [3, 0]]), 1, { level });
  assert.ok(m.y === 5 && [2, 7].includes(m.x), `${level} thấy nước thắng`);
  const d = chooseMove(board([[0, 0], [9, 9], [12, 3]], [...row(4), [2, 8]]), 1, { level });
  assert.ok(d.y === 5 && [2, 7].includes(d.x), `${level} biết chặn`);
}
console.log('✓ Luật và máy đánh');

/* Bàn hai người */
mock.timers.enable({ apis: ['setTimeout', 'Date'], now: Date.parse('2026-12-25T12:00:00Z') });
const tick = (ms) => mock.timers.tick(ms);
let rooms = new RoomManager(loadCatalog());
const db = hubStore.db;
const person = (name, elo = 1000) => {
  const id = `u_${name}`;
  db.users.push({ id, username: name.toLowerCase(), authProvider: 'google', coins: 0, ranks: { co_caro: { elo, wins: 0, gamesPlayed: 0 } }, play: {} });
  db.profiles.push({ userId: id, displayName: name, avatarId: 'av_navy_01' });
  return id;
};
const online = (id) => { const c = { userId: id, box: [], sendJson(m) { this.box.push(JSON.parse(JSON.stringify(m))); }, sendBinary() {}, ping() {}, terminate() {} }; rooms.registerClient(c); return c; };
const view = (c) => c.box.filter((m) => m.type === 'game_state' || m.type === 'room_state').at(-1);
const [an, binh, chi] = [person('An'), person('Binh', 1200), person('Chi')];
db.friendships.push({ id: 'ab', fromUserId: an, toUserId: binh, status: 'accepted' });
const [A, B, C] = [an, binh, chi].map(online);
const elo = (id) => rankOf(db.users.find((u) => u.id === id), 'co_caro').elo;
const { code } = rooms.createRoom(A, { userId: an, gameId: 'co_caro', options: { rule: 'tu_do', level: 'hack' }, enabledExpansions: ['base', 'dodge_city'] });
let room = rooms.rooms.get(code);
assert.deepEqual([room.settings.game, room.enabledExpansions, view(A).maxPlayers, view(A).hasExpansions], [{ rule: 'tu_do', level: 'vua' }, ['base'], 2, false]);
rooms.updateRoomSettings(A, { game: { rule: 'chan' }, turnTimeoutSec: 15 });
assert.deepEqual([room.settings.game.rule, room.settings.turnTimeoutSec, view(A).turnChoices[0]], ['chan', 15, 15]);
assert.match(rooms.startGame(A).error, /tối thiểu 2/);
rooms.joinRoom(B, code, { userId: binh });
assert.equal(rooms.joinRoom(C, code, { userId: chi }).isSpectator, true, 'người thứ ba vào ghế xem');
rooms.toggleReady(B);
assert.ok(rooms.startGame(A).ok);
const by = (id) => (id === an ? A : B);
const turn = () => by(room.engine.currentPlayer.id);
const put = (c, x, y) => rooms.handleAction(c, { type: 'caro_place', x, y });
const other = () => (turn() === A ? B : A);
const first = room.engine.players[0].id;
put(other(), 7, 7);
assert.equal(room.engine.moves.length, 0, 'chưa tới lượt thì không đánh được');
put(turn(), 7, 7);
for (const c of [A, B, C]) assert.deepEqual(view(c).game.moves, [[7, 7]], 'cả ba máy thấy cùng một bàn');
put(turn(), 7, 7); put(turn(), 15, 0); put(turn(), 1.5, 2);
assert.equal(room.engine.moves.length, 1, 'ô có quân hoặc ngoài bàn bị từ chối');
rooms.handleAction(C, { type: 'caro_place', x: 1, y: 1 });
assert.equal(room.engine.moves.length, 1, 'người xem không đánh được');

/* Đi lại và xin hòa phải được đối thủ đồng ý */
const me = other(); const foe = turn();
rooms.handleAction(me, { type: 'caro_ask', what: 'undo' });
assert.equal(view(foe).game.offer.what, 'undo');
rooms.handleAction(me, { type: 'caro_answer', yes: true });
assert.equal(room.engine.moves.length, 1, 'không tự đồng ý cho mình');
rooms.handleAction(foe, { type: 'caro_answer', yes: true });
assert.equal(room.engine.moves.length, 0);
rooms.handleAction(turn(), { type: 'caro_ask', what: 'draw' });
rooms.handleAction(other(), { type: 'caro_answer', yes: false });
rooms.handleAction(turn(), { type: 'caro_ask', what: 'draw' });
assert.equal(room.engine.offer, null, 'vừa bị từ chối thì chưa hỏi lại ngay được');
console.log('✓ Bàn đồng bộ, đi lại, xin hòa');

/* Đánh tới thắng: người yếu hơn thắng được nhiều điểm, tổng điểm hai bên không đổi */
const winner = () => { for (let i = 0; i < 4; i += 1) { put(turn(), 2 + i, 2); put(turn(), 2 + i * 2, 9); } put(turn(), 6, 2); };
const before = [elo(an), elo(binh)];
winner();
assert.deepEqual([view(A).game.phase, view(A).game.winner.playerId, view(B).game.winner.line.length], ['finished', first, 5]);
const gain = elo(first) - before[first === an ? 0 : 1];
assert.equal(elo(an) + elo(binh), before[0] + before[1]);
assert.ok(first === an ? gain > 20 : gain < 12, `điểm theo chênh lệch trình độ: ${gain}`);
const saved = db.matches.at(-1);
assert.deepEqual([saved.gameId, saved.ranked, saved.players.find((p) => p.won).userId, saved.extra.moves.length, saved.mvp], ['co_caro', true, first, 18, null]);
assert.equal(view(by(first)).reward.elo, gain);
assert.deepEqual(leaderboard(hubStore, { gameId: 'co_caro', viewerId: an, friendsOnly: true }).entries.length, 2);
assert.equal(leaderboard(hubStore, { gameId: 'co_caro', viewerId: chi, friendsOnly: true }).entries.length, 0);
assert.deepEqual(view(A).series, { [first]: 1 }, 'tỉ số của hai người');
console.log('✓ Thắng thua, điểm hạng, bảng bạn bè');

/* Đánh lại: đủ hai người bấm mới vào ván, và đổi người đi trước */
rooms.rematch(B);
assert.deepEqual([view(A).again, room.engine.phase], [[binh], 'finished']);
rooms.rematch(A);
assert.equal(room.engine.phase, 'play');
assert.notEqual(room.engine.players[0].id, first, 'đổi lượt đi trước');

/* Xin thua quá sớm: không tính hạng, không có xu */
const coins = db.users.find((u) => u.id === an).coins;
const was = elo(an);
put(turn(), 7, 7); rooms.handleAction(turn(), { type: 'caro_resign' });
assert.deepEqual([view(A).game.winner.reason, elo(an), db.users.find((u) => u.id === an).coins], ['resign', was, coins]);

/* Hết giờ thì thua */
rooms.rematch(A); rooms.rematch(B);
const slow = room.engine.currentPlayer.id;
tick(16_500);
assert.deepEqual([view(A).game.winner.reason, view(A).game.winner.playerId !== slow], ['time', true]);

/* Rớt mạng: bàn chờ, đối thủ chọn xử thắng. Rời hẳn: thua luôn */
rooms.rematch(A); rooms.rematch(B);
if (turn() !== B) put(A, 7, 7);
rooms.removeClient(B);
assert.equal(view(A).wait.id, binh);
tick(5100);
assert.deepEqual([view(A).wait.phase, view(A).absent], ['vote', 'forfeit']);
rooms.voteAbsent(A, true);
assert.deepEqual([view(A).game.winner.playerId, view(A).game.winner.reason], [an, 'left']);
const B2 = online(binh);
rooms.resumeSeat(B2);
assert.equal(view(B2).game.phase, 'finished', 'vào lại thấy đúng bàn cũ');
rooms.rematch(A); rooms.rematch(B2);
rooms.removeClient(B2, true);
assert.equal(view(A).game.winner.playerId, an);
rooms.rematch(A);
assert.equal(view(A).game, null, 'đối thủ đã đi thì về phòng chờ');
console.log('✓ Đánh lại, xin thua, hết giờ, rớt mạng, bỏ bàn');

/* Đấu với máy: vào thẳng ván, đi lại được, máy tự đánh, có người thắng */
rooms.removeClient(C, true);
const solo = rooms.createRoom(C, { userId: chi, gameId: 'co_caro', solo: true, options: { level: 'kho' } });
room = rooms.rooms.get(solo.code);
assert.deepEqual([view(C).game.kind, view(C).game.level, room.settings.isPrivate], ['co_caro', 'kho', true]);
if (room.engine.currentPlayer.isBot) tick(2000);
put(C, 0, 0); tick(2000);
const n = room.engine.moves.length;
rooms.handleAction(C, { type: 'caro_ask', what: 'undo' });
assert.equal(room.engine.moves.length, n - 2, 'gỡ cả nước của máy');

/* Máy chủ khởi động lại giữa ván */
put(C, 14, 14); tick(2000);
const moves = structuredClone(room.engine.moves);
rooms.flush();
rooms = new RoomManager(loadCatalog());
assert.deepEqual(rooms.restore(), [solo.code, code].filter((x) => rooms.rooms.has(x)).sort((x) => (x === solo.code ? 1 : -1)));
const C2 = online(chi);
rooms.resumeSeat(C2);
tick(21_000);
room = rooms.rooms.get(solo.code);
assert.deepEqual(room.engine.moves.slice(0, moves.length), moves);
for (let y = 14; y >= 0 && room.engine.phase === 'play'; y -= 1) for (let x = 0; x < 15 && room.engine.phase === 'play'; x += 3) { if (!room.engine.board[at(x, y)]) put(C2, x, y); tick(2000); }
assert.equal(view(C2).game.winner.team, room.engine.players.find((p) => p.isBot).role, 'máy mức Khó thắng người đánh bừa');
assert.equal(db.matches.at(-1).ranked, false);
rooms.rematch(C2);
assert.equal(room.engine.phase, 'play', 'với máy thì đánh lại là vào ngay');
console.log('✓ Đấu máy, đi lại, sống qua khởi động lại');
process.exit(0);
