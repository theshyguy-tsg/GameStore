/**
 * Một trận Tắc Kè, máy chủ giữ hết. Mỗi máy chỉ nhận bài của chính mình, bài người khác chỉ có số lá.
 *
 *  - Lượt: đánh một lá hợp, hoặc rút. Rút được lá đánh được thì được đánh ngay lá đó hay bỏ qua.
 *  - `debt`: đang có người phải rút phạt. Tới lượt họ thì họ chịu, đỡ (cộng dồn, Khiên Lá), hoặc nghi ngờ lá Cộng Bốn.
 *  - Còn một lá phải hô. Quên hô thì bị bắt cho tới khi người kế tiếp ra tay, bị bắt rút 2 lá.
 *  - Hết bài là thắng ván, được số điểm bằng tổng bài còn trên tay mọi người. Chơi tới điểm thì ván sau chia ngay, `fx` loại 'round' giữ nhịp cho cả bàn xem.
 */
import { COLORS, COLOR_NAME, KINDS, buildDeck, fits, nameOf, pointsOf, shuffle, twins } from './rules.js';

const HAND = 7;
const ROUND_MS = 7000;
export const DEFAULTS = { set: 'goc', don: 'tat', doi: 'tat', chen: 'tat', rut: 'mot', dich: 'van', level: 'vua' };

export class TacKeEngine {
  constructor(seats, options = {}, rnd = Math.random) {
    this.opt = { ...DEFAULTS, ...options };
    this.players = seats.map((p) => ({ id: p.id, name: p.name, isBot: Boolean(p.isBot), alive: true, role: 'solo', hand: [], score: 0, called: false, stats: { played: 0, drawn: 0, plus: 0, caught: 0, rounds: 0 } }));
    Object.assign(this, { phase: 'play', pending: null, winner: null, turnSeq: 0, roundNumber: 0, log: [], logN: 0, fx: [], fxN: 0, tally: {}, starter: -1, lack: {} });
    this._rnd = rnd;
    this._deal();
  }

  static restore(data) { return Object.assign(Object.create(TacKeEngine.prototype), { _rnd: Math.random, tally: {}, pending: null }, structuredClone(data)); }
  snapshot() { const { _rnd, tally, pending, ...keep } = this; return structuredClone(keep); }

  /* ---------- Phần máy chủ phòng cần ---------- */
  get currentPlayer() { return this.players[this.turnIndex]; }
  offerClaims() { /* không có việc chờ bấm nhận */ }
  forceResolvePendingTimeout() { /* mọi việc đều nằm trong lượt */ }
  /** Hết giờ: chịu phạt, bỏ qua lá vừa rút, hoặc rút một lá rồi thôi. */
  forceEndTurnTimeout() {
    if (this.phase !== 'play') return;
    const p = this.currentPlayer;
    if (this.drawn) return void this.pass(p.id);
    this.draw(p.id);
    if (this.phase === 'play' && this.drawn && this.currentPlayer === p) this.pass(p.id);
  }
  _log(text) { this.log.push({ n: this.logN += 1, text }); if (this.log.length > 80) this.log.shift(); }
  _fx(k, data = {}, ms = 0) { this.fx.push({ n: this.fxN += 1, k, ms, ...data }); if (this.fx.length > 40) this.fx.shift(); }

  /* ---------- Chia bài ---------- */
  _deal() {
    this.roundNumber += 1;
    this.deck = shuffle(buildDeck(this.opt.set === 'bao'), this._rnd);
    this.discard = [];
    Object.assign(this, { dir: 1, debt: null, drawn: null, uncalled: null, stuck: 0, lack: {} });
    for (const p of this.players) { p.hand = this.deck.splice(-HAND); p.called = false; }
    // Lá mở đầu không được là lá cộng bốn hay lá của bộ mở rộng: trả lại, xáo, lật lá khác
    while (['bon', 'khien', 'bao', 'mua', 'qua'].includes(this.deck.at(-1).k)) shuffle(this.deck, this._rnd);
    const first = this.deck.pop();
    this.discard.push(first);
    this.color = first.c; // lá Đổi Màu mở đầu: chưa có màu, người đi đầu đánh màu nào cũng được
    this.starter = this.roundNumber === 1 ? Math.floor(this._rnd() * this.players.length) : (this.starter + 1) % this.players.length;
    this.turnIndex = this.starter;
    this.turnSeq += 1;
    this._fx('deal', { top: first, first: this.currentPlayer.id }, 2200);
    this._log(`Ván ${this.roundNumber}: lật ${nameOf(first)}. ${this.currentPlayer.name} đi đầu.`);
    if (first.k === 'mat') { this._fx('skip', { to: this.currentPlayer.id }, 700); this._step(1); }
    else if (first.k === 'quay') { this.dir = -1; if (this.players.length === 2) this._step(1); }
    else if (first.k === 'hai') { const p = this.currentPlayer; this._give(p, 2); this._log(`${p.name} rút 2 lá vì lá mở đầu và mất lượt.`); this._step(1); }
  }

  /** Rút n lá, hết chồng thì xáo lại chồng đã đánh (chừa lá trên cùng). Trả về số lá rút được. */
  _give(p, n, why = 'draw') {
    const got = [];
    while (got.length < n) {
      if (!this.deck.length) {
        if (this.discard.length < 2) break;
        const top = this.discard.pop(); this.deck = shuffle(this.discard, this._rnd); this.discard = [top];
        this._fx('reshuffle', {}, 500);
      }
      got.push(this.deck.pop());
    }
    p.hand.push(...got);
    p.stats.drawn += got.length;
    this._more(p);
    if (got.length) this._fx('draw', { to: p.id, count: got.length, why }, 260 + got.length * 130);
    return got;
  }
  at(steps = 1, from = this.turnIndex) { const n = this.players.length; return this.players[(((from + this.dir * steps) % n) + n) % n]; }
  _step(steps, from = this.turnIndex) { this.turnIndex = this.players.indexOf(this.at(steps, from)); this.turnSeq += 1; this.drawn = null; }
  by(id) { return this.players.find((p) => p.id === id); }
  _table() { return { top: this.discard.at(-1), color: this.color, debt: this.debt, stack: this.opt.don === 'bat' }; }
  /** Có người khác ra tay thì hết cơ hội bắt lỗi quên hô. */
  _closeCall(id) { if (this.uncalled && this.uncalled !== id) { this.uncalled = null; } }

  /** Bài vừa nhiều lên: lời hô cũ hết hiệu lực, và cũng không còn gì để bắt lỗi. */
  _more(p) { if (p.hand.length < 2) return; p.called = false; if (this.uncalled === p.id) this.uncalled = null; }

  canPlay(p, card) {
    if (this.phase !== 'play' || this.currentPlayer !== p) return false;
    if (this.drawn && this.drawn !== card.uid) return false;
    return fits(card, this._table());
  }
  canJump(p, card) { return this.phase === 'play' && this.opt.chen === 'bat' && this.currentPlayer !== p && !this.debt && !this.drawn && twins(card, this.discard.at(-1), this.color); }

  /* ---------- Đánh một lá ---------- */
  play(id, uid, { color = null, target = null, gift = null } = {}) {
    const p = this.by(id);
    if (this.phase !== 'play' || !p) return { ok: false, error: 'Trận đã xong.' };
    const card = p.hand.find((x) => x.uid === uid);
    if (!card) return { ok: false, error: 'Lá này không có trên tay bạn.' };
    const jump = this.canJump(p, card);
    if (!jump && this.currentPlayer !== p) return { ok: false, error: 'Chưa tới lượt bạn.' };
    if (!jump && this.drawn && this.drawn !== uid) return { ok: false, error: 'Vừa rút xong thì chỉ đánh được lá vừa rút.' };
    if (!jump && !fits(card, this._table())) return { ok: false, error: this.debt ? 'Lá này không đỡ được, bạn phải rút phạt.' : 'Lá này khác màu và khác hình.' };
    const kind = KINDS[card.k]; const last = p.hand.length === 1;
    if (kind?.pick && !COLORS.includes(color)) return { ok: false, error: 'Chọn một màu đã.' };
    const swaps = this.opt.doi === 'bat' && card.k === '7' && !last;
    const other = this.players.find((x) => x.id === target && x !== p);
    if ((swaps || (card.k === 'qua' && !last)) && !other) return { ok: false, error: 'Chọn một người đã.' };
    const giftCard = card.k === 'qua' && !last ? p.hand.find((x) => x.uid === gift && x !== card) : null;
    if (card.k === 'qua' && !last && !giftCard) return { ok: false, error: 'Chọn lá để tặng đã.' };

    this._closeCall(id);
    if (jump) { this.turnIndex = this.players.indexOf(p); this.turnSeq += 1; this._log(`${p.name} chen ngang.`); }
    const before = this.color; const debt = this.debt;
    const bluff = card.k === 'bon' && before !== null && p.hand.some((x) => x !== card && x.c === before);
    p.hand.splice(p.hand.indexOf(card), 1);
    this.discard.push(card);
    this.color = card.c || color || before;
    this.drawn = null; this.stuck = 0; this.debt = null;
    p.stats.played += 1;
    this._fx('play', { from: p.id, card, color: this.color, jump }, 620);
    this._log(`${p.name} đánh ${nameOf(card)}${kind?.pick ? `, chọn ${COLOR_NAME[color]}` : ''}.`);

    let steps = 1; let from = this.turnIndex; // đi tiếp bao nhiêu ghế, tính từ ghế nào
    if (card.k === 'mat') { this._fx('skip', { to: this.at(1).id }, 600); steps = 2; }
    else if (card.k === 'quay') { this.dir *= -1; this._fx('reverse', { dir: this.dir }, 600); if (this.players.length === 2) steps = 2; }
    else if (card.k === 'mua') {
      const gone = p.hand.filter((x) => x.c === card.c);
      p.hand = p.hand.filter((x) => x.c !== card.c); this.discard.splice(-1, 0, ...gone); // lá phép vẫn nằm trên cùng
      if (gone.length) { this._fx('shed', { from: p.id, count: gone.length, color: card.c }, 700); this._log(`${p.name} trút thêm ${gone.length} lá ${COLOR_NAME[card.c]}.`); }
    } else if (giftCard) {
      p.hand.splice(p.hand.indexOf(giftCard), 1); other.hand.push(giftCard); this._more(other);
      this._fx('gift', { from: p.id, to: other.id }, 800); this._log(`${p.name} tặng ${other.name} một lá.`);
    } else if (card.k === 'bao') {
      this._log('Bão Lớn: cả bàn mỗi người rút 1 lá.');
      for (let i = 1; i < this.players.length; i += 1) this._give(this.at(i), 1, 'storm');
    } else if (swaps) {
      [p.hand, other.hand] = [other.hand, p.hand]; for (const x of [p, other]) x.called = x.hand.length === 1;
      this._fx('swap', { a: p.id, b: other.id }, 900); this._log(`${p.name} đổi bài với ${other.name}.`);
    } else if (this.opt.doi === 'bat' && card.k === '0' && p.hand.length) {
      const hands = this.players.map((x) => x.hand); const n = hands.length;
      this.players.forEach((x, i) => { x.hand = hands[(((i - this.dir) % n) + n) % n]; }); for (const x of this.players) x.called = x.hand.length === 1;
      this._fx('rotate', { dir: this.dir }, 1000); this._log('Cả bàn chuyền bài cho người bên cạnh.');
    } else if (card.k === 'hai' || card.k === 'bon') {
      const n = (debt?.n || 0) + (card.k === 'hai' ? 2 : 4);
      this.debt = { n, kind: card.k, by: p.id, bluff, once: !debt, was: before, to: null, resume: null };
      p.stats.plus += 1;
    } else if (card.k === 'khien' && debt) { // hắt cả phần phạt về người vừa đánh lá cộng, xong thì lượt đi tiếp từ sau người dùng khiên
      this.debt = { ...debt, by: p.id, to: debt.by, bluff: false, once: false, resume: p.id };
      this._fx('shield', { from: p.id, to: debt.by, count: debt.n }, 900); this._log(`${p.name} hắt ${debt.n} lá phạt về ${this.by(debt.by).name}.`);
    }

    if (!p.hand.length) return this._endRound(p);
    if (p.hand.length === 1 && !p.called) this.uncalled = p.id; else this._more(p);
    if (card.k === 'khien' && debt) { this.turnIndex = this.players.indexOf(this.by(debt.by)); this.turnSeq += 1; return { ok: true }; }
    this._step(steps, from);
    this._autoPay();
    return { ok: true };
  }
  /** Bản thường không có gì để đỡ lá Cộng Hai nên rút luôn. Còn cách đỡ hay nghi ngờ thì chờ người đó quyết, kể cả khi họ không có lá nào đỡ được, để cả bàn không đoán ra. */
  _autoPay() { if (this.debt?.kind === 'hai' && this.opt.don !== 'bat' && this.opt.set !== 'bao') this.pay(this.currentPlayer.id); }

  /* ---------- Rút, bỏ qua, chịu phạt ---------- */
  draw(id) {
    const p = this.by(id);
    if (this.phase !== 'play' || this.currentPlayer !== p) return { ok: false, error: 'Chưa tới lượt bạn.' };
    if (this.debt) return this.pay(id);
    if (this.drawn) return { ok: false, error: 'Bạn vừa rút rồi. Đánh lá đó hoặc bỏ qua.' };
    this._closeCall(id);
    if (this.color) (this.lack[id] ||= {})[this.color] = this.turnSeq; // cả bàn đều thấy: màu này người đó không đánh
    let card = null; let n = 0; const limit = this.opt.rut === 'den' ? 200 : 1; const got = [];
    while (n < limit) {
      if (!this.deck.length && this.discard.length < 2) break;
      if (!this.deck.length) { const top = this.discard.pop(); this.deck = shuffle(this.discard, this._rnd); this.discard = [top]; this._fx('reshuffle', {}, 500); }
      card = this.deck.pop(); got.push(card); n += 1;
      if (fits(card, this._table())) break;
    }
    p.hand.push(...got); p.stats.drawn += n; this._more(p);
    if (!n) { // không còn lá nào để rút
      this.stuck += 1; this._log(`${p.name} hết bài để rút, bỏ lượt.`);
      if (this.stuck > this.players.length) return this._endRound(this.players.slice().sort((a, b) => this._left(a) - this._left(b))[0], 'stuck');
      this._step(1); return { ok: true };
    }
    this._fx('draw', { to: p.id, count: n, why: 'draw' }, 260 + Math.min(6, n) * 130);
    this._log(`${p.name} rút ${n} lá.`);
    if (fits(card, this._table())) { this.drawn = card.uid; return { ok: true }; }
    this._step(1);
    return { ok: true };
  }
  pass(id) {
    if (this.phase !== 'play' || this.currentPlayer?.id !== id) return { ok: false, error: 'Chưa tới lượt bạn.' };
    if (!this.drawn) return { ok: false, error: 'Phải rút một lá rồi mới được bỏ qua.' };
    this._log(`${this.currentPlayer.name} giữ lá vừa rút.`);
    this._step(1);
    return { ok: true };
  }
  pay(id) {
    const p = this.by(id); const d = this.debt;
    if (!d || this.currentPlayer !== p) return { ok: false };
    this._closeCall(id);
    this.debt = null;
    this._give(p, d.n, 'debt');
    this._log(`${p.name} rút phạt ${d.n} lá và mất lượt.`);
    this._step(1, d.resume ? this.players.indexOf(this.by(d.resume)) : this.turnIndex);
    return { ok: true };
  }
  /** Nghi ngờ lá Cộng Bốn: người đánh còn lá đúng màu cũ là đánh gian, họ rút thay. Không gian thì người nghi rút thêm 2. */
  challenge(id) {
    const p = this.by(id); const d = this.debt;
    if (this.phase !== 'play' || !d || this.currentPlayer !== p || d.kind !== 'bon' || !d.once) return { ok: false, error: 'Lúc này không có gì để nghi ngờ.' };
    this._closeCall(id);
    const foe = this.by(d.by); this.debt = null;
    this._fx('doubt', { by: id, to: foe.id, guilty: d.bluff }, 1500);
    if (d.bluff) { this._give(foe, d.n, 'debt'); this._log(`${p.name} nghi đúng: ${foe.name} còn ${COLOR_NAME[d.was]}, rút ${d.n} lá.`); this.turnSeq += 1; } else {
      this._give(p, d.n + 2, 'debt'); this._log(`${p.name} nghi sai, rút ${d.n + 2} lá và mất lượt.`); this._step(1);
    }
    return { ok: true };
  }

  /* ---------- Hô và bắt lỗi ---------- */
  call(id) {
    const p = this.by(id);
    if (this.phase !== 'play' || !p || p.called) return { ok: false };
    const mine = this.currentPlayer === p && p.hand.length === 2; // hô trước lúc đánh lá áp chót
    if (!mine && p.hand.length !== 1) return { ok: false, error: 'Còn đúng một lá mới hô.' };
    p.called = true;
    if (this.uncalled === id) this.uncalled = null;
    this._fx('call', { from: id }, 0);
    this._log(`${p.name} hô: Tắc Kè!`);
    return { ok: true };
  }
  catchOut(id, targetId) {
    const p = this.by(id); const t = this.by(targetId);
    if (this.phase !== 'play' || !p || !t || p === t || this.uncalled !== targetId) return { ok: false, error: 'Không bắt được nữa rồi.' };
    this.uncalled = null; p.stats.caught += 1;
    this._fx('caught', { by: id, to: targetId }, 900);
    this._give(t, 2, 'caught');
    this._log(`${p.name} bắt ${t.name} quên hô, rút 2 lá.`);
    return { ok: true };
  }

  /* ---------- Hết ván ---------- */
  _left(p) { return p.hand.reduce((n, c) => n + pointsOf(c), 0); }
  _endRound(p, reason = 'empty') {
    if (this.debt && reason === 'empty') { const d = this.debt; this.debt = null; this._give(d.to ? this.by(d.to) : this.at(1), d.n, 'debt'); } // lá cuối là lá cộng thì người kế vẫn rút, để tính điểm
    const gain = this.players.reduce((n, x) => n + (x === p ? 0 : this._left(x)), 0);
    p.score += gain; p.stats.rounds += 1; this.uncalled = null; this.drawn = null;
    const result = this.players.map((x) => ({ id: x.id, name: x.name, left: this._left(x), hand: x.hand.map(({ c, k }) => ({ c, k })), score: x.score }));
    this.lastRound = { round: this.roundNumber, winnerId: p.id, gain, reason, result };
    this._log(`${p.name} ${reason === 'stuck' ? 'còn ít điểm nhất' : 'hết bài'}, thắng ván ${this.roundNumber} và được ${gain} điểm.`);
    const goal = this.opt.dich === 'van' ? 0 : Number(this.opt.dich);
    if (p.score >= goal) return this._finish(p);
    this._fx('round', { ...this.lastRound }, ROUND_MS);
    this._deal();
    return { ok: true };
  }
  _finish(p) {
    this.phase = 'finished'; this.debt = null;
    this.winner = { team: 'solo', playerId: p.id, labelVi: `${p.name} thắng`, reason: this.lastRound.reason, points: p.score };
    // Thứ hạng: chơi một ván thì ai còn ít điểm trên tay hơn đứng trên, chơi tới điểm thì so điểm
    const order = [...this.players].sort((a, b) => (a === p ? -1 : b === p ? 1 : this.opt.dich === 'van' ? this._left(a) - this._left(b) : b.score - a.score || this._left(a) - this._left(b)));
    order.forEach((x, i) => { x.place = i + 1; x.won = x === p; });
    this._fx('end', { winnerId: p.id }, 0);
    this._log(`${p.name} thắng trận.`);
    return { ok: true };
  }

  /* ---------- Gửi cho từng máy ---------- */
  getPublicState(viewer) {
    const me = this.by(viewer); const over = this.phase === 'finished'; const turn = !over && this.currentPlayer;
    return {
      kind: 'tac_ke', phase: this.phase, turnPlayerId: turn ? turn.id : null, turnSeq: this.turnSeq, roundNumber: this.roundNumber, options: this.opt,
      top: this.discard.at(-1), under: this.discard.slice(-4, -1), color: this.color, dir: this.dir, deck: this.deck.length,
      debt: this.debt ? { n: this.debt.n, kind: this.debt.kind, by: this.debt.by, canDoubt: Boolean(turn === me && this.debt.kind === 'bon' && this.debt.once) } : null,
      uncalled: this.uncalled,
      players: this.players.map((p) => ({ id: p.id, name: p.name, isBot: p.isBot, count: p.hand.length, score: p.score, called: p.called, place: p.place || null })),
      hand: me ? me.hand.map((c) => ({ ...c, ok: this.canPlay(me, c), jump: this.canJump(me, c) })) : null,
      drawn: me && turn === me ? this.drawn : null,
      canCall: Boolean(me && !over && !me.called && (me.hand.length === 1 || (turn === me && me.hand.length === 2))),
      fx: this.fx.slice(-24), lastRound: this.lastRound || null, winner: this.winner,
    };
  }
}
