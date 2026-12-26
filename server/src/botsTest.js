/**
 * Bài kiểm chung cho máy chơi của MỌI trò trong games/index.js. Trò mới thêm vào là tự được kiểm, chỉ cần khai cỡ bàn ở TABLES.
 *   1. Đủ ba mức, cùng một cách khai
 *   2. Máy đấu máy ở mọi cỡ bàn, mọi mức: ván nào cũng xong, không đứng, không ném lỗi, không nghĩ quá lâu
 *   3. Máy không nhìn trộm: đổi thứ người khác đang giấu thì máy vẫn đi y như cũ
 *   4. Mức cao hơn thì thắng nhiều hơn
 *   5. Máy hỏng thì bàn vẫn chạy (bots/kit.js)
 */
import assert from 'node:assert/strict';
import { loadCardContent, loadCatalog } from './dataLoader.js';
import { DEFAULT_LEVEL, LEVELS, levelOption, stepBot } from './bots/kit.js';
import { HOSTED, RAW, gameOf } from './games/index.js';

const catalog = loadCatalog(); loadCardContent(catalog);
const TABLES = { // cỡ bàn, và các cách chơi phải thử
  loan_bien: { sizes: [4, 5, 7, 8], sets: [['base'], ['base', 'dodge_city']], loops: 3 },
  co_caro: { sizes: [2], games: [{ rule: 'chan' }, { rule: 'tu_do' }], loops: 2 },
  tac_ke: { sizes: [2, 4, 8], games: [{}, { set: 'bao', don: 'bat', doi: 'bat', chen: 'bat', rut: 'den', dich: '200' }], loops: 4 },
  ban_tau: { sizes: [2], games: [{ mode: 'thuyen_truong' }, { mode: 'co_dien' }], loops: 3 },
};
const seats = (n) => Array.from({ length: n }, (_, i) => ({ id: `bot_${i}`, name: `Máy ${i}`, isBot: true }));
const open = (id, n, level, game = {}, exp = ['base']) => gameOf({ gameId: id }).create({ catalog, seats: seats(n), room: { gameId: id, enabledExpansions: exp, settings: { game: { ...game, level } } } });
/** Để từng ghế một mức khác nhau: mỗi trò cất mức ở một chỗ. */
const setLevel = (e, v) => { if (e.opt) e.opt.level = v; else e.level = v; };
const needs = (e) => (e.phase === 'awaiting_response' ? e.players.find((p) => p.id === e.pending.targetId) : e.currentPlayer);

function play(id, e, { levels = null, max = 6000 } = {}) {
  const game = RAW[id]; const errors = []; const watch = {}; let slow = 0; let n = 0;
  for (; e.phase !== 'finished' && n < max; n += 1) {
    if (levels) setLevel(e, levels[needs(e).id]);
    const t = performance.now(); stepBot(game, e, watch, (why) => errors.push(String(why?.stack || why))); slow = Math.max(slow, performance.now() - t);
  }
  assert.deepEqual(errors, [], `${id}: máy lỗi`);
  assert.equal(e.phase, 'finished', `${id}: ván không xong sau ${n} bước`);
  return slow;
}

/* 1 */
for (const id of HOSTED) {
  const o = gameOf({ gameId: id }).options.find((x) => x.id === 'level');
  assert.ok(o, `${id} chưa có mục Sức của máy`);
  assert.deepEqual([o.items, o.def, o.bot], [levelOption().items, DEFAULT_LEVEL, true], `${id} khai mức khác với các trò còn lại`);
  assert.ok(TABLES[id], `${id} chưa khai cỡ bàn trong botsTest.js`);
}

/* 2 */
for (const id of HOSTED) {
  const t = TABLES[id]; let games = 0; let slow = 0;
  for (const level of LEVELS) for (const n of t.sizes) for (const game of t.games || [{}]) for (const exp of t.sets || [['base']]) for (let i = 0; i < t.loops; i += 1) {
    if (n === 8 && id === 'loan_bien' && !exp.includes('dodge_city')) continue;
    slow = Math.max(slow, play(id, open(id, n, level, game, exp))); games += 1;
  }
  assert.ok(slow < 400, `${id}: một nước nghĩ ${slow.toFixed(0)}ms, cả máy chủ phải chờ`);
  console.log(`  ${id}: ${games} ván máy đấu máy đều xong, nước lâu nhất ${slow.toFixed(0)}ms`);
}

/* 3. Cùng một ván, cùng một dãy ngẫu nhiên, chỉ khác thứ đang giấu: nước đi phải giống hệt */
function seeded(run) {
  const real = Math.random; let a = 12345;
  Math.random = () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  try { return run(); } finally { Math.random = real; }
}
const { chooseTarget } = await import('./botAI.js');
for (const level of LEVELS) {
  for (let i = 0; i < 60; i += 1) { // Loạn Biển: đổi vai kín và bài trên tay của người khác
    const e = open('loan_bien', 6, level); const me = e.players.find((p) => p.role !== 'marshal'); const others = e.players.filter((p) => p !== me && p.role !== 'marshal');
    e.hostilityToMarshal = { [others[0].id]: 3, [others[1].id]: -2 }; const targets = e.players.filter((p) => p !== me);
    const first = chooseTarget(e, me, targets)?.id;
    const roles = others.map((p) => p.role); others.forEach((p, k) => { p.role = roles[(k + 1 + (i % 3)) % roles.length]; p.hand = p.hand.map((c, h) => ({ ...e.deck[h] })); });
    assert.equal(chooseTarget(e, me, targets)?.id, first, `Loạn Biển mức ${level}: máy nhìn vai kín hoặc bài của người khác`);
  }
  for (let i = 0; i < 25; i += 1) { // Bắn Tàu: dời đội tàu của đối thủ, chưa bắn phát nào trúng
    const game = gameOf({ gameId: 'ban_tau' }); const e = open('ban_tau', 2, level, { mode: 'co_dien' }); while (e.stage === 'setup') game.bot(e);
    const { randomFleet } = await import('./games/ban-tau/rules.js'); const snap = e.snapshot(); const foe = e.other(e.currentPlayer.id).id; const me = e.currentPlayer.id;
    const shotOf = (fleet) => { const g = game.restore({ data: structuredClone(snap) }); if (fleet) g.players.find((p) => p.id === foe).ships = fleet; seeded(() => game.bot(g)); return Object.keys(g.players.find((p) => p.id === me).shots)[0]; };
    assert.equal(shotOf(randomFleet(e.mode)), shotOf(null), `Bắn Tàu mức ${level}: máy biết tàu ở đâu`);
  }
}
{ // Tắc Kè: máy chỉ được nhận đúng bản mà máy chủ gửi cho người ngồi ghế đó
  const e = open('tac_ke', 4, 'kho'); const v = e.getPublicState(e.currentPlayer.id);
  const text = JSON.stringify(v); for (const p of e.players) if (p.id !== e.currentPlayer.id) for (const c of p.hand) assert.ok(!text.includes(`"${c.uid}"`), 'Tắc Kè: bài người khác lọt vào chỗ máy nhìn');
}

/* 4. Một ghế mức cao giữa bàn mức thấp hơn, đổi ghế đều. Ngưỡng để rộng hơn mức đo được, tránh trượt vì may rủi. */
function duel(id, n, strong, weak, games, game = {}) {
  let won = 0; let done = 0;
  for (let i = 0; i < games; i += 1) {
    const e = open(id, n, weak, game); const me = e.players[i % n].id;
    play(id, e, { levels: Object.fromEntries(e.players.map((p) => [p.id, p.id === me ? strong : weak])) });
    if (e.winner.playerId) { done += 1; if (e.winner.playerId === me) won += 1; }
  }
  return won / Math.max(1, done);
}
for (const [id, n, strong, weak, games, least, game] of [
  ['co_caro', 2, 'vua', 'de', 30, 0.65], ['co_caro', 2, 'kho', 'vua', 30, 0.55],
  ['tac_ke', 4, 'vua', 'de', 1500, 0.25], ['tac_ke', 4, 'kho', 'vua', 1500, 0.27],
  ['ban_tau', 2, 'vua', 'de', 80, 0.6, { mode: 'co_dien' }], ['ban_tau', 2, 'kho', 'vua', 80, 0.6, { mode: 'co_dien' }],
]) {
  const rate = duel(id, n, strong, weak, games, game);
  assert.ok(rate > least, `${id}: mức ${strong} chỉ thắng ${(rate * 100).toFixed(0)}% khi gặp mức ${weak}`);
  console.log(`  ${id}: ${strong} gặp ${weak} thắng ${(rate * 100).toFixed(0)}% (ngang sức là ${100 / n}%)`);
}
{ // Loạn Biển đánh theo phe: cho Đô Đốc mức này, cả bàn mức kia
  const game = gameOf({ gameId: 'loan_bien' });
  const rate = (mine, rest, games) => { let won = 0; for (let i = 0; i < games; i += 1) { const e = open('loan_bien', 5, rest); e.players.find((p) => p.role === 'marshal').botLevel = mine; for (let k = 0; e.phase !== 'finished' && k < 6000; k += 1) game.bot(e); if (e.winner?.team === 'law') won += 1; } return won / games; };
  const [de, vua, kho] = [rate('de', 'vua', 1200), rate('vua', 'vua', 1200), rate('kho', 'vua', 1200)];
  assert.ok(vua > de + 0.08 && kho > vua, `Loạn Biển: Đô Đốc Dễ ${de}, Vừa ${vua}, Khó ${kho}`);
  console.log(`  loan_bien: Đô Đốc mức Dễ thắng ${(de * 100).toFixed(0)}%, Vừa ${(vua * 100).toFixed(0)}%, Khó ${(kho * 100).toFixed(0)}%`);
}

/* 5 */
for (const id of HOSTED) for (const bot of [() => { throw new Error('hỏng'); }, () => false, () => true]) {
  const e = open(id, TABLES[id].sizes.at(-1), 'vua', {}, ['base', 'dodge_city']); const watch = {}; let told = 0; const before = JSON.stringify([e.turnSeq, e.phase, e.stage, e.players.map((p) => p.ready)]);
  for (let i = 0; i < 12; i += 1) stepBot({ bot }, e, watch, () => { told += 1; });
  assert.ok(told > 0, `${id}: máy hỏng mà không ai biết`);
  assert.notEqual(JSON.stringify([e.turnSeq, e.phase, e.stage, e.players.map((p) => p.ready)]), before, `${id}: máy hỏng thì bàn đứng luôn`);
}
console.log('✓ Máy chơi của mọi trò đạt');
