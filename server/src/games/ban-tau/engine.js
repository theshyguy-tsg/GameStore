/**
 * Động cơ ván đấu Bắn Tàu — Hải Đồ Sương Mù.
 * Mọi vị trí tàu, thủy lôi và xoáy nước đều lưu kín ở máy chủ; getPublicState(viewer) tuyệt đối không lộ vị trí tàu chưa chìm của đối thủ.
 */
import {
  BONUS_SHOT_CAP, CAPTAIN_BY_ID, CAPTAINS, MAX_ENERGY,
  cellLabel, crossCells, inside, isBeacon, isReef, keyOf, modeOf, randomFleet, shipCells, validateFleet, wedgeCells,
} from './rules.js';

/** Máy chủ chờ hết chừng này rồi mới tính giờ và cho máy đánh, để cả bàn kịp thấy đạn rơi (web-preview/games/ban-tau/fx.js). */
const SHOW = { start: 1400, fire: 1500, sunk: 2300, skill: 1700 };
const clampEnergy = (n) => Math.max(0, Math.min(MAX_ENERGY, n));

export class BanTauEngine {
  constructor(seats, { mode = 'thuyen_truong', level = 'vua' } = {}) {
    this.modeId = mode === 'co_dien' ? 'co_dien' : 'thuyen_truong';
    this.level = level || 'vua';
    const m = this.mode;
    this.players = seats.map((p, i) => ({
      id: p.id,
      name: p.name,
      isBot: Boolean(p.isBot),
      alive: true,
      side: i === 0 ? 'a' : 'b',
      captainId: m.useCaptains ? CAPTAINS[i % CAPTAINS.length].id : null,
      ready: false,
      ships: randomFleet(m),
      shots: {}, // key "x,y" -> { result: 'miss'|'hit'|'armor'|'swirl'|'reef', turn }
      energy: 0,
      mines: [], // [{ x, y, triggered: false }] trên biển của mình
      whirlpool: null, // { x, y, turnsLeft } trên biển của mình
      ghosts: [], // [{ x, y, expiresTurn }] ô tàu địch được soi sáng tạm
      scanHint: null, // { x, y, count, label } kết quả soi gần nhất
      skillLocked: false,
      beaconsClaimed: [],
      stats: { shots: 0, hits: 0, sunk: 0, skills: 0 },
    }));
    Object.assign(this, {
      phase: 'play',
      stage: 'setup', // 'setup' -> 'battle'
      turnIndex: 0,
      turnSeq: 1,
      roundNumber: 0,
      bonusUsed: 0,
      freeSkillUsed: false,
      winner: null,
      lastEvent: null,
      log: [],
      logN: 0,
      fx: [],
      tally: {},
      pending: null,
    });
    this._log(`Trận ${m.nameVi} mở màn. Chọn Thuyền Trưởng và xếp hạm đội!`);
  }

  get mode() { return modeOf(this.modeId); }
  /** Dàn trận phải chọn người rồi xếp năm tàu, nên được gấp ba giờ của một lượt. */
  get turnScale() { return this.stage === 'setup' ? 3 : 1; }

  static restore(data) {
    return Object.assign(Object.create(BanTauEngine.prototype), { fx: [], tally: {}, pending: null }, structuredClone(data));
  }

  snapshot() {
    const { fx, tally, pending, ...keep } = this;
    return structuredClone(keep);
  }

  /** Trong giai đoạn setup, trỏ tới người chưa sẵn sàng đầu tiên để máy chủ canh giờ / gọi bot tự xếp. */
  get currentPlayer() {
    if (this.stage === 'setup') return this.players.find((p) => !p.ready) || this.players[0];
    return this.players[this.turnIndex];
  }

  player(id) { return this.players.find((p) => p.id === id); }
  other(id) { return this.players.find((p) => p.id !== id); }
  offerClaims() {}
  forceResolvePendingTimeout() {}
  _log(text) { this.log.push({ n: this.logN += 1, text }); if (this.log.length > 80) this.log.shift(); }

  _fx(k, data = {}, ms = SHOW[k] || 0) { this.fxN = (this.fxN || 0) + 1; this.fx.push({ n: this.fxN, k, ms, ...data }); if (this.fx.length > 12) this.fx.shift(); }
  /** Ghi việc vừa xảy ra để hai máy cùng diễn. `seen`: chỉ người này được biết chỗ, người kia chỉ biết là có tuyệt kỹ. */
  _event(ev, seen = null) {
    this.eventN = (this.eventN || 0) + 1;
    this.lastEvent = { ...ev, seq: this.eventN, seen };
    this._fx(ev.cells?.some((c) => c.sunk) ? 'sunk' : ev.kind === 'fire' ? 'fire' : 'skill', {});
  }

  _finish(winner, reason) {
    if (this.phase === 'finished') return;
    this.phase = 'finished';
    this.winner = {
      team: winner ? winner.side : 'draw',
      playerId: winner?.id || null,
      labelVi: winner ? `${winner.name} thắng` : 'Hòa',
      reason,
    };
    for (const p of this.players) p.won = p === winner;
    this._log(winner ? `${winner.name} đánh chìm toàn bộ hạm đội đối thủ!` : 'Ván kết thúc hòa.');
  }

  /* ---------- Giai đoạn 1: Chọn Thuyền Trưởng & Xếp Tàu ---------- */
  pickCaptain(id, captainId) {
    if (this.phase !== 'play' || this.stage !== 'setup') return { ok: false, error: 'Đã qua bước chọn Thuyền Trưởng.' };
    if (!this.mode.useCaptains) return { ok: false, error: 'Chế độ Cổ Điển không dùng Thuyền Trưởng.' };
    const me = this.player(id);
    if (!me || me.ready) return { ok: false, error: 'Bạn đã chốt đội hình rồi.' };
    if (!CAPTAIN_BY_ID[captainId]) return { ok: false, error: 'Thuyền Trưởng không tồn tại.' };
    me.captainId = captainId;
    return { ok: true };
  }

  placeFleet(id, placements) {
    if (this.phase !== 'play' || this.stage !== 'setup') return { ok: false, error: 'Đã qua bước xếp tàu.' };
    const me = this.player(id);
    if (!me || me.ready) return { ok: false, error: 'Bạn đã chốt đội hình rồi.' };
    const res = validateFleet(this.mode, placements);
    if (!res.ok) return res;
    me.ships = res.ships;
    return { ok: true };
  }

  autoFleet(id) {
    if (this.phase !== 'play' || this.stage !== 'setup') return { ok: false, error: 'Đã qua bước xếp tàu.' };
    const me = this.player(id);
    if (!me || me.ready) return { ok: false, error: 'Bạn đã chốt đội hình rồi.' };
    me.ships = randomFleet(this.mode);
    return { ok: true };
  }

  readySetup(id) {
    if (this.phase !== 'play' || this.stage !== 'setup') return { ok: false, error: 'Không ở bước chuẩn bị.' };
    const me = this.player(id);
    if (!me) return { ok: false, error: 'Bạn không ngồi trong bàn.' };
    if (me.ready) return { ok: true };
    me.ready = true;
    this._log(`${me.name} đã chốt đội hình.`);
    if (this.players.every((p) => p.ready)) this._startBattle();
    else this.turnSeq += 1;
    return { ok: true };
  }

  _startBattle() {
    this.stage = 'battle';
    this.turnIndex = 0;
    this.roundNumber = 1;
    this.bonusUsed = 0;
    this.freeSkillUsed = false;
    const m = this.mode;
    for (const p of this.players) {
      p.energy = 0;
      if (m.useCaptains) {
        // Nội tại đầu trận
        if (p.captainId === 'van_trieu') p.energy = clampEnergy(p.energy + 2);
        if (p.captainId === 'moc_su') {
          const flagship = p.ships.find((s) => s.id === 'soai_ham') || p.ships[0];
          if (flagship) flagship.armor = 1;
        }
        if (p.captainId === 'lao_kinh') p.mines = this._placeAutoMines(p);
      }
    }
    // Người đi trước nhận +1 Khí đầu lượt
    if (m.useCaptains) this.players[0].energy = clampEnergy(this.players[0].energy + 1);
    this.turnSeq += 1;
    this._log(`${this.players[0].name} bắn trước.`);
    this._fx('start');
  }

  _placeAutoMines(p) {
    const m = this.mode;
    const shipSet = new Set(p.ships.flatMap((s) => s.cells.map(([x, y]) => keyOf(x, y))));
    const near = [];
    const open = [];
    for (let y = 0; y < m.size; y += 1) {
      for (let x = 0; x < m.size; x += 1) {
        const k = keyOf(x, y);
        if (shipSet.has(k) || isReef(m, x, y) || isBeacon(m, x, y)) continue;
        const adj = [[-1, 0], [1, 0], [0, -1], [0, 1]].some(([dx, dy]) => shipSet.has(keyOf(x + dx, y + dy)));
        (adj ? near : open).push({ x, y, triggered: false });
      }
    }
    const pool = near.length >= 3 ? near : [...near, ...open];
    const mines = [];
    while (mines.length < 3 && pool.length) {
      const idx = Math.floor(Math.random() * pool.length);
      mines.push(pool.splice(idx, 1)[0]);
    }
    return mines;
  }

  /* ---------- Giai đoạn 2: Khai Hỏa & Tuyệt Kỹ ---------- */
  _shipAt(player, x, y) {
    return player.ships.find((s) => s.cells.some(([cx, cy]) => cx === x && cy === y)) || null;
  }

  _resolveSingleHit(attacker, defender, x, y, { isSkill = false } = {}) {
    const m = this.mode;
    const k = keyOf(x, y);
    if (!inside(m.size, x, y)) return { ok: false, error: 'Ô nằm ngoài hải đồ.' };

    // Đá Ngầm: Hải Ấn được dội đạn sang ô kề chưa bắn!
    if (isReef(m, x, y)) {
      if (m.useCaptains && attacker.captainId === 'hai_an') {
        const adj = [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]]
          .filter(([nx, ny]) => inside(m.size, nx, ny) && !isReef(m, nx, ny) && !attacker.shots[keyOf(nx, ny)]);
        if (adj.length) {
          const [rx, ry] = adj[Math.floor(Math.random() * adj.length)];
          const res = this._resolveSingleHit(attacker, defender, rx, ry, { isSkill });
          if (res.ok) res.ricochetFrom = [x, y];
          return res;
        }
      }
      return { ok: false, error: 'Ô Đá Ngầm không thể đặt tàu.' };
    }

    const prev = attacker.shots[k];
    if (prev && prev.result !== 'armor' && prev.result !== 'swirl') {
      return { ok: false, error: 'Bạn đã bắn ô này rồi.' };
    }

    // Xoáy Nước của Hải Ấn (chặn đạn thường đầu tiên trong vùng 2x2)
    if (!isSkill && defender.whirlpool && defender.whirlpool.turnsLeft > 0) {
      const wp = defender.whirlpool;
      if (x >= wp.x && x <= wp.x + 1 && y >= wp.y && y <= wp.y + 1) {
        defender.whirlpool = null;
        attacker.stats.shots += 1;
        this._log(`Phát đạn tại ${cellLabel(x, y)} bị Triều Xoáy của ${defender.name} hút chệch!`);
        return { ok: true, result: 'swirl', x, y, sunkShip: null };
      }
    }

    attacker.stats.shots += 1;

    // Ô Đèn Biển (+2 Khí lần đầu bắn trúng)
    let beaconBonus = false;
    if (m.useCaptains && isBeacon(m, x, y) && !attacker.beaconsClaimed.includes(k)) {
      attacker.beaconsClaimed.push(k);
      attacker.energy = clampEnergy(attacker.energy + 2);
      beaconBonus = true;
      // Nội tại Linh Đăng: đếm ô tàu địch quanh Đèn Biển
      if (attacker.captainId === 'linh_dang') {
        const cnt = [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]]
          .filter(([nx, ny]) => Boolean(this._shipAt(defender, nx, ny))).length;
        attacker.scanHint = { x, y, count: cnt, label: `Đèn Biển ${cellLabel(x, y)}: có ${cnt} ô tàu kề bên` };
      }
    }

    // Kiểm tra Thủy Lôi ẩn của Lão Kình
    const mine = defender.mines.find((mn) => !mn.triggered && mn.x === x && mn.y === y);
    if (mine) {
      mine.triggered = true;
      attacker.shots[k] = { result: 'miss', turn: this.roundNumber, mine: true };
      attacker.energy = clampEnergy(attacker.energy - 1);
      // Lộ 1 ô tàu chưa hư của kẻ dẫm mìn cho Lão Kình
      const hidden = attacker.ships.flatMap((s) => s.cells.filter(([cx, cy]) => !s.hits.includes(keyOf(cx, cy))));
      if (hidden.length) {
        const [hx, hy] = hidden[Math.floor(Math.random() * hidden.length)];
        defender.ghosts.push({ x: hx, y: hy, expiresTurn: (this.halfTurn || 0) + 2 });
      }
      this._log(`${attacker.name} bắn nổ Chum Thuốc tại ${cellLabel(x, y)}, mất 1 Khí Gió và lộ một ô tàu.`);
      return { ok: true, result: 'mine', x, y, beaconBonus, sunkShip: null };
    }

    // Kiểm tra trúng tàu
    const ship = this._shipAt(defender, x, y);
    if (!ship) {
      attacker.shots[k] = { result: 'miss', turn: this.roundNumber };
      return { ok: true, result: 'miss', x, y, beaconBonus, sunkShip: null };
    }

    // Giáp Gỗ Lim của Mộc Sư
    if (ship.armor > 0) {
      ship.armor -= 1;
      attacker.shots[k] = { result: 'armor', turn: this.roundNumber };
      this._log(`Đạn tại ${cellLabel(x, y)} đánh vỡ Giáp Gỗ Lim của ${defender.name}!`);
      return { ok: true, result: 'armor', x, y, beaconBonus, sunkShip: null };
    }

    if (!ship.hits.includes(k)) ship.hits.push(k);
    attacker.shots[k] = { result: 'hit', turn: this.roundNumber, shipId: ship.id };
    attacker.stats.hits += 1;

    // Xóa bóng soi tại ô vừa bắn trúng
    attacker.ghosts = attacker.ghosts.filter((g) => !(g.x === x && g.y === y));

    let sunkShip = null;
    if (ship.hits.length >= ship.cells.length && !ship.sunk) {
      ship.sunk = true;
      sunkShip = ship;
      attacker.stats.sunk += 1;
      // Hỗ trợ nhẹ +1 Khí cho người vừa bị chìm 1 tàu (không gây ức chế như Steam)
      if (m.useCaptains) defender.energy = clampEnergy(defender.energy + 1);
      this._log(`${attacker.name} đánh chìm ${ship.nameVi} của ${defender.name}!`);
    }
    return { ok: true, result: 'hit', x, y, beaconBonus, sunkShip };
  }

  _checkVictory(attacker, defender) {
    if (defender.ships.every((s) => s.sunk)) {
      this._finish(attacker, 'sunk');
      return true;
    }
    return false;
  }

  _endTurn() {
    const ending = this.players[this.turnIndex];
    ending.skillLocked = false;
    this.turnIndex = (this.turnIndex + 1) % 2;
    this.halfTurn = (this.halfTurn || 0) + 1;
    this.roundNumber = Math.floor(this.halfTurn / 2) + 1;
    this.bonusUsed = 0;
    this.extraShot = false;
    this.freeSkillUsed = false;
    const next = this.players[this.turnIndex];
    if (this.mode.useCaptains) {
      next.energy = clampEnergy(next.energy + 1);
      // Giảm hạn xoáy nước của đối thủ sau khi kết thúc lượt bắn của người kia
      if (ending.whirlpool) {
        ending.whirlpool.turnsLeft -= 1;
        if (ending.whirlpool.turnsLeft <= 0) ending.whirlpool = null;
      }
      // Dọn bóng soi hết hạn
      next.ghosts = next.ghosts.filter((g) => g.expiresTurn >= (this.halfTurn || 0));
    }
    this.turnSeq += 1;
  }

  fire(id, x, y) {
    if (this.phase !== 'play' || this.stage !== 'battle') return { ok: false, error: 'Chưa vào lượt khai hỏa.' };
    const me = this.currentPlayer;
    if (me.id !== id) return { ok: false, error: 'Chưa tới lượt bạn.' };
    const foe = this.other(id);

    const res = this._resolveSingleHit(me, foe, x, y, { isSkill: false });
    if (!res.ok) return res;

    const hitShip = res.result === 'hit' || res.result === 'armor';
    if (hitShip && this.mode.useCaptains) {
      // +1 Khí khi bắn trúng (tối đa 1 lần thường; Hùng Lôi trúng phát bồi cộng thêm +1 Khí!)
      if (this.bonusUsed === 0) me.energy = clampEnergy(me.energy + 1);
      else if (me.captainId === 'hung_loi') me.energy = clampEnergy(me.energy + 1);
    }

    this._event({
      by: id,
      kind: 'fire',
      cells: [{ x: res.x, y: res.y, result: res.result, sunk: res.sunkShip?.id || null }],
      beaconBonus: Boolean(res.beaconBonus),
      ricochetFrom: res.ricochetFrom || null,
    });

    if (res.result === 'miss') this._log(`${me.name} bắn ${cellLabel(res.x, res.y)} — hụt.`);
    else if (res.result === 'hit' && !res.sunkShip) this._log(`${me.name} bắn trúng tàu tại ${cellLabel(res.x, res.y)}!`);

    if (this._checkVictory(me, foe)) return { ok: true };

    // Bắn trúng tàu (hoặc vỡ giáp) và chưa dùng phát bồi -> được bắn thêm 1 phát
    if (hitShip && this.bonusUsed < BONUS_SHOT_CAP) {
      this.bonusUsed += 1;
      this.turnSeq += 1;
      return { ok: true };
    }

    // Vân Triều vừa dời thuyền: thuận gió, còn một phát nữa
    if (this.extraShot) { this.extraShot = false; this.turnSeq += 1; return { ok: true }; }

    this._endTurn();
    return { ok: true };
  }

  skill(id, payload = {}) {
    if (this.phase !== 'play' || this.stage !== 'battle') return { ok: false, error: 'Chưa thể dùng Tuyệt kỹ.' };
    if (!this.mode.useCaptains) return { ok: false, error: 'Chế độ Cổ Điển không có Tuyệt kỹ.' };
    const me = this.currentPlayer;
    if (me.id !== id) return { ok: false, error: 'Chưa tới lượt bạn.' };
    if (me.skillLocked) return { ok: false, error: 'Tuyệt kỹ đang bị Lưới Ngầm khóa lượt này.' };
    const cap = CAPTAIN_BY_ID[me.captainId];
    if (!cap) return { ok: false, error: 'Chưa có Thuyền Trưởng.' };
    if (me.energy < cap.cost) return { ok: false, error: `Cần ${cap.cost} Khí Gió (hiện có ${me.energy}).` };

    const foe = this.other(id);
    const m = this.mode;
    const x = Number(payload.x);
    const y = Number(payload.y);
    const rot = ((Number(payload.rot) || 0) % 4 + 4) % 4;

    // 1. Linh Đăng — Rọi Đèn Hải Đăng (5 ô chữ thập, miễn phí hành động lượt này)
    if (cap.id === 'linh_dang') {
      if (this.freeSkillUsed) return { ok: false, error: 'Mỗi lượt chỉ dùng 1 Tuyệt kỹ.' };
      if (!inside(m.size, x, y)) return { ok: false, error: 'Chọn ô hợp lệ trên biển địch.' };
      me.energy -= cap.cost;
      me.stats.skills += 1;
      this.freeSkillUsed = true;
      const scanned = crossCells(m.size, x, y);
      let found = 0;
      for (const [cx, cy] of scanned) {
        const s = this._shipAt(foe, cx, cy);
        if (s && !s.hits.includes(keyOf(cx, cy))) {
          found += 1;
          if (!me.ghosts.some((g) => g.x === cx && g.y === cy)) {
            me.ghosts.push({ x: cx, y: cy, expiresTurn: (this.halfTurn || 0) + 2 });
          }
        }
      }
      me.scanHint = { x, y, count: found, label: `Rọi đèn ${cellLabel(x, y)}: phát hiện ${found} ô tàu địch!` };
      this._event({ by: id, kind: 'scan', cells: scanned.map(([cx, cy]) => ({ x: cx, y: cy, result: 'scan' })), found }, id);
      this._log(`${me.name} rọi đèn soi biển.`);
      this.turnSeq += 1;
      return { ok: true };
    }

    // 2. Hùng Lôi — Loạt Pháo Rồng (3 ô chữ V)
    if (cap.id === 'hung_loi') {
      if (!inside(m.size, x, y)) return { ok: false, error: 'Chọn ô tâm hợp lệ.' };
      const targets = wedgeCells(m.size, x, y, rot).filter(([cx, cy]) => !isReef(m, cx, cy) && (!me.shots[keyOf(cx, cy)] || me.shots[keyOf(cx, cy)].result === 'armor'));
      if (!targets.length) return { ok: false, error: 'Vùng bắn không còn ô hợp lệ.' };
      me.energy -= cap.cost;
      me.stats.skills += 1;
      const cells = [];
      for (const [cx, cy] of targets) {
        const r = this._resolveSingleHit(me, foe, cx, cy, { isSkill: true });
        if (r.ok) cells.push({ x: r.x, y: r.y, result: r.result, sunk: r.sunkShip?.id || null });
      }
      this._event({ by: id, kind: 'barrage', cells });
      this._log(`${me.name} tung Loạt Pháo Rồng (${cells.length} phát) quanh ${cellLabel(x, y)}!`);
      if (this._checkVictory(me, foe)) return { ok: true };
      this._endTurn();
      return { ok: true };
    }

    // 3. Lão Kình — Lưới Ngầm Siết Gió
    if (cap.id === 'lao_kinh') {
      if (!inside(m.size, x, y) || isReef(m, x, y)) return { ok: false, error: 'Chọn ô nước hợp lệ.' };
      const r = this._resolveSingleHit(me, foe, x, y, { isSkill: true });
      if (!r.ok) return r;
      me.energy -= cap.cost;
      me.stats.skills += 1;
      if (r.result === 'hit' || r.result === 'armor') {
        foe.skillLocked = true;
        this._log(`${me.name} tung Lưới Ngầm trúng ${cellLabel(x, y)} — khóa Tuyệt kỹ ${foe.name} lượt sau!`);
      } else {
        let nearCnt = 0;
        for (let dy = -1; dy <= 1; dy += 1) for (let dx = -1; dx <= 1; dx += 1) {
          const s = inside(m.size, x + dx, y + dy) && this._shipAt(foe, x + dx, y + dy);
          if (!s) continue;
          nearCnt += 1;
          if (!me.shots[keyOf(x + dx, y + dy)] && !me.ghosts.some((g) => g.x === x + dx && g.y === y + dy)) me.ghosts.push({ x: x + dx, y: y + dy, expiresTurn: (this.halfTurn || 0) + 2 });
        }
        me.scanHint = { x, y, count: nearCnt, label: `Lưới Ngầm quanh ${cellLabel(x, y)}: có ${nearCnt} ô tàu trong vùng 3×3` };
        this._log(`${me.name} quăng Lưới Ngầm tại ${cellLabel(x, y)} (cảm nhận ${nearCnt} ô tàu quanh đó).`);
      }
      this._event({ by: id, kind: 'net', cells: [{ x: r.x, y: r.y, result: r.result, sunk: r.sunkShip?.id || null }] });
      if (this._checkVictory(me, foe)) return { ok: true };
      this._endTurn();
      return { ok: true };
    }

    // 4. Mộc Sư — Vá Thuyền Cấp Tốc
    if (cap.id === 'moc_su') {
      const damaged = me.ships.find((s) => !s.sunk && s.hits.length > 0 && (!payload.shipId || s.id === payload.shipId))
        || me.ships.find((s) => !s.sunk && s.hits.length > 0);
      me.energy -= cap.cost;
      me.stats.skills += 1;
      if (damaged) {
        const healKey = damaged.hits.pop();
        delete foe.shots[healKey];
        const [hx, hy] = healKey.split(',').map(Number);
        this._event({ by: id, kind: 'repair', cells: [{ x: hx, y: hy, result: 'repair' }] });
        this._log(`${me.name} dùng Vá Thuyền Cấp Tốc hồi phục 1 ô cho ${damaged.nameVi}!`);
      } else {
        const flagship = me.ships.find((s) => !s.sunk) || me.ships[0];
        if (flagship) flagship.armor = Math.min(2, flagship.armor + 1);
        this._event({ by: id, kind: 'armor', cells: [] });
        this._log(`${me.name} gia cố thêm 1 lớp Giáp Gỗ Lim cho ${flagship?.nameVi || 'hạm đội'}!`);
      }
      this._endTurn();
      return { ok: true };
    }

    // 5. Vân Triều — Rẽ Sóng Dời Thuyền (không tốn phát bắn lượt này)
    if (cap.id === 'van_trieu') {
      if (this.freeSkillUsed) return { ok: false, error: 'Mỗi lượt chỉ dùng 1 Tuyệt kỹ.' };
      const ship = me.ships.find((s) => s.id === payload.shipId && !s.sunk && s.hits.length === 0)
        || me.ships.find((s) => !s.sunk && s.hits.length === 0);
      if (!ship) return { ok: false, error: 'Không còn tàu nguyên vẹn để dịch chuyển.' };
      const dirs = payload.dx !== undefined || payload.dy !== undefined
        ? [[Math.sign(Number(payload.dx) || 0), Math.sign(Number(payload.dy) || 0)]]
        : [[0, -1], [0, 1], [-1, 0], [1, 0]];
      const otherOccupied = new Set(me.ships.filter((s) => s.id !== ship.id).flatMap((s) => s.cells.map(([cx, cy]) => keyOf(cx, cy))));
      let moved = null;
      for (const [dx, dy] of dirs) {
        if (Math.abs(dx) + Math.abs(dy) !== 1) continue;
        const nextCells = ship.cells.map(([cx, cy]) => [cx + dx, cy + dy]);
        const valid = nextCells.every(([cx, cy]) => inside(m.size, cx, cy) && !isReef(m, cx, cy) && !otherOccupied.has(keyOf(cx, cy)) && !foe.shots[keyOf(cx, cy)]);
        if (valid) { moved = { dx, dy, nextCells }; break; }
      }
      if (!moved) return { ok: false, error: 'Hướng này bị vướng, hãy thử tàu hoặc hướng khác.' };
      me.energy -= cap.cost;
      me.stats.skills += 1;
      this.freeSkillUsed = true;
      ship.x += moved.dx;
      ship.y += moved.dy;
      ship.cells = moved.nextCells;
      this.extraShot = true;
      // Xóa bóng soi cũ của địch
      foe.ghosts = [];
      this._event({ by: id, kind: 'shift', cells: [] });
      this._log(`${me.name} kích hoạt Rẽ Sóng Dời Thuyền — một chiến thuyền vừa ẩn mình sang tọa độ mới!`);
      this.turnSeq += 1;
      return { ok: true };
    }

    // 6. Hải Ấn — Triều Xoáy Hút Đạn (2x2 trên biển mình)
    if (cap.id === 'hai_an') {
      if (this.freeSkillUsed) return { ok: false, error: 'Mỗi lượt chỉ dùng 1 Tuyệt kỹ.' };
      const wx = Math.max(0, Math.min(m.size - 2, Number.isInteger(x) ? x : 3));
      const wy = Math.max(0, Math.min(m.size - 2, Number.isInteger(y) ? y : 3));
      me.energy -= cap.cost;
      me.stats.skills += 1;
      me.whirlpool = { x: wx, y: wy, turnsLeft: 2 };
      this._event({ by: id, kind: 'whirlpool', cells: [] });
      this._log(`${me.name} dựng Triều Xoáy che một vùng biển.`);
      this.freeSkillUsed = true;
      this.turnSeq += 1;
      return { ok: true };
    }

    return { ok: false, error: 'Tuyệt kỹ chưa hỗ trợ.' };
  }

  resign(id) {
    if (this.phase !== 'play') return { ok: false };
    const me = this.player(id);
    if (!me) return { ok: false };
    this._log(`${me.name} xin thua.`);
    this._finish(this.other(id), 'resign');
    return { ok: true };
  }

  forfeit(id) {
    if (this.phase === 'play') this._finish(this.other(id), 'left');
  }

  forceEndTurnTimeout() {
    if (this.phase !== 'play') return;
    if (this.stage === 'setup') {
      for (const p of this.players) if (!p.ready) this.readySetup(p.id);
      return;
    }
    // Trong trận: hết giờ lượt thì tự bắn 1 ô ngẫu nhiên hợp lệ để trận không chết cứng
    const me = this.currentPlayer;
    const m = this.mode;
    const pool = [];
    for (let y = 0; y < m.size; y += 1) {
      for (let x = 0; x < m.size; x += 1) {
        if (!isReef(m, x, y) && !me.shots[keyOf(x, y)]) pool.push([x, y]);
      }
    }
    if (pool.length) {
      const [rx, ry] = pool[Math.floor(Math.random() * pool.length)];
      this.fire(me.id, rx, ry);
    } else {
      this._finish(this.other(me.id), 'time');
    }
  }

  /** Việc vừa xảy ra, theo mắt người xem: soi đèn thì đối thủ không biết soi ở đâu. */
  _eventFor(viewer) {
    const ev = this.lastEvent; if (!ev) return null;
    const { seen, ...open } = ev;
    return !seen || seen === viewer || this.phase === 'finished' ? open : { seq: ev.seq, by: ev.by, kind: ev.kind, cells: [], hidden: true };
  }

  /** Xuất trạng thái an toàn theo góc nhìn `viewer` — TUYỆT ĐỐI không lộ tàu chưa chìm của đối thủ. */
  getPublicState(viewer) {
    const m = this.mode;
    const me = this.player(viewer);
    const done = this.phase === 'finished';
    const revealAll = (p) => done || p.id === viewer;

    return {
      kind: 'ban_tau',
      phase: this.phase,
      stage: this.stage,
      modeId: this.modeId,
      size: m.size,
      useCaptains: m.useCaptains,
      reefs: m.reefs,
      beacons: m.beacons,
      turnPlayerId: this.phase === 'play' ? this.currentPlayer.id : null,
      turnSeq: this.turnSeq,
      roundNumber: this.roundNumber,
      bonusActive: this.stage === 'battle' && this.bonusUsed > 0,
      extraShot: Boolean(this.extraShot),
      first: this.players[0].id,
      freeSkillUsed: this.freeSkillUsed,
      level: this.players.some((p) => p.isBot) ? this.level : null,
      winner: this.winner,
      lastEvent: this._eventFor(viewer),
      fx: this.fx.slice(-4),
      log: this.log.slice(-40).map((l) => l.text),
      players: this.players.map((p) => {
        const showOwn = revealAll(p);
        return {
          id: p.id,
          name: p.name,
          isBot: p.isBot,
          side: p.side,
          captainId: this.stage === 'setup' && p.id !== viewer ? null : p.captainId, // chưa dàn trận xong thì không lộ ai chọn ai
          ready: p.ready,
          energy: p.energy,
          maxEnergy: MAX_ENERGY,
          skillLocked: p.skillLocked,
          shipsAlive: p.ships.filter((s) => !s.sunk).length,
          shipsTotal: p.ships.length,
          beaconsClaimed: p.beaconsClaimed,
          shots: p.shots,
          stats: p.stats,
          // Chỉ người chơi đó (hoặc khi hết trận) mới thấy tọa độ tàu chưa chìm; đối thủ chỉ thấy tàu đã chìm!
          ships: p.ships.map((s) => (showOwn || s.sunk
            ? { id: s.id, nameVi: s.nameVi, color: s.color, x: s.x, y: s.y, rot: s.rot, cells: s.cells, hits: s.hits, armor: s.armor, sunk: s.sunk }
            : { id: s.id, nameVi: s.nameVi, color: s.color, len: s.cells.length, sunk: false, armor: s.armor > 0 ? 1 : 0 })),
          mines: showOwn ? p.mines : p.mines.filter((mn) => mn.triggered),
          whirlpool: showOwn ? p.whirlpool : null,
          ghosts: p.id === viewer ? p.ghosts : [],
          scanHint: p.id === viewer ? p.scanHint : null,
        };
      }),
      isParticipant: Boolean(me),
    };
  }
}
