/** Một ván Cờ Caro. Mọi nước đi do máy chủ kiểm và giữ, hai máy chỉ hiện lại, nên bàn luôn giống nhau và không gian lận được. */
import { SIZE, at, emptyBoard, inside, winLine } from './rules.js';

const MARK = { x: 1, o: 2 };
const NAME = { x: 'X', o: 'O' };
const UNDO_MAX = 3;
const cellName = ([x, y]) => `${String.fromCharCode(65 + x)}${y + 1}`;

export class CaroEngine {
  constructor(seats, { rule = 'chan', level = 'vua' } = {}) {
    this.rule = rule;
    this.level = level;
    this.players = seats.map((p, i) => ({ id: p.id, name: p.name, isBot: Boolean(p.isBot), alive: true, role: i ? 'o' : 'x' }));
    Object.assign(this, { phase: 'play', moves: [], turnSeq: 1, winner: null, offer: null, declined: {}, undos: 0, log: [], logN: 0, fx: [], tally: {}, pending: null });
    this._log(`${this.players[0].name} cầm X, đi trước.`);
  }

  static restore(data) {
    return Object.assign(Object.create(CaroEngine.prototype), { fx: [], tally: {}, pending: null }, structuredClone(data));
  }
  snapshot() {
    const { fx, tally, pending, ...keep } = this;
    return structuredClone(keep);
  }

  get roundNumber() { return this.moves.length; }
  get currentPlayer() { return this.players[this.moves.length % 2]; }
  get board() {
    const b = emptyBoard();
    this.moves.forEach(([x, y], i) => { b[at(x, y)] = i % 2 ? 2 : 1; });
    return b;
  }
  other(id) { return this.players.find((p) => p.id !== id); }
  offerClaims() { /* trò này không có việc chen ngang */ }
  forceResolvePendingTimeout() { /* không có lượt đáp trả */ }
  _log(text) { this.log.push({ n: this.logN += 1, text }); if (this.log.length > 60) this.log.shift(); }

  _finish(winner, reason, line = null) {
    if (this.phase === 'finished') return;
    this.phase = 'finished';
    this.offer = null;
    this.winner = { team: winner ? winner.role : 'draw', playerId: winner?.id || null, labelVi: winner ? `${NAME[winner.role]} thắng` : 'Hòa', reason, line };
    for (const p of this.players) p.won = p === winner;
    this._log(winner ? `${winner.name} thắng.` : 'Ván hòa.');
  }

  place(id, x, y) {
    if (this.phase !== 'play') return { ok: false, error: 'Ván đã xong.' };
    const me = this.currentPlayer;
    if (me.id !== id) return { ok: false, error: 'Chưa tới lượt bạn.' };
    if (!Number.isInteger(x) || !Number.isInteger(y) || !inside(x, y)) return { ok: false, error: 'Ô này nằm ngoài bàn.' };
    if (this.moves.some((m) => m[0] === x && m[1] === y)) return { ok: false, error: 'Ô này đã có quân.' };
    this.moves.push([x, y]);
    this.turnSeq += 1;
    if (this.offer && this.offer.by !== id) this.offer = null; // đánh tiếp là không nhận lời
    this._log(`${me.name} đánh ${cellName([x, y])}.`);
    const board = this.board;
    const line = winLine(board, x, y, this.rule);
    if (line) this._finish(me, 'five', line);
    else if (this.moves.length === SIZE * SIZE) this._finish(null, 'full');
    return { ok: true };
  }

  resign(id) {
    if (this.phase !== 'play') return { ok: false };
    const me = this.players.find((p) => p.id === id);
    if (!me) return { ok: false };
    this._log(`${me.name} xin thua.`);
    this._finish(this.other(id), 'resign');
    return { ok: true };
  }
  /** Rời bàn hoặc vắng quá lâu. */
  forfeit(id) {
    if (this.phase === 'play') this._finish(this.other(id), 'left');
  }
  forceEndTurnTimeout() {
    if (this.phase === 'play') this._finish(this.other(this.currentPlayer.id), 'time');
  }

  /** Xin hòa hoặc xin đi lại. Với máy: hòa chỉ khi ván đã rất dài, đi lại được ngay tối đa ba lần. */
  ask(id, what) {
    const foe = this.other(id);
    if (this.phase !== 'play' || !foe || !['draw', 'undo'].includes(what)) return { ok: false };
    if (what === 'undo' && !this._canUndo(id)) return { ok: false, error: 'Lúc này chưa đi lại được.' };
    if (foe.isBot) {
      if (what === 'undo') return this._undo(id);
      if (this.moves.length < 120) return { ok: false, error: 'Máy chưa chịu hòa.' };
      this._finish(null, 'agreed');
      return { ok: true };
    }
    if (this.offer) return { ok: false, error: 'Đang có một lời đề nghị chờ trả lời.' };
    if ((this.declined[id] ?? -9) > this.moves.length - 6) return { ok: false, error: 'Vừa bị từ chối, đánh thêm vài nước rồi hỏi lại nhé.' };
    this.offer = { by: id, what, at: this.moves.length };
    return { ok: true };
  }
  answer(id, yes) {
    const o = this.offer;
    if (this.phase !== 'play' || !o || o.by === id) return { ok: false };
    this.offer = null;
    if (!yes) { this.declined[o.by] = this.moves.length; this._log(o.what === 'draw' ? 'Không đồng ý hòa.' : 'Không cho đi lại.'); return { ok: true }; }
    if (o.what === 'undo') return this._undo(o.by);
    this._finish(null, 'agreed');
    return { ok: true };
  }
  /** Ván hai người thật: chỉ gỡ được nước vừa đánh. Với máy: gỡ cả nước của máy. */
  _canUndo(id) {
    if (this.undos >= UNDO_MAX) return false;
    const mine = this.moves.length - (this.currentPlayer.id === id ? 2 : 1);
    return mine >= 0;
  }
  _undo(id) {
    if (!this._canUndo(id)) return { ok: false, error: 'Lúc này chưa đi lại được.' };
    this.moves.length -= this.currentPlayer.id === id ? 2 : 1;
    this.turnSeq += 1;
    this.undos += 1;
    this._log(`${this.players.find((p) => p.id === id).name} đi lại một nước.`);
    return { ok: true };
  }

  getPublicState(viewer) {
    const me = this.players.find((p) => p.id === viewer);
    return {
      kind: 'co_caro', phase: this.phase, turnPlayerId: this.phase === 'play' ? this.currentPlayer.id : null, turnSeq: this.turnSeq, roundNumber: this.roundNumber,
      players: this.players.map((p) => ({ id: p.id, name: p.name, isBot: p.isBot, side: p.role })),
      moves: this.moves, rule: this.rule, level: this.players.some((p) => p.isBot) ? this.level : null,
      winner: this.winner, offer: this.offer, canUndo: Boolean(me && this.phase === 'play' && this._canUndo(viewer)), undoLeft: UNDO_MAX - this.undos,
    };
  }
}
export { MARK };
