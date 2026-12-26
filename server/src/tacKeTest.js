/** Tắc Kè: bộ bài, từng luật của bản thường và Bão Nhiệt Đới, hàng nghìn ván ngẫu nhiên, bàn nhiều máy, điểm hạng. */
process.env.TUBAN_DB = ':memory:';
process.env.TUBAN_WAIT_MS = '5000';
const { mock } = await import('node:test');
const assert = (await import('node:assert/strict')).default;
const { buildDeck, fits, pointsOf, COLORS } = await import('./games/tac-ke/rules.js');
const { TacKeEngine } = await import('./games/tac-ke/engine.js');
const { default: game, botStep } = await import('./games/tac-ke/index.js');
const { chooseMove } = await import('./games/tac-ke/ai.js');
const seed = (n) => () => { n = (n + 0x6d2b79f5) | 0; let t = Math.imul(n ^ (n >>> 15), 1 | n); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

/* ---------- Bộ bài ---------- */
const count = (d, f) => d.filter(f).length;
const [base, ext] = [buildDeck(), buildDeck(true)];
assert.deepEqual([base.length, ext.length, new Set(ext.map((c) => c.uid)).size], [108, 121, 121]);
for (const c of COLORS) assert.deepEqual([count(base, (x) => x.c === c), count(base, (x) => x.c === c && x.k === '0'), count(base, (x) => x.c === c && x.k === '9'), count(base, (x) => x.c === c && x.k === 'hai')], [25, 1, 2, 2]);
assert.deepEqual([count(base, (x) => x.k === 'doi'), count(base, (x) => x.k === 'bon'), base.reduce((n, c) => n + pointsOf(c), 0)], [4, 4, 1240]);

/* ---------- Dựng thế bài ---------- */
let uid = 0;
const card = (s) => { const [c, k] = s.includes('-') ? s.split('-') : [null, s]; return { uid: `z${uid += 1}`, c, k }; };
/** hands: mảng các tay bài viết kiểu 'ot-5 la-hai doi'. */
function deal(hands, top, options = {}, extra = {}) {
  const e = new TacKeEngine(hands.map((_, i) => ({ id: `p${i}`, name: `P${i}` })), options, seed(5));
  e.players.forEach((p, i) => { p.hand = hands[i].split(' ').filter(Boolean).map(card); p.called = false; p.stats.drawn = 0; });
  const t = card(top);
  Object.assign(e, { discard: [t], color: t.c, turnIndex: 0, dir: 1, debt: null, drawn: null, uncalled: null, fx: [] }, extra);
  return e;
}
const play = (e, i, k, o = {}) => { const p = e.players[i]; const c = p.hand.find((x) => (x.c ? `${x.c}-${x.k}` : x.k) === k); assert.ok(c, `P${i} có ${k}`); return e.play(p.id, c.uid, o); };
const n = (e) => e.players.map((p) => p.hand.length);
const turn = (e) => e.turnIndex;
const FILL = 'la-1 la-2 la-3';

/* Đánh theo màu, theo hình, sai thì không nhận */
{
  const e = deal(['ot-5 xoai-3 nuoc-8 doi', FILL, FILL], 'ot-3');
  assert.equal(play(e, 0, 'nuoc-8').ok, false); assert.equal(play(e, 1, 'la-3').error, 'Chưa tới lượt bạn.');
  assert.equal(play(e, 0, 'doi').error, 'Chọn một màu đã.'); assert.equal(play(e, 0, 'doi', { color: 'hong' }).ok, false);
  assert.ok(play(e, 0, 'xoai-3').ok); assert.deepEqual([e.color, turn(e), n(e)[0]], ['xoai', 1, 3]);
  assert.equal(e.play('p1', 'khong-co').ok, false);
}
/* Mất lượt, quay đầu, hai người thì quay đầu là đi tiếp */
{
  let e = deal(['ot-mat ot-1 ot-2', FILL, FILL], 'ot-3'); play(e, 0, 'ot-mat'); assert.equal(turn(e), 2);
  e = deal(['ot-quay ot-1 ot-2', FILL, FILL], 'ot-3'); play(e, 0, 'ot-quay'); assert.deepEqual([turn(e), e.dir], [2, -1]);
  for (const k of ['quay', 'mat']) { e = deal([`ot-${k} ot-1 ot-2`, FILL], 'ot-3'); play(e, 0, `ot-${k}`); assert.equal(turn(e), 0, `hai người, ${k} thì đi tiếp`); }
}
/* Cộng Hai: rút luôn và mất lượt, không chồng được */
{
  const e = deal(['ot-hai ot-1 ot-2', 'la-hai la-1', FILL], 'ot-3'); play(e, 0, 'ot-hai');
  assert.deepEqual([n(e), turn(e), e.debt], [[2, 4, 3], 2, null]);
}
/* Cộng Bốn: chịu, nghi đúng, nghi sai */
{
  const at = (hand) => { const e = deal([hand, FILL, FILL], 'ot-3'); play(e, 0, 'bon', { color: 'la' }); return e; };
  let e = at('bon la-1 la-9'); assert.equal(play(e, 1, 'la-1').ok, false); assert.ok(e.getPublicState('p1').debt.canDoubt && !e.getPublicState('p2').debt.canDoubt);
  assert.equal(e.challenge('p2').ok, false); e.draw('p1'); assert.deepEqual([n(e), turn(e), e.color], [[2, 7, 3], 2, 'la']);
  e = at('bon ot-1 la-9'); e.challenge('p1'); assert.deepEqual([n(e), turn(e)], [[6, 3, 3], 1], 'gian: người đánh rút 4, người nghi vẫn được đi'); assert.ok(play(e, 1, 'la-1').ok);
  e = at('bon la-1 la-9'); e.challenge('p1'); assert.deepEqual([n(e), turn(e)], [[2, 9, 3], 2], 'không gian: người nghi rút 6, mất lượt');
  e = at('bon xoai-3 la-9'); e.challenge('p1'); assert.equal(n(e)[0], 2, 'cùng số khác màu không phải là gian');
  assert.ok(!('bluff' in at('bon ot-1 la-9').getPublicState('p1').debt), 'không lộ người đánh có gian hay không');
}
/* Rút: đánh ngay lá vừa rút hoặc bỏ qua */
{
  let e = deal(['la-1 la-2', FILL, FILL], 'ot-3'); e.deck.push(card('ot-9')); assert.equal(e.pass('p0').ok, false); e.draw('p0');
  assert.deepEqual([turn(e), n(e)[0]], [0, 3]); assert.equal(play(e, 0, 'la-1').ok, false); assert.equal(e.draw('p0').ok, false); assert.ok(play(e, 0, 'ot-9').ok); assert.equal(turn(e), 1);
  e = deal(['la-1 la-2', FILL, FILL], 'ot-3'); e.deck.push(card('ot-9')); e.draw('p0'); assert.ok(e.pass('p0').ok); assert.equal(turn(e), 1);
  e = deal(['la-1 la-2', FILL, FILL], 'ot-3'); e.deck.push(card('nuoc-9')); e.draw('p0'); assert.equal(turn(e), 1, 'rút lá không hợp thì hết lượt');
  e = deal(['la-1 la-2', FILL, FILL], 'ot-3', { rut: 'den' }); e.deck.push(card('ot-9'), card('nuoc-1'), card('nuoc-2')); e.draw('p0'); assert.deepEqual([n(e)[0], turn(e)], [5, 0], 'rút tới khi có');
}
/* Hô và bắt lỗi */
{
  const two = () => deal(['ot-1 ot-2', 'ot-5 la-2 la-3', FILL], 'ot-3');
  let e = two(); assert.ok(e.getPublicState('p0').canCall); e.call('p0'); play(e, 0, 'ot-1'); assert.equal(e.uncalled, null); assert.equal(e.catchOut('p2', 'p0').ok, false);
  e = two(); play(e, 0, 'ot-1'); assert.ok(e.catchOut('p2', 'p0').ok); assert.equal(n(e)[0], 3); assert.equal(e.catchOut('p1', 'p0').ok, false, 'chỉ bắt được một lần');
  e = two(); play(e, 0, 'ot-1'); assert.ok(e.call('p0').ok); assert.equal(e.catchOut('p2', 'p0').ok, false, 'hô kịp thì thoát');
  e = two(); play(e, 0, 'ot-1'); play(e, 1, 'ot-5'); assert.equal(e.catchOut('p2', 'p0').ok, false, 'người kế đã ra tay thì thôi');
  e = two(); assert.equal(e.catchOut('p0', 'p0').ok, false); assert.equal(e.call('p1').ok, false);
  e = deal(['ot-1 ot-2', FILL], 'ot-3'); e.call('p0'); e.deck.push(card('la-9')); e.draw('p0'); assert.equal(e.players[0].called, false, 'rút thêm thì phải hô lại');
}
/* Hết bài: tính điểm, lá cuối là lá cộng thì người kế vẫn rút */
{
  let e = deal(['ot-1', 'ot-5 la-hai doi', 'la-9'], 'ot-3'); play(e, 0, 'ot-1'); assert.deepEqual([e.phase, e.winner.playerId, e.players[0].score, e.players.map((p) => p.place)], ['finished', 'p0', 84, [1, 3, 2]]);
  e = deal(['ot-hai', 'ot-5', 'la-9'], 'ot-3'); e.deck.push(card('ot-1'), card('ot-2')); play(e, 0, 'ot-hai'); assert.deepEqual([n(e), e.players[0].score], [[0, 3, 1], 17]);
  e = deal(['ot-1', 'ot-5 doi', 'la-9'], 'ot-3', { dich: '200' }); play(e, 0, 'ot-1'); assert.deepEqual([e.phase, e.roundNumber, e.lastRound.gain], ['play', 2, 64]); assert.ok(e.players.reduce((s, p) => s + p.hand.length, 0) >= 21);
  e = deal(['ot-1', 'ot-5 doi', 'la-9'], 'ot-3', { dich: '200' }); e.players[0].score = 150; play(e, 0, 'ot-1'); assert.deepEqual([e.phase, e.players[0].score], ['finished', 214]);
}
/* Cộng dồn */
{
  const o = { don: 'bat' };
  const e = deal(['ot-hai ot-1 ot-2', 'la-hai la-1 la-2', 'bon la-1 la-2', 'la-hai la-1 la-2'], 'ot-3', o); play(e, 0, 'ot-hai'); assert.equal(e.debt.n, 2); assert.equal(play(e, 1, 'la-1').ok, false);
  play(e, 1, 'la-hai'); play(e, 2, 'bon', { color: 'la' }); assert.deepEqual([e.debt.n, turn(e)], [8, 3]); assert.equal(e.challenge('p3').ok, false, 'đã chồng thì không nghi ngờ được');
  assert.equal(play(e, 3, 'la-hai').ok, false, 'Cộng Hai không chồng lên Cộng Bốn'); e.draw('p3'); assert.deepEqual([n(e)[3], turn(e), e.debt], [11, 0, null]);
}
/* Đổi tay 7 và 0 */
{
  const o = { doi: 'bat' };
  let e = deal(['ot-7 ot-1', FILL, 'la-9'], 'ot-3', o); assert.equal(play(e, 0, 'ot-7').error, 'Chọn một người đã.'); play(e, 0, 'ot-7', { target: 'p1' }); assert.deepEqual([n(e), e.uncalled], [[3, 1, 1], null]);
  e = deal(['ot-0 ot-1 ot-2 ot-4', FILL, 'la-9 la-8'], 'ot-3', o); play(e, 0, 'ot-0'); assert.deepEqual(n(e), [2, 3, 3], 'chuyền theo chiều đánh');
  e = deal(['ot-0 ot-1 ot-2 ot-4 ot-5', FILL, 'la-9 la-8'], 'ot-3', o, { dir: -1 }); play(e, 0, 'ot-0'); assert.deepEqual(n(e), [3, 2, 4], 'ngược chiều');
  e = deal(['ot-7', FILL], 'ot-3', o); play(e, 0, 'ot-7'); assert.equal(e.phase, 'finished', 'lá 7 cuối cùng thì thắng, không đổi');
}
/* Chen ngang */
{
  let e = deal(['la-1', FILL, 'ot-3 la-9 la-8', FILL], 'ot-3', { chen: 'bat' }); assert.ok(e.getPublicState('p2').hand[0].jump); assert.ok(play(e, 2, 'ot-3').ok); assert.equal(turn(e), 3);
  e = deal(['la-1', FILL, 'ot-3 la-9'], 'ot-3'); assert.equal(play(e, 2, 'ot-3').ok, false, 'tắt thì không chen được');
}
/* Bão Nhiệt Đới */
{
  const o = { set: 'bao' };
  let e = deal(['ot-mua ot-1 ot-2 la-3', FILL, FILL], 'ot-3', o); play(e, 0, 'ot-mua'); assert.deepEqual([n(e)[0], e.discard.at(-1).k, e.discard.length], [1, 'mua', 4]);
  e = deal(['ot-mua ot-1 ot-2', FILL], 'ot-3', o); play(e, 0, 'ot-mua'); assert.equal(e.phase, 'finished', 'trút hết là thắng');
  e = deal(['ot-qua la-9 la-8', FILL, FILL], 'ot-3', o); const g = e.players[0].hand[1]; assert.equal(play(e, 0, 'ot-qua', { target: 'p2' }).error, 'Chọn lá để tặng đã.'); play(e, 0, 'ot-qua', { target: 'p2', gift: g.uid }); assert.deepEqual([n(e), e.players[2].hand.includes(g)], [[1, 3, 4], true]);
  e = deal(['ot-hai ot-1 ot-2', 'khien la-1 la-2', FILL], 'ot-3', o); play(e, 0, 'ot-hai'); assert.equal(e.debt.n, 2); play(e, 1, 'khien'); assert.equal(turn(e), 0); e.draw('p0'); assert.deepEqual([n(e), turn(e)], [[4, 2, 3], 2], 'hắt lại rồi đi tiếp từ sau người dùng khiên');
  e = deal(['bon la-1 la-2', 'khien', FILL], 'ot-3', o); play(e, 0, 'bon', { color: 'la' }); play(e, 1, 'khien'); assert.deepEqual([e.phase, n(e)], ['finished', [6, 0, 3]], 'lá cuối là khiên thì người đánh lá cộng vẫn chịu');
  e = deal(['bao la-1 la-2', FILL, FILL], 'ot-3', o); play(e, 0, 'bao', { color: 'nuoc' }); assert.deepEqual([n(e), turn(e), e.color], [[2, 4, 4], 1, 'nuoc']);
}
/* Hết giờ */
{
  const e = deal(['la-1 la-2', FILL, FILL], 'ot-3'); e.deck.push(card('ot-9')); e.forceEndTurnTimeout(); assert.deepEqual([turn(e), n(e)[0]], [1, 3]);
  const f = deal(['bon la-1', FILL, FILL], 'ot-3'); play(f, 0, 'bon', { color: 'la' }); f.forceEndTurnTimeout(); assert.deepEqual([turn(f), n(f)[1]], [2, 7]);
}
/* Cạn bài */
{
  const e = deal(['la-1', 'la-1 la-2'], 'ot-3'); e.deck = []; for (let i = 0; i < 6 && e.phase === 'play'; i += 1) e.draw(e.currentPlayer.id);
  assert.deepEqual([e.phase, e.winner.playerId, e.winner.reason], ['finished', 'p0', 'stuck']);
}
console.log('✓ Bộ bài và từng luật');

/* ---------- Ván ngẫu nhiên: không mất lá, không đứng, không lộ bài ---------- */
const all = (id) => game.options.find((o) => o.id === id).items.map(([v]) => v);
let steps = 0; const turns = [];
for (let s = 0; s < 1500; s += 1) {
  const r = seed(s * 7 + 1); const one = (l) => l[Math.floor(r() * l.length)];
  const opt = Object.fromEntries(game.options.map((o) => [o.id, one(all(o.id))])); if (s % 3) opt.dich = 'van';
  const e = new TacKeEngine(Array.from({ length: 2 + (s % 7) }, (_, i) => ({ id: `b${i}`, name: `B${i}`, isBot: true })), opt, r);
  const size = opt.set === 'bao' ? 121 : 108; let i = 0;
  for (; e.phase === 'play' && i < 9000; i += 1) {
    const roll = r(); const p = one(e.players); const [seq, logN] = [e.turnSeq, e.logN];
    if (roll < 0.05) e.forceEndTurnTimeout();
    else if (roll < 0.1) { const c = one(p.hand); if (c) e.play(p.id, c.uid, { color: one([...COLORS, 'sai', null]), target: one(e.players).id, gift: one(p.hand)?.uid }); }
    else if (roll < 0.13) one([() => e.draw(p.id), () => e.pass(p.id), () => e.challenge(p.id), () => e.call(p.id), () => e.catchOut(p.id, one(e.players).id)])();
    else assert.ok(botStep(e, r) && (e.turnSeq !== seq || e.logN !== logN), `máy phải đi được, ván ${s}`);
    const cards = [...e.deck, ...e.discard, ...e.players.flatMap((x) => x.hand)];
    if (i % 5 === 0 || e.phase !== 'play') { assert.equal(cards.length, size, `đủ lá, ván ${s}`); assert.equal(new Set(cards.map((c) => c.uid)).size, size); }
    if (i % 40 === 0 && e.phase === 'play') {
      const open = e.getPublicState('b0'); open.fx = open.fx.filter((x) => !['play', 'deal'].includes(x.k)); /* lá đã đánh ra bàn thì ai cũng thấy */ const v = JSON.stringify(open); for (const x of e.players.slice(1)) for (const c of x.hand) assert.ok(!v.includes(`"${c.uid}"`), 'không lộ bài người khác');
      const back = TacKeEngine.restore(JSON.parse(JSON.stringify(e.snapshot()))); assert.deepEqual(back.getPublicState('b1'), e.getPublicState('b1'), 'cất đi mở lại vẫn y nguyên');
    }
  }
  assert.equal(e.phase, 'finished', `ván ${s} phải xong (${JSON.stringify(opt)})`); steps += i; if (opt.dich === 'van') turns.push(i);
  assert.deepEqual(e.players.map((p) => p.place).sort((a, b) => a - b), e.players.map((_, k) => k + 1)); assert.equal(e.players.filter((p) => p.won).length, 1);
}
console.log(`✓ 1500 trận ngẫu nhiên, ${steps} bước, một ván giữa ${turns.sort((a, b) => a - b)[turns.length >> 1]} bước`);

/* ---------- Bàn nhiều máy ---------- */
const { loadCatalog } = await import('./dataLoader.js');
const { RoomManager } = await import('./roomManager.js');
const { hubStore } = await import('./db/hubStore.js');
const { rankOf } = await import('./progression.js');
mock.timers.enable({ apis: ['setTimeout', 'Date'], now: Date.parse('2026-12-26T12:00:00Z') });
const tick = (ms) => mock.timers.tick(ms);
const rooms = new RoomManager(loadCatalog()); const { db } = hubStore;
const person = (name) => { const id = `u_${name}`; db.users.push({ id, username: name, authProvider: 'google', coins: 0, ranks: {}, play: {} }); db.profiles.push({ userId: id, displayName: name, avatarId: 'av_navy_01' }); return id; };
const online = (id) => { const c = { userId: id, box: [], sendJson(m) { this.box.push(JSON.parse(JSON.stringify(m))); }, sendBinary() {}, ping() {}, terminate() {} }; rooms.registerClient(c); return c; };
const view = (c) => c.box.filter((m) => m.type === 'game_state' || m.type === 'room_state').at(-1);
const ids = ['an', 'binh', 'chi'].map(person); const [A, B, C] = ids.map(online);
const { code } = rooms.createRoom(A, { userId: ids[0], gameId: 'tac_ke', options: { set: 'bao', don: 'bat', dich: 'sai' } });
const room = rooms.rooms.get(code);
assert.deepEqual([room.settings.game.set, room.settings.game.don, room.settings.game.dich, view(A).maxPlayers], ['bao', 'bat', 'van', 8]);
assert.match(rooms.startGame(A).error, /tối thiểu 2/);
rooms.joinRoom(B, code, { userId: ids[1] }); rooms.joinRoom(C, code, { userId: ids[2] }); rooms.addBot(A);
rooms.toggleReady(B); rooms.toggleReady(C); assert.ok(rooms.startGame(A).ok);
const clients = Object.fromEntries([A, B, C].map((c) => [view(c).youId, c]));
{
  const [a, b] = [view(A).game, view(B).game];
  assert.deepEqual([a.kind, a.hand.length >= 7, a.players.length, a.top.uid], ['tac_ke', true, 4, b.top.uid]); assert.notDeepEqual(a.hand.map((c) => c.uid), b.hand.map((c) => c.uid));
}
/* Đồng hồ: người không đánh thì hết giờ tự rút, ván đi tiếp */
{ const e = room.engine; const seq = e.turnSeq; for (let i = 0; i < 12; i += 1) tick(5000); assert.ok(e.turnSeq > seq, 'hết giờ thì ván vẫn đi'); }
/* Đánh hết ván bằng chính những gì từng máy nhìn thấy */
const act = (c, m) => rooms.handleAction(c, m);
for (let i = 0; i < 4000 && room.engine.phase === 'play'; i += 1) {
  const cur = room.engine.currentPlayer; const c = clients[cur.id];
  if (!c || cur.isBot) { tick(6000); continue; }
  const g = view(c).game; const m = chooseMove(g, cur.id, { level: 'vua' });
  if (m.act === 'play') act(c, { type: 'tk_play', uid: m.uid, color: m.color, targetId: m.target, gift: m.gift }); else act(c, { type: { draw: 'tk_draw', pay: 'tk_draw', pass: 'tk_pass', doubt: 'tk_doubt' }[m.act] });
  const mine = view(c).game; if (mine.phase === 'play' && mine.canCall) act(c, { type: 'tk_call' });
  assert.equal(view(c).game.hand.length, cur.hand.length, 'máy người chơi thấy đúng tay bài');
}
assert.equal(room.engine.phase, 'finished');
const last = db.matches.at(-1);
assert.deepEqual([last.gameId, last.ranked, last.players.filter((p) => p.won).length, last.extra.options.set, last.mvp], ['tac_ke', true, 1, 'bao', null]);
const shift = last.players.filter((p) => p.userId).sort((x, y) => x.place - y.place).map((p) => p.reward.elo); // về trước không bao giờ kém về sau
assert.ok(shift.every((s, i) => !i || shift[i - 1] >= s) && Math.abs(shift.reduce((a, b) => a + b, 0)) <= 2 && shift[0] > 0, `điểm hạng ${shift}`);
assert.equal(rankOf(db.users.find((u) => u.id === last.players.find((p) => p.place && p.userId).userId), 'tac_ke').gamesPlayed, 1);
assert.ok(last.players.every((p) => !p.userId || p.reward.coins > 0));
/* Về phòng, đánh ván nữa; một người bỏ bàn thì máy đánh thay tới hết */
rooms.rematch(A); assert.equal(room.engine, null); rooms.toggleReady(B); rooms.toggleReady(C); tick(1000); assert.ok(rooms.startGame(A).ok); rooms.removeClient(B, true);
{ const e = room.engine; for (let i = 0; i < 900 && e.phase === 'play'; i += 1) tick(30000); assert.ok(e.phase === 'finished' || e.turnSeq > 200, `ván không đứng (${e.turnSeq})`); }
/* Cất phòng rồi mở lại giữa ván */
{ const back = game.restore({ data: JSON.parse(JSON.stringify(room.engine?.snapshot() || new TacKeEngine([{ id: 'a' }, { id: 'b' }]).snapshot())) }); assert.ok(back.players.length); }
console.log('✓ Bàn ba người một máy, hết giờ, điểm hạng, đánh lại, người bỏ bàn');
process.exit(0);
