/**
 * Kiểm luật các bản mở rộng: node server/src/rulesTest.js
 * Phần 1 dựng từng tình huống nhỏ. Phần 2 cho "người thật" bấm ngẫu nhiên mọi nút hợp lệ để tìm chỗ kẹt.
 */
import assert from 'node:assert/strict';
import { loadCardContent, loadCatalog } from './dataLoader.js';
import { GameEngine } from './gameEngine.js';
import { chooseTarget } from './botAI.js';

const catalog = loadCatalog();
loadCardContent(catalog);
const READY = catalog.expansions.filter((e) => e.status === 'ready').map((e) => e.id);
let seq = 0;

function card(id, suit = 'clubs', rank = '10') {
  const def = catalog.cards.find((c) => c.id === id);
  assert.ok(def, `Không có lá ${id}`);
  seq += 1;
  return { uid: `t${seq}`, range: null, rangeMod: 0, defenseMod: 0, effect: null, onHit: null, ...def, instances: undefined, suit, rank };
}

/** Bàn 4 người: a (Đô Đốc) đang đi, b c d ngồi kế tiếp. Ai cũng 4 máu, không bài, kỹ năng trống trừ khi chỉ định. */
function table({ caps = {}, bots = false, top = [] } = {}) {
  const g = new GameEngine(catalog, ['a', 'b', 'c', 'd'].map((id) => ({ id, name: id.toUpperCase(), isBot: bots })), READY);
  g.players.forEach((p, i) => {
    p.role = ['marshal', 'bandit', 'bandit', 'drifter'][i];
    const cap = catalog.characters.find((c) => c.id === caps[p.id]);
    Object.assign(p, { character: cap || { id: 'none', name: p.name, abilityVi: '' }, trueCharacter: null, hp: 4, maxHp: 4, hand: [], inPlay: [], quickdrawUsed: 0, abilityUses: 0, noShot: false });
  });
  Object.assign(g, { phase: 'play', pending: null, turnIndex: 0, winner: null, activeEvent: null, activeMonster: null, eventDeck: [], monsterDeck: [], roundNumber: 1, turnDirection: 1 });
  g.deck.push(...top.slice().reverse());
  const [a, b, c, d] = g.players;
  return { g, a, b, c, d };
}
const give = (p, ...cards) => { p.hand.push(...cards); return cards[0]; };
const put = (p, ...cards) => { p.inPlay.push(...cards); return cards[0]; };
const ok = (r) => assert.equal(r.ok, true, r.error);
const no = (r) => assert.equal(r.ok, false);
const weather = (g, id) => { g.activeEvent = catalog.events.high_noon.find((e) => e.id === id); };
const monster = (g, id) => { g.activeMonster = catalog.events.sea_monsters.find((e) => e.id === id); };

const tests = {
  'Hết giờ thì đỡ hộ: Kraken bằng Khai Hỏa!, đại bác bằng Bẻ Lái!, không có lá thì mất máu'() {
    const { g, a, b, c, d } = table();
    const shot = give(b, card('quickdraw')); give(c, card('dodge'));
    ok(g.playCard('a', give(a, card('stampede')).uid));
    ok(g.forceResolvePendingTimeout()); // b có Khai Hỏa!
    assert.deepEqual([b.hp, b.hand.some((x) => x.uid === shot.uid), g.pending.targetId], [4, false, 'c']);
    ok(g.forceResolvePendingTimeout()); ok(g.forceResolvePendingTimeout()); // c chỉ có Bẻ Lái!, d tay trắng
    assert.deepEqual([c.hp, c.hand.length, d.hp], [3, 1, 3]);
    a.hand = []; ok(g.playCard('a', give(a, card('quickdraw')).uid, 'b')); ok(g.forceResolvePendingTimeout());
    assert.equal(b.hp, 3);
    b.hp = 4; give(b, card('dodge')); a.quickdrawUsed = 0; ok(g.playCard('a', give(a, card('quickdraw')).uid, 'b')); ok(g.forceResolvePendingTimeout());
    assert.deepEqual([b.hp, b.hand.length, g.phase], [4, 0, 'play']);
  },
  'Máy không nhìn vai: đổi vai kín của người khác thì vẫn chọn đúng mục tiêu cũ, và không cùng dí một người'() {
    const first = {};
    for (let k = 0; k < 400; k += 1) {
      const { g, b, c, d } = table();
      const pick = (roles) => { [c.role, d.role] = roles; return chooseTarget(g, b, [c, d]).id; };
      b.role = 'deputy';
      const seen = [['bandit', 'drifter'], ['drifter', 'bandit'], ['deputy', 'bandit'], ['bandit', 'deputy']].map(pick);
      assert.equal(new Set(seen).size, 1, 'vai kín làm máy đổi ý');
      first[seen[0]] = (first[seen[0]] || 0) + 1;
    }
    assert.ok(first.c > 130 && first.d > 130, `chưa biết ai là ai mà cứ nhắm một người: ${JSON.stringify(first)}`);
  },
  'Pedro thoát Hầm Giam thì nhặt được lá Hầm Giam, không phải lá kiểm tra'() {
    for (const fromDiscard of [true, false]) {
      const heart = card('whiskey', 'hearts', '6');
      const top = [heart, card('dodge'), card('quickdraw')];
      const { g, b } = table({ caps: { b: 'base_vulture_pedro' }, top });
      const jail = put(b, card('stockade'));
      g.askLuck = true;
      ok(g.endTurn('a')); ok(g.drawLuck('b'));
      assert.equal(g.pending.topDiscard.uid, jail.uid);
      ok(g.resolveDrawChoice('b', { fromDiscard }));
      assert.deepEqual(b.hand.map((x) => x.uid), (fromDiscard ? [jail, top[1]] : top.slice(1)).map((x) => x.uid));
      assert.equal(g.discardPile.at(-1).uid, (fromDiscard ? heart : jail).uid);
    }
  },
  'Rút lá cuối thì xáo ngay, Pedro không nhặt được lá đã vào chồng rút'() {
    const { g, c } = table({ caps: { c: 'base_vulture_pedro' } });
    g.deck = [card('dodge'), card('quickdraw')];
    const old = [card('duel'), card('whiskey')];
    old.forEach((x) => g._recordDiscard(x));
    ok(g.endTurn('a'));
    assert.deepEqual([g.deck.length, g.discardPile.length, g.lastDiscard.length], [2, 0, 0]);
    ok(g.endTurn('b'));
    assert.equal(g.phase, 'play');
    assert.deepEqual(new Set(c.hand.map((x) => x.uid)), new Set(old.map((x) => x.uid)));
  },
  'Đang tự cứu: chỉ người đó biết mình có Rum hay không'() {
    const { g, a, b } = table();
    b.hp = 1; give(b, card('whiskey'));
    ok(g.playCard('a', give(a, card('quickdraw')).uid, 'b')); ok(g.respondAttack('b', null, true));
    assert.equal(g.pending.type, 'save_death');
    assert.equal(g.getPublicState('b').pending.canRum, true);
    for (const viewer of ['a', 'c', null]) assert.deepEqual(['canRum', 'canSid'].filter((k) => k in g.getPublicState(viewer).pending), []);
    assert.equal(g.getPublicState('c').pending.targetId, 'b');
  },
  'Phát Bắn Xuyên Sương: bỏ kèm 1 lá, bắn mọi tầm'() {
    const { g, a, c } = table();
    const x = give(a, card('dc_springfield'), card('dodge'));
    no(g.playCard('a', x.uid, 'c'));
    ok(g.playCard('a', x.uid, 'c', { costUids: [a.hand[1].uid] }));
    assert.equal(a.hand.length, 0);
    ok(g.respondAttack('c', null, true));
    assert.equal(c.hp, 3);
  },
  'Hạ Hải Tặc: 3 lá thưởng tự vào tay, không phải bấm'() {
    const t = table(); t.g.askLuck = true; t.b.role = 'bandit'; t.b.hp = 1; t.b.hand = [];
    const x = give(t.a, card('quickdraw')); const had = t.a.hand.length - 1; const deck = t.g.deck.length + t.g.discardPile.length;
    ok(t.g.playCard('a', x.uid, 'b')); ok(t.g.respondAttack('b', null, true)); t.g.offerClaims();
    if (t.g.pending?.type === 'save_death') { ok(t.g.respondAttack('b', null, true)); t.g.offerClaims(); }
    assert.deepEqual([t.b.alive, t.a.hand.length - had, t.g.pending?.type === 'claim'], [false, 3, false]);
    assert.equal(t.g.deck.length + t.g.discardPile.length, deck - 3 + 1); // 3 lá rời chồng bài, lá vừa bắn về chồng bỏ
    assert.equal(t.g.lastSkillTrigger.detailVi, 'Thưởng 3 lá vào tay');
  },
  'Bài được hưởng thì tự tay bấm lấy, việc đang chờ chạy tiếp đúng chỗ'() {
    // Trúng đòn: máu mất ngay, bài chỉ lên tay khi bấm; bấm xong trả lại lượt cho người bắn
    let t = table({ caps: { b: 'base_iron_bart' } }); t.g.askLuck = true;
    let x = give(t.a, card('quickdraw'));
    ok(t.g.playCard('a', x.uid, 'b')); ok(t.g.respondAttack('b', null, true)); t.g.offerClaims();
    assert.deepEqual([t.b.hp, t.b.hand.length, t.g.pending.type, t.g.pending.targetId], [3, 0, 'claim', 'b']);
    assert.deepEqual([t.g.getPublicState('b').pending.n, t.g.getPublicState('b').pending.skill, t.g.getPublicState('b').pending.resume], [1, 'base_iron_bart', undefined]);
    no(t.g.resolveDrawChoice('a')); no(t.g.endTurn('a'));
    ok(t.g.resolveDrawChoice('b')); t.g.offerClaims();
    assert.deepEqual([t.b.hand.length, t.g.phase, t.g.pending, t.g.currentPlayer.id], [1, 'play', null, 'a']);
    // Hết bài: rút xong thì người bị bắn mới phải đỡ
    t = table({ caps: { a: 'base_empty_suzy' } }); t.g.askLuck = true; x = give(t.a, card('quickdraw'));
    ok(t.g.playCard('a', x.uid, 'b')); t.g.offerClaims();
    assert.deepEqual([t.g.pending.type, t.g.pending.targetId], ['claim', 'a']);
    ok(t.g.resolveDrawChoice('a')); t.g.offerClaims();
    assert.deepEqual([t.a.hand.length, t.g.pending.type, t.g.pending.targetId], [1, 'attack', 'b']);
    // Quên bấm thì hết giờ cũng nhận đủ
    t = table({ caps: { b: 'base_dust_stranger' } }); t.g.askLuck = true; x = give(t.a, card('quickdraw'), card('dodge'), card('whiskey'));
    ok(t.g.playCard('a', x.uid, 'b')); ok(t.g.respondAttack('b', null, true)); t.g.offerClaims();
    assert.ok(!JSON.stringify(t.g.getPublicState('b')).includes(t.a.hand[0].uid)); // không lộ bài trên tay người kia
    t.g.forceResolvePendingTimeout(); assert.deepEqual([t.a.hand.length, t.b.hand.length], [1, 1]);
    // Chọn đúng lá trước mặt
    t = table({ caps: { b: 'hc_stella_widow' } }); t.g.askLuck = true; x = give(t.a, card('quickdraw')); put(t.a, card('iron_plate')); const want = put(t.a, card('brass_spyglass'));
    ok(t.g.playCard('a', x.uid, 'b')); ok(t.g.respondAttack('b', null, true)); t.g.offerClaims();
    assert.equal(t.g.getPublicState('b').pending.cards.length, 2);
    ok(t.g.resolveDrawChoice('b', { cardUid: want.uid })); assert.deepEqual([t.b.hand[0].id, t.a.inPlay.length], ['brass_spyglass', 1]);
  },
  'Pha rút có kỹ năng: tự bấm rút; lật hai lá thì tự chọn'() {
    let t = table({ caps: { b: 'dc_nimble_pete' } }); t.g.askLuck = true;
    ok(t.g.endTurn('a')); t.g.offerClaims(); assert.deepEqual([t.g.pending.type, t.g.pending.n, t.b.hand.length], ['draw_start', 3, 0]);
    ok(t.g.resolveDrawChoice('b')); assert.deepEqual([t.b.hand.length, t.g.phase], [3, 'play']);
    // Lá thứ hai đỏ: lộ lá đó cho cả bàn rồi mời rút thêm
    t = table({ caps: { b: 'base_ace_jack' }, top: [card('dodge'), card('dodge', 'hearts'), card('whiskey')] }); t.g.askLuck = true;
    ok(t.g.endTurn('a')); ok(t.g.resolveDrawChoice('b')); t.g.offerClaims();
    assert.deepEqual([t.b.hand.length, t.g.pending.type, t.g.fx.at(-1).k, t.g.fx.at(-1).ok], [2, 'claim', 'show', true]);
    ok(t.g.resolveDrawChoice('b')); t.g.offerClaims(); assert.deepEqual([t.b.hand.length, t.g.phase], [3, 'play']);
    // Lật hai lá: cả hai hiện ra, chọn lá xấu thì chịu lá xấu
    for (const [pick, hp] of [[0, 1], [1, 4], [undefined, 4]]) {
      t = table({ caps: { b: 'base_lucky_earl' }, top: [card('dodge', 'spades', '5'), card('dodge', 'hearts', '5')] }); t.g.askLuck = true; put(t.b, card('powder_keg'));
      ok(t.g.endTurn('a')); ok(t.g.drawLuck('b')); assert.equal(t.g.pending.pair.length, 2);
      t.g = GameEngine.restore(catalog, t.g.snapshot()); ok(t.g.drawLuck('b', { pick })); assert.equal(t.g.players[1].hp, hp);
    }
    // Đỡ đòn bằng vỏ thép cũng vậy, chưa chọn xong thì chưa được đánh lá khác
    t = table({ caps: { b: 'base_lucky_earl' }, top: [card('dodge', 'clubs'), card('dodge', 'hearts')] }); t.g.askLuck = true; put(t.b, card('iron_plate')); const shot = give(t.a, card('quickdraw')); const dodge = give(t.b, card('dodge'));
    ok(t.g.playCard('a', shot.uid, 'b')); ok(t.g.useBarrelCheck('b')); no(t.g.respondAttack('b', dodge.uid)); ok(t.g.useBarrelCheck('b', { pick: 1 })); assert.deepEqual([t.b.hp, t.g.phase], [4, 'play']);
  },
  'Diễn biến gửi cho người chơi: đánh, trúng, chìm và số liệu tổng kết'() {
    const { g, a, b } = table();
    b.hp = 1;
    const x = give(a, card('quickdraw'));
    ok(g.playCard('a', x.uid, 'b'));
    ok(g.respondAttack('b', null, true));
    assert.deepEqual(g.fx.map((e) => e.k), ['play', 'hit', 'sink']);
    assert.deepEqual([g.fx[1].from, g.fx[1].to, g.fx[1].card, g.fx[1].amount], ['a', 'b', 'quickdraw', 1]);
    assert.ok(g.fx.every((e, i) => !i || e.n > g.fx[i - 1].n));
    assert.deepEqual([g.tally.a.dealt, g.tally.a.sunk, g.tally.b.taken], [1, 1, 1]);
    assert.ok(!JSON.stringify(g.getPublicState('c').fx).includes(x.uid)); // không lộ mã lá
  },
  'Lá viền xanh lá chỉ dùng được từ lượt sau'() {
    const { g, a, b } = table();
    const x = give(a, card('dc_knife'));
    ok(g.playCard('a', x.uid));
    no(g.useInPlay('a', x.uid, 'b'));
    g.turnSeq += 1;
    ok(g.useInPlay('a', x.uid, 'b'));
    ok(g.respondAttack('b', null, true));
    assert.equal(b.hp, 3);
    assert.equal(a.inPlay.length, 0);
  },
  'Nhật Ký Hải Trình đỡ đòn từ trước mặt và rút 1 lá'() {
    const { g, a, b } = table();
    const shot = give(a, card('quickdraw'));
    const log = put(b, card('dc_bible'));
    ok(g.playCard('a', shot.uid, 'b'));
    ok(g.respondAttack('b', log.uid));
    assert.deepEqual([b.hp, b.hand.length, b.inPlay.length, g.phase], [4, 1, 0, 'play']);
  },
  'Rượu Nóng hồi máu cho tàu khác'() {
    const { g, a, b } = table();
    b.hp = 2;
    const x = give(a, card('dc_tequila'), card('dodge'));
    ok(g.playCard('a', x.uid, 'b', { costUids: [a.hand[1].uid] }));
    assert.equal(b.hp, 3);
  },
  'Thiếu Niên San Hô miễn nhiễm lá Rô'() {
    const { g, a } = table({ caps: { b: 'dc_canyon_kid' } });
    const red = give(a, card('quickdraw', 'diamonds'), card('quickdraw', 'clubs'));
    no(g.playCard('a', red.uid, 'b'));
    ok(g.playCard('a', a.hand[1].uid, 'b'));
  },
  'Bella Hoàng Hôn làm giáp và ngựa của tàu khác vô hiệu'() {
    const { g, a, b } = table({ caps: { a: 'dc_bella_dusk' } });
    put(b, card('iron_plate'), card('saddle_horse'));
    assert.equal(g.getDistance('a', 'b'), 1);
    const x = give(a, card('quickdraw'));
    ok(g.playCard('a', x.uid, 'b'));
    assert.equal(g.pending.barrelsLeft, 0);
  },
  'Bác Sĩ Móc Sắt bỏ 2 lá để bắn, mỗi lượt 1 lần'() {
    const { g, a, b } = table({ caps: { a: 'dc_doc_holiday' } });
    give(a, card('dodge'), card('dodge'), card('dodge'), card('dodge'));
    ok(g.useAbility('a', { uids: a.hand.slice(0, 2).map((c) => c.uid), targetId: 'b' }));
    ok(g.respondAttack('b', null, true));
    assert.equal(b.hp, 3);
    no(g.useAbility('a', { uids: a.hand.map((c) => c.uid), targetId: 'b' }));
  },
  'Chuck, Jose, Greg và Herb'() {
    let t = table({ caps: { a: 'dc_gambler_chuck' } });
    ok(t.g.useAbility('a', {}));
    assert.deepEqual([t.a.hp, t.a.hand.length], [3, 2]);
    t = table({ caps: { a: 'dc_merchant_jose' } });
    give(t.a, card('iron_plate'), card('dodge'));
    no(t.g.useAbility('a', { uids: [t.a.hand[1].uid] }));
    ok(t.g.useAbility('a', { uids: [t.a.hand[0].uid] }));
    assert.equal(t.a.hand.length, 3);
    t = table({ caps: { a: 'dc_gravedigger_greg', d: 'dc_tracker_herb' } });
    t.a.hp = 1; t.b.hp = 1;
    ok(t.g.playCard('a', give(t.a, card('quickdraw')).uid, 'b'));
    ok(t.g.respondAttack('b', null, true));
    assert.deepEqual([t.b.alive, t.a.hp, t.d.hand.length], [false, 3, 2]);
  },
  'Bill Sẹo Biển rút theo máu đã mất'() {
    const { g, b } = table({ caps: { b: 'dc_blank_bill' } });
    b.hp = 1;
    ok(g.endTurn('a'));
    assert.equal(b.hand.length, 4);
  },
  'Vera sao chép rồi trở lại như cũ'() {
    const { g, b } = table({ caps: { b: 'dc_mirror_vera', c: 'dc_nimble_pete' } });
    ok(g.endTurn('a'));
    assert.equal(g.pending.type, 'copy_captain');
    ok(g.resolveDrawChoice('b', { targetId: 'c' }));
    assert.deepEqual([b.character.id, b.hand.length], ['dc_nimble_pete', 3]);
    ok(g.endTurn('b')); ok(g.endTurn('c')); ok(g.endTurn('d')); ok(g.endTurn('a'));
    assert.equal(g.pending.type, 'copy_captain');
    assert.equal(b.character.id, 'dc_mirror_vera');
  },
  'Pat lấy lá trước mặt thay vì rút'() {
    const { g, a, b } = table({ caps: { b: 'dc_scout_pat' } });
    const horse = put(a, card('saddle_horse'));
    ok(g.endTurn('a'));
    ok(g.resolveDrawChoice('b', { cardUid: horse.uid }));
    assert.deepEqual(b.hand.map((c) => c.id), ['saddle_horse']);
    assert.equal(g.phase, 'play');
  },
  'Molly rút bù khi dùng bài ngoài lượt'() {
    const { g, a, b } = table({ caps: { b: 'dc_steady_molly' } });
    const d1 = give(b, card('dodge'));
    ok(g.playCard('a', give(a, card('quickdraw')).uid, 'b'));
    ok(g.respondAttack('b', d1.uid));
    assert.equal(b.hand.length, 1);
  },
  'Thời tiết: đình chiến, bắn đôi, cạn rum, say sóng'() {
    const { g, a, b } = table({ caps: { a: 'base_wild_willy' } });
    give(a, card('quickdraw'), card('quickdraw'), card('whiskey'));
    a.hp = 2;
    weather(g, 'hn_sermon');
    no(g.playCard('a', a.hand[0].uid, 'b'));
    weather(g, 'hn_reverend');
    no(g.playCard('a', a.hand[2].uid));
    weather(g, 'hn_hangover');
    a.quickdrawUsed = 1;
    no(g.playCard('a', a.hand[0].uid, 'b'));
    weather(g, 'hn_shootout');
    a.character = { id: 'none' };
    ok(g.playCard('a', a.hand[0].uid, 'b'));
    assert.equal(b.alive, true);
  },
  'Dòng Chảy Ngược đổi chiều, vòng vẫn đếm đúng'() {
    const { g } = table();
    g.eventDeck = [catalog.events.high_noon.find((e) => e.id === 'hn_gold_rush_ev')];
    const pubBefore = g.getPublicState('a');
    assert.equal(pubBefore.activeEvent, null);
    assert.equal(pubBefore.nextEvent?.id, 'hn_gold_rush_ev');
    assert.equal(pubBefore.eventRemaining, 1);
    for (const id of ['a', 'b', 'c', 'd']) ok(g.endTurn(id));
    const pubAfter = g.getPublicState('a');
    assert.equal(g.roundNumber, 2);
    assert.equal(pubAfter.activeEvent?.id, 'hn_gold_rush_ev');
    assert.equal(pubAfter.nextEvent, null);
    assert.equal(pubAfter.eventRemaining, 0);
    ok(g.endTurn('a'));
    assert.equal(g.currentPlayer.id, 'd');
  },
  'Tâm Bão trừ máu đầu lượt, hết máu thì chìm và sang người kế'() {
    const { g, b, c } = table();
    weather(g, 'hn_high_noon_final');
    b.hp = 1;
    ok(g.endTurn('a'));
    assert.deepEqual([b.alive, g.currentPlayer.id, c.hp], [false, 'c', 3]);
  },
  'Tự cứu ở đầu lượt rồi đi tiếp bình thường'() {
    const { g, b } = table();
    weather(g, 'hn_high_noon_final');
    b.hp = 1;
    give(b, card('whiskey'));
    ok(g.endTurn('a'));
    assert.equal(g.pending.type, 'save_death');
    ok(g.respondSaveDeath('b', 'use_rum'));
    assert.deepEqual([b.hp, g.currentPlayer.id, g.phase, b.hand.length], [1, 'b', 'play', 2]);
  },
  'Hai Mảnh Hải Đồ đào được kho báu, Mai chỉ cần 1, Cook hưởng ké'() {
    const { g, b, c } = table({ caps: { c: 'hc_cook_shovel' } });
    b.hp = 2;
    put(b, card('hc_map_piece'), card('hc_map_piece'));
    ok(g.endTurn('a'));
    assert.deepEqual([b.hp, b.hand.length, b.inPlay.length, c.hand.length], [3, 5, 0, 1]);
    const t = table({ caps: { b: 'hc_mai_chart' } });
    put(t.b, card('hc_map_piece'));
    ok(t.g.endTurn('a'));
    assert.equal(t.b.hand.length, 5);
  },
  'Rương Châu Báu, La Bàn Vàng, Hải Đồ Giả, Tráo Hàng'() {
    let t = table();
    put(t.b, card('hc_map_piece'), card('hc_map_piece'));
    ok(t.g.playCard('a', give(t.a, card('hc_chest')).uid));
    assert.equal(t.a.hand.length, 3);
    t = table({ top: [card('dodge', 'hearts'), card('dodge'), card('dodge')] });
    put(t.b, card('hc_compass'));
    ok(t.g.endTurn('a'));
    assert.equal(t.b.hand.length, 3);
    t = table();
    const fake = give(t.b, card('hc_fake_chart'));
    const shot = give(t.a, card('quickdraw'), card('dodge'));
    ok(t.g.playCard('a', shot.uid, 'b'));
    ok(t.g.respondAttack('b', fake.uid));
    assert.deepEqual([t.b.hp, t.a.hand.length], [4, 0]);
    t = table();
    const swap = give(t.a, card('hc_swap'));
    give(t.c, card('dodge'), card('whiskey'));
    ok(t.g.playCard('a', swap.uid, 'c'));
    assert.deepEqual([t.a.hand.length, t.c.hand.length], [2, 0]);
  },
  'Súng Săn Kho bắn trúng rút 1, Stella đòi 1 lá'() {
    const { g, a, b } = table({ caps: { b: 'hc_stella_widow' } });
    put(a, card('hc_hunter_gun'));
    ok(g.playCard('a', give(a, card('quickdraw')).uid, 'b'));
    ok(g.respondAttack('b', null, true));
    assert.deepEqual([a.hand.length, a.inPlay.length, b.hand.length], [1, 0, 1]);
  },
  'Đột Kích Kho chỉ lấy lá trước mặt, Finn rút bù'() {
    const { g, a, c } = table({ caps: { c: 'hc_finn_hands' } });
    const raid = give(a, card('hc_vault_raid'));
    give(c, card('dodge'));
    no(g.playCard('a', raid.uid, 'c'));
    const gun = put(c, card('long_repeater'));
    ok(g.playCard('a', raid.uid, 'c', { zone: 'inPlay', cardUid: gun.uid }));
    assert.deepEqual([a.hand[0].id, c.hand.length], ['long_repeater', 2]);
  },
  'Lao Móc giật trang bị khi trúng'() {
    const { g, a, c } = table();
    put(c, card('iron_plate'));
    ok(g.playCard('a', give(a, card('sm_harpoon')).uid, 'c'));
    ok(g.respondAttack('c', null, true));
    assert.deepEqual([c.hp, c.inPlay.length, a.hand.length], [3, 0, 1]);
  },
  'Mực Đen cấm bắn tiếp trong lượt'() {
    const { g, a, b } = table({ caps: { a: 'base_wild_willy' } });
    const ink = give(b, card('sm_ink'));
    give(a, card('quickdraw'), card('quickdraw'));
    ok(g.playCard('a', a.hand[0].uid, 'b'));
    ok(g.respondAttack('b', ink.uid));
    no(g.playCard('a', a.hand[0].uid, 'b'));
  },
  'Mồi Nhử: không ra Cơ thì mất máu'() {
    const { g, a, b } = table({ top: [card('dodge', 'spades')] });
    ok(g.playCard('a', give(a, card('sm_bait')).uid, 'b'));
    ok(g.endTurn('a'));
    assert.deepEqual([b.hp, b.inPlay.length], [3, 0]);
  },
  'Ngọc Trai Đen và Jonah thoát chết'() {
    let t = table();
    t.b.hp = 1;
    put(t.b, card('sm_black_pearl'));
    ok(t.g.playCard('a', give(t.a, card('quickdraw')).uid, 'b'));
    ok(t.g.respondAttack('b', null, true));
    assert.deepEqual([t.b.alive, t.b.hp, t.b.inPlay.length], [true, 1, 0]);
    t = table({ caps: { b: 'sm_jonah' } });
    t.b.hp = 1;
    ok(t.g.playCard('a', give(t.a, card('quickdraw')).uid, 'b'));
    ok(t.g.respondAttack('b', null, true));
    assert.equal(t.b.hp, 2);
  },
  'Sóng Thần, Lưới Đánh Cá, Chuông Lặn'() {
    const { g, a, b, c, d } = table();
    put(b, card('iron_plate')); give(c, card('dodge'), card('dodge'));
    ok(g.playCard('a', give(a, card('sm_tidal_wave')).uid));
    assert.deepEqual([b.inPlay.length, c.hand.length, d.hand.length], [0, 1, 0]);
    ok(g.playCard('a', give(a, card('sm_net')).uid, 'c'));
    assert.deepEqual([a.hand.length, c.hand.length], [1, 0]);
    const bell = put(a, card('sm_diving_bell'));
    ok(g.useInPlay('a', bell.uid));
    assert.equal(a.hand.length, 3);
  },
  'Ahab, Otto, Nam, Lorelei, Bà Đồng'() {
    let t = table({ caps: { a: 'sm_ahab', b: 'sm_otto' } });
    t.a.hp = 3;
    ok(t.g.playCard('a', give(t.a, card('quickdraw')).uid, 'b'));
    assert.equal(t.g.pending.dodgesNeeded, 2);
    ok(t.g.respondAttack('b', null, true));
    put(t.b, card('iron_plate'), card('saddle_horse'));
    ok(t.g.endTurn('a'));
    assert.equal(t.b.hand.length, 3);
    t = table({ caps: { a: 'sm_nam_diver', b: 'sm_dong_tide' } });
    weather(t.g, 'hn_high_noon_final');
    ok(t.g.endTurn('a'));
    assert.deepEqual([t.a.hand.length, t.b.hp], [1, 4]);
    t = table({ caps: { b: 'sm_lorelei' } });
    const dodge = give(t.b, card('dodge'));
    give(t.a, card('quickdraw'), card('whiskey'));
    ok(t.g.playCard('a', t.a.hand[0].uid, 'b'));
    ok(t.g.respondAttack('b', dodge.uid));
    assert.equal(t.a.hand.length, 0);
  },
  'Chìm ngay trong lượt mình vì thua Đơn Đấu thì trận vẫn đi tiếp'() {
    const { g, b, c } = table();
    ok(g.endTurn('a'));
    b.hp = 1;
    c.hand = [card('quickdraw')];
    b.hand = [card('duel')];
    ok(g.playCard('b', b.hand[0].uid, 'c'));
    ok(g.respondAttack('c', c.hand[0].uid));
    ok(g.respondAttack('b', null, true));
    assert.deepEqual([b.alive, g.currentPlayer.id, g.phase], [false, 'c', 'play']);
  },
  'Thủy quái: cá voi, rắn biển, sứa, cua'() {
    const { g, a, b } = table({ top: [card('dodge', 'spades')] });
    monster(g, 'mo_whale');
    ok(g.endTurn('a'));
    assert.equal(b.hp, 3);
    monster(g, 'mo_serpent');
    assert.equal(g.getDistance('b', 'c'), 2);
    monster(g, 'mo_jelly');
    assert.equal(g.handLimit(a), 3);
    monster(g, 'mo_crab');
    assert.equal(g._barrelCount(a), 1);
  },
  'Phá Hoại, Móc Câu Cướp, Thuyền Tiếp Tế, Đoàn Thuyền, Cảng Nghỉ'() {
    const { g, a, b, c } = table();
    give(c, card('dodge')); give(b, card('dodge'));
    ok(g.playCard('a', give(a, card('rustle')).uid, 'c'));
    assert.equal(c.hand.length, 0);
    const hook = give(a, card('snatch'));
    give(c, card('dodge'));
    no(g.playCard('a', hook.uid, 'c')); // cách 2
    ok(g.playCard('a', hook.uid, 'b'));
    assert.deepEqual([a.hand.length, b.hand.length], [1, 0]);
    ok(g.playCard('a', give(a, card('mail_coach')).uid));
    assert.equal(a.hand.length, 3);
    ok(g.playCard('a', give(a, card('express_line')).uid));
    assert.equal(a.hand.length, 6);
    a.hp = 2; b.hp = 3; c.hp = 1;
    ok(g.playCard('a', give(a, card('watering_hole')).uid));
    assert.deepEqual(g.players.map((p) => p.hp), [3, 4, 2, 4]);
  },
  'Kraken: bỏ Khai Hỏa! thì thoát, Bẻ Lái! không đỡ được'() {
    const { g, a, b, c, d } = table();
    const q = give(b, card('quickdraw')); const x = give(c, card('dodge'));
    ok(g.playCard('a', give(a, card('stampede')).uid));
    ok(g.respondAttack('b', q.uid));
    no(g.respondAttack('c', x.uid));
    ok(g.respondAttack('c', null, true));
    ok(g.respondAttack('d', null, true));
    assert.deepEqual([a.hp, b.hp, c.hp, d.hp, g.phase], [4, 4, 3, 3, 'play']);
  },
  'Loạt Pháo Mạn: né bằng lá, đỡ bằng vỏ thép, hoặc mất máu'() {
    const { g, a, b, c, d } = table({ top: [card('dodge', 'hearts')] });
    const x = give(b, card('dc_dodge')); put(c, card('iron_plate'));
    ok(g.playCard('a', give(a, card('volley_fire')).uid));
    ok(g.respondAttack('b', x.uid));
    assert.equal(g.useBarrelCheck('c').blocked, true);
    ok(g.respondAttack('d', null, true));
    assert.deepEqual([b.hp, c.hp, d.hp, g.phase], [4, 4, 3, 'play']);
  },
  'Đơn Đấu Mạn Tàu: hai bên thay phiên, hết lá trước thì mất máu'() {
    const { g, a, b } = table();
    const duel = give(a, card('duel')); const q = give(b, card('quickdraw'));
    ok(g.playCard('a', duel.uid, 'b'));
    ok(g.respondAttack('b', q.uid));
    ok(g.respondAttack('a', null, true));
    assert.deepEqual([a.hp, b.hp, g.phase, g.currentPlayer.id], [3, 4, 'play', 'a']);
  },
  'Chợ Nổi: mỗi tàu chọn một lá'() {
    const { g, a, b, c, d } = table();
    ok(g.playCard('a', give(a, card('trading_post')).uid));
    const want = g.pending.pool[2].uid;
    ok(g.respondAttack('a', want));
    assert.equal(a.hand[0].uid, want);
    for (const id of ['b', 'c', 'd']) ok(g.respondAttack(id, g.pending.pool[0].uid));
    assert.deepEqual([b, c, d].map((p) => p.hand.length), [1, 1, 1]);
    assert.equal(g.phase, 'play');
  },
  'Hầm Giam: không nhốt Đô Đốc, ra Cơ thì thoát'() {
    let t = table({ top: [card('dodge', 'spades')] });
    ok(t.g.playCard('a', give(t.a, card('stockade')).uid, 'b'));
    ok(t.g.endTurn('a'));
    assert.deepEqual([t.g.currentPlayer.id, t.b.inPlay.length, t.b.hand.length], ['c', 0, 0]);
    no(t.g.playCard('c', give(t.c, card('stockade')).uid, 'a'));
    t = table({ top: [card('dodge', 'hearts')] });
    put(t.b, card('stockade'));
    ok(t.g.endTurn('a'));
    assert.deepEqual([t.g.currentPlayer.id, t.b.hand.length], ['b', 2]);
  },
  'Mìn Biển: nổ mất 3 máu, không nổ thì trôi sang tàu kế'() {
    let t = table({ top: [card('dodge', 'spades', '9')] });
    put(t.b, card('powder_keg'));
    ok(t.g.endTurn('a'));
    assert.deepEqual([t.b.hp, t.b.inPlay.length], [1, 0]);
    t = table({ top: [card('dodge', 'spades', '10')] });
    put(t.b, card('powder_keg'));
    ok(t.g.endTurn('a'));
    assert.deepEqual([t.b.hp, t.b.inPlay.length, t.c.inPlay.length], [4, 0, 1]);
  },
  'Súng: đúng tầm, thay súng cũ, Katana bắn không giới hạn'() {
    const { g, a, b } = table();
    for (const [id, range] of [['frontier_six', 2], ['long_repeater', 3], ['cavalry_carbine', 4], ['buffalo_rifle', 5], ['twin_iron', 1]]) {
      ok(g.playCard('a', give(a, card(id)).uid));
      assert.deepEqual([g.getAttackRange(a), a.inPlay.length], [range, 1]);
    }
    for (let i = 0; i < 2; i += 1) { ok(g.playCard('a', give(a, card('quickdraw')).uid, 'b')); ok(g.respondAttack('b', null, true)); }
    assert.equal(b.hp, 2);
  },
  'Kính, buồm, sương mù cộng trừ khoảng cách; Rose và Paul cũng vậy'() {
    let t = table();
    assert.equal(t.g.getDistance('a', 'c'), 2);
    put(t.a, card('brass_spyglass')); assert.equal(t.g.getDistance('a', 'c'), 1);
    t = table(); put(t.a, card('dc_silver_plate')); assert.equal(t.g.getDistance('a', 'c'), 1);
    t = table(); put(t.b, card('dc_hideout'), card('saddle_horse')); assert.equal(t.g.getDistance('a', 'b'), 3);
    t = table({ caps: { a: 'base_hawk_rose' } }); assert.equal(t.g.getDistance('a', 'c'), 1);
    t = table({ caps: { b: 'base_ghost_paul' } }); assert.equal(t.g.getDistance('a', 'b'), 2);
  },
  'Rượu Rum: đầy máu hoặc còn 2 tàu thì không uống được'() {
    const { g, a, c, d } = table();
    const rum = give(a, card('whiskey'));
    no(g.playCard('a', rum.uid));
    a.hp = 3; c.alive = false; d.alive = false;
    no(g.playCard('a', rum.uid));
    c.alive = true;
    ok(g.playCard('a', rum.uid));
    assert.equal(a.hp, 4);
  },
  'Bart, Kẻ Sương Mù, Suzy, Slab'() {
    let t = table({ caps: { b: 'base_iron_bart' } });
    ok(t.g.playCard('a', give(t.a, card('quickdraw')).uid, 'b')); ok(t.g.respondAttack('b', null, true));
    assert.equal(t.b.hand.length, 1);
    t = table({ caps: { b: 'base_dust_stranger' } });
    ok(t.g.playCard('a', give(t.a, card('quickdraw'), card('dodge')).uid, 'b')); ok(t.g.respondAttack('b', null, true));
    assert.deepEqual([t.a.hand.length, t.b.hand.length], [0, 1]);
    t = table({ caps: { a: 'base_empty_suzy' } });
    ok(t.g.playCard('a', give(t.a, card('iron_plate')).uid));
    assert.equal(t.a.hand.length, 1);
    t = table({ caps: { a: 'base_heavy_slab' } });
    const [d1, d2] = [card('dodge'), card('dodge')]; give(t.b, d1, d2);
    ok(t.g.playCard('a', give(t.a, card('quickdraw')).uid, 'b'));
    ok(t.g.respondAttack('b', d1.uid)); assert.equal(t.g.phase, 'awaiting_response');
    ok(t.g.respondAttack('b', d2.uid));
    assert.deepEqual([t.b.hp, t.g.phase], [4, 'play']);
  },
  'Jack, Carl, Pedro, Jesse, Sean, Barrow ở pha rút và cuối lượt'() {
    let t = table({ caps: { b: 'base_ace_jack' }, top: [card('dodge'), card('dodge', 'diamonds')] });
    ok(t.g.endTurn('a')); assert.equal(t.b.hand.length, 3);
    const top = [card('dodge'), card('whiskey'), card('duel')];
    t = table({ caps: { b: 'base_sharp_carl' }, top });
    ok(t.g.endTurn('a')); ok(t.g.resolveDrawChoice('b', { returnUid: top[1].uid }));
    assert.deepEqual([t.b.hand.map((c) => c.id).sort(), t.g.deck.at(-1).uid], [['dodge', 'duel'], top[1].uid]);
    t = table({ caps: { b: 'base_vulture_pedro' } });
    t.g._recordDiscard(card('duel'));
    ok(t.g.endTurn('a')); ok(t.g.resolveDrawChoice('b', { fromDiscard: true }));
    assert.deepEqual([t.b.hand[0].id, t.b.hand.length], ['duel', 2]);
    t = table({ caps: { b: 'base_pickpocket_jesse' } });
    give(t.a, card('duel')); give(t.c, card('whiskey'));
    ok(t.g.endTurn('a')); ok(t.g.resolveDrawChoice('b', { targetId: 'c' }));
    assert.deepEqual([t.b.hand[0].id, t.b.hand.length, t.c.hand.length], ['whiskey', 2, 0]);
    for (const [cap, keep] of [['dc_hoarder_sean', 10], ['hc_barrow_keeper', 6], [undefined, 4]]) {
      t = table({ caps: { a: cap } });
      give(t.a, ...Array.from({ length: 12 }, () => card('dodge')));
      ok(t.g.endTurn('a')); assert.equal(t.a.hand.length, keep);
    }
  },
  'Người chơi tự chọn lá bỏ cuối lượt; hết giờ thì máy bỏ hộ'() {
    let t = table();
    give(t.a, ...Array.from({ length: 6 }, () => card('dodge')));
    const drop = [t.a.hand[0].uid, t.a.hand[1].uid];
    ok(t.g.endTurn('a', drop));
    assert.ok(t.a.hand.length === 4 && !t.a.hand.some((c) => drop.includes(c.uid)));
    t = table();
    give(t.a, ...Array.from({ length: 7 }, () => card('dodge')));
    ok(t.g.forceEndTurnTimeout());
    assert.deepEqual([t.a.hand.length, t.g.currentPlayer.id], [4, 'b']);
  },
  'Hết giờ lúc đang chọn thì giữ đúng những lá đã bấm'() {
    const uids = (h) => h.map((c) => c.uid);
    for (let i = 0; i < 40; i += 1) { // bỏ ngẫu nhiên nên phải thử nhiều lần
      const t = table();
      give(t.a, ...Array.from({ length: 8 }, () => card('dodge')));
      const all = uids(t.a.hand);
      ok(t.g.markKeep('a', [all[1], all[6]])); // mới bấm 2 trong 4 lá
      ok(t.g.forceEndTurnTimeout());
      assert.equal(t.a.hand.length, 4);
      assert.ok([all[1], all[6]].every((u) => uids(t.a.hand).includes(u)));
    }
    let t = table();
    give(t.a, ...Array.from({ length: 7 }, () => card('dodge')));
    const all = uids(t.a.hand);
    ok(t.g.markKeep('a', all)); // gửi thừa thì chỉ nhận đủ số lá được giữ
    ok(t.g.forceEndTurnTimeout()); assert.deepEqual(uids(t.a.hand), all.slice(0, 4));
    assert.equal(t.g.markKeep('a', all).ok, false, 'không phải lượt mình');
    assert.ok(!JSON.stringify(t.g.getPublicState('b')).includes('keepUids'), 'không lộ cho người khác');
    t = table();
    give(t.a, ...Array.from({ length: 6 }, () => card('dodge')));
    ok(t.g.markKeep('a', uids(t.a.hand).slice(0, 4))); ok(t.g.endTurn('a', uids(t.a.hand).slice(0, 2)));
    assert.equal(t.a.hand.length, 4, 'tự bấm hết lượt thì theo danh sách gửi kèm');
  },
  'Xin quẻ đầu lượt: dừng chờ người chơi tự rút, mỗi lá một lần'() {
    let t = table({ top: [card('dodge', 'clubs'), card('dodge', 'hearts')] });
    t.g.askLuck = true;
    put(t.b, card('powder_keg'), card('stockade'));
    ok(t.g.endTurn('a'));
    assert.deepEqual([t.g.phase, t.g.pending.type, t.g.pending.luckCard, t.g.pending.targetId], ['awaiting_response', 'luck', 'powder_keg', 'b']);
    assert.ok(t.b.inPlay.length === 2 && !(t.g.fx || []).some((e) => e.k === 'check'), 'chưa bấm thì chưa rút, lá vẫn nằm trước tàu');
    no(t.g.drawLuck('c')); no(t.g.endTurn('b')); no(t.g.respondAttack('c', null, true));
    ok(t.g.drawLuck('b'));
    assert.deepEqual([t.g.pending?.luckCard, t.c.inPlay[0]?.id], ['stockade', 'powder_keg'], 'mìn trôi đi rồi mới tới hầm giam');
    t.g = GameEngine.restore(catalog, t.g.snapshot()); // máy chủ khởi động lại đúng lúc đang chờ
    ok(t.g.drawLuck('b')); no(t.g.drawLuck('b'));
    assert.deepEqual([t.g.phase, t.g.currentPlayer.id, t.g.players[1].inPlay.length, t.g.players[1].hand.length], ['play', 'b', 0, 2]);

    t = table({ top: [card('dodge', 'spades')] }); t.g.askLuck = true; put(t.b, card('stockade'));
    ok(t.g.endTurn('a')); ok(t.g.forceResolvePendingTimeout());
    assert.equal(t.g.currentPlayer.id, 'c', 'hết giờ thì rút hộ, không ra Cơ là mất lượt');

    t = table({ top: [card('dodge', 'spades', '5')] }); t.g.askLuck = true; put(t.b, card('powder_keg'));
    ok(t.g.endTurn('a')); ok(t.g.drawLuck('b')); assert.equal(t.b.hp, 1);

    t = table({ top: [card('dodge', 'hearts')] }); t.g.askLuck = true; put(t.b, card('stockade'));
    ok(t.g.endTurn('a')); ok(t.g.respondAttack('b', null, true)); assert.deepEqual([t.b.hp, t.g.phase], [4, 'play'], 'trang cũ bấm chịu đòn thì cũng chỉ là rút, không mất máu');

    t = table({ top: [card('dodge', 'spades')] }); t.g.askLuck = true; monster(t.g, 'mo_whale');
    ok(t.g.endTurn('a')); assert.equal(t.g.pending.luckCard, 'mo_whale'); assert.equal(t.b.hp, 4);
    ok(t.g.drawLuck('b')); assert.deepEqual([t.b.hp, t.g.phase], [3, 'play']);

    t = table({ top: [card('dodge', 'diamonds')] }); t.g.askLuck = true; put(t.b, card('hc_compass'));
    ok(t.g.endTurn('a')); assert.equal(t.b.hand.length, 0); ok(t.g.drawLuck('b')); assert.equal(t.b.hand.length, 3);

    t = table({ bots: true, top: [card('dodge', 'hearts')] }); t.g.askLuck = true; put(t.b, card('stockade'));
    ok(t.g.endTurn('a')); assert.notEqual(t.g.pending?.type, 'luck', 'máy đánh thì tự rút');
  },
  'Janet đổi hai chiều, Jules tự có vỏ thép, Earl lật 2 chọn 1'() {
    let t = table({ caps: { a: 'base_twin_janet', b: 'base_twin_janet' } });
    const q = give(t.b, card('quickdraw'));
    ok(t.g.playCard('a', give(t.a, card('dodge')).uid, 'b')); ok(t.g.respondAttack('b', q.uid));
    assert.equal(t.b.hp, 4);
    t = table({ caps: { b: 'base_ironclad_jules' }, top: [card('dodge', 'hearts')] });
    ok(t.g.playCard('a', give(t.a, card('quickdraw')).uid, 'b'));
    assert.equal(t.g.useBarrelCheck('b').blocked, true);
    t = table({ caps: { b: 'base_lucky_earl' }, top: [card('dodge', 'spades', '5'), card('dodge', 'clubs')] });
    put(t.b, card('powder_keg'));
    ok(t.g.endTurn('a')); assert.equal(t.b.hp, 4);
  },
  'Sid vá tàu ngoài lượt và tự cứu khi sắp chìm'() {
    const { g, a, b } = table({ caps: { b: 'base_doc_sid' } });
    give(b, card('dodge'), card('dodge'), card('duel'), card('duel'));
    no(g.useAbility('b', { uids: b.hand.slice(0, 2).map((c) => c.uid) })); // đầy máu
    b.hp = 1;
    ok(g.useAbility('b', { uids: b.hand.slice(0, 2).map((c) => c.uid) }));
    assert.equal(b.hp, 2);
    b.hp = 1;
    ok(g.playCard('a', give(a, card('quickdraw')).uid, 'b')); ok(g.respondAttack('b', null, true));
    assert.equal(g.pending.type, 'save_death');
    ok(g.respondSaveDeath('b', 'use_sid', { uid1: b.hand[0].uid, uid2: b.hand[1].uid }));
    assert.deepEqual([b.alive, b.hp, g.phase], [true, 1, 'play']);
  },
  'Sam Quạ Đen lấy hết bài của tàu chìm, Joe uống rum hồi 2'() {
    let t = table({ caps: { d: 'base_crow_sam' } });
    t.b.hp = 1; give(t.b, card('duel')); put(t.b, card('iron_plate'));
    ok(t.g.playCard('a', give(t.a, card('quickdraw')).uid, 'b')); ok(t.g.respondAttack('b', null, true));
    assert.deepEqual([t.b.alive, t.d.hand.length], [false, 2]);
    t = table({ caps: { a: 'dc_brawler_joe' } });
    t.a.hp = 1; ok(t.g.playCard('a', give(t.a, card('whiskey')).uid)); assert.equal(t.a.hp, 3);
  },
  'Thưởng phạt: chìm Hải Tặc rút 3, Đô Đốc bắn nhầm Sĩ Quan mất hết bài'() {
    let t = table(); t.b.hp = 1;
    ok(t.g.playCard('a', give(t.a, card('quickdraw')).uid, 'b')); ok(t.g.respondAttack('b', null, true));
    assert.equal(t.a.hand.length, 3);
    t = table(); t.b.role = 'deputy'; t.b.hp = 1; put(t.a, card('iron_plate'));
    ok(t.g.playCard('a', give(t.a, card('quickdraw'), card('duel')).uid, 'b')); ok(t.g.respondAttack('b', null, true));
    assert.deepEqual([t.a.hand.length, t.a.inPlay.length], [0, 0]);
  },
  'Ba kiểu thắng'() {
    const sink = (t, from, to) => { t.g.turnIndex = t.g.players.indexOf(t[from]); t[to].hp = 1; put(t[from], card('buffalo_rifle')); ok(t.g.playCard(from, give(t[from], card('quickdraw')).uid, to)); ok(t.g.respondAttack(to, null, true)); };
    let t = table(); sink(t, 'b', 'a'); assert.equal(t.g.winner.team, 'bandit');
    t = table(); t.b.alive = false; t.c.alive = false; sink(t, 'd', 'a'); assert.equal(t.g.winner.team, 'drifter');
    t = table(); t.b.alive = false; t.d.alive = false; sink(t, 'a', 'c'); assert.equal(t.g.winner.team, 'law');
  },
  'Lá nâu của Cảng Bí Mật: Bẻ Lái Gắt, Húc Mũi Tàu, Hỗn Chiến, Đột Kích Đêm'() {
    const { g, a, b, c, d } = table();
    const x = give(b, card('dc_sidestep')); const ram = give(a, card('dc_punch'));
    no(g.playCard('a', ram.uid, 'c'));
    ok(g.playCard('a', ram.uid, 'b')); ok(g.respondAttack('b', x.uid));
    assert.deepEqual([b.hp, b.hand.length, a.quickdrawUsed], [4, 1, 0]);
    give(c, card('dodge')); put(d, card('iron_plate'));
    let [m, extra] = [card('dc_brawl'), card('dodge')]; give(a, m, extra);
    ok(g.playCard('a', m.uid, null, { costUids: [extra.uid] }));
    assert.deepEqual([b.hand.length, c.hand.length, d.inPlay.length], [0, 0, 0]);
    give(c, card('duel')); [m, extra] = [card('dc_rag_time'), card('dodge')]; give(a, m, extra);
    ok(g.playCard('a', m.uid, 'c', { costUids: [extra.uid] }));
    assert.deepEqual(a.hand.map((y) => y.id), ['duel']);
  },
  'Mọi lá viền xanh lá làm đúng việc từ lượt sau'() {
    const { g, a, b, c, d } = table();
    const fire = (id, to) => { const x = put(a, card(id)); ok(g.useInPlay('a', x.uid, to)); };
    a.hp = 2; fire('dc_canteen'); assert.equal(a.hp, 3);
    fire('dc_derringer', 'b'); ok(g.respondAttack('b', null, true)); assert.deepEqual([b.hp, a.hand.length], [3, 1]);
    fire('dc_howitzer'); for (const id of ['b', 'c', 'd']) ok(g.respondAttack(id, null, true)); assert.deepEqual([b.hp, c.hp, d.hp], [2, 3, 3]);
    fire('dc_pepperbox', 'b'); ok(g.respondAttack('b', null, true)); assert.deepEqual([b.hp, a.quickdrawUsed], [1, 0]);
    fire('dc_pony_express'); assert.equal(a.hand.length, 4);
    fire('dc_buffalo_bill', 'c'); ok(g.respondAttack('c', null, true)); assert.deepEqual([c.hp, a.hand.length], [2, 5]);
    give(c, card('dodge')); fire('dc_conestoga', 'c'); assert.deepEqual([c.hand.length, a.hand.length], [0, 6]);
    give(c, card('dodge')); fire('dc_can_can', 'c'); assert.equal(c.hand.length, 0);
    fire('hc_tomb_trap', 'c'); ok(g.respondAttack('c', null, true)); assert.deepEqual([c.hp, a.quickdrawUsed], [1, 0]);
    for (const id of ['dc_sombrero', 'dc_iron_shield', 'dc_ten_gallon']) {
      const x = put(d, card(id)); g.players[0].quickdrawUsed = 0; put(a, card('long_repeater'));
      ok(g.playCard('a', give(a, card('quickdraw')).uid, 'd')); ok(g.respondAttack('d', x.uid)); a.inPlay = [];
    }
    assert.equal(d.hp, 3);
  },
  'Lái Tránh Xoáy né và rút 1, Khai Hỏa! mở rộng bắn như thường'() {
    const { g, a, b } = table(); const x = give(b, card('sm_dodge'));
    ok(g.playCard('a', give(a, card('dc_quickdraw')).uid, 'b')); ok(g.respondAttack('b', x.uid));
    assert.deepEqual([b.hp, b.hand.length, a.quickdrawUsed], [4, 1, 1]);
  },
  'Elena né bằng lá bất kỳ, kể cả lá đỡ viền xanh lá'() {
    for (const id of ['duel', 'iron_plate', 'dc_bible']) {
      const { g, a, b } = table({ caps: { b: 'dc_mirage_elena' } }); const x = give(b, card(id));
      ok(g.playCard('a', give(a, card('quickdraw')).uid, 'b'));
      assert.equal(g.respondAttack('b', x.uid).ok, true, `không né được bằng ${id}`);
    }
  },
  'Dice gieo ra đỏ thì rút 2, mỗi lượt 1 lần'() {
    const { g, a } = table({ caps: { a: 'hc_dice_rolls' }, top: [card('dodge', 'hearts')] });
    give(a, card('dodge'));
    ok(g.useAbility('a', { uids: [a.hand[0].uid] })); assert.equal(a.hand.length, 2);
    no(g.useAbility('a', { uids: [a.hand[0].uid] }));
  },
  'Finn rút bù khi bị Jesse móc túi hoặc Kẻ Sương Mù lấy bài'() {
    let t = table({ caps: { b: 'base_pickpocket_jesse', c: 'hc_finn_hands' } });
    give(t.c, card('dodge'), card('dodge'));
    ok(t.g.endTurn('a')); ok(t.g.resolveDrawChoice('b', { targetId: 'c' }));
    assert.equal(t.c.hand.length, 2, 'Jesse móc túi');
    t = table({ caps: { a: 'hc_finn_hands', b: 'base_dust_stranger' } });
    ok(t.g.playCard('a', give(t.a, card('quickdraw'), card('dodge')).uid, 'b')); ok(t.g.respondAttack('b', null, true));
    assert.equal(t.a.hand.length, 1, 'Kẻ Sương Mù');
  },
  'Bị cấm bắn thì Bác Sĩ Móc Sắt cũng không bắn được bằng kỹ năng'() {
    const { g, a } = table({ caps: { a: 'dc_doc_holiday' } });
    give(a, card('dodge'), card('dodge')); a.noShot = true;
    no(g.useAbility('a', { uids: a.hand.map((c) => c.uid), targetId: 'b' }));
  },
  'Nam đã bắn bằng Húc Mũi Tàu thì không được rút thêm'() {
    const { g, a } = table({ caps: { a: 'sm_nam_diver' } });
    ok(g.playCard('a', give(a, card('dc_springfield'), card('dodge')).uid, 'b', { costUids: [a.hand[1].uid] })); ok(g.respondAttack('b', null, true));
    ok(g.endTurn('a')); assert.equal(a.hand.length, 0);
  },
  'Elena bỏ lá viền xanh lá từ tay thì chỉ né, không được thưởng thêm'() {
    const { g, a, b } = table({ caps: { b: 'dc_mirage_elena' } });
    ok(g.playCard('a', give(a, card('quickdraw')).uid, 'b')); ok(g.respondAttack('b', give(b, card('dc_bible')).uid));
    assert.deepEqual([b.hp, b.hand.length], [b.maxHp, 0]);
  },
  'Tàu khác vẫn không né được bằng lá viền xanh lá còn trên tay'() {
    const { g, a, b } = table();
    ok(g.playCard('a', give(a, card('quickdraw')).uid, 'b')); no(g.respondAttack('b', give(b, card('dc_bible')).uid));
  },
  'Nam không bắn phát nào thì vẫn rút 1, bắn Loạt Pháo thì không'() {
    let t = table({ caps: { a: 'sm_nam_diver' } });
    ok(t.g.endTurn('a')); assert.equal(t.a.hand.length, 1);
    t = table({ caps: { a: 'sm_nam_diver' } });
    ok(t.g.playCard('a', give(t.a, card('volley_fire')).uid));
    while (t.g.pending) ok(t.g.respondAttack(t.g.pending.targetId, null, true));
    ok(t.g.endTurn('a')); assert.equal(t.a.hand.length, 0);
  },
  'Ngoài lượt Bella, Ngọc Trai Đen vẫn cứu được'() {
    const { g, a, b } = table(); b.hp = 1; put(b, card('sm_black_pearl'));
    ok(g.playCard('a', give(a, card('quickdraw')).uid, 'b')); ok(g.respondAttack('b', null, true));
    assert.deepEqual([b.alive, b.hp, b.inPlay.length], [true, 1, 0]);
  },
  'Bella: Ngọc Trai Đen của tàu khác cũng mất tác dụng trong lượt Bella'() {
    const { g, a, b } = table({ caps: { a: 'dc_bella_dusk' } });
    b.hp = 1; put(b, card('sm_black_pearl'));
    ok(g.playCard('a', give(a, card('quickdraw')).uid, 'b')); ok(g.respondAttack('b', null, true));
    assert.equal(b.alive, false);
  },
  'Thời tiết còn lại: Phước, Thủy Triều Đen, Hạm Đội Ma, Đổ Bộ, Quân Y, Tiếp Tế'() {
    let t = table({ top: [card('dodge', 'spades')] }); weather(t.g, 'hn_blessings'); put(t.b, card('stockade'));
    ok(t.g.endTurn('a')); assert.equal(t.g.currentPlayer.id, 'b');
    t = table({ top: [card('dodge', 'hearts')] }); weather(t.g, 'hn_curse'); put(t.b, card('stockade'));
    ok(t.g.endTurn('a')); assert.equal(t.g.currentPlayer.id, 'c');
    t = table(); weather(t.g, 'hn_ghost_town'); t.d.alive = false; give(t.b, card('dodge'));
    ok(t.g.endTurn('a')); assert.equal(t.b.hand.length, 2);
    t = table(); weather(t.g, 'hn_train_arrival'); ok(t.g.endTurn('a')); assert.equal(t.b.hand.length, 3);
    const reveal = (id, prep) => { const x = table(); prep(x); x.g.eventDeck = [catalog.events.high_noon.find((e) => e.id === id)]; for (const p of ['a', 'b', 'c', 'd']) ok(x.g.endTurn(p)); return x; };
    t = reveal('hn_daltons', (x) => put(x.c, card('iron_plate'))); assert.equal(t.c.inPlay.length, 0);
    t = reveal('hn_doctor', (x) => { x.c.hp = 1; }); assert.equal(t.c.hp, 2);
  },
  'Thủy quái còn lại: bạch tuộc, tiên cá, cá mập, rồng, sứa rút thêm'() {
    const turn = (id, suit, prep = () => {}) => { const t = table({ top: [card('dodge', suit)] }); monster(t.g, id); prep(t); ok(t.g.endTurn('a')); return t; };
    assert.equal(turn('mo_kraken', 'spades', (t) => put(t.b, card('iron_plate'))).b.inPlay.length, 0);
    assert.equal(turn('mo_siren', 'hearts', (t) => { t.b.hp = 2; }).b.hp, 3);
    const s = turn('mo_siren', 'spades'); no(s.g.playCard('b', give(s.b, card('quickdraw')).uid, 'c'));
    assert.equal(turn('mo_dragon', 'clubs').b.hp, 3);
    assert.equal(turn('mo_jelly', 'clubs').b.hand.length, 3);
    const { g, a, b } = table(); monster(g, 'mo_sharks'); give(b, card('dodge'));
    ok(g.playCard('a', give(a, card('quickdraw')).uid, 'b')); ok(g.respondAttack('b', null, true)); assert.equal(b.hand.length, 0);
  },
  'Không lộ bài và vai của người khác'() {
    const { g, a, b } = table({ caps: { a: 'base_sharp_carl' } }); const x = give(b, card('duel'));
    for (const id of ['b', 'c', 'd']) ok(g.endTurn(id === 'b' ? 'a' : id === 'c' ? 'b' : 'c'));
    ok(g.endTurn('d')); assert.equal(g.pending.type, 'draw_carl');
    for (const id of ['c', null]) { const s = JSON.stringify(g.getPublicState(id)); const shows = (c) => s.includes(`"${c.uid}"`); assert.ok(!shows(x)); assert.ok(!g.pending.cards.some(shows)); assert.equal(g.getPublicState(id).players[1].role, 'hidden'); }
    assert.equal(a.hp, 4);
  },
};

let failed = 0;
for (const [name, fn] of Object.entries(tests)) {
  try {
    fn();
  } catch (err) {
    failed += 1;
    console.log(`✗ ${name}\n  ${err.message.split('\n').slice(0, 6).join('\n  ')}\n  ${err.stack.split('\n').find((l) => l.includes('rulesTest.js')) || ''}`);
  }
}
console.log(`Luật từng lá: ${Object.keys(tests).length - failed}/${Object.keys(tests).length} đạt`);

/* ---------- Phần 2 ---------- */
const any = (list) => list[Math.floor(Math.random() * list.length)];
const held = (p) => (p ? (p.pool?.length || 0) + (p.cards?.length || 0) + held(p.resume?.pending) : 0);
const total = (g) => g.deck.length + g.discardPile.length + held(g.pending)
  + (g._pairRaws?.length || 0) + (g.claims || []).reduce((n, c) => n + (c.cards?.length || 0), 0)
  + g.players.reduce((n, p) => n + p.hand.length + p.inPlay.length, 0);

function randomMove(g) {
  if (g.phase === 'awaiting_response') {
    const p = g.players.find((x) => x.id === g.pending.targetId);
    const { type } = g.pending;
    if (Math.random() < 0.1) { g.forceResolvePendingTimeout(); return { ok: true }; } // hết giờ
    if (type === 'luck') return g.drawLuck(p.id, { pick: any([0, 1, undefined]) });
    if (type === 'claim' || type === 'draw_start') return g.resolveDrawChoice(p.id, g.claims?.[0]?.kind === 'gear' ? { cardUid: any(g.players.find((x) => x.id === g.claims[0].from).inPlay).uid } : {});
    if (type === 'draw_carl') return g.resolveDrawChoice(p.id, { returnUid: any(g.pending.cards).uid });
    if (type === 'draw_pedro') return g.resolveDrawChoice(p.id, { fromDiscard: Math.random() < 0.5 });
    if (type === 'draw_jesse') return g.resolveDrawChoice(p.id, { targetId: any(g.pending.candidates).id });
    if (type === 'draw_pat') return g.resolveDrawChoice(p.id, Math.random() < 0.7 ? { cardUid: any(g.pending.candidates).cardUid } : {});
    if (type === 'copy_captain') return g.resolveDrawChoice(p.id, { targetId: any(g.pending.candidates).id });
    if (type === 'trading_post') return g.respondAttack(p.id, any(g.pending.pool).uid);
    if (type === 'save_death') return Math.random() < 0.8 ? g.forceResolvePendingTimeout() : g.respondSaveDeath(p.id, 'accept_death');
    if (g.pending.pair || (g.pending.barrelsLeft > 0 && Math.random() < 0.7)) return g.useBarrelCheck(p.id, { pick: any([0, 1]) });
    const opts = g.getOptions(p.id);
    const usable = [...Object.entries(opts.cards), ...Object.entries(opts.inPlay)].filter(([, o]) => o.ok);
    return g.respondAttack(p.id, usable.length && Math.random() < 0.8 ? any(usable)[0] : null, true);
  }
  const p = g.currentPlayer;
  const opts = g.getOptions(p.id);
  const moves = [];
  for (const [src, act] of [['cards', 'playCard'], ['inPlay', 'useInPlay']]) {
    for (const [uid, o] of Object.entries(opts[src])) if (o.ok) moves.push(() => {
      const target = o.targets && any(Object.keys(o.targets).filter((id) => !o.targets[id]));
      const others = p.hand.filter((c) => c.uid !== uid).slice(0, o.cost).map((c) => c.uid);
      return g[act](p.id, uid, target, { costUids: others });
    });
  }
  for (const ab of opts.abilities) if (ab.ok) moves.push(() => g.useAbility(p.id, {
    uids: p.hand.filter((c) => !ab.border || c.border === ab.border).slice(0, ab.cards).map((c) => c.uid),
    targetId: ab.targets && any(Object.keys(ab.targets).filter((id) => !ab.targets[id])),
  }));
  return moves.length && Math.random() < 0.85 ? any(moves)() : g.endTurn(p.id);
}

const seen = { cards: new Set(), captains: new Set(), pending: new Set() };
const rounds = Number(process.argv[2]) || 400;
let stuck = 0;
for (let m = 0; m < rounds && failed < 5; m += 1) {
  const n = 3 + (m % 6);
  let g = new GameEngine(catalog, Array.from({ length: n }, (_, i) => ({ id: `p${i}`, name: `P${i}`, isBot: false })), READY);
  g.askLuck = Math.random() < 0.7;
  const sum = total(g);
  let steps = 0;
  try {
    while (g.phase !== 'finished' && steps < 3000) {
      steps += 1;
      if (steps % 7 === 0) g = GameEngine.restore(catalog, g.snapshot()); // như khi máy chủ khởi động lại giữa trận
      if (g.pending) seen.pending.add(g.pending.type);
      g.players.forEach((p) => { p.inPlay.concat(g.lastDiscard).forEach((c) => seen.cards.add(c.id)); seen.captains.add(p.character.id); });
      const res = randomMove(g);
      g.offerClaims();
      assert.equal(res.ok, true, `Nước đi hợp lệ bị từ chối: ${res.error}`);
      assert.equal(total(g), sum, `Lệch số bài sau: ${g.log.at(-1).text}`);
      for (const p of g.players) assert.ok(!p.alive || p.hp > 0 || g.pending?.type === 'save_death' || g.phase === 'finished', `${p.name} sống với ${p.hp} máu`);
      for (const p of g.players) JSON.stringify(g.getPublicState(p.id));
    }
    if (g.phase !== 'finished') stuck += 1;
  } catch (err) {
    failed += 1;
    console.log(`✗ Trận ngẫu nhiên ${m}, bước ${steps}: ${err.message}\n  ${err.stack.split('\n').slice(1, 5).join('\n  ')}\n  ${g.log.slice(-3).map((l) => l.text).join(' | ')}`);
  }
}
const want = catalog.cards.filter((c) => READY.includes(c.expansion)).map((c) => c.id);
const wantCaps = catalog.characters.filter((c) => READY.includes(c.expansion)).map((c) => c.id);
console.log(`Trận ngẫu nhiên: ${rounds}, chưa xong ${stuck}. Lá đã gặp ${want.filter((id) => seen.cards.has(id)).length}/${want.length}, thuyền trưởng ${wantCaps.filter((id) => seen.captains.has(id)).length}/${wantCaps.length}`);
console.log('Lá chưa gặp:', want.filter((id) => !seen.cards.has(id)).join(', ') || 'không', '| Kiểu chờ:', [...seen.pending].join(', '));
// Chia bài: đủ lá, tay đầu không quá hai lá cùng tên, chồng rút hiếm khi có hai lá liền nhau giống hệt
{
  const { shuffleDeck, openingHand, seatOrder } = await import('./rules/deal.js');
  for (const n of [4, 5, 6, 7, 8]) { // đổi chỗ: đủ người, số cặp cũ còn lại không quá mức buộc phải có
    let last = Array.from({ length: n }, (_, i) => `p${i}`);
    for (let k = 0; k < 60; k += 1) {
      const next = seatOrder(last.map((id) => ({ id })), last).map((p) => p.id);
      const near = (list, a, b) => list.some((id, i) => (id === a && list[(i + 1) % n] === b) || (id === b && list[(i + 1) % n] === a));
      const kept = last.filter((id, i) => near(next, id, last[(i + 1) % n])).length;
      if (new Set(next).size !== n || kept > (n === 4 ? 2 : 1)) { failed += 1; console.log(`✗ Đổi chỗ bàn ${n} người còn ${kept} cặp cũ`); }
      last = next;
    }
  }
  const base = catalog.cards.filter((c) => c.expansion === 'base').flatMap((c) => c.instances.map((x, i) => ({ uid: `${c.id}${i}`, nameVi: c.nameVi })));
  let clump = 0;
  for (let k = 0; k < 400; k += 1) {
    const deck = shuffleDeck(base);
    const hands = Array.from({ length: 7 }, () => openingHand(deck, 4));
    const all = [...deck, ...hands.flat()];
    if (all.length !== base.length || new Set(all.map((c) => c.uid)).size !== base.length) { failed += 1; console.log('✗ Chia bài làm mất hoặc nhân đôi lá'); break; }
    if (hands.some((h) => h.length !== 4 || h.some((c) => h.filter((x) => x.nameVi === c.nameVi).length > 2))) { failed += 1; console.log('✗ Tay đầu có quá hai lá cùng tên'); break; }
    clump += deck.filter((c, i) => i && c.nameVi === deck[i - 1].nameVi).length;
  }
  console.log(`Chia bài: ${(clump / 400).toFixed(2)} cặp liền nhau giống nhau mỗi chồng (xáo thuần khoảng 7)`);
  if (clump / 400 > 1) { failed += 1; console.log('✗ Chồng rút còn nhiều lá liền nhau giống nhau'); }
}
process.exit(failed ? 1 : 0);
