const SUITS = ['hearts', 'diamonds', 'clubs', 'spades'];
const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];

function shuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export class GameEngine {
  constructor(catalog, players, enabledExpansions = ['base']) {
    this.catalog = catalog;
    this.enabledExpansions = new Set(['base', ...enabledExpansions]);
    this.uidCounter = 1;
    this.log = [];
    this.phase = 'play'; // 'play' | 'awaiting_response' | 'finished'
    this.pending = null;
    this.winner = null;
    this.roundNumber = 1;
    this.activeEvent = null;
    this.activeStation = null;
    this.activeRailcars = [];
    this.eventDeck = [];
    this.discardPile = [];
    this.lastCheck = null;
    this.lastDiscard = [];
    this.lastShuffleAt = 0;

    this.deck = this._buildDeck();
    this.players = this._setupPlayers(players);
    this._setupExpansionModules();

    const marshalIndex = this.players.findIndex((p) => p.role === 'marshal');
    this.turnIndex = marshalIndex >= 0 ? marshalIndex : 0;
    this._log(`Ván đấu bắt đầu! (${this.players.length} người chơi, ${this.enabledExpansions.size} gói nội dung).`);
    this.startTurn();
  }

  _nextUid(prefix) {
    return `${prefix}_${this.uidCounter++}`;
  }

  _log(message) {
    this.log.push({ ts: Date.now(), text: message });
    if (this.log.length > 60) this.log.shift();
  }

  _buildDeck() {
    const deck = [];
    let suitIdx = 0;
    for (const cardDef of this.catalog.cards) {
      if (!this.enabledExpansions.has(cardDef.expansion)) continue;
      if (cardDef.category === 'shop_equipment' || cardDef.category === 'load_card') continue;
      const count = cardDef.count || 1;
      for (let i = 0; i < count; i++) {
        deck.push({
          uid: this._nextUid('c'),
          id: cardDef.id,
          name: cardDef.name,
          nameVi: cardDef.nameVi,
          border: cardDef.border,
          category: cardDef.category,
          range: cardDef.range || null,
          rangeMod: cardDef.rangeMod || 0,
          defenseMod: cardDef.defenseMod || 0,
          unlimitedQuickdraw: Boolean(cardDef.unlimitedQuickdraw),
          descriptionVi: cardDef.descriptionVi,
          suit: SUITS[suitIdx % SUITS.length],
          rank: RANKS[suitIdx % RANKS.length],
          loads: 0,
        });
        suitIdx++;
      }
    }
    return shuffle(deck);
  }

  _setupPlayers(rawPlayers) {
    const count = rawPlayers.length;
    const dist = this.catalog.roles.distributionByPlayerCount[String(count)];
    if (!dist) {
      throw new Error(`Số người chơi không hợp lệ: ${count} (hỗ trợ 3–8 người).`);
    }
    const roles = shuffle(dist);
    const charPool = shuffle(
      this.catalog.characters.filter((c) => this.enabledExpansions.has(c.expansion))
    );

    return rawPlayers.map((p, idx) => {
      const role = roles[idx];
      const char = charPool[idx % charPool.length];
      const roleMeta = this.catalog.roles.roles.find((r) => r.id === role);
      const maxHp = char.maxHp + (roleMeta?.bonusHp || 0);
      const player = {
        id: p.id,
        name: p.name,
        isBot: Boolean(p.isBot),
        seat: idx,
        role,
        character: char,
        hp: maxHp,
        maxHp,
        alive: true,
        hand: [],
        inPlay: [],
        quickdrawUsed: 0,
        gold: this.enabledExpansions.has('gold_rush') ? 2 : 0,
        fame: this.enabledExpansions.has('legends') ? 1 : 0,
        isLegend: false,
      };
      for (let i = 0; i < maxHp; i++) {
        const card = this._drawOne();
        if (card) player.hand.push(card);
      }
      return player;
    });
  }

  _setupExpansionModules() {
    if (this.enabledExpansions.has('high_noon')) {
      this.eventDeck.push(...this.catalog.events.high_noon);
    }
    if (this.enabledExpansions.has('a_fistful_of_cards')) {
      this.eventDeck.push(...this.catalog.events.a_fistful_of_cards);
    }
    if (this.enabledExpansions.has('wild_west_show')) {
      this.eventDeck.push(...this.catalog.events.wild_west_show);
    }
    this.eventDeck = shuffle(this.eventDeck);

    if (this.enabledExpansions.has('great_train_robbery')) {
      const stations = shuffle(this.catalog.train.stations);
      const railcars = shuffle(this.catalog.train.railcars);
      this.activeStation = stations[0];
      this.activeRailcars = railcars.slice(0, 3);
      this._log(`Đoàn thuyền bạc đang cập bến ${this.activeStation.name}.`);
    }
  }

  _drawCheck(player, isGood, sourceLabel = 'Xin quẻ') {
    // Original BANG! Lucky Duke (Earl May Mắn): flip 2 cards and choose the preferred outcome
    const c1 = this._drawOne();
    let chosen = c1;
    if (player?.character?.id === 'base_lucky_earl') {
      const c2 = this._drawOne();
      if (c1) this.discardPile.push(c1);
      if (c2) this.discardPile.push(c2);
      chosen = isGood(c1) ? c1 : (isGood(c2) ? c2 : c1);
      this._log(`🍀 ${player.name} (May Mắn) lật 2 lá và chọn ${chosen?.rank || ''}${chosen?.suit || ''}.`);
    } else if (c1) {
      this.discardPile.push(c1);
    }
    if (chosen) {
      this.lastCheck = {
        at: Date.now(),
        playerId: player?.id || null,
        playerName: player?.name || '',
        source: sourceLabel,
        rank: chosen.rank,
        suit: chosen.suit,
        ok: Boolean(isGood(chosen)),
      };
    }
    return chosen;
  }

  _drawOne() {
    if (this.deck.length === 0) {
      if (this.discardPile.length === 0) {
        this._log('⚠️ Cả chồng bài rút và chồng bỏ đều đã cạn.');
        return null;
      }
      this.deck = shuffle(this.discardPile);
      this.discardPile = [];
      this.lastShuffleAt = Date.now();
      this._log('🔄 Chồng bài hết — đã xáo lại chồng bài bỏ.');
    }
    return this.deck.pop();
  }

  _recordDiscard(card) {
    if (!card) return;
    this.discardPile.push(card);
    this.lastDiscard = [
      { id: card.id, nameVi: card.nameVi, suit: card.suit, rank: card.rank },
      ...this.lastDiscard,
    ].slice(0, 3);
  }

  _barrelCount(player) {
    let n = 0;
    if (player.character.id === 'base_ironclad_jules') n += 1;
    if (player.inPlay.some((c) => c.id === 'iron_plate')) n += 1;
    return n;
  }

  get currentPlayer() {
    return this.players[this.turnIndex];
  }

  livingPlayers() {
    return this.players.filter((p) => p.alive);
  }

  getDistance(fromId, toId) {
    const alive = this.livingPlayers();
    const aIdx = alive.findIndex((p) => p.id === fromId);
    const bIdx = alive.findIndex((p) => p.id === toId);
    if (aIdx === -1 || bIdx === -1) return 99;
    const raw = Math.abs(aIdx - bIdx);
    let dist = Math.min(raw, alive.length - raw);
    const attacker = alive[aIdx];
    const target = alive[bIdx];

    for (const c of attacker.inPlay) dist += c.rangeMod || 0;
    for (const c of target.inPlay) dist += c.defenseMod || 0;
    if (attacker.character.id === 'base_hawk_rose') dist -= 1;
    if (target.character.id === 'base_ghost_paul') dist += 1;
    return Math.max(1, dist);
  }

  getAttackRange(player) {
    const weapon = player.inPlay.find((c) => c.category === 'weapon');
    return weapon?.range || 1;
  }

  canPlayUnlimitedQuickdraw(player) {
    if (player.character.id === 'base_wild_willy') return true;
    return player.inPlay.some((c) => c.unlimitedQuickdraw);
  }

  startTurn() {
    if (this.phase === 'finished') return;
    const player = this.currentPlayer;
    if (!player.alive) {
      this._advanceTurnIndex();
      return this.startTurn();
    }

    if (player.role === 'marshal' && this.eventDeck.length > 0) {
      this.activeEvent = this.eventDeck.pop();
      this._log(`Sự kiện vòng ${this.roundNumber}: ${this.activeEvent.nameVi} — ${this.activeEvent.descriptionVi}`);
    }

    player.quickdrawUsed = 0;

    // Delay check: Powder Keg (Mìn Biển) — always BEFORE Stockade per BANG! rules
    const kegIdx = player.inPlay.findIndex((c) => c.id === 'powder_keg');
    if (kegIdx >= 0) {
      const isBoom = (ck) => ck && ck.suit === 'spades' && ['2', '3', '4', '5', '6', '7', '8', '9'].includes(ck.rank);
      const check = this._drawCheck(player, (ck) => !isBoom(ck));
      const exploded = isBoom(check);
      const [keg] = player.inPlay.splice(kegIdx, 1);
      if (exploded) {
        this.discardPile.push(keg);
        this._log(`💥 Mìn Biển phát nổ trước mặt ${player.name}! (-3 máu)`);
        this._applyDamage(player, 3, null);
        if (!player.alive) {
          this._checkWin();
          if (this.phase !== 'finished') {
            this._advanceTurnIndex();
            this.startTurn();
          }
          return;
        }
      } else {
        // Original BANG! Dynamite: pass to next living player who does NOT already have Dynamite
        let passTo = null;
        for (let step = 1; step < this.players.length; step++) {
          const cand = this.players[(this.turnIndex + step) % this.players.length];
          if (cand.alive && !cand.inPlay.some((c) => c.id === 'powder_keg')) {
            passTo = cand;
            break;
          }
        }
        if (passTo) passTo.inPlay.push(keg);
        else player.inPlay.push(keg);
      }
    }

    // Delay check: Stockade (Hầm Giam)
    const jailIdx = player.inPlay.findIndex((c) => c.id === 'stockade');
    if (jailIdx >= 0) {
      const [jail] = player.inPlay.splice(jailIdx, 1);
      this.discardPile.push(jail);
      const check = this._drawCheck(player, (ck) => ck?.suit === 'hearts');
      if (check?.suit !== 'hearts') {
        this._log(`🔒 ${player.name} bị giam dưới Hầm Giam (lật ${check?.suit || '?'}) và mất lượt!`);
        this._advanceTurnIndex();
        return this.startTurn();
      }
      this._log(`🔓 ${player.name} thoát khỏi Hầm Giam nhờ lá Cơ!`);
    }

    // Draw phase with all base captain draw abilities!
    const cid = player.character.id;
    let drawnLog = '2 lá';
    if (cid === 'base_sharp_carl') {
      // Carl Hoa Tiêu (Kit Carlson): look at top 3, keep 2, put 1 back on top
      const peek = [this._drawOne(), this._drawOne(), this._drawOne()].filter(Boolean);
      if (peek.length === 3) {
        const putBack = peek.pop();
        this.deck.push(putBack);
        player.hand.push(...peek);
        drawnLog = '2 lá (xem 3 trả 1)';
      } else {
        player.hand.push(...peek);
        drawnLog = `${peek.length} lá`;
      }
    } else if (cid === 'base_vulture_pedro' && this.discardPile.length > 0) {
      // Pedro Nhặt Xác (Pedro Ramirez): 1st card from top of discard pile, 2nd from deck
      player.hand.push(this.discardPile.pop());
      const second = this._drawOne();
      if (second) player.hand.push(second);
      drawnLog = '1 lá từ chồng bỏ + 1 lá rút';
    } else if (cid === 'base_pickpocket_jesse') {
      // Jesse Móc Túi (Jesse Jones): 1st card randomly from another living player's hand
      const victims = this.livingPlayers().filter((p) => p.id !== player.id && p.hand.length > 0);
      if (victims.length > 0) {
        const victim = victims[Math.floor(Math.random() * victims.length)];
        const stealIdx = Math.floor(Math.random() * victim.hand.length);
        const [stolen] = victim.hand.splice(stealIdx, 1);
        player.hand.push(stolen);
        if (victim.hand.length === 0 && victim.character.id === 'base_empty_suzy') {
          const extra = this._drawOne();
          if (extra) victim.hand.push(extra);
        }
        const second = this._drawOne();
        if (second) player.hand.push(second);
        drawnLog = `1 lá móc túi từ ${victim.name} + 1 lá rút`;
      } else {
        for (let i = 0; i < 2; i++) { const c = this._drawOne(); if (c) player.hand.push(c); }
      }
    } else if (cid === 'base_ace_jack') {
      // Jack Bài Át (Black Jack): flip 2nd card; if Hearts or Diamonds, draw +1 extra
      const c1 = this._drawOne();
      const c2 = this._drawOne();
      if (c1) player.hand.push(c1);
      if (c2) player.hand.push(c2);
      if (c2 && (c2.suit === 'hearts' || c2.suit === 'diamonds')) {
        const bonus = this._drawOne();
        if (bonus) player.hand.push(bonus);
        drawnLog = `3 lá (lật ${c2.rank}${c2.suit === 'hearts' ? '♥' : '♦'} đỏ!)`;
      }
    } else {
      const drawCount = cid === 'dc_nimble_pete' ? 3 : 2;
      for (let i = 0; i < drawCount; i++) {
        const card = this._drawOne();
        if (card) player.hand.push(card);
      }
      drawnLog = `${drawCount} lá`;
    }
    this.phase = 'play';
    this._log(`Lượt của ${player.name} (rút ${drawnLog}).`);
  }

  useSidHeal(playerId, uid1, uid2) {
    if (this.phase !== 'play') return { ok: false, error: 'Không phải pha đánh bài.' };
    const player = this.currentPlayer;
    if (player.id !== playerId || player.character.id !== 'base_doc_sid') {
      return { ok: false, error: 'Chỉ Bác Sĩ Sid mới dùng kỹ năng này.' };
    }
    if (player.hp >= player.maxHp) return { ok: false, error: 'Máu đang đầy.' };
    if (uid1 === uid2) return { ok: false, error: 'Cần chọn 2 lá bài khác nhau.' };
    const i1 = player.hand.findIndex((c) => c.uid === uid1);
    const i2 = player.hand.findIndex((c) => c.uid === uid2);
    if (i1 === -1 || i2 === -1) return { ok: false, error: 'Không tìm thấy đủ 2 lá bài.' };
    const [hi, lo] = i1 > i2 ? [i1, i2] : [i2, i1];
    this._discardFromHand(player, hi);
    this._discardFromHand(player, lo);
    player.hp = Math.min(player.maxHp, player.hp + 1);
    this._log(`💊 Bác Sĩ Sid (${player.name}) bỏ 2 lá hồi 1 máu!`);
    return { ok: true };
  }

  playCard(playerId, cardUid, targetId = null, choice = null) {
    if (this.phase !== 'play') return { ok: false, error: 'Không phải pha đánh bài.' };
    const player = this.currentPlayer;
    if (player.id !== playerId) return { ok: false, error: 'Chưa tới lượt của bạn.' };

    const idx = player.hand.findIndex((c) => c.uid === cardUid);
    if (idx === -1) return { ok: false, error: 'Không tìm thấy lá bài trên tay.' };
    const card = player.hand[idx];

    if (card.border === 'blue' || card.border === 'green') {
      if (card.id === 'stockade') {
        const target = this.players.find((p) => p.id === targetId && p.alive);
        if (!target || target.role === 'marshal') {
          return { ok: false, error: 'Không thể giam mục tiêu này.' };
        }
        if (target.inPlay.some((c) => c.id === 'stockade')) {
          return { ok: false, error: 'Tàu này đã bị nhốt Hầm Giam rồi.' };
        }
        player.hand.splice(idx, 1);
        target.inPlay.push(card);
        this._log(`${player.name} nhốt ${target.name} vào Hầm Giam.`);
        return { ok: true };
      }
      if (card.border === 'blue' && card.category !== 'weapon' && player.inPlay.some((c) => c.id === card.id)) {
        return { ok: false, error: 'Không thể lắp 2 lá trang bị trùng tên.' };
      }
      player.hand.splice(idx, 1);
      if (card.category === 'weapon') {
        const oldIdx = player.inPlay.findIndex((c) => c.category === 'weapon');
        if (oldIdx >= 0) this.discardPile.push(...player.inPlay.splice(oldIdx, 1));
      }
      player.inPlay.push(card);
      this._log(`${player.name} trang bị ${card.nameVi}.`);
      return { ok: true };
    }

    if (card.id === 'mail_coach' || card.id === 'express_line') {
      const n = card.id === 'express_line' ? 3 : 2;
      this._discardFromHand(player, idx);
      for (let i = 0; i < n; i++) {
        const drawn = this._drawOne();
        if (drawn) player.hand.push(drawn);
      }
      this._log(`${player.name} dùng ${card.nameVi}, rút ${n} lá.`);
      return { ok: true };
    }

    if (card.id === 'whiskey') {
      if (this.livingPlayers().length <= 2) {
        return { ok: false, error: 'Rượu Rum vô tác dụng khi chỉ còn 2 tàu.' };
      }
      if (player.hp >= player.maxHp) {
        return { ok: false, error: 'Máu đang đầy.' };
      }
      this._discardFromHand(player, idx);
      const heal = player.character.id === 'dc_brawler_joe' ? 2 : 1;
      player.hp = Math.min(player.maxHp, player.hp + heal);
      this._log(`${player.name} uống Rượu Rum (+${heal} máu).`);
      return { ok: true };
    }

    if (card.id === 'watering_hole') {
      this._discardFromHand(player, idx);
      for (const p of this.livingPlayers()) {
        p.hp = Math.min(p.maxHp, p.hp + 1);
      }
      this._log(`${player.name} cập Cảng Nghỉ: tất cả tàu hồi 1 máu.`);
      return { ok: true };
    }

    const isJanetBang = player.character.id === 'base_twin_janet' && card.category === 'defense';
    if (card.id === 'quickdraw' || card.id === 'dc_quickdraw' || isJanetBang) {
      if (!this.canPlayUnlimitedQuickdraw(player) && player.quickdrawUsed >= 1) {
        return { ok: false, error: 'Mỗi lượt chỉ được bắn 1 lần.' };
      }
      const target = this.players.find((p) => p.id === targetId && p.alive && p.id !== player.id);
      if (!target) return { ok: false, error: 'Cần chọn mục tiêu hợp lệ.' };
      const dist = this.getDistance(player.id, target.id);
      const range = this.getAttackRange(player);
      if (dist > range) {
        return { ok: false, error: `Mục tiêu ngoài tầm bắn (khoảng cách ${dist}, tầm ${range}).` };
      }
      this._discardFromHand(player, idx);
      player.quickdrawUsed += 1;
      this.pending = {
        type: 'attack',
        attackerId: player.id,
        targetId: target.id,
        dodgesNeeded: player.character.id === 'base_heavy_slab' ? 2 : 1,
        barrelsLeft: this._barrelCount(target),
      };
      this.phase = 'awaiting_response';
      this._log(`${player.name} Khai Hỏa! vào ${target.name}.`);
      return { ok: true };
    }

    if (card.id === 'volley_fire') {
      this._discardFromHand(player, idx);
      this._log(`${player.name} phóng Loạt Pháo Mạn!`);
      for (const target of this.livingPlayers()) {
        if (target.id === player.id) continue;
        this._autoResolveAoE(target, player, 'dodge');
      }
      this._checkWin();
      return { ok: true };
    }

    if (card.id === 'stampede') {
      this._discardFromHand(player, idx);
      this._log(`${player.name} gọi Kraken Khuấy Động!`);
      for (const target of this.livingPlayers()) {
        if (target.id === player.id) continue;
        this._autoResolveAoE(target, player, 'quickdraw');
      }
      this._checkWin();
      return { ok: true };
    }

    if (card.id === 'duel') {
      const target = this.players.find((p) => p.id === targetId && p.alive && p.id !== player.id);
      if (!target) return { ok: false, error: 'Cần chọn mục tiêu hợp lệ để Đơn Đấu.' };
      this._discardFromHand(player, idx);
      this._log(`${player.name} thách Đơn Đấu Mạn Tàu với ${target.name}!`);
      // Original BANG! Duel: target discards BANG! first, alternating back and forth
      let turn = target;
      let other = player;
      while (true) {
        const fIdx = turn.hand.findIndex((c) => c.id === 'quickdraw' || c.id === 'dc_quickdraw');
        if (fIdx === -1) {
          this._applyDamage(turn, 1, other);
          this._log(`${turn.name} hết lá Khai Hỏa!, thua Đơn Đấu!`);
          break;
        }
        const [used] = turn.hand.splice(fIdx, 1);
        this.discardPile.push(used);
        this._log(`${turn.name} đáp trả Đơn Đấu bằng ${used.nameVi}.`);
        const tmp = turn;
        turn = other;
        other = tmp;
      }
      this._checkWin();
      return { ok: true };
    }

    if (card.id === 'trading_post') {
      this._discardFromHand(player, idx);
      const living = this.livingPlayers();
      const pool = [];
      for (let i = 0; i < living.length; i++) {
        const drawn = this._drawOne();
        if (drawn) pool.push(drawn);
      }
      const startPos = living.findIndex((p) => p.id === player.id);
      for (let offset = 0; offset < living.length && pool.length > 0; offset++) {
        const receiver = living[(startPos + offset) % living.length];
        const picked = pool.shift();
        receiver.hand.push(picked);
        this._log(`Chợ Nổi: ${receiver.name} chọn ${picked.nameVi}.`);
      }
      return { ok: true };
    }

    if (card.id === 'rustle' || card.id === 'snatch') {
      const target = this.players.find((p) => p.id === targetId && p.alive && p.id !== player.id);
      if (!target) return { ok: false, error: 'Cần chọn mục tiêu hợp lệ.' };
      if (card.id === 'snatch' && this.getDistance(player.id, target.id) > 1) {
        return { ok: false, error: 'Móc Câu Cướp chỉ dùng được ở khoảng cách 1 hải lý.' };
      }
      if (target.hand.length === 0 && target.inPlay.length === 0) {
        return { ok: false, error: 'Mục tiêu không có lá bài nào.' };
      }
      this._discardFromHand(player, idx);
      let stolen = null;
      if (choice?.zone === 'inPlay' && choice.cardUid) {
        const eqIdx = target.inPlay.findIndex((c) => c.uid === choice.cardUid);
        if (eqIdx >= 0) [stolen] = target.inPlay.splice(eqIdx, 1);
      } else if (choice?.zone === 'hand' && target.hand.length > 0) {
        const rIdx = Math.floor(Math.random() * target.hand.length);
        [stolen] = target.hand.splice(rIdx, 1);
      }
      if (!stolen) {
        if (target.inPlay.length > 0 && target.hand.length === 0) {
          stolen = target.inPlay.pop();
        } else if (target.hand.length > 0) {
          stolen = target.hand.pop();
        }
      }
      if (card.id === 'snatch') {
        player.hand.push(stolen);
        this._log(`${player.name} giật 1 lá từ ${target.name}.`);
      } else {
        this._recordDiscard(stolen);
        this._log(`${player.name} buộc ${target.name} bỏ ${stolen.nameVi}.`);
      }
      return { ok: true };
    }

    // Core expansion cards (dodge_city / valley_of_shadows)
    if (card.id === 'dc_punch') {
      const target = this.players.find((p) => p.id === targetId && p.alive && p.id !== player.id);
      if (!target || this.getDistance(player.id, target.id) > 1) {
        return { ok: false, error: 'Húc Mũi Tàu chỉ dùng ở khoảng cách 1 hải lý.' };
      }
      this._discardFromHand(player, idx);
      this.pending = { type: 'attack', attackerId: player.id, targetId: target.id, dodgesNeeded: 1, barrelsLeft: this._barrelCount(target) };
      this.phase = 'awaiting_response';
      this._log(`${player.name} Húc Mũi Tàu vào ${target.name}!`);
      return { ok: true };
    }
    if (card.id === 'vos_last_call') {
      if (player.hp >= player.maxHp) return { ok: false, error: 'Máu đang đầy.' };
      this._discardFromHand(player, idx);
      player.hp = Math.min(player.maxHp, player.hp + 1);
      this._log(`${player.name} uống Thùng Rum Cuối (+1 máu).`);
      return { ok: true };
    }
    if (card.id === 'dc_canteen') {
      if (player.hp >= player.maxHp) return { ok: false, error: 'Máu đang đầy.' };
      this._discardFromHand(player, idx);
      player.hp = Math.min(player.maxHp, player.hp + 1);
      this._log(`${player.name} dùng Thùng Nước Ngọt (+1 máu).`);
      return { ok: true };
    }
    if (card.id === 'dc_pony_express') {
      this._discardFromHand(player, idx);
      for (let i = 0; i < 3; i++) { const d = this._drawOne(); if (d) player.hand.push(d); }
      this._log(`${player.name} nhận Thuyền Đưa Thư (+3 lá).`);
      return { ok: true };
    }

    // Fallback for remaining expansion cards
    this._discardFromHand(player, idx);
    this._log(`${player.name} đánh ${card.nameVi}.`);
    return { ok: true };
  }

  useBarrelCheck(playerId) {
    if (this.phase !== 'awaiting_response' || !this.pending || this.pending.targetId !== playerId) {
      return { ok: false, error: 'Không có đòn tấn công cần lật khiên.' };
    }
    const target = this.players.find((p) => p.id === playerId);
    const left = this.pending.barrelsLeft ?? 0;
    if (left <= 0) return { ok: false, error: 'Đã dùng hết lượt lật Vỏ Tàu Bọc Thép.' };
    this.pending.barrelsLeft = left - 1;
    const check = this._drawCheck(target, (ck) => ck?.suit === 'hearts', 'Vỏ Tàu Bọc Thép');
    if (check?.suit === 'hearts') {
      this.pending.dodgesNeeded -= 1;
      this._log(`🛡️ ${target.name} lật ${check.rank}♥ — Vỏ Tàu Bọc Thép đỡ 1 đòn!`);
      if (this.pending.dodgesNeeded <= 0) {
        this.pending = null;
        this.phase = 'play';
      }
      return { ok: true, blocked: true };
    }
    this._log(`${target.name} lật trượt (${check?.rank || '?'}${check?.suit || '?'}) — cần đánh Bẻ Lái!.`);
    return { ok: true, blocked: false };
  }

  respondAttack(playerId, useDodgeCardUid = null) {
    if (this.phase !== 'awaiting_response' || !this.pending) {
      return { ok: false, error: 'Không có đòn tấn công nào cần phản hồi.' };
    }
    if (this.pending.targetId !== playerId) {
      return { ok: false, error: 'Bạn không phải mục tiêu hiện tại.' };
    }
    const target = this.players.find((p) => p.id === playerId);
    const attacker = this.players.find((p) => p.id === this.pending.attackerId);

    if (useDodgeCardUid) {
      const idx = target.hand.findIndex((c) => c.uid === useDodgeCardUid);
      const card = target.hand[idx];
      const valid =
        card &&
        (card.category === 'defense' ||
          (target.character.id === 'base_twin_janet' && card.category === 'attack') ||
          target.character.id === 'dc_mirage_elena');
      if (!valid) return { ok: false, error: 'Lá bài này không dùng để né được.' };
      this._discardFromHand(target, idx);
      if (card.id === 'dc_sidestep') {
        const bonus = this._drawOne();
        if (bonus) target.hand.push(bonus);
        this._log(`${target.name} Bẻ Lái Gắt — rút thêm 1 lá!`);
      }
      this.pending.dodgesNeeded -= 1;
      if (this.pending.dodgesNeeded <= 0) {
        this._log(`${target.name} đã né thành công!`);
        this.pending = null;
        this.phase = 'play';
      }
      return { ok: true };
    }

    // Auto-roll any remaining Barrel / Ironclad Jules checks (supports up to 2 checks!)
    let left = this.pending.barrelsLeft ?? this._barrelCount(target);
    while (left > 0 && this.pending.dodgesNeeded > 0) {
      left -= 1;
      const check = this._drawCheck(target, (ck) => ck?.suit === 'hearts', 'Vỏ Tàu Bọc Thép');
      if (check?.suit === 'hearts') {
        this.pending.dodgesNeeded -= 1;
        this._log(`🛡️ ${target.name} kích hoạt Vỏ Tàu Bọc Thép (lật ${check.rank}♥) né được 1 đòn!`);
        if (this.pending.dodgesNeeded <= 0) {
          this.pending = null;
          this.phase = 'play';
          return { ok: true };
        }
      }
    }

    this._applyDamage(target, 1, attacker);
    this.pending = null;
    this.phase = 'play';
    this._checkWin();
    return { ok: true };
  }

  endTurn(playerId, discardUids = []) {
    if (this.phase !== 'play') return { ok: false, error: 'Không thể kết thúc lượt lúc này.' };
    const player = this.currentPlayer;
    if (player.id !== playerId) return { ok: false, error: 'Chưa tới lượt của bạn.' };

    const handLimit = player.character.id === 'dc_hoarder_sean' ? 10 : player.hp;
    // Discard explicitly selected cards first (BANG! rule: player chooses excess discards)
    if (Array.isArray(discardUids) && discardUids.length > 0) {
      for (const uid of discardUids) {
        if (player.hand.length <= handLimit) break;
        const dIdx = player.hand.findIndex((c) => c.uid === uid);
        if (dIdx >= 0) this._discardFromHand(player, dIdx);
      }
    }
    while (player.hand.length > handLimit) {
      this._recordDiscard(player.hand.pop());
    }
    this._advanceTurnIndex();
    if (this.players[this.turnIndex]?.role === 'marshal') {
      this.roundNumber += 1;
    }
    this.startTurn();
    return { ok: true };
  }

  _autoResolveAoE(target, attacker, neededCategory) {
    // Original BANG!: Gatling (dodge AoE) allows Barrel (Iron Plate) check before spending Missed!
    if (neededCategory === 'dodge') {
      const hasBarrel =
        target.character.id === 'base_ironclad_jules' ||
        target.inPlay.some((c) => c.id === 'iron_plate');
      if (hasBarrel) {
        const check = this._drawCheck(target, (ck) => ck?.suit === 'hearts');
        if (check?.suit === 'hearts') {
          this._log(`${target.name} kích hoạt Vỏ Tàu Bọc Thép (lật Cơ) né Loạt Pháo Mạn!`);
          return;
        }
      }
    }
    const idx = target.hand.findIndex(
      (c) =>
        (neededCategory === 'dodge' && c.category === 'defense') ||
        (neededCategory === 'quickdraw' && (c.id === 'quickdraw' || c.id === 'dc_quickdraw'))
    );
    if (idx >= 0) {
      const [c] = target.hand.splice(idx, 1);
      this.discardPile.push(c);
      this._log(`${target.name} dùng ${c.nameVi} để chống đỡ.`);
    } else {
      this._applyDamage(target, 1, attacker);
    }
  }

  _applyDamage(target, amount, attacker) {
    target.hp -= amount;
    this._log(`${target.name} mất ${amount} máu (còn ${Math.max(0, target.hp)}/${target.maxHp}).`);

    if (target.hp > 0 && target.character.id === 'base_iron_bart') {
      for (let i = 0; i < amount; i++) {
        const c = this._drawOne();
        if (c) target.hand.push(c);
      }
    }

    // Kẻ Sương Mù (El Gringo): each time loses HP from another player's card, draw 1 random card from attacker
    if (target.hp > 0 && target.character.id === 'base_dust_stranger' && attacker && attacker.id !== target.id) {
      for (let i = 0; i < amount && attacker.hand.length > 0; i++) {
        const sIdx = Math.floor(Math.random() * attacker.hand.length);
        const [stolen] = attacker.hand.splice(sIdx, 1);
        target.hand.push(stolen);
        this._log(`🌫️ Kẻ Sương Mù (${target.name}) rút trộm 1 lá từ ${attacker.name}!`);
      }
    }

    if (target.hp <= 0) {
      // Auto-use Whiskey if holding one and >2 players alive
      while (target.hp <= 0 && this.livingPlayers().length > 2) {
        const wIdx = target.hand.findIndex((c) => c.id === 'whiskey');
        if (wIdx === -1) break;
        this._discardFromHand(target, wIdx);
        target.hp += 1;
        this._log(`🍺 ${target.name} kịp uống Rượu Rum tự cứu!`);
      }
    }

    if (target.hp <= 0) {
      target.hp = 0;
      target.alive = false;
      // Quạ Đen (Vulture Sam): takes ALL hand & inPlay cards of any eliminated ship!
      const crowSam = this.livingPlayers().find((p) => p.character.id === 'base_crow_sam' && p.id !== target.id);
      if (crowSam) {
        const loot = [...target.hand, ...target.inPlay];
        crowSam.hand.push(...loot);
        this._log(`🐦 Quạ Đen (${crowSam.name}) thu gom toàn bộ ${loot.length} lá từ tàu chìm ${target.name}!`);
      } else {
        this.discardPile.push(...target.hand, ...target.inPlay);
      }
      target.hand = [];
      target.inPlay = [];
      this._log(`☠️ Chiến hạm ${target.name} đã bị đánh chìm! (Vai trò: ${target.role})`);

      if (attacker && attacker.alive) {
        if (target.role === 'bandit') {
          for (let i = 0; i < 3; i++) {
            const c = this._drawOne();
            if (c) attacker.hand.push(c);
          }
          this._log(`💰 ${attacker.name} nhận thưởng 3 lá vì đánh chìm Hải Tặc.`);
        } else if (target.role === 'deputy' && attacker.role === 'marshal') {
          this.discardPile.push(...attacker.hand, ...attacker.inPlay);
          attacker.hand = [];
          attacker.inPlay = [];
          this._log(`⚠️ Đô Đốc ${attacker.name} bắn nhầm Sĩ Quan — bỏ toàn bộ bài!`);
        }
      }
    }
  }

  _discardFromHand(player, idx) {
    const [card] = player.hand.splice(idx, 1);
    this._recordDiscard(card);
    if (player.hand.length === 0 && player.character.id === 'base_empty_suzy') {
      const drawn = this._drawOne();
      if (drawn) player.hand.push(drawn);
    }
  }

  _advanceTurnIndex() {
    for (let i = 1; i <= this.players.length; i++) {
      const idx = (this.turnIndex + i) % this.players.length;
      if (this.players[idx].alive) {
        this.turnIndex = idx;
        return;
      }
    }
  }

  _nextLivingPlayer(fromIdx) {
    for (let i = 1; i <= this.players.length; i++) {
      const idx = (fromIdx + i) % this.players.length;
      if (this.players[idx].alive) return this.players[idx];
    }
    return null;
  }

  _checkWin() {
    const alive = this.livingPlayers();
    const marshalAlive = alive.some((p) => p.role === 'marshal');
    const banditsAlive = alive.some((p) => p.role === 'bandit');
    const driftersAlive = alive.some((p) => p.role === 'drifter');

    if (!marshalAlive) {
      this.phase = 'finished';
      if (alive.length === 1 && alive[0].role === 'drifter') {
        this.winner = { team: 'drifter', labelVi: 'Lính Đánh Thuê (Corsair) chiến thắng!' };
      } else {
        this.winner = { team: 'bandit', labelVi: 'Hải Tặc (Pirate) chiến thắng!' };
      }
      this._log(`🏆 ${this.winner.labelVi}`);
    } else if (!banditsAlive && !driftersAlive) {
      this.phase = 'finished';
      this.winner = { team: 'law', labelVi: 'Đô Đốc & Sĩ Quan Hải Quân chiến thắng!' };
      this._log(`🏆 ${this.winner.labelVi}`);
    }
  }

  getPublicState(viewerId = null) {
    return {
      phase: this.phase,
      roundNumber: this.roundNumber,
      turnPlayerId: this.currentPlayer?.id,
      pending: this.pending,
      winner: this.winner,
      enabledExpansions: [...this.enabledExpansions],
      activeEvent: this.activeEvent,
      activeStation: this.activeStation,
      activeRailcars: this.activeRailcars,
      deckCount: this.deck.length,
      discardCount: this.discardPile.length,
      lastCheck: this.lastCheck,
      lastDiscard: this.lastDiscard,
      lastShuffleAt: this.lastShuffleAt,
      log: this.log.slice(-15),
      players: this.players.map((p) => ({
        id: p.id,
        name: p.name,
        isBot: p.isBot,
        seat: p.seat,
        role: !p.alive || p.role === 'marshal' || p.id === viewerId || this.phase === 'finished' ? p.role : 'hidden',
        character: p.character,
        hp: p.hp,
        maxHp: p.maxHp,
        alive: p.alive,
        handCount: p.hand.length,
        hand: p.id === viewerId ? p.hand : [],
        inPlay: p.inPlay,
        gold: p.gold,
        fame: p.fame,
        isLegend: p.isLegend,
      })),
    };
  }
}
