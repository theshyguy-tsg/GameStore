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
    this.checkHistory = [];
    this.lastDiscard = [];
    this.lastShuffleAt = 0;

    this.deck = this._buildDeck();
    this.players = this._setupPlayers(players);
    this._setupExpansionModules();

    const marshalIndex = this.players.findIndex((p) => p.role === 'marshal');
    if (marshalIndex < 0) {
      throw new Error('Lỗi chia vai: không tìm thấy Đô Đốc (marshal).');
    }
    this.turnIndex = marshalIndex;
    this.turnDirection = 1; // +1 = clockwise (default)
    this.roundAnchorSeat = marshalIndex;
    this.firstPlayerId = this.players[marshalIndex].id;
    this.isFirstTurn = true;
    this._log(`Ván đấu bắt đầu! (${this.players.length} người chơi, ${this.enabledExpansions.size} gói nội dung). Đô Đốc ${this.players[marshalIndex].name} đi trước!`);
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
      const instances = Array.isArray(cardDef.instances) && cardDef.instances.length > 0 ? cardDef.instances : null;
      const count = instances ? instances.length : (cardDef.count || 1);
      for (let i = 0; i < count; i++) {
        const inst = instances ? instances[i] : null;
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
          suit: inst?.suit || SUITS[suitIdx % SUITS.length],
          rank: inst?.rank || RANKS[(suitIdx * 3 + Math.floor(suitIdx / 4)) % RANKS.length],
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
      if (c1) this._recordDiscard(c1);
      if (c2) this._recordDiscard(c2);
      chosen = isGood(c1) ? c1 : (isGood(c2) ? c2 : c1);
      this._log(`🍀 ${player.name} (May Mắn) lật 2 lá và chọn ${chosen?.rank || ''}${chosen?.suit || ''}.`);
      this._emitSkillTrigger(player, 'Lật 2 lá vận mệnh', `Chọn ${chosen?.rank || ''}${chosen?.suit || ''}`, 'luck');
    } else if (c1) {
      this._recordDiscard(c1);
    }
    if (chosen) {
      const entry = {
        at: Date.now(),
        playerId: player?.id || null,
        playerName: player?.name || '',
        source: sourceLabel,
        rank: chosen.rank,
        suit: chosen.suit,
        ok: Boolean(isGood(chosen)),
      };
      this.lastCheck = entry;
      this.checkHistory = [entry, ...(this.checkHistory || [])].slice(0, 5);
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
      {
        id: card.id,
        uid: card.uid,
        nameVi: card.nameVi,
        suit: card.suit,
        rank: card.rank,
        category: card.category,
        border: card.border,
        range: card.range || null,
        descriptionVi: card.descriptionVi || '',
      },
      ...this.lastDiscard,
    ].slice(0, 3);
  }

  _barrelCount(player) {
    let n = 0;
    if (player.character.id === 'base_ironclad_jules') n += 1;
    if (player.inPlay.some((c) => c.id === 'iron_plate' || c.id === 'dc_iron_plate')) n += 1;
    return n;
  }

  _isQuickdrawCardFor(player, card) {
    if (!card) return false;
    if (card.id === 'quickdraw' || card.id === 'dc_quickdraw') return true;
    return player?.character?.id === 'base_twin_janet' && card.category === 'defense';
  }

  _isDefenseCardFor(player, card) {
    if (!card) return false;
    if (card.category === 'defense') return true;
    // Original BANG! Calamity Janet (Janet Hai Nòng): swaps ONLY Khai Hỏa! <-> Bẻ Lái! (never Đơn Đấu!)
    if (player?.character?.id === 'base_twin_janet' && (card.id === 'quickdraw' || card.id === 'dc_quickdraw')) return true;
    return false;
  }

  _emitSkillTrigger(player, titleVi, detailVi = '', kind = 'passive') {
    if (!player) return;
    this._skillSeq = (this._skillSeq || 0) + 1;
    this.lastSkillTrigger = {
      id: `${this._skillSeq}_${Date.now()}`,
      playerId: player.id,
      playerName: player.name,
      characterId: player.character?.id || null,
      characterName: player.character?.name || player.name,
      titleVi,
      detailVi,
      kind,
      at: Date.now(),
    };
  }

  _recordHostility(attacker, target) {
    if (!attacker || !target || attacker.id === target.id) return;
    if (!this.hostilityToMarshal) this.hostilityToMarshal = {};
    const cur = this.hostilityToMarshal[attacker.id] || 0;
    if (target.role === 'marshal') {
      // Attacking the public Đô Đốc strongly reveals Pirate/Hostile behavior
      this.hostilityToMarshal[attacker.id] = Math.min(10, cur + 3);
    } else if ((this.hostilityToMarshal[target.id] || 0) >= 2) {
      // Attacking someone already hostile to Đô Đốc looks like Law/Deputy behavior
      this.hostilityToMarshal[attacker.id] = Math.max(-6, cur - 1);
    }
  }

  _checkSuzyEmpty(player) {
    if (player && player.alive && player.hand.length === 0 && player.character?.id === 'base_empty_suzy') {
      const drawn = this._drawOne();
      if (drawn) {
        player.hand.push(drawn);
        this._log(`⚡ Suzy Nhanh Tay (${player.name}) hết bài — rút ngay 1 lá!`);
        this._emitSkillTrigger(player, 'Hết bài +1 lá', 'Rút ngay 1 lá từ chồng bài', 'draw');
      }
    }
  }

  _drawMany(count) {
    const cards = [];
    for (let i = 0; i < count; i++) {
      const c = this._drawOne();
      if (c) cards.push(c);
    }
    return cards;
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

  startTurn(drawChoice = null) {
    if (this.phase === 'finished') return;
    const player = this.currentPlayer;
    if (!player.alive) {
      this._advanceTurnIndex();
      return this.startTurn();
    }

    if (player.role === 'marshal' && this.eventDeck.length > 0 && this.roundNumber >= 2) {
      this.activeEvent = this.eventDeck.pop();
      this._log(`Sự kiện vòng ${this.roundNumber}: ${this.activeEvent.nameVi} — ${this.activeEvent.descriptionVi}`);
    }

    player.quickdrawUsed = 0;

    // Delay check: Powder Keg (Mìn Biển) — always BEFORE Stockade per BANG! rules
    const kegIdx = player.inPlay.findIndex((c) => c.id === 'powder_keg');
    if (kegIdx >= 0) {
      const isBoom = (ck) => ck && ck.suit === 'spades' && ['2', '3', '4', '5', '6', '7', '8', '9'].includes(ck.rank);
      const check = this._drawCheck(player, (ck) => !isBoom(ck), 'Mìn Biển');
      const exploded = isBoom(check);
      const [keg] = player.inPlay.splice(kegIdx, 1);
      if (exploded) {
        this._recordDiscard(keg);
        this._log(`💥 Mìn Biển phát nổ trước mặt ${player.name}! (-3 máu)`);
        const dmgRes = this._applyDamage(player, 3, null, { resumeAfter: 'post_keg' });
        if (dmgRes?.savedPending) return;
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

    this._continueTurnAfterKeg(player, drawChoice);
  }

  _continueTurnAfterKeg(player, drawChoice = null) {
    if (this.phase === 'finished') return;
    if (!player.alive) {
      this._checkWin();
      if (this.phase !== 'finished') {
        this._advanceTurnIndex();
        this.startTurn();
      }
      return;
    }

    // Delay check: Stockade (Hầm Giam)
    const jailIdx = player.inPlay.findIndex((c) => c.id === 'stockade');
    if (jailIdx >= 0) {
      const [jail] = player.inPlay.splice(jailIdx, 1);
      this._recordDiscard(jail);
      const check = this._drawCheck(player, (ck) => ck?.suit === 'hearts', 'Hầm Giam');
      if (check?.suit !== 'hearts') {
        this._log(`🔒 ${player.name} bị giam dưới Hầm Giam (lật ${check?.suit || '?'}) và mất lượt!`);
        this._advanceTurnIndex();
        return this.startTurn();
      }
      this._log(`🔓 ${player.name} thoát khỏi Hầm Giam nhờ lá Cơ!`);
    }

    // Draw phase with ALL base captain draw abilities (even on Đô Đốc's Turn 1!)
    this.isFirstTurn = false;
    const cid = player.character.id;

    // Interactive draw choices for human players (Carl Hoa Tiêu, Pedro Nhặt Xác, Jesse Móc Túi)
    if (!player.isBot && !drawChoice) {
      if (cid === 'base_sharp_carl') {
        const peek = this._drawMany(3);
        if (peek.length === 3) {
          this.pending = {
            type: 'draw_carl',
            targetId: player.id,
            cards: peek,
          };
          this.phase = 'awaiting_response';
          this._log(`🧭 Carl Hoa Tiêu (${player.name}) đang xem 3 lá đầu để chọn trả 1 lá lên đỉnh...`);
          return;
        }
        player.hand.push(...peek);
        this.phase = 'play';
        this._log(`Lượt của ${player.name} (rút ${peek.length} lá).`);
        return;
      }
      if (cid === 'base_vulture_pedro' && this.discardPile.length > 0) {
        const top = this.discardPile[this.discardPile.length - 1];
        this.pending = {
          type: 'draw_pedro',
          targetId: player.id,
          topDiscard: { uid: top.uid, id: top.id, nameVi: top.nameVi, suit: top.suit, rank: top.rank },
        };
        this.phase = 'awaiting_response';
        this._log(`🪝 Pedro Nhặt Xác (${player.name}) đang chọn nhặt chồng bỏ hay rút chồng bài...`);
        return;
      }
      if (cid === 'base_pickpocket_jesse') {
        const victims = this.livingPlayers().filter((p) => p.id !== player.id && p.hand.length > 0);
        if (victims.length > 0) {
          this.pending = {
            type: 'draw_jesse',
            targetId: player.id,
            candidates: victims.map((v) => ({ id: v.id, name: v.name, handCount: v.hand.length })),
          };
          this.phase = 'awaiting_response';
          this._log(`🎭 Jesse Móc Túi (${player.name}) đang chọn mục tiêu rút lá đầu tiên...`);
          return;
        }
      }
    }

    let drawnLog = '2 lá';
    if (cid === 'base_sharp_carl') {
      // Carl Hoa Tiêu (Kit Carlson): look at top 3, keep 2, put 1 chosen back on top
      const peek = this._drawMany(3);
      if (peek.length === 3) {
        const retIdx = Number.isInteger(drawChoice?.carlReturnIdx)
          ? Math.max(0, Math.min(2, drawChoice.carlReturnIdx))
          : 2;
        const [putBack] = peek.splice(retIdx, 1);
        this.deck.push(putBack);
        player.hand.push(...peek);
        drawnLog = `${peek.length} lá (xem 3 trả 1)`;
      } else {
        player.hand.push(...peek);
        drawnLog = `${peek.length} lá`;
      }
    } else if (cid === 'base_vulture_pedro' && this.discardPile.length > 0 && drawChoice?.pedroFromDiscard !== false) {
      // Pedro Nhặt Xác (Pedro Ramirez): 1st card from top of discard pile, 2nd from deck (opt-out supported)
      player.hand.push(this.discardPile.pop());
      this._syncLastDiscardFromPile();
      const second = this._drawOne();
      if (second) player.hand.push(second);
      drawnLog = second ? '1 lá từ chồng bỏ + 1 lá rút' : '1 lá từ chồng bỏ';
    } else if (cid === 'base_pickpocket_jesse') {
      // Jesse Móc Túi (Jesse Jones): 1st card from chosen (or random) living player's hand
      const victims = this.livingPlayers().filter((p) => p.id !== player.id && p.hand.length > 0);
      const chosenVictim = drawChoice?.jesseTargetId
        ? victims.find((p) => p.id === drawChoice.jesseTargetId)
        : null;
      if (victims.length > 0 && drawChoice?.jesseFromDeck !== true) {
        const victim = chosenVictim || victims[Math.floor(Math.random() * victims.length)];
        const stealIdx = Math.floor(Math.random() * victim.hand.length);
        const [stolen] = victim.hand.splice(stealIdx, 1);
        player.hand.push(stolen);
        this._checkSuzyEmpty(victim);
        const second = this._drawOne();
        if (second) player.hand.push(second);
        drawnLog = second ? `1 lá móc túi từ ${victim.name} + 1 lá rút` : `1 lá móc túi từ ${victim.name}`;
      } else {
        const drawn = this._drawMany(2);
        player.hand.push(...drawn);
        drawnLog = `${drawn.length} lá`;
      }
    } else if (cid === 'base_ace_jack') {
      // Jack Bài Át (Black Jack): flip 2nd card; if Hearts or Diamonds, draw +1 extra
      const drawn = this._drawMany(2);
      player.hand.push(...drawn);
      const c2 = drawn[1];
      if (c2 && (c2.suit === 'hearts' || c2.suit === 'diamonds')) {
        const bonus = this._drawOne();
        if (bonus) player.hand.push(bonus);
        drawnLog = `${drawn.length + (bonus ? 1 : 0)} lá (lật ${c2.rank}${c2.suit === 'hearts' ? '♥' : '♦'} đỏ!)`;
        this._emitSkillTrigger(player, 'Lá đỏ +1 lá', `Lật ${c2.rank}${c2.suit === 'hearts' ? '♥' : '♦'} rút thêm 1 lá`, 'draw');
      } else {
        drawnLog = `${drawn.length} lá`;
      }
    } else {
      const drawCount = cid === 'dc_nimble_pete' ? 3 : 2;
      const drawn = this._drawMany(drawCount);
      player.hand.push(...drawn);
      drawnLog = `${drawn.length} lá`;
    }
    this.phase = 'play';
    this._log(`Lượt của ${player.name} (rút ${drawnLog}).`);
  }

  _syncLastDiscardFromPile() {
    this.lastDiscard = this.discardPile
      .slice(-3)
      .reverse()
      .map((c) => ({ id: c.id, nameVi: c.nameVi, suit: c.suit, rank: c.rank }));
  }

  resolveDrawChoice(playerId, choice = {}) {
    if (this.phase !== 'awaiting_response' || !this.pending || this.pending.targetId !== playerId) {
      return { ok: false, error: 'Không có lựa chọn rút bài đang chờ.' };
    }
    const pType = this.pending.type;
    if (!['draw_carl', 'draw_pedro', 'draw_jesse'].includes(pType)) {
      return { ok: false, error: 'Hành động rút bài không hợp lệ.' };
    }
    const player = this.players.find((p) => p.id === playerId && p.alive);
    if (!player) return { ok: false, error: 'Không tìm thấy người chơi.' };

    if (pType === 'draw_carl') {
      const peek = this.pending.cards || [];
      let retIdx = Number.isInteger(choice.returnIndex) ? choice.returnIndex : -1;
      if (retIdx < 0 && choice.returnUid) {
        retIdx = peek.findIndex((c) => c.uid === choice.returnUid);
      }
      if (retIdx < 0 || retIdx >= peek.length) retIdx = peek.length - 1;
      const [putBack] = peek.splice(retIdx, 1);
      if (putBack) this.deck.push(putBack);
      player.hand.push(...peek);
      this.pending = null;
      this.phase = 'play';
      this._log(`Lượt của ${player.name} (Carl Hoa Tiêu giữ ${peek.length} lá, trả 1 lá lên đỉnh).`);
      return { ok: true };
    }

    if (pType === 'draw_pedro') {
      const fromDiscard = choice.fromDiscard !== false && this.discardPile.length > 0;
      if (fromDiscard) {
        const picked = this.discardPile.pop();
        this._syncLastDiscardFromPile();
        if (picked) player.hand.push(picked);
        const second = this._drawOne();
        if (second) player.hand.push(second);
        this._log(`Lượt của ${player.name} (Pedro nhặt ${picked?.nameVi || '1 lá'} từ chồng bỏ + rút 1 lá).`);
      } else {
        const drawn = this._drawMany(2);
        player.hand.push(...drawn);
        this._log(`Lượt của ${player.name} (Pedro chọn rút ${drawn.length} lá từ chồng bài).`);
      }
      this.pending = null;
      this.phase = 'play';
      return { ok: true };
    }

    if (pType === 'draw_jesse') {
      const victim = choice.fromDeck
        ? null
        : this.livingPlayers().find((p) => p.id === choice.targetId && p.id !== player.id && p.hand.length > 0);
      if (victim) {
        const stealIdx = Math.floor(Math.random() * victim.hand.length);
        const [stolen] = victim.hand.splice(stealIdx, 1);
        player.hand.push(stolen);
        this._checkSuzyEmpty(victim);
        const second = this._drawOne();
        if (second) player.hand.push(second);
        this._log(`Lượt của ${player.name} (Jesse móc 1 lá từ ${victim.name} + rút 1 lá).`);
      } else {
        const drawn = this._drawMany(2);
        player.hand.push(...drawn);
        this._log(`Lượt của ${player.name} (Jesse chọn rút ${drawn.length} lá từ chồng bài).`);
      }
      this.pending = null;
      this.phase = 'play';
      return { ok: true };
    }
    return { ok: false, error: 'Loại rút bài không xác định.' };
  }

  useSidHeal(playerId, uid1, uid2) {
    if (this.phase === 'finished') return { ok: false, error: 'Ván đấu đã kết thúc.' };
    const player = this.players.find((p) => p.id === playerId && p.alive);
    if (!player || player.character.id !== 'base_doc_sid') {
      return { ok: false, error: 'Chỉ Bác Sĩ Sid mới dùng kỹ năng này.' };
    }
    // Original BANG! Sid Ketchum: may discard 2 cards to regain 1 HP AT ANY TIME (including out-of-turn or at 0 HP!)
    if (player.hp >= player.maxHp) return { ok: false, error: 'Máu đang đầy.' };
    if (uid1 === uid2) return { ok: false, error: 'Cần chọn 2 lá bài khác nhau.' };
    const i1 = player.hand.findIndex((c) => c.uid === uid1);
    const i2 = player.hand.findIndex((c) => c.uid === uid2);
    if (i1 === -1 || i2 === -1) return { ok: false, error: 'Không tìm thấy đủ 2 lá bài.' };
    const [hi, lo] = i1 > i2 ? [i1, i2] : [i2, i1];
    this._discardFromHand(player, hi);
    this._discardFromHand(player, lo);
    player.hp = Math.min(player.maxHp, player.hp + 1);
    this._log(`💊 Bác Sĩ Sid (${player.name}) bỏ 2 lá hồi 1 máu! (${player.hp}/${player.maxHp})`);
    this._emitSkillTrigger(player, 'Vá tàu +1 máu', 'Bỏ 2 lá hồi 1 máu', 'heal');

    // If Sid just saved themselves during a lethal save_death window and reached >= 1 HP, resolve survival!
    if (this.phase === 'awaiting_response' && this.pending?.type === 'save_death' && this.pending.targetId === player.id) {
      if (player.hp >= 1) {
        this._completeSaveDeathWindow(player);
      } else {
        this.pending.needed = 1 - player.hp;
        this.pending.canRum = this.livingPlayers().length > 2 && player.hand.some((c) => c.id === 'whiskey');
        this.pending.canSid = player.character.id === 'base_doc_sid' && player.hand.length >= 2;
        if (!this._canPlayerSelfSave(player)) {
          this._completeSaveDeathWindow(player);
        }
      }
    }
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
        this._checkSuzyEmpty(player);
        this._log(`${player.name} nhốt ${target.name} vào Hầm Giam.`);
        return { ok: true };
      }
      if (card.border === 'blue' && card.category !== 'weapon' && player.inPlay.some((c) => c.id === card.id)) {
        return { ok: false, error: 'Không thể lắp 2 lá trang bị trùng tên.' };
      }
      player.hand.splice(idx, 1);
      if (card.category === 'weapon') {
        const oldIdx = player.inPlay.findIndex((c) => c.category === 'weapon');
        if (oldIdx >= 0) {
          const [oldW] = player.inPlay.splice(oldIdx, 1);
          this._recordDiscard(oldW);
        }
      }
      player.inPlay.push(card);
      this._checkSuzyEmpty(player);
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
      const targets = this._clockwiseOtherLiving(player.id);
      if (targets.length > 0) {
        const first = targets[0];
        this.pending = {
          type: 'aoe_dodge',
          attackerId: player.id,
          targetId: first.id,
          queue: targets.slice(1).map((p) => p.id),
          dodgesNeeded: 1,
          barrelsLeft: this._barrelCount(first),
        };
        this.phase = 'awaiting_response';
      }
      return { ok: true };
    }

    if (card.id === 'stampede') {
      this._discardFromHand(player, idx);
      this._log(`${player.name} gọi Kraken Khuấy Động!`);
      const targets = this._clockwiseOtherLiving(player.id);
      if (targets.length > 0) {
        const first = targets[0];
        this.pending = {
          type: 'aoe_quickdraw',
          attackerId: player.id,
          targetId: first.id,
          queue: targets.slice(1).map((p) => p.id),
          dodgesNeeded: 1,
          barrelsLeft: 0,
        };
        this.phase = 'awaiting_response';
      }
      return { ok: true };
    }

    if (card.id === 'duel') {
      const target = this.players.find((p) => p.id === targetId && p.alive && p.id !== player.id);
      if (!target) return { ok: false, error: 'Cần chọn mục tiêu hợp lệ để Đơn Đấu.' };
      this._discardFromHand(player, idx);
      this._log(`${player.name} thách Đơn Đấu Mạn Tàu với ${target.name}!`);
      // Interactive BANG! Duel: target must discard Khai Hỏa! first, alternating back and forth
      this.pending = {
        type: 'duel',
        attackerId: player.id,
        challengerId: player.id,
        targetId: target.id,
        otherId: player.id,
        dodgesNeeded: 1,
        barrelsLeft: 0,
      };
      this.phase = 'awaiting_response';
      return { ok: true };
    }

    if (card.id === 'trading_post') {
      this._discardFromHand(player, idx);
      const living = this.livingPlayers();
      const startPos = living.findIndex((p) => p.id === player.id);
      const order = living.map((_, offset) => living[(startPos + offset) % living.length]);
      const pool = this._drawMany(order.length);
      if (pool.length > 0 && order.length > 0) {
        this.pending = {
          type: 'trading_post',
          attackerId: player.id,
          targetId: order[0].id,
          queue: order.slice(1).map((p) => p.id),
          pool,
          dodgesNeeded: 0,
          barrelsLeft: 0,
        };
        this.phase = 'awaiting_response';
        this._log(`⚓ Chợ Nổi mở cửa (${pool.length} lá) — ${order[0].name} chọn trước!`);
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
      let fromHand = false;
      if (choice?.zone === 'inPlay' && choice.cardUid) {
        const eqIdx = target.inPlay.findIndex((c) => c.uid === choice.cardUid);
        if (eqIdx >= 0) [stolen] = target.inPlay.splice(eqIdx, 1);
      } else if (choice?.zone === 'hand' && target.hand.length > 0) {
        const rIdx = Math.floor(Math.random() * target.hand.length);
        [stolen] = target.hand.splice(rIdx, 1);
        fromHand = true;
      }
      if (!stolen) {
        if (target.inPlay.length > 0 && target.hand.length === 0) {
          stolen = target.inPlay.pop();
        } else if (target.hand.length > 0) {
          stolen = target.hand.pop();
          fromHand = true;
        }
      }
      if (fromHand) this._checkSuzyEmpty(target);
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

    // Reject unsupported expansion cards cleanly instead of silently discarding them!
    return { ok: false, error: `Lá "${card.nameVi || card.id}" chưa được hỗ trợ trong luật hiện tại.` };
  }

  _clockwiseOtherLiving(fromPlayerId) {
    const startIdx = this.players.findIndex((p) => p.id === fromPlayerId);
    const out = [];
    if (startIdx === -1) return out;
    for (let step = 1; step < this.players.length; step++) {
      const cand = this.players[(startIdx + step) % this.players.length];
      if (cand.alive && cand.id !== fromPlayerId) out.push(cand);
    }
    return out;
  }

  _advancePendingQueue() {
    if (!this.pending || !Array.isArray(this.pending.queue)) {
      this.pending = null;
      if (this.phase !== 'finished') this.phase = 'play';
      return;
    }
    while (this.pending.queue.length > 0) {
      const nextId = this.pending.queue.shift();
      const nextP = this.players.find((p) => p.id === nextId && p.alive);
      if (!nextP) continue;
      if (this.pending.type === 'trading_post' && (!this.pending.pool || this.pending.pool.length === 0)) {
        break;
      }
      this.pending.targetId = nextP.id;
      this.pending.dodgesNeeded = this.pending.type === 'trading_post' ? 0 : 1;
      this.pending.barrelsLeft = this.pending.type === 'aoe_dodge' ? this._barrelCount(nextP) : 0;
      this.phase = 'awaiting_response';
      return;
    }
    // Discard any leftover cards in trading_post pool if someone died mid-pick
    if (this.pending.type === 'trading_post' && Array.isArray(this.pending.pool)) {
      for (const rem of this.pending.pool) this._recordDiscard(rem);
    }
    this.pending = null;
    if (this.phase !== 'finished') this.phase = 'play';
  }

  useBarrelCheck(playerId) {
    if (this.phase !== 'awaiting_response' || !this.pending || this.pending.targetId !== playerId) {
      return { ok: false, error: 'Không có đòn tấn công cần lật khiên.' };
    }
    if (this.pending.type !== 'attack' && this.pending.type !== 'aoe_dodge') {
      return { ok: false, error: 'Không thể lật Vỏ Tàu Bọc Thép cho hiệu ứng này.' };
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
        if (this.pending.type === 'aoe_dodge') this._advancePendingQueue();
        else {
          this.pending = null;
          this.phase = 'play';
        }
      }
      return { ok: true, blocked: true };
    }
    this._log(`${target.name} lật trượt (${check?.rank || '?'}${check?.suit || '?'}) — cần đánh Bẻ Lái!.`);
    return { ok: true, blocked: false };
  }

  forceResolvePendingTimeout() {
    if (this.phase !== 'awaiting_response' || !this.pending) return { ok: false };
    const pType = this.pending.type;
    if (pType === 'draw_carl') return this.resolveDrawChoice(this.pending.targetId, { returnIndex: 2 });
    if (pType === 'draw_pedro') return this.resolveDrawChoice(this.pending.targetId, { fromDiscard: true });
    if (pType === 'draw_jesse') {
      const firstCand = this.pending.candidates?.[0];
      return this.resolveDrawChoice(this.pending.targetId, firstCand ? { targetId: firstCand.id } : { fromDeck: true });
    }
    if (pType === 'save_death') {
      // On timeout during death-save, auto-drink Rum if legally able, otherwise accept defeat
      const target = this.players.find((p) => p.id === this.pending.targetId);
      if (target && this.livingPlayers().length > 2) {
        const rum = target.hand.find((c) => c.id === 'whiskey');
        if (rum) {
          const r = this.respondSaveDeath(target.id, 'use_rum', { cardUid: rum.uid });
          if (this.pending?.type === 'save_death') return this.forceResolvePendingTimeout();
          return r;
        }
      }
      return this.respondSaveDeath(this.pending.targetId, 'accept_death');
    }
    return this.respondAttack(this.pending.targetId, null, true);
  }

  respondAttack(playerId, useCardUid = null, skipBarrel = false) {
    if (this.phase !== 'awaiting_response' || !this.pending) {
      return { ok: false, error: 'Không có hành động nào cần phản hồi.' };
    }
    if (this.pending.targetId !== playerId) {
      return { ok: false, error: 'Bạn không phải mục tiêu hiện tại.' };
    }
    const target = this.players.find((p) => p.id === playerId);
    const attacker = this.players.find((p) => p.id === this.pending.attackerId);
    const pType = this.pending.type;

    // 1. Interactive Trading Post (Chợ Nổi): pick 1 card from revealed pool
    if (pType === 'trading_post') {
      const pool = this.pending.pool || [];
      let pIdx = useCardUid ? pool.findIndex((c) => c.uid === useCardUid) : 0;
      if (pIdx < 0) pIdx = 0;
      if (pool.length > 0) {
        const [picked] = pool.splice(pIdx, 1);
        target.hand.push(picked);
        this._log(`⚓ Chợ Nổi: ${target.name} chọn ${picked.nameVi}.`);
      }
      this._advancePendingQueue();
      return { ok: true };
    }

    // 2. Interactive Duel (Đơn Đấu): discard Khai Hỏa! to pass back, or concede for 1 damage
    if (pType === 'duel') {
      const other = this.players.find((p) => p.id === this.pending.otherId);
      if (useCardUid) {
        const idx = target.hand.findIndex((c) => c.uid === useCardUid);
        const card = target.hand[idx];
        if (!card || !this._isQuickdrawCardFor(target, card)) {
          return { ok: false, error: 'Cần dùng lá Khai Hỏa! để đáp trả Đơn Đấu.' };
        }
        this._discardFromHand(target, idx);
        this._log(`⚔️ ${target.name} đáp trả Đơn Đấu bằng ${card.nameVi}!`);
        this.pending.targetId = other.id;
        this.pending.otherId = target.id;
        return { ok: true };
      }
      // Official BANG! FAQ: if Deputy challenges Sheriff to a Duel and Deputy loses, Sheriff is NOT penalized!
      const duelKiller = (target.role === 'deputy' && other?.role === 'marshal' && target.id === this.pending.challengerId)
        ? null
        : other;
      this._log(`⚔️ ${target.name} thua Đơn Đấu (-1 máu)!`);
      const dmgRes = this._applyDamage(target, 1, duelKiller, { resumeAfter: 'clear' });
      if (dmgRes?.savedPending) return { ok: true };
      this.pending = null;
      this.phase = 'play';
      this._checkWin();
      return { ok: true };
    }

    // 3. Interactive Kraken (aoe_quickdraw): discard Khai Hỏa! or take 1 damage, then advance queue
    if (pType === 'aoe_quickdraw') {
      if (useCardUid) {
        const idx = target.hand.findIndex((c) => c.uid === useCardUid);
        const card = target.hand[idx];
        if (!card || !this._isQuickdrawCardFor(target, card)) {
          return { ok: false, error: 'Cần đánh lá Khai Hỏa! để đẩy lùi Kraken.' };
        }
        this._discardFromHand(target, idx);
        this._log(`🐙 ${target.name} dùng ${card.nameVi} đẩy lùi Kraken!`);
      } else {
        const savedQueuePending = { ...this.pending };
        const dmgRes = this._applyDamage(target, 1, attacker, { resumeAfter: 'advance_queue', resumePending: savedQueuePending });
        if (dmgRes?.savedPending) return { ok: true };
        this._checkWin();
      }
      if (this.phase !== 'finished') this._advancePendingQueue();
      else this.pending = null;
      return { ok: true };
    }

    // 4. Direct Attack or Loạt Pháo Mạn (aoe_dodge): dodge with Bẻ Lái! (or Elena/Janet) or take 1 damage
    if (useCardUid) {
      const idx = target.hand.findIndex((c) => c.uid === useCardUid);
      const card = target.hand[idx];
      const valid =
        card &&
        (this._isDefenseCardFor(target, card) || target.character.id === 'dc_mirage_elena');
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
        if (pType === 'aoe_dodge') this._advancePendingQueue();
        else {
          this.pending = null;
          this.phase = 'play';
        }
      }
      return { ok: true };
    }

    // Auto-roll remaining Barrel / Ironclad Jules checks unless player explicitly chose "Nhận 1 máu" / timeout
    let left = skipBarrel ? 0 : (this.pending.barrelsLeft ?? this._barrelCount(target));
    while (left > 0 && this.pending.dodgesNeeded > 0) {
      left -= 1;
      const check = this._drawCheck(target, (ck) => ck?.suit === 'hearts', 'Vỏ Tàu Bọc Thép');
      if (check?.suit === 'hearts') {
        this.pending.dodgesNeeded -= 1;
        this._log(`🛡️ ${target.name} kích hoạt Vỏ Tàu Bọc Thép (lật ${check.rank}♥) né được 1 đòn!`);
        if (this.pending.dodgesNeeded <= 0) {
          if (pType === 'aoe_dodge') this._advancePendingQueue();
          else {
            this.pending = null;
            this.phase = 'play';
          }
          return { ok: true };
        }
      }
    }

    const savedQueuePending = pType === 'aoe_dodge' ? { ...this.pending } : null;
    const dmgRes = this._applyDamage(target, 1, attacker, {
      resumeAfter: pType === 'aoe_dodge' ? 'advance_queue' : 'clear',
      resumePending: savedQueuePending,
    });
    if (dmgRes?.savedPending) return { ok: true };
    this._checkWin();
    if (this.phase === 'finished') {
      this.pending = null;
    } else if (pType === 'aoe_dodge') {
      this._advancePendingQueue();
    } else {
      this.pending = null;
      this.phase = 'play';
    }
    return { ok: true };
  }

  respondSaveDeath(playerId, action = 'accept_death', payload = {}) {
    if (this.phase !== 'awaiting_response' || this.pending?.type !== 'save_death' || this.pending.targetId !== playerId) {
      return { ok: false, error: 'Không có trạng thái tự cứu đang chờ.' };
    }
    const target = this.players.find((p) => p.id === playerId && p.alive);
    if (!target) return { ok: false, error: 'Không tìm thấy người chơi.' };

    if (action === 'use_rum') {
      if (this.livingPlayers().length <= 2) {
        return { ok: false, error: 'Rượu Rum vô tác dụng khi chỉ còn 2 tàu.' };
      }
      const idx = payload.cardUid
        ? target.hand.findIndex((c) => c.uid === payload.cardUid && c.id === 'whiskey')
        : target.hand.findIndex((c) => c.id === 'whiskey');
      if (idx === -1) return { ok: false, error: 'Bạn không có lá Rượu Rum nào trên tay.' };
      this._discardFromHand(target, idx);
      const heal = target.character.id === 'dc_brawler_joe' ? 2 : 1;
      target.hp = Math.min(target.maxHp, target.hp + heal);
      this._log(`🍺 ${target.name} kịp uống Rượu Rum tự cứu (+${heal} máu -> ${target.hp}/${target.maxHp})!`);
      if (target.hp >= 1) {
        this._completeSaveDeathWindow(target);
      } else {
        this.pending.needed = 1 - target.hp;
        this.pending.canRum = this.livingPlayers().length > 2 && target.hand.some((c) => c.id === 'whiskey');
        this.pending.canSid = target.character.id === 'base_doc_sid' && target.hand.length >= 2;
        if (!this._canPlayerSelfSave(target)) {
          this._completeSaveDeathWindow(target);
        }
      }
      return { ok: true };
    }

    if (action === 'use_sid') {
      return this.useSidHeal(playerId, payload.uid1, payload.uid2);
    }

    // Player declined self-save (or timed out without Rum): finalize elimination
    this._completeSaveDeathWindow(target);
    return { ok: true };
  }

  _completeSaveDeathWindow(target) {
    const p = this.pending;
    const attacker = p?.attackerId ? this.players.find((x) => x.id === p.attackerId) : null;
    const amount = p?.amount || 1;
    const resumeAfter = p?.resumeAfter || 'clear';
    const resumePending = p?.resumePending || null;
    this.pending = null;

    this._finalizeDamageOutcome(target, amount, attacker);
    this._checkWin();

    if (this.phase === 'finished') {
      this.pending = null;
      return;
    }
    if (resumeAfter === 'post_keg') {
      this._continueTurnAfterKeg(target, null);
      return;
    }
    if (resumeAfter === 'advance_queue' && resumePending) {
      this.pending = resumePending;
      this._advancePendingQueue();
      return;
    }
    this.phase = 'play';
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
    this._checkSuzyEmpty(player);
    const prevIdx = this.turnIndex;
    this._advanceTurnIndex();
    // Always advance roundNumber on full wrap even if Đô Đốc has been eliminated!
    if (this.turnIndex <= prevIdx) {
      this.roundNumber += 1;
    }
    this.startTurn();
    return { ok: true };
  }

  forceEndTurnTimeout() {
    if (this.phase !== 'play') return { ok: false, error: 'Không ở pha đánh bài.' };
    const player = this.currentPlayer;
    if (!player || !player.alive) return { ok: false, error: 'Không có người chơi hợp lệ.' };
    const handLimit = player.character.id === 'dc_hoarder_sean' ? 10 : player.hp;
    const excess = Math.max(0, player.hand.length - handLimit);
    const autoDiscardUids = [];
    if (excess > 0) {
      const pool = player.hand.map((c) => c.uid);
      for (let i = 0; i < excess && pool.length > 0; i += 1) {
        const pickIdx = Math.floor(Math.random() * pool.length);
        autoDiscardUids.push(pool.splice(pickIdx, 1)[0]);
      }
      this._log(`⏱️ Hết giờ lượt! ${player.name} tự động bỏ ${excess} lá dư và kết thúc lượt.`);
    } else {
      this._log(`⏱️ Hết giờ lượt! ${player.name} tự động kết thúc lượt.`);
    }
    return this.endTurn(player.id, autoDiscardUids);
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
        (neededCategory === 'dodge' && this._isDefenseCardFor(target, c)) ||
        (neededCategory === 'quickdraw' && this._isQuickdrawCardFor(target, c))
    );
    if (idx >= 0) {
      const [c] = target.hand.splice(idx, 1);
      this._recordDiscard(c);
      this._log(`${target.name} dùng ${c.nameVi} để chống đỡ.`);
    } else {
      this._applyDamage(target, 1, attacker);
    }
  }

  _canPlayerSelfSave(target) {
    const needed = 1 - target.hp;
    if (needed <= 0) return false;
    const rumAllowed = this.livingPlayers().length > 2;
    const rumCount = rumAllowed ? target.hand.filter((c) => c.id === 'whiskey').length : 0;
    const rumHealEach = target.character.id === 'dc_brawler_joe' ? 2 : 1;
    let maxHeal = rumCount * rumHealEach;
    if (target.character.id === 'base_doc_sid') {
      const nonRum = target.hand.length - rumCount;
      maxHeal += Math.floor(nonRum / 2);
    }
    return maxHeal >= needed;
  }

  _applyDamage(target, amount, attacker, opts = {}) {
    if (attacker) this._recordHostility(attacker, target);
    target.hp -= amount;
    this._log(`${target.name} mất ${amount} máu (còn ${Math.max(0, target.hp)}/${target.maxHp}).`);

    if (target.hp <= 0) {
      // Interactive self-save window for HUMAN players who can legally survive with Rum or Bác Sĩ Sid
      if (!target.isBot && !opts.skipInteractiveSave && this._canPlayerSelfSave(target)) {
        this.pending = {
          type: 'save_death',
          targetId: target.id,
          attackerId: attacker?.id || null,
          amount,
          needed: 1 - target.hp,
          canRum: this.livingPlayers().length > 2 && target.hand.some((c) => c.id === 'whiskey'),
          canSid: target.character.id === 'base_doc_sid' && target.hand.length >= 2,
          resumeAfter: opts.resumeAfter || 'clear',
          resumePending: opts.resumePending || null,
        };
        this.phase = 'awaiting_response';
        this._log(`⚠️ ${target.name} sắp chìm! Đang chờ tự cứu (cần hồi ${1 - target.hp} máu)...`);
        return { savedPending: true };
      }

      // Auto-save for Bots: drink minimum Rượu Rum (or Sid 2-card heal) ONLY if holding enough to survive!
      if (this._canPlayerSelfSave(target)) {
        if (this.livingPlayers().length > 2) {
          const rumHealEach = target.character.id === 'dc_brawler_joe' ? 2 : 1;
          while (target.hp <= 0) {
            const rIdx = target.hand.findIndex((c) => c.id === 'whiskey');
            if (rIdx === -1) break;
            this._discardFromHand(target, rIdx);
            target.hp += rumHealEach;
            this._log(`🍺 ${target.name} kịp uống Rượu Rum tự cứu!`);
          }
        }
        while (target.hp <= 0 && target.character.id === 'base_doc_sid' && target.hand.length >= 2) {
          this._discardFromHand(target, target.hand.length - 1);
          this._discardFromHand(target, target.hand.length - 1);
          target.hp += 1;
          this._log(`💊 Bác Sĩ Sid (${target.name}) kịp bỏ 2 lá tự cứu!`);
        }
      }
    }

    this._finalizeDamageOutcome(target, amount, attacker);
    return { savedPending: false };
  }

  _finalizeDamageOutcome(target, amount, attacker) {
    // Original BANG! order: Bart Vỏ Sắt & Kẻ Sương Mù trigger AFTER Rum/Sid self-save if target survived (hp > 0)!
    if (target.hp > 0 && target.character.id === 'base_iron_bart') {
      for (let i = 0; i < amount; i++) {
        const c = this._drawOne();
        if (c) target.hand.push(c);
      }
      this._log(`🛡️ Bart Vỏ Sắt (${target.name}) rút ${amount} lá sau khi trúng đòn!`);
      this._emitSkillTrigger(target, `Trúng đòn +${amount} lá`, 'Rút bài phản công', 'draw');
    }

    // Kẻ Sương Mù (El Gringo): each time loses HP from another player's card, draw 1 random card from attacker
    if (target.hp > 0 && target.character.id === 'base_dust_stranger' && attacker && attacker.id !== target.id) {
      for (let i = 0; i < amount && attacker.hand.length > 0; i++) {
        const sIdx = Math.floor(Math.random() * attacker.hand.length);
        const [stolen] = attacker.hand.splice(sIdx, 1);
        target.hand.push(stolen);
        this._log(`🌫️ Kẻ Sương Mù (${target.name}) rút trộm 1 lá từ ${attacker.name}!`);
      }
      this._emitSkillTrigger(target, 'Rút trộm bài', `Lấy bài từ ${attacker.name}`, 'steal');
      this._checkSuzyEmpty(attacker);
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
        this._emitSkillTrigger(crowSam, `Thu gom +${loot.length} lá`, `Từ tàu chìm ${target.name}`, 'steal');
      } else {
        for (const dc of [...target.hand, ...target.inPlay]) this._recordDiscard(dc);
      }
      target.hand = [];
      target.inPlay = [];
      const roleLabelVi = {
        marshal: 'Đô Đốc',
        deputy: 'Sĩ Quan',
        bandit: 'Hải Tặc',
        drifter: 'Lính Đánh Thuê',
      }[target.role] || target.role;
      this._log(`☠️ Chiến hạm ${target.name} đã bị đánh chìm! (Vai trò: ${roleLabelVi})`);

      if (attacker && attacker.alive) {
        if (target.role === 'bandit') {
          for (let i = 0; i < 3; i++) {
            const c = this._drawOne();
            if (c) attacker.hand.push(c);
          }
          this._log(`💰 ${attacker.name} nhận thưởng 3 lá vì đánh chìm Hải Tặc.`);
        } else if (target.role === 'deputy' && attacker.role === 'marshal') {
          const allLost = [...attacker.hand, ...attacker.inPlay];
          for (const lc of allLost) this._recordDiscard(lc);
          attacker.hand = [];
          attacker.inPlay = [];
          this._log(`⚠️ Đô Đốc ${attacker.name} bắn nhầm Sĩ Quan — bỏ toàn bộ ${allLost.length} lá bài!`);
          this._checkSuzyEmpty(attacker);
        }
      } else if (!attacker && target.role === 'bandit') {
        this._log(`ℹ️ ${target.name} (Hải Tặc) tự chìm — không ai nhận thưởng 3 lá.`);
      }
    }
  }

  _discardFromHand(player, idx) {
    const [card] = player.hand.splice(idx, 1);
    this._recordDiscard(card);
    this._checkSuzyEmpty(player);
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

  _isRoleVisible(player, viewerId) {
    if (this.phase === 'finished') return true;
    if (!player.alive) return true;
    if (player.role === 'marshal') return true;
    if (viewerId && player.id === viewerId) return true;
    return false;
  }

  getPublicState(viewerId = null) {
    let publicPending = this.pending;
    if (publicPending) {
      if (publicPending.type === 'draw_carl' && viewerId !== publicPending.targetId) {
        publicPending = { ...publicPending, cards: [] };
      } else if (publicPending.type === 'save_death') {
        const { resumePending, ...safePending } = publicPending;
        publicPending = safePending;
      }
    }
    return {
      phase: this.phase,
      roundNumber: this.roundNumber,
      turnDirection: this.turnDirection || 1,
      firstPlayerId: this.firstPlayerId || null,
      turnPlayerId: this.currentPlayer?.id,
      pending: publicPending,
      winner: this.winner,
      enabledExpansions: [...this.enabledExpansions],
      activeEvent: this.activeEvent,
      activeStation: this.activeStation,
      activeRailcars: this.activeRailcars,
      deckCount: this.deck.length,
      discardCount: this.discardPile.length,
      lastCheck: this.lastCheck,
      checkHistory: this.checkHistory || [],
      lastSkillTrigger: this.lastSkillTrigger || null,
      lastDiscard: this.lastDiscard,
      lastShuffleAt: this.lastShuffleAt,
      log: this.log.slice(-15),
      players: this.players.map((p) => {
        const visible = this._isRoleVisible(p, viewerId);
        return {
          id: p.id,
          name: p.name,
          isBot: p.isBot,
          seat: p.seat,
          role: visible ? p.role : 'hidden',
          roleHidden: !visible,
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
        };
      }),
    };
  }
}
