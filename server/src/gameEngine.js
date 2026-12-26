import { addClaim, claimView, hasClaim, offerClaims, takeClaim } from './rules/claims.js';
import { optionsFor, takeCard, useCard } from './rules/effects.js';
import { abilityOptions, useAbility } from './rules/captains.js';
import { ON_REVEAL, ON_TURN, LUCK_EVENTS } from './rules/turnEvents.js';
import { showMs } from './rules/pace.js';
import { openingHand, shuffle, shuffleDeck } from './rules/deal.js';

/** Các bước đầu lượt, chạy lần lượt. Bước nào phải chờ người chơi chọn thì sau đó chạy tiếp từ bước kế. */
const TURN_STEPS = ['reveal', 'weather', 'monster', 'bait', 'keg', 'jail', 'copy', 'treasure', 'compass', 'draw'];
/** Kỹ năng Vera Gương Biển không sao chép được chính nó. */
const COPYCAT = 'dc_mirror_vera';

const SUITS = ['hearts', 'diamonds', 'clubs', 'spades'];
const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];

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
    this.activeEvent = null; // lá thời tiết đang hiệu lực
    this.activeMonster = null;
    this.turnSeq = 0;
    this.askLuck = false; // true: đầu lượt phải xin quẻ thì dừng lại chờ người chơi tự rút (`drawLuck`)
    this.activeStation = null;
    this.activeRailcars = [];
    this.eventDeck = [];
    this.monsterDeck = [];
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
      throw new Error(`Lỗi chia vai: không tìm thấy ${this._rn('marshal')} (marshal).`);
    }
    this.turnIndex = marshalIndex;
    this.turnDirection = 1; // +1 = clockwise (default)
    this.roundAnchorSeat = marshalIndex;
    this.firstPlayerId = this.players[marshalIndex].id;
    this.isFirstTurn = true;
    this._log(`Ván đấu bắt đầu! (${this.players.length} người chơi, ${this.enabledExpansions.size} gói nội dung). ${this._rn('marshal')} ${this.players[marshalIndex].name} đi trước!`);
    this.startTurn();
  }

  /** Ảnh chụp trận dạng JSON để lưu vào dữ liệu; `restore` dựng lại đúng trận đó sau khi máy chủ khởi động lại. */
  snapshot() {
    const { catalog, ...state } = this;
    return JSON.parse(JSON.stringify({ ...state, enabledExpansions: [...this.enabledExpansions] }));
  }

  static restore(catalog, snap) {
    const engine = Object.assign(Object.create(GameEngine.prototype), structuredClone(snap), { catalog });
    engine.enabledExpansions = new Set(snap.enabledExpansions);
    return engine;
  }

  /** Tên lá, thuyền trưởng, vai trò theo dữ liệu đang duyệt (không viết cứng trong luật). */
  _cn(id) {
    return this.catalog.cards.find((c) => c.id === id)?.nameVi || id;
  }

  _capn(id) {
    return this.catalog.characters.find((c) => c.id === id)?.name || id;
  }

  _rn(id) {
    return this.catalog.roleCards?.[id]?.name || this.catalog.roles.roles.find((r) => r.id === id)?.nameVi || id;
  }

  /** Cập nhật tên và mô tả của những lá đã chia khi Studio duyệt bản mới giữa ván. */
  refreshCardText() {
    const defs = new Map(this.catalog.cards.map((c) => [c.id, c]));
    const piles = [this.deck, this.discardPile, this.lastDiscard, this.pending?.pool, this.pending?.cards, [this.pending?.topDiscard]];
    for (const p of this.players) piles.push(p.hand, p.inPlay);
    for (const card of piles.flat()) {
      const def = card && defs.get(card.id);
      if (!def) continue;
      card.nameVi = def.nameVi;
      if ('descriptionVi' in card) card.descriptionVi = def.descriptionVi;
    }
  }

  _nextUid(prefix) {
    return `${prefix}_${this.uidCounter++}`;
  }

  _log(message) {
    this.log.push({ ts: Date.now(), text: message, by: this.currentPlayer?.id || null });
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
          effect: cardDef.effect || null,
          onHit: cardDef.onHit || null,
          loads: 0,
        });
        suitIdx++;
      }
    }
    return shuffleDeck(deck);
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
      player.hand = openingHand(this.deck, maxHp);
      return player;
    });
  }

  _setupExpansionModules() {
    // Lá "cuối cùng" luôn nằm dưới đáy và ở lại tới hết trận
    const pile = (list) => [...list.filter((ev) => ev.final), ...shuffle(list.filter((ev) => !ev.final))];
    if (this.enabledExpansions.has('high_noon')) this.eventDeck = pile(this.catalog.events.high_noon);
    if (this.enabledExpansions.has('sea_monsters')) this.monsterDeck = pile(this.catalog.events.sea_monsters);

    if (this.enabledExpansions.has('great_train_robbery')) {
      const stations = shuffle(this.catalog.train.stations);
      const railcars = shuffle(this.catalog.train.railcars);
      this.activeStation = stations[0];
      this.activeRailcars = railcars.slice(0, 3);
      this._log(`Đoàn thuyền bạc đang cập bến ${this.activeStation.name}.`);
    }
  }

  /** Người chơi này có đang dùng được kỹ năng `id` không (Say Sóng làm mọi người mất kỹ năng). */
  _is(player, id) {
    return player?.character?.id === id && !this._weather('hn_hangover');
  }

  _weather(id) {
    return this.activeEvent?.id === id;
  }

  _monster(id) {
    return this.activeMonster?.id === id;
  }

  /** Miễn tác hại của thời tiết và thủy quái. */
  _shielded(player) {
    return this._is(player, 'sm_dong_tide');
  }

  /** Lá bài với chất đang có hiệu lực (Biển Lặng: toàn Cơ, Thủy Triều Đen: toàn Bích). */
  _suited(card) {
    const suit = this._weather('hn_blessings') ? 'hearts' : this._weather('hn_curse') ? 'spades' : null;
    return card && suit ? { ...card, suit } : card;
  }

  _give(player, count) {
    const cards = this._drawMany(count);
    player.hand.push(...cards);
    return cards.length;
  }

  _heal(player, amount) {
    const before = player.hp;
    player.hp = Math.min(player.maxHp, player.hp + amount);
    if (player.hp > before) this._fx('heal', { to: player.id, amount: player.hp - before });
    return player.hp - before;
  }

  _clean(card) {
    delete card.placedTurn;
    return card;
  }

  /**
   * Ghi lại một việc vừa xảy ra để mọi máy diễn đúng hình và để cộng bảng tổng kết. Chỉ ghi điều cả bàn được biết.
   * play: đánh một lá · toss: bỏ một lá từ tay · take: lấy bài của người khác · hit: trúng đòn · dodge: né hoặc đỡ được
   * clash: đáp trả khi đấu tay đôi · boom: nổ tại chỗ · heal: hồi máu · sink: chìm
   * Việc tự động đầu lượt: check: lật lá kiểm tra · jail: hết hạn giam (ok: thoát) · pass: mìn trôi sang tàu khác
   * reveal: thời tiết, thủy quái mới · grab: quái cuốn mất một lá · omen: một câu báo trên tàu
   * `ms`: diễn trong bao lâu, xem rules/pace.js
   */
  _fx(k, data) {
    this.fxSeq = (this.fxSeq || 0) + 1;
    this.fx = [...(this.fx || []), { n: this.fxSeq, k, ms: showMs(k, data), ...data }].slice(-40);
    this.tally ||= {};
    const add = (id, key, n = 1) => {
      if (!id) return;
      const row = (this.tally[id] ||= { played: 0, fired: 0, dealt: 0, taken: 0, dodged: 0, healed: 0, sunk: 0 });
      row[key] += n;
    };
    const foe = data.from !== data.to ? data.from : null;
    if (k === 'play') add(data.from, 'played');
    if (k === 'hit') { add(data.to, 'taken', data.amount); add(foe, 'dealt', data.amount); add(foe, 'fired'); }
    if (k === 'dodge') { add(data.to, 'dodged'); add(foe, 'fired'); }
    if (k === 'heal') add(data.to, 'healed', data.amount);
    if (k === 'sink') add(foe, 'sunk');
  }

  _dropRandom(player) {
    if (player.hand.length) this._discardFromHand(player, Math.floor(Math.random() * player.hand.length));
  }

  handLimit(player) {
    if (this._is(player, 'dc_hoarder_sean')) return 10;
    const bonus = this._is(player, 'hc_barrow_keeper') ? 2 : 0;
    return Math.max(0, player.hp + bonus - (this._monster('mo_jelly') && !this._shielded(player) ? 1 : 0));
  }

  _rumAllowed() {
    return this.livingPlayers().length > 2 && !this._weather('hn_reverend');
  }

  /** Trong lượt của Bella Hoàng Hôn, lá trước mặt tàu khác mất tác dụng. */
  _gearWorks(owner) {
    const cur = this.currentPlayer;
    return !(cur && cur.id !== owner.id && this._is(cur, 'dc_bella_dusk'));
  }

  _startAttack(attacker, target, { card = null, dodges = 1, onHit = null } = {}) {
    this._recordHostility(attacker, target);
    attacker.fired = true;
    this.pending = {
      type: 'attack',
      attackerId: attacker.id,
      targetId: target.id,
      dodgesNeeded: dodges,
      barrelsLeft: this._barrelCount(target),
      cardId: card?.id || 'quickdraw',
      onHit,
    };
    this.phase = 'awaiting_response';
  }

  _startQueue(attacker, card, type) {
    const targets = this._clockwiseOtherLiving(attacker.id).filter((t) => !(card.suit === 'diamonds' && this._is(t, 'dc_canyon_kid')));
    this.pending = { type, attackerId: attacker.id, targetId: null, queue: targets.map((t) => t.id), dodgesNeeded: 1, barrelsLeft: 0, cardId: card.id };
    this._advancePendingQueue();
  }

  /** Mục tiêu đã đỡ xong đòn hiện tại. */
  _attackDodged(target, by = 'card') {
    const attacker = this.players.find((p) => p.id === this.pending.attackerId);
    this._fx('dodge', { from: this.pending.attackerId, to: target.id, card: this.pending.cardId, by });
    this._log(`${target.name} đã né thành công!`);
    if (this._is(target, 'sm_lorelei') && attacker?.hand.length) {
      this._dropRandom(attacker);
      this._emitSkillTrigger(target, 'Giọng ru', `${attacker.name} đánh rơi 1 lá`, 'steal');
    }
    if (this.pending.type === 'aoe_dodge') this._advancePendingQueue();
    else {
      this.pending = null;
      this.phase = 'play';
    }
  }

  _drawCheck(player, isGood, sourceLabel = 'Xin quẻ', cardId = null) {
    // Original BANG! Lucky Duke (Earl May Mắn): flip 2 cards and choose the preferred outcome
    const suitSym = { hearts: '♥', diamonds: '♦', clubs: '♣', spades: '♠' };
    const weatherForced = this._weather('hn_blessings') || this._weather('hn_curse') ? this.activeEvent.nameVi : null;
    const pair = this._pair; // hai lá đã lật sẵn và lá người chơi chọn, xem `_flipPair`
    this._pair = null;
    const raw1 = pair ? pair.raws[0] : this._drawOne();
    const c1 = this._suited(raw1);
    let chosen = c1;
    let rawChosen = raw1;
    let alt = null;
    if (this._is(player, 'base_lucky_earl')) {
      const raw2 = pair ? pair.raws[1] : this._drawOne();
      const c2 = this._suited(raw2);
      if (raw1) this._recordDiscard(raw1);
      if (raw2) this._recordDiscard(raw2);
      const pickFirst = pair && c1 && c2 && [0, 1].includes(pair.pick) ? pair.pick === 0 : isGood(c1) || !isGood(c2);
      chosen = pickFirst ? c1 : c2;
      rawChosen = pickFirst ? raw1 : raw2;
      const other = pickFirst ? c2 : c1;
      if (other) alt = { id: other.id, rank: other.rank, suit: other.suit };
      const shown = [c1, c2].filter(Boolean).map((c) => `${c.rank}${suitSym[c.suit] || c.suit}`).join(' / ');
      this._log(`🍀 ${player.name} (${this._capn('base_lucky_earl')}) lật 2 lá (${shown}), chọn ${chosen?.rank || ''}${suitSym[chosen?.suit] || chosen?.suit || ''}.`);
      this._emitSkillTrigger(player, 'Lật 2 lá vận mệnh', `${shown} → ${chosen?.rank || ''}${suitSym[chosen?.suit] || ''}`, 'luck');
    } else if (raw1) {
      this._recordDiscard(raw1);
    }
    if (chosen) {
      const entry = {
        at: Date.now(),
        playerId: player?.id || null,
        playerName: player?.name || '',
        source: sourceLabel,
        rank: chosen.rank,
        suit: chosen.suit,
        origSuit: weatherForced && rawChosen?.suit && rawChosen.suit !== chosen.suit ? rawChosen.suit : null,
        weatherNote: weatherForced,
        alt,
        ok: Boolean(isGood(chosen)),
      };
      this.lastCheck = entry;
      this._fx('check', {
        to: entry.playerId, card: cardId, drawn: chosen.id, source: sourceLabel, rank: chosen.rank, suit: chosen.suit, ok: entry.ok,
        good: SUITS.filter((suit) => isGood({ suit, rank: '5' })),
        alt: entry.alt, origSuit: entry.origSuit, weather: entry.weatherNote,
      });
      this.checkHistory = [entry, ...(this.checkHistory || [])].slice(0, 5);
    }
    return chosen;
  }

  /** Chồng rút vừa cạn thì xáo chồng bỏ thành chồng rút ngay, không đợi tới lần rút sau (luật gốc trang 3 và 10). */
  _refillDeck() {
    if (this.deck.length || !this.discardPile.length) return;
    this.deck = shuffleDeck(this.discardPile);
    this.discardPile = [];
    this.lastDiscard = [];
    this.lastShuffleAt = Date.now();
    this._log('🔄 Chồng bài hết — đã xáo lại chồng bài bỏ.');
  }

  _drawOne() {
    this._refillDeck(); // cả hai chồng cùng cạn ở lần rút trước, rồi mới có lá bị bỏ
    const card = this.deck.pop();
    if (!card) {
      this._log('⚠️ Cả chồng bài rút và chồng bỏ đều đã cạn.');
      return null;
    }
    this._refillDeck();
    return card;
  }

  _recordDiscard(card) {
    if (!card) return;
    this.discardPile.push(this._clean(card));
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
    if (this._is(player, 'base_ironclad_jules')) n += 1;
    if (this._gearWorks(player) && player.inPlay.some((c) => c.id === 'iron_plate')) n += 1;
    if (this._monster('mo_crab')) n += 1;
    return n;
  }

  _isQuickdrawCardFor(player, card) {
    if (!card) return false;
    if (card.id === 'quickdraw' || card.id === 'dc_quickdraw') return true;
    return this._is(player, 'base_twin_janet') && card.category === 'defense' && card.border === 'brown';
  }

  _isDefenseCardFor(player, card) {
    if (!card) return false;
    if (this._is(player, 'dc_mirage_elena')) return true;
    if (card.category === 'defense') return card.border === 'brown';
    // Original BANG! Calamity Janet (Janet Hai Nòng): swaps ONLY Khai Hỏa! <-> Bẻ Lái! (never Đơn Đấu!)
    if (this._is(player, 'base_twin_janet') && (card.id === 'quickdraw' || card.id === 'dc_quickdraw')) return true;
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
    // Ai đang bị ai nhắm trong vòng này, và ai đánh mình gần nhất: việc cả bàn đều thấy, máy dùng để không hùa nhau dí một người
    if (this.aimed?.round !== this.roundNumber) this.aimed = { round: this.roundNumber, by: {} };
    const by = (this.aimed.by[target.id] ||= []);
    if (!by.includes(attacker.id)) by.push(attacker.id);
    (this.lastHitBy ||= {})[target.id] = attacker.id;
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

  /** Giúp Đô Đốc công khai thì trông giống phe Hải Quân. */
  _recordFavor(player) {
    if (!this.hostilityToMarshal) this.hostilityToMarshal = {};
    this.hostilityToMarshal[player.id] = Math.max(-6, (this.hostilityToMarshal[player.id] || 0) - 1);
  }

  _checkSuzyEmpty(player) {
    if (player && player.alive && player.hand.length === 0 && this._is(player, 'base_empty_suzy') && !hasClaim(this, player, 'base_empty_suzy')) {
      addClaim(this, player, { kind: 'draw', skill: 'base_empty_suzy', label: 'Tay bạn đã hết bài.', log: `⚡ ${this._capn('base_empty_suzy')} (${player.name}) hết bài — rút ngay 1 lá!`, trigger: ['Hết bài +1 lá', 'Rút ngay 1 lá từ chồng bài', 'draw'] });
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
    if (this._gearWorks(target)) for (const c of target.inPlay) dist += c.defenseMod || 0;
    if (this._monster('mo_serpent')) dist += 1;
    if (this._is(attacker, 'base_hawk_rose')) dist -= 1;
    if (this._is(target, 'base_ghost_paul')) dist += 1;
    return Math.max(1, dist);
  }

  getAttackRange(player) {
    const weapon = player.inPlay.find((c) => c.category === 'weapon');
    return weapon?.range || 1;
  }

  canPlayUnlimitedQuickdraw(player) {
    if (this._is(player, 'base_wild_willy')) return true;
    return player.inPlay.some((c) => c.unlimitedQuickdraw);
  }

  startTurn() {
    if (this.phase === 'finished') return;
    const player = this.currentPlayer;
    if (!player.alive) {
      this._advanceTurnIndex();
      return this.startTurn();
    }
    this.turnSeq += 1;
    player.quickdrawUsed = 0;
    player.fired = false; // đã bắn bằng bất cứ cách nào trong lượt này
    player.abilityUses = 0;
    player.noShot = false;
    player.keepUids = [];
    if (player.trueCharacter) {
      player.character = player.trueCharacter;
      player.trueCharacter = null;
    }
    this._runTurn(0);
  }

  _runTurn(from) {
    const player = this.currentPlayer;
    for (let i = from; i < TURN_STEPS.length; i += 1) {
      this.turnStep = i;
      const res = this[`_step_${TURN_STEPS[i]}`](player);
      if (res === 'wait' || this.phase === 'finished') return;
      if (!player.alive) this._checkWin();
      if (this.phase === 'finished') return;
      if (res === 'skip' || !player.alive) {
        this._advanceTurnIndex();
        return this.startTurn();
      }
    }
  }

  /** Mất máu ở đầu lượt. Trả về 'wait' nếu phải chờ người chơi tự cứu. */
  _turnDamage(player, amount) {
    return this._applyDamage(player, amount, null, { resumeAfter: 'turn', resumeStep: this.turnStep + 1 }).savedPending ? 'wait' : undefined;
  }

  _step_reveal(player) {
    if (player.role !== 'marshal' || this.roundNumber < 2) return;
    for (const [deck, slot] of [[this.eventDeck, 'activeEvent'], [this.monsterDeck, 'activeMonster']]) {
      if (!deck.length) continue;
      this[slot] = deck.pop();
      this._log(`${this[slot].nameVi}: ${this[slot].descriptionVi}`);
      this._fx('reveal', { kind: slot === 'activeEvent' ? 'weather' : 'monster', card: this[slot].id, title: this[slot].nameVi, text: this[slot].descriptionVi });
      ON_REVEAL[this[slot].id]?.(this);
    }
    this.turnDirection = this._weather('hn_gold_rush_ev') ? -1 : 1;
  }

  _step_weather(player) {
    return this._turnEvent(player, this.activeEvent);
  }

  _step_monster(player) {
    return this._turnEvent(player, this.activeMonster);
  }

  /**
   * Lá bắt xin quẻ ở đầu lượt: dừng lại cho người chơi tự bấm rút. Trả về true nếu phải chờ.
   * Bấm rồi thì bước này chạy lại từ đầu và đi tiếp. Máy đánh, người vắng và hết giờ thì rút ngay.
   */
  _askLuck(player, cardId, source, isGood) {
    if (!this.askLuck || player.isBot || this._luckAsked) {
      this._luckAsked = false;
      return false;
    }
    this.pending = { type: 'luck', targetId: player.id, luckCard: cardId, source, good: SUITS.filter((suit) => isGood({ suit, rank: '5' })) };
    this.phase = 'awaiting_response';
    return true;
  }

  /** Thuyền trưởng lật hai lá chọn một: lật cả hai ra trước mặt, chờ người chơi chọn lá nào tính. Trả về true nếu phải chờ. */
  _flipPair(player) {
    if (!this.askLuck || player.isBot || this.pending.pair || !this._is(player, 'base_lucky_earl')) return false;
    this._pairRaws = this._drawMany(2);
    if (this._pairRaws.length < 2) { this._pair = { raws: this._pairRaws }; return false; }
    this.pending.pair = this._pairRaws.map((c) => this._suited(c));
    return true;
  }

  _takePair(pick) {
    if (!this.pending.pair) return;
    this._pair = { raws: this._pairRaws, pick };
    this._pairRaws = null;
    delete this.pending.pair;
  }

  /** Người chơi rút lá xin quẻ đang chờ. `pick` là lá được chọn khi đã lật sẵn hai lá. */
  drawLuck(playerId, { pick } = {}) {
    if (this.phase !== 'awaiting_response' || this.pending?.type !== 'luck' || this.pending.targetId !== playerId) return { ok: false, error: 'Không có lá nào cần rút lúc này.' };
    if (this._flipPair(this.players.find((p) => p.id === playerId))) return { ok: true };
    this._takePair(pick);
    this.pending = null;
    this.phase = 'play';
    this._luckAsked = true;
    this._runTurn(this.turnStep);
    return { ok: true };
  }

  /** Xem rules/claims.js. Gọi sau mỗi nước đi. */
  offerClaims() { offerClaims(this); }

  _turnEvent(player, event) {
    if (!event || this._shielded(player)) return undefined;
    if (LUCK_EVENTS[event.id] && this._askLuck(player, event.id, event.nameVi, LUCK_EVENTS[event.id])) return 'wait';
    const lost = ON_TURN[event.id]?.(this, player, event.nameVi);
    if (!lost) return undefined;
    this._log(`${event.nameVi} đánh vào tàu ${player.name}!`);
    this._fx('omen', { to: player.id, text: event.nameVi });
    return this._turnDamage(player, lost);
  }

  _step_bait(player) {
    const idx = player.inPlay.findIndex((c) => c.id === 'sm_bait');
    if (idx < 0) return undefined;
    const safe = (c) => c?.suit === 'hearts';
    if (this._askLuck(player, 'sm_bait', player.inPlay[idx].nameVi, safe)) return 'wait';
    const [bait] = player.inPlay.splice(idx, 1);
    this._recordDiscard(bait);
    if (safe(this._drawCheck(player, safe, bait.nameVi, bait.id))) return undefined;
    this._log(`🦈 ${bait.nameVi} dụ cá mập tới tàu ${player.name}!`);
    return this._turnDamage(player, 1);
  }

  /** Mìn Biển luôn xét trước Hầm Giam, đúng luật BANG! */
  _step_keg(player) {
    const kegIdx = player.inPlay.findIndex((c) => c.id === 'powder_keg');
    if (kegIdx < 0) return undefined;
    const isBoom = (ck) => ck && ck.suit === 'spades' && ['2', '3', '4', '5', '6', '7', '8', '9'].includes(ck.rank);
    if (this._askLuck(player, 'powder_keg', this._cn('powder_keg'), (ck) => !isBoom(ck))) return 'wait';
    const check = this._drawCheck(player, (ck) => !isBoom(ck), this._cn('powder_keg'), 'powder_keg');
    const [keg] = player.inPlay.splice(kegIdx, 1);
    if (isBoom(check)) {
      this._recordDiscard(keg);
      this._fx('boom', { to: player.id, card: 'powder_keg' });
      this._log(`💥 ${this._cn('powder_keg')} phát nổ trước mặt ${player.name}! (-3 máu)`);
      return this._turnDamage(player, 3);
    }
    // Chuyển cho tàu kế tiếp chưa có mìn
    const passTo = this._clockwiseOtherLiving(player.id).find((p) => !p.inPlay.some((c) => c.id === 'powder_keg'));
    (passTo || player).inPlay.push(keg);
    if (passTo) {
      this._fx('pass', { from: player.id, to: passTo.id, card: 'powder_keg' });
      this._log(`${this._cn('powder_keg')} trôi sang tàu ${passTo.name}.`);
    }
    return undefined;
  }

  _step_jail(player) {
    const jailIdx = player.inPlay.findIndex((c) => c.id === 'stockade');
    if (jailIdx < 0) return undefined;
    if (this._askLuck(player, 'stockade', this._cn('stockade'), (ck) => ck?.suit === 'hearts')) return 'wait';
    // Bỏ lá kiểm tra trước rồi mới tới Hầm Giam, để Pedro nhặt đúng lá trên cùng
    const check = this._drawCheck(player, (ck) => ck?.suit === 'hearts', this._cn('stockade'), 'stockade');
    const [jail] = player.inPlay.splice(player.inPlay.findIndex((c) => c.id === 'stockade'), 1);
    this._recordDiscard(jail);
    this._fx('jail', { to: player.id, ok: check?.suit === 'hearts' });
    if (check?.suit !== 'hearts') {
      this._log(`🔒 ${player.name} bị giam dưới ${this._cn('stockade')} và mất lượt!`);
      return 'skip';
    }
    this._log(`🔓 ${player.name} thoát khỏi ${this._cn('stockade')} nhờ lá Cơ!`);
    return undefined;
  }

  _step_copy(player) {
    if (!this._is(player, COPYCAT)) return undefined;
    const others = this.livingPlayers().filter((p) => p.id !== player.id);
    if (player.isBot) {
      this._copyCaptain(player, others[Math.floor(Math.random() * others.length)]);
      return undefined;
    }
    this.pending = {
      type: 'copy_captain',
      targetId: player.id,
      candidates: others.map((p) => ({ id: p.id, name: p.name, captain: p.character.name, captainId: p.character.id, abilityVi: p.character.abilityVi })),
    };
    this.phase = 'awaiting_response';
    return 'wait';
  }

  _copyCaptain(player, target) {
    player.trueCharacter = player.character;
    player.character = target.character;
    this._log(`🪞 ${player.name} sao chép kỹ năng của ${target.character.name} tới lượt sau.`);
  }

  _step_treasure(player) {
    const pieces = player.inPlay.filter((c) => c.category === 'treasure');
    const need = this._is(player, 'hc_mai_chart') ? 1 : 2;
    if (pieces.length < need) return undefined;
    for (const piece of pieces.slice(0, need)) {
      player.inPlay.splice(player.inPlay.indexOf(piece), 1);
      this._recordDiscard(piece);
    }
    this._heal(player, 1);
    this._give(player, 3);
    this._log(`💎 ${player.name} đào được kho báu: hồi 1 máu, rút 3 lá!`);
    this._emitSkillTrigger(player, 'Đào kho báu!', 'Hồi 1 máu, rút 3 lá', 'draw');
    for (const p of this.livingPlayers()) {
      if (p.id !== player.id && this._is(p, 'hc_cook_shovel')) {
        addClaim(this, p, { kind: 'draw', skill: 'hc_cook_shovel', label: `${player.name} vừa đào được kho báu.`, log: `${p.name} hưởng ké kho báu, rút 1 lá.` });
      }
    }
    return undefined;
  }

  /** La Bàn Vàng: lật trước khi rút, ra đỏ thì lần rút này được thêm 1 lá. */
  _step_compass(player) {
    player.compassHit = false;
    if (!player.inPlay.some((c) => c.id === 'hc_compass')) return undefined;
    const red = (c) => ['hearts', 'diamonds'].includes(c?.suit);
    if (this._askLuck(player, 'hc_compass', this._cn('hc_compass'), red)) return 'wait';
    player.compassHit = red(this._drawCheck(player, red, this._cn('hc_compass'), 'hc_compass'));
    return undefined;
  }

  /** Các nguồn rút thêm cộng sau khi đã rút theo cách riêng của thuyền trưởng. */
  _finishDraw(player, text) {
    let extra = 0;
    if (this._weather('hn_train_arrival')) extra += 1;
    if (this._monster('mo_jelly')) extra += 1;
    if (this._is(player, 'sm_otto') && player.inPlay.length >= 2) extra += 1;
    if (player.compassHit) extra += 1;
    player.compassHit = false;
    if (extra) this._give(player, extra);
    this.pending = null;
    this.phase = 'play';
    this._log(`Lượt của ${player.name} (${text}${extra ? `, thêm ${extra} lá` : ''}).`);
  }

  _step_draw(player) {
    this.isFirstTurn = false;
    this.phase = 'play';
    const cid = this._weather('hn_hangover') ? '' : player.character.id;

    // Interactive draw choices for human players (Carl Hoa Tiêu, Pedro Nhặt Xác, Jesse Móc Túi)
    if (!player.isBot) {
      const count = this._skillDraw(player, cid);
      if (count && this.askLuck && !this._drawPressed) { // kỹ năng đổi cách rút: người chơi tự bấm rút
        this.pending = { type: 'draw_start', targetId: player.id, skill: cid, n: count };
        this.phase = 'awaiting_response';
        return 'wait';
      }
      this._drawPressed = false;
      if (cid === 'base_sharp_carl') {
        const peek = this._drawMany(3);
        if (peek.length === 3) {
          this.pending = {
            type: 'draw_carl',
            targetId: player.id,
            cards: peek,
          };
          this.phase = 'awaiting_response';
          this._log(`🧭 ${this._capn('base_sharp_carl')} (${player.name}) đang xem 3 lá đầu để chọn trả 1 lá lên đỉnh...`);
          return 'wait';
        }
        player.hand.push(...peek);
        return this._finishDraw(player, `rút ${peek.length} lá`);
      }
      if (cid === 'base_vulture_pedro' && this.discardPile.length > 0) {
        const top = this.discardPile[this.discardPile.length - 1];
        this.pending = {
          type: 'draw_pedro',
          targetId: player.id,
          topDiscard: { uid: top.uid, id: top.id, nameVi: top.nameVi, suit: top.suit, rank: top.rank, category: top.category, border: top.border, range: top.range },
        };
        this.phase = 'awaiting_response';
        this._log(`🪝 ${this._capn('base_vulture_pedro')} (${player.name}) đang chọn nhặt chồng bỏ hay rút chồng bài...`);
        return 'wait';
      }
      if (cid === 'dc_scout_pat') {
        const candidates = this._gearCandidates(player);
        if (candidates.length) {
          this.pending = { type: 'draw_pat', targetId: player.id, candidates };
          this.phase = 'awaiting_response';
          return 'wait';
        }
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
          this._log(`🎭 ${this._capn('base_pickpocket_jesse')} (${player.name}) đang chọn mục tiêu rút lá đầu tiên...`);
          return 'wait';
        }
      }
    }

    let drawnLog = '2 lá';
    if (cid === 'base_sharp_carl') {
      // Carl Hoa Tiêu (Kit Carlson): look at top 3, keep 2, put 1 chosen back on top
      const peek = this._drawMany(3);
      if (peek.length === 3) {
        const [putBack] = peek.splice(2, 1);
        this.deck.push(putBack);
        player.hand.push(...peek);
        drawnLog = `${peek.length} lá, xem 3 trả 1`;
      } else {
        player.hand.push(...peek);
        drawnLog = `${peek.length} lá`;
      }
    } else if (cid === 'base_vulture_pedro' && this.discardPile.length > 0) {
      // Pedro Nhặt Xác (Pedro Ramirez): 1st card from top of discard pile, 2nd from deck (opt-out supported)
      player.hand.push(this.discardPile.pop());
      this._syncLastDiscardFromPile();
      const second = this._drawOne();
      if (second) player.hand.push(second);
      drawnLog = second ? '1 lá từ chồng bỏ + 1 lá rút' : '1 lá từ chồng bỏ';
    } else if (cid === 'base_pickpocket_jesse') {
      // Jesse Móc Túi (Jesse Jones): 1st card from chosen (or random) living player's hand
      const victims = this.livingPlayers().filter((p) => p.id !== player.id && p.hand.length > 0);
      if (victims.length > 0) {
        const victim = victims[Math.floor(Math.random() * victims.length)];
        player.hand.push(takeCard(this, victim, { zone: 'hand' }));
        this._fx('take', { from: victim.id, to: player.id });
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
      const c2 = this._suited(drawn[1]);
      const red = Boolean(c2) && (c2.suit === 'hearts' || c2.suit === 'diamonds');
      if (c2) this._fx('show', { to: player.id, card: drawn[1].id, rank: c2.rank, suit: c2.suit, ok: red });
      drawnLog = `${drawn.length} lá`;
      if (red) {
        const face = `${c2.rank}${c2.suit === 'hearts' ? '♥' : '♦'}`;
        drawnLog = `${drawn.length} lá, lật ${face} đỏ được thêm 1 lá`;
        this._finishDraw(player, `rút ${drawnLog}`);
        return addClaim(this, player, { kind: 'draw', skill: cid, label: `Lá thứ hai là ${face}, lá đỏ.`, trigger: ['Lá đỏ +1 lá', `Lật ${face} rút thêm 1 lá`, 'draw'] });
      }
    } else if (cid === 'dc_scout_pat' && this._gearCandidates(player).length && Math.random() < 0.4) {
      return this._takeGear(player, this._gearCandidates(player)[0]);
    } else {
      const drawCount = ['dc_nimble_pete', 'dc_blank_bill'].includes(cid) ? this._skillDraw(player, cid) : 2;
      drawnLog = `${this._give(player, drawCount)} lá`;
    }
    return this._finishDraw(player, `rút ${drawnLog}`);
  }

  /** Pha rút của thuyền trưởng có cách rút riêng được mấy lá. 0: rút như thường. */
  _skillDraw(player, cid) {
    if (cid === 'base_ace_jack') return 2;
    if (cid === 'dc_nimble_pete') return 3;
    if (cid === 'dc_blank_bill') return 1 + player.maxHp - player.hp;
    return cid === 'sm_otto' && player.inPlay.length >= 2 ? 2 : 0;
  }

  /** Các lá đang nằm trước mặt tàu khác mà Pat Trinh Sát lấy được. */
  _gearCandidates(player) {
    return this.livingPlayers()
      .filter((p) => p.id !== player.id && p.inPlay.length)
      .flatMap((p) => p.inPlay.map((c) => ({ id: p.id, name: p.name, cardUid: c.uid, card: c })));
  }

  _takeGear(player, cand) {
    const owner = this.players.find((p) => p.id === cand.id);
    const got = takeCard(this, owner, { zone: 'inPlay', choice: { zone: 'inPlay', cardUid: cand.cardUid } });
    if (got) player.hand.push(this._clean(got));
    this._finishDraw(player, `lấy ${got?.nameVi || '1 lá'} của ${owner.name}`);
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
    if (pType === 'claim') return takeClaim(this, playerId, choice);
    if (pType === 'draw_start') {
      this.pending = null;
      this._drawPressed = true;
      this._step_draw(this.players.find((p) => p.id === playerId));
      return { ok: true };
    }
    if (!['draw_carl', 'draw_pedro', 'draw_jesse', 'draw_pat', 'copy_captain'].includes(pType)) {
      return { ok: false, error: 'Hành động rút bài không hợp lệ.' };
    }
    const player = this.players.find((p) => p.id === playerId && p.alive);
    if (!player) return { ok: false, error: 'Không tìm thấy người chơi.' };

    if (pType === 'copy_captain') {
      const other = this.livingPlayers().find((p) => p.id === choice.targetId && p.id !== player.id);
      if (!other) return { ok: false, error: 'Chọn một thuyền trưởng còn sống.' };
      this.pending = null;
      this.phase = 'play';
      this._copyCaptain(player, other);
      this._runTurn(this.turnStep + 1);
      return { ok: true };
    }

    if (pType === 'draw_pat') {
      const cand = this._gearCandidates(player).find((c) => c.cardUid === choice.cardUid);
      if (cand) this._takeGear(player, cand);
      else this._finishDraw(player, `rút ${this._give(player, 2)} lá`);
      return { ok: true };
    }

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
      this._finishDraw(player, `${this._capn('base_sharp_carl')} giữ ${peek.length} lá, trả 1 lá lên đỉnh`);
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
        this._finishDraw(player, `Pedro nhặt ${picked?.nameVi || '1 lá'} từ chồng bỏ + rút 1 lá`);
      } else {
        const drawn = this._drawMany(2);
        player.hand.push(...drawn);
        this._finishDraw(player, `Pedro chọn rút ${drawn.length} lá từ chồng bài`);
      }
      return { ok: true };
    }

    if (pType === 'draw_jesse') {
      const victim = choice.fromDeck
        ? null
        : this.livingPlayers().find((p) => p.id === choice.targetId && p.id !== player.id && p.hand.length > 0);
      if (victim) {
        player.hand.push(takeCard(this, victim, { zone: 'hand' }));
        this._fx('take', { from: victim.id, to: player.id });
        const second = this._drawOne();
        if (second) player.hand.push(second);
        this._finishDraw(player, `Jesse móc 1 lá từ ${victim.name} + rút 1 lá`);
      } else {
        const drawn = this._drawMany(2);
        player.hand.push(...drawn);
        this._finishDraw(player, `Jesse chọn rút ${drawn.length} lá từ chồng bài`);
      }
      return { ok: true };
    }
    return { ok: false, error: 'Loại rút bài không xác định.' };
  }

  useSidHeal(playerId, uid1, uid2) {
    if (this.phase === 'finished') return { ok: false, error: 'Ván đấu đã kết thúc.' };
    const player = this.players.find((p) => p.id === playerId && p.alive);
    if (!player || !this._is(player, 'base_doc_sid')) {
      return { ok: false, error: `Chỉ ${this._capn('base_doc_sid')} mới dùng kỹ năng này.` };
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
    this._heal(player, 1);
    this._log(`💊 ${this._capn('base_doc_sid')} (${player.name}) bỏ 2 lá hồi 1 máu! (${player.hp}/${player.maxHp})`);
    this._emitSkillTrigger(player, 'Vá tàu +1 máu', 'Bỏ 2 lá hồi 1 máu', 'heal');

    // If Sid just saved themselves during a lethal save_death window and reached >= 1 HP, resolve survival!
    if (this.phase === 'awaiting_response' && this.pending?.type === 'save_death' && this.pending.targetId === player.id) {
      if (player.hp >= 1) {
        this._completeSaveDeathWindow(player);
      } else {
        this.pending.needed = 1 - player.hp;
        this.pending.canRum = this._rumAllowed() && player.hand.some((c) => c.id === 'whiskey');
        this.pending.canSid = this._is(player, 'base_doc_sid') && player.hand.length >= 2;
        if (!this._canPlayerSelfSave(player)) {
          this._completeSaveDeathWindow(player);
        }
      }
    }
    return { ok: true };
  }

  _actor(playerId) {
    if (this.phase !== 'play') return { error: 'Không phải pha đánh bài.' };
    if (this.currentPlayer.id !== playerId) return { error: 'Chưa tới lượt của bạn.' };
    return { player: this.currentPlayer };
  }

  playCard(playerId, cardUid, targetId = null, choice = null) {
    const { player, error } = this._actor(playerId);
    return error ? { ok: false, error } : useCard(this, player, cardUid, targetId, choice);
  }

  /** Kích hoạt lá viền xanh lá đang nằm trước mặt mình. */
  useInPlay(playerId, cardUid, targetId = null, choice = null) {
    const { player, error } = this._actor(playerId);
    return error ? { ok: false, error } : useCard(this, player, cardUid, targetId, choice, true);
  }

  useAbility(playerId, payload) {
    const player = this.players.find((p) => p.id === playerId && p.alive);
    if (!player || this.phase === 'finished') return { ok: false, error: 'Không dùng được kỹ năng lúc này.' };
    return useAbility(this, player, payload);
  }

  /** Lá này có đỡ được đòn đang nhắm vào `player` không. */
  canRespondWith(player, card, fromPlay = false) {
    const type = this.pending?.type;
    if (type === 'duel' || type === 'aoe_quickdraw') return !fromPlay && this._isQuickdrawCardFor(player, card);
    if (type !== 'attack' && type !== 'aoe_dodge') return false;
    if (!fromPlay) return this._isDefenseCardFor(player, card);
    return card.border === 'green' && card.effect?.kind === 'dodge' && card.placedTurn !== this.turnSeq && this._gearWorks(player);
  }

  /** Lá nên dùng để đỡ đòn đang nhắm vào `player`: lá trước tàu, rồi lá né trên tay, rồi lá thay thế. Không có thì null. */
  bestGuard(player) {
    return (player.inPlay.find((c) => this.canRespondWith(player, c, true))
      || player.hand.find((c) => c.category === 'defense' && this.canRespondWith(player, c))
      || player.hand.find((c) => this.canRespondWith(player, c)))?.uid || null;
  }

  /** Những gì người đang xem được làm ngay lúc này. Giao diện chỉ hiển thị lại, không tự đoán luật. */
  getOptions(viewerId) {
    const me = this.players.find((p) => p.id === viewerId && p.alive);
    if (!me || this.phase === 'finished') return null;
    const map = (list, fn) => Object.fromEntries(list.map((c) => [c.uid, fn(c)]));
    const abilities = abilityOptions(this, me);
    if (this.phase === 'awaiting_response') {
      if (this.pending?.targetId !== me.id) return { mode: 'wait', abilities };
      const can = (fromPlay) => (c) => ({ ok: this.canRespondWith(me, c, fromPlay) });
      return { mode: 'respond', cards: map(me.hand, can(false)), inPlay: map(me.inPlay, can(true)), abilities };
    }
    if (this.currentPlayer.id !== me.id) return { mode: 'wait', abilities };
    return {
      mode: 'turn',
      cards: map(me.hand, (c) => optionsFor(this, me, c)),
      inPlay: map(me.inPlay.filter((c) => c.border === 'green'), (c) => optionsFor(this, me, c, true)),
      abilities,
    };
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

  useBarrelCheck(playerId, { pick } = {}) {
    if (this.phase !== 'awaiting_response' || !this.pending || this.pending.targetId !== playerId) {
      return { ok: false, error: 'Không có đòn tấn công cần lật khiên.' };
    }
    if (this.pending.type !== 'attack' && this.pending.type !== 'aoe_dodge') {
      return { ok: false, error: `Không thể lật ${this._cn('iron_plate')} cho hiệu ứng này.` };
    }
    const target = this.players.find((p) => p.id === playerId);
    const left = this.pending.barrelsLeft ?? 0;
    if (left <= 0) return { ok: false, error: `Đã dùng hết lượt lật ${this._cn('iron_plate')}.` };
    if (this._flipPair(target)) return { ok: true, waiting: true };
    this._takePair(pick);
    this.pending.barrelsLeft = left - 1;
    const hasPlate = this._gearWorks(target) && target.inPlay.some((c) => c.id === 'iron_plate');
    const srcLabel = hasPlate ? this._cn('iron_plate') : this._is(target, 'base_ironclad_jules') ? this._capn('base_ironclad_jules') : this._cn('iron_plate');
    const check = this._drawCheck(target, (ck) => ck?.suit === 'hearts', srcLabel, 'iron_plate');
    if (check?.suit === 'hearts') {
      const note = this._weather('hn_blessings') ? ` (${this.activeEvent.nameVi})` : '';
      this.pending.dodgesNeeded -= 1;
      this._log(`🛡️ ${target.name} lật ${check.rank}♥${note} — ${srcLabel} đỡ 1 đòn!`);
      if (this.pending.dodgesNeeded <= 0) this._attackDodged(target, 'plate');
      return { ok: true, blocked: true };
    }
    const sym = { hearts: '♥', diamonds: '♦', clubs: '♣', spades: '♠' }[check?.suit] || check?.suit || '?';
    this._log(`${target.name} lật trượt (${check?.rank || '?'}${sym}) — cần đánh ${this._cn('dodge')}.`);
    return { ok: true, blocked: false };
  }

  forceResolvePendingTimeout() {
    if (this.phase !== 'awaiting_response' || !this.pending) return { ok: false };
    const pType = this.pending.type;
    if (pType === 'claim' || pType === 'draw_start') return this.resolveDrawChoice(this.pending.targetId);
    if (this.pending.pair && pType !== 'luck') { // hết giờ khi đang chọn một trong hai lá lật: lấy lá tốt hơn rồi mới tính tiếp
      const done = this.useBarrelCheck(this.pending.targetId);
      if (done.blocked || this.phase !== 'awaiting_response') return done;
    }
    if (pType === 'luck') return this.drawLuck(this.pending.targetId);
    if (pType === 'draw_carl') return this.resolveDrawChoice(this.pending.targetId, { returnIndex: 2 });
    if (pType === 'draw_pedro') return this.resolveDrawChoice(this.pending.targetId, { fromDiscard: true });
    if (pType === 'draw_jesse') {
      const firstCand = this.pending.candidates?.[0];
      return this.resolveDrawChoice(this.pending.targetId, firstCand ? { targetId: firstCand.id } : { fromDeck: true });
    }
    if (pType === 'draw_pat') return this.resolveDrawChoice(this.pending.targetId, { fromDeck: true });
    if (pType === 'copy_captain') return this.resolveDrawChoice(this.pending.targetId, { targetId: this.pending.candidates[0].id });
    if (pType === 'save_death') {
      // On timeout during death-save, auto-drink Rum if legally able, otherwise accept defeat
      const target = this.players.find((p) => p.id === this.pending.targetId);
      if (target && this._rumAllowed()) {
        const rum = target.hand.find((c) => c.id === 'whiskey');
        if (rum) {
          const r = this.respondSaveDeath(target.id, 'use_rum', { cardUid: rum.uid });
          if (this.pending?.type === 'save_death') return this.forceResolvePendingTimeout();
          return r;
        }
      }
      return this.respondSaveDeath(this.pending.targetId, 'accept_death');
    }
    // Hết giờ mà chưa bấm: đỡ hộ bằng thứ đang có (vỏ thép, rồi lá đỡ), kể cả Kraken và Đơn Đấu. Không có gì mới mất máu
    const target = this.players.find((p) => p.id === this.pending.targetId);
    if ((this.pending.barrelsLeft ?? 0) > 0 && ['attack', 'aoe_dodge'].includes(pType)) {
      const flip = this.useBarrelCheck(target.id);
      if (flip.waiting || (flip.ok && this.phase === 'awaiting_response' && this.pending?.targetId === target.id)) return this.forceResolvePendingTimeout();
      if (flip.ok) return flip;
    }
    const guard = this.bestGuard(target);
    const res = this.respondAttack(target.id, guard, true);
    // Đòn cần hai lá né: còn thiếu thì đỡ tiếp ngay
    if (guard && res.ok && pType === 'attack' && this.phase === 'awaiting_response' && this.pending?.type === 'attack' && this.pending.targetId === target.id) return this.forceResolvePendingTimeout();
    return res;
  }

  respondAttack(playerId, useCardUid = null, skipBarrel = false) {
    const res = this._respondAttack(playerId, useCardUid, skipBarrel);
    this._leaveSunkTurn();
    return res;
  }

  /** Người đang đi có thể chìm ngay trong lượt mình (thua Đơn Đấu): chuyển sang tàu kế tiếp để trận không kẹt. */
  _leaveSunkTurn() {
    if (this.phase !== 'play' || this.currentPlayer.alive) return;
    this._advanceTurnIndex();
    this.startTurn();
  }

  _respondAttack(playerId, useCardUid, skipBarrel) {
    if (this.pending?.pair && this.pending.type !== 'luck' && this.pending.targetId === playerId) return { ok: false, error: 'Chọn một trong hai lá vừa lật trước.' };
    if (this.phase !== 'awaiting_response' || !this.pending) {
      return { ok: false, error: 'Không có hành động nào cần phản hồi.' };
    }
    if (this.pending.type === 'luck') return this.drawLuck(playerId); // trang bản cũ chưa có nút rút: bấm gì cũng là rút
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
        this._log(`⚓ ${this._cn('trading_post')}: ${target.name} chọn ${picked.nameVi}.`);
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
          return { ok: false, error: `Cần dùng lá ${this._cn('quickdraw')} để đáp trả ${this._cn('duel')}.` };
        }
        this._discardFromHand(target, idx);
        this._log(`⚔️ ${target.name} đáp trả ${this._cn('duel')} bằng ${card.nameVi}!`);
        this._fx('clash', { from: target.id, to: other.id });
        this.pending.targetId = other.id;
        this.pending.otherId = target.id;
        return { ok: true };
      }
      // Official BANG! FAQ: if Deputy challenges Sheriff to a Duel and Deputy loses, Sheriff is NOT penalized!
      const duelKiller = (target.role === 'deputy' && other?.role === 'marshal' && target.id === this.pending.challengerId)
        ? null
        : other;
      this._log(`⚔️ ${target.name} thua ${this._cn('duel')} (-1 máu)!`);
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
          return { ok: false, error: `Cần đánh lá ${this._cn('quickdraw')} để chống lại ${this._cn('stampede')}.` };
        }
        this._discardFromHand(target, idx);
        this._log(`🐙 ${target.name} dùng ${card.nameVi} chống lại ${this._cn('stampede')}`);
        this._fx('dodge', { from: this.pending.attackerId, to: target.id, card: this.pending.cardId, by: 'shot' });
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
      const fromPlay = target.inPlay.some((c) => c.uid === useCardUid);
      const pile = fromPlay ? target.inPlay : target.hand;
      const idx = pile.findIndex((c) => c.uid === useCardUid);
      const card = pile[idx];
      if (!card || !this.canRespondWith(target, card, fromPlay)) return { ok: false, error: 'Lá bài này không dùng để né được.' };
      if (fromPlay) this._recordDiscard(pile.splice(idx, 1)[0]);
      else this._discardFromHand(target, idx);
      // Elena bỏ lá viền xanh lá từ tay thì chỉ là Bẻ Lái!, không có phần thưởng của lá
      const eff = card.effect?.kind === 'dodge' && (fromPlay || card.border === 'brown') ? card.effect : {};
      this._log(`${target.name} dùng ${card.nameVi}${eff.draw ? ` và rút ${eff.draw} lá` : ''}.`);
      if (eff.draw) this._give(target, eff.draw);
      if (eff.punish === 'discard' && attacker?.hand.length) this._dropRandom(attacker);
      if (eff.punish === 'no_shot' && attacker) attacker.noShot = true;
      this.pending.dodgesNeeded -= 1;
      if (this.pending.dodgesNeeded <= 0) this._attackDodged(target);
      return { ok: true };
    }

    // Auto-roll remaining Barrel / Ironclad Jules checks unless player explicitly chose "Nhận 1 máu" / timeout
    let left = skipBarrel ? 0 : (this.pending.barrelsLeft ?? this._barrelCount(target));
    while (left > 0 && this.pending.dodgesNeeded > 0) {
      left -= 1;
      const check = this._drawCheck(target, (ck) => ck?.suit === 'hearts', this._cn('iron_plate'), 'iron_plate');
      if (check?.suit === 'hearts') {
        this.pending.dodgesNeeded -= 1;
        this._log(`🛡️ ${target.name} kích hoạt ${this._cn('iron_plate')} (lật ${check.rank}♥) né được 1 đòn!`);
        if (this.pending.dodgesNeeded <= 0) {
          this._attackDodged(target, 'plate');
          return { ok: true };
        }
      }
    }

    const savedQueuePending = pType === 'aoe_dodge' ? { ...this.pending } : null;
    const dmgRes = this._applyDamage(target, 1, attacker, {
      resumeAfter: pType === 'aoe_dodge' ? 'advance_queue' : 'clear',
      resumePending: savedQueuePending,
      onHit: this.pending.onHit || null,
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
      if (!this._rumAllowed()) {
        return { ok: false, error: `${this._cn('whiskey')} vô tác dụng khi chỉ còn 2 tàu.` };
      }
      const idx = payload.cardUid
        ? target.hand.findIndex((c) => c.uid === payload.cardUid && c.id === 'whiskey')
        : target.hand.findIndex((c) => c.id === 'whiskey');
      if (idx === -1) return { ok: false, error: `Bạn không có lá ${this._cn('whiskey')} nào trên tay.` };
      this._discardFromHand(target, idx);
      const heal = this._heal(target, this._is(target, 'dc_brawler_joe') ? 2 : 1);
      this._log(`🍺 ${target.name} kịp uống ${this._cn('whiskey')} tự cứu (+${heal} máu -> ${target.hp}/${target.maxHp})!`);
      if (target.hp >= 1) {
        this._completeSaveDeathWindow(target);
      } else {
        this.pending.needed = 1 - target.hp;
        this.pending.canRum = this._rumAllowed() && target.hand.some((c) => c.id === 'whiskey');
        this.pending.canSid = this._is(target, 'base_doc_sid') && target.hand.length >= 2;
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
    const resumeStep = p?.resumeStep;
    const onHit = p?.onHit || null;
    this.pending = null;

    this._finalizeDamageOutcome(target, amount, attacker, onHit);
    this._checkWin();

    if (this.phase === 'finished') {
      this.pending = null;
      return;
    }
    if (resumeAfter === 'turn') {
      this.phase = 'play';
      if (target.alive) this._runTurn(resumeStep);
      else {
        this._advanceTurnIndex();
        this.startTurn();
      }
      return;
    }
    if (resumeAfter === 'advance_queue' && resumePending) {
      this.pending = resumePending;
      this._advancePendingQueue();
      return;
    }
    this.phase = 'play';
    this._leaveSunkTurn();
  }

  endTurn(playerId, discardUids = []) {
    if (this.phase !== 'play') return { ok: false, error: 'Không thể kết thúc lượt lúc này.' };
    const player = this.currentPlayer;
    if (player.id !== playerId) return { ok: false, error: 'Chưa tới lượt của bạn.' };

    const handLimit = this.handLimit(player);
    // Discard explicitly selected cards first (BANG! rule: player chooses excess discards)
    if (Array.isArray(discardUids) && discardUids.length > 0) {
      for (const uid of discardUids) {
        if (player.hand.length <= handLimit) break;
        const dIdx = player.hand.findIndex((c) => c.uid === uid);
        if (dIdx >= 0) this._discardFromHand(player, dIdx);
      }
    }
    while (player.hand.length > handLimit) {
      const card = player.hand.pop();
      this._fx('toss', { from: player.id, card: card.id });
      this._recordDiscard(card);
    }
    this._checkSuzyEmpty(player);
    if (!player.fired && this._is(player, 'sm_nam_diver')) {
      addClaim(this, player, { kind: 'draw', skill: 'sm_nam_diver', label: 'Lượt này bạn không bắn phát nào.', trigger: ['Lặn yên +1 lá', 'Không bắn phát nào nên rút 1 lá', 'draw'] });
    }
    this._advanceTurnIndex();
    this.startTurn();
    return { ok: true };
  }

  /** Người đang đi vừa bấm lá muốn giữ cuối lượt. Chỉ để dành cho lúc hết giờ; bấm nút hết lượt thì theo danh sách gửi kèm. */
  markKeep(playerId, uids) {
    const player = this.currentPlayer;
    if (this.phase !== 'play' || player?.id !== playerId || !Array.isArray(uids)) return { ok: false };
    player.keepUids = player.hand.map((c) => c.uid).filter((uid) => uids.includes(uid)).slice(0, this.handLimit(player));
    return { ok: true };
  }

  forceEndTurnTimeout() {
    if (this.phase !== 'play') return { ok: false, error: 'Không ở pha đánh bài.' };
    const player = this.currentPlayer;
    if (!player || !player.alive) return { ok: false, error: 'Không có người chơi hợp lệ.' };
    const handLimit = this.handLimit(player);
    const excess = Math.max(0, player.hand.length - handLimit);
    const autoDiscardUids = [];
    if (excess > 0) {
      const keep = new Set((player.keepUids || []).slice(0, handLimit));
      const pool = player.hand.map((c) => c.uid).filter((uid) => !keep.has(uid)); // lá đã bấm giữ thì không đụng tới
      for (let i = 0; i < excess && pool.length > 0; i += 1) {
        const pickIdx = Math.floor(Math.random() * pool.length);
        autoDiscardUids.push(pool.splice(pickIdx, 1)[0]);
      }
      this._log(`⏱️ Hết giờ lượt! ${player.name} tự động bỏ ${excess} lá dư và kết thúc lượt.`);
    } else {
      this._log(`⏱️ Hết giờ lượt! ${player.name} tự động kết thúc lượt.`);
    }
    this._fx('omen', { to: player.id, text: excess ? `Hết giờ, bỏ ${excess} lá` : 'Hết giờ lượt' });
    return this.endTurn(player.id, autoDiscardUids);
  }

  _canPlayerSelfSave(target) {
    const needed = 1 - target.hp;
    if (needed <= 0) return false;
    const rumAllowed = this._rumAllowed();
    const rumCount = rumAllowed ? target.hand.filter((c) => c.id === 'whiskey').length : 0;
    const rumHealEach = this._is(target, 'dc_brawler_joe') ? 2 : 1;
    let maxHeal = rumCount * rumHealEach;
    if (this._is(target, 'base_doc_sid')) {
      const nonRum = target.hand.length - rumCount;
      maxHeal += Math.floor(nonRum / 2);
    }
    return maxHeal >= needed;
  }

  _applyDamage(target, amount, attacker, opts = {}) {
    target.hp -= amount;
    const p = this.pending;
    const from = (p?.type === 'duel' ? p.otherId : p?.attackerId) || attacker?.id || null;
    this._fx('hit', { from, to: target.id, amount, card: p?.cardId || null });
    this._log(`${target.name} mất ${amount} máu (còn ${Math.max(0, target.hp)}/${target.maxHp}).`);

    if (target.hp <= 0) {
      const pearl = this._gearWorks(target) ? target.inPlay.findIndex((c) => c.id === 'sm_black_pearl') : -1;
      if (this._is(target, 'sm_jonah') && !target.savedOnce) {
        target.savedOnce = true;
        this._heal(target, 2 - target.hp);
        this._log(`🐋 ${target.name} chui ra từ bụng cá, nổi lại với 2 máu!`);
        this._emitSkillTrigger(target, 'Nổi lại!', 'Còn 2 máu', 'heal');
      } else if (pearl >= 0) {
        this._recordDiscard(target.inPlay.splice(pearl, 1)[0]);
        this._heal(target, 1 - target.hp);
        this._log(`${this._cn('sm_black_pearl')} vỡ ra, ${target.name} còn 1 máu!`);
      }
    }
    if (target.hp <= 0) {
      // Interactive self-save window for HUMAN players who can legally survive with Rum or Bác Sĩ Sid
      if (!target.isBot && !opts.skipInteractiveSave && this._canPlayerSelfSave(target)) {
        this.pending = {
          type: 'save_death',
          targetId: target.id,
          attackerId: attacker?.id || null,
          amount,
          needed: 1 - target.hp,
          canRum: this._rumAllowed() && target.hand.some((c) => c.id === 'whiskey'),
          canSid: this._is(target, 'base_doc_sid') && target.hand.length >= 2,
          resumeAfter: opts.resumeAfter || 'clear',
          resumePending: opts.resumePending || null,
          resumeStep: opts.resumeStep,
          onHit: opts.onHit || null,
        };
        this.phase = 'awaiting_response';
        this._log(`⚠️ ${target.name} sắp chìm! Đang chờ tự cứu (cần hồi ${1 - target.hp} máu)...`);
        return { savedPending: true };
      }

      // Auto-save for Bots: drink minimum Rượu Rum (or Sid 2-card heal) ONLY if holding enough to survive!
      if (this._canPlayerSelfSave(target)) {
        if (this._rumAllowed()) {
          const rumHealEach = this._is(target, 'dc_brawler_joe') ? 2 : 1;
          while (target.hp <= 0) {
            const rIdx = target.hand.findIndex((c) => c.id === 'whiskey');
            if (rIdx === -1) break;
            this._discardFromHand(target, rIdx);
            this._heal(target, rumHealEach);
            this._log(`🍺 ${target.name} kịp uống ${this._cn('whiskey')} tự cứu!`);
          }
        }
        while (target.hp <= 0 && this._is(target, 'base_doc_sid') && target.hand.length >= 2) {
          this._discardFromHand(target, target.hand.length - 1);
          this._discardFromHand(target, target.hand.length - 1);
          this._heal(target, 1);
          this._log(`💊 ${this._capn('base_doc_sid')} (${target.name}) kịp bỏ 2 lá tự cứu!`);
        }
      }
    }

    this._finalizeDamageOutcome(target, amount, attacker, opts.onHit);
    return { savedPending: false };
  }

  _finalizeDamageOutcome(target, amount, attacker, onHit = null) {
    if (attacker && attacker.id !== target.id) {
      if (onHit === 'draw') {
        this._give(attacker, 1);
        this._log(`${attacker.name} bắn trúng, rút 1 lá.`);
      }
      if (onHit === 'steal_gear' && target.inPlay.length) {
        const got = takeCard(this, target, { zone: 'inPlay' });
        attacker.hand.push(this._clean(got));
        this._fx('take', { from: target.id, to: attacker.id, card: got.id });
        this._log(`${attacker.name} giật ${got.nameVi} của ${target.name}.`);
      }
      if (target.hp > 0 && attacker.inPlay.length && this._is(target, 'hc_stella_widow')) {
        addClaim(this, target, { kind: 'gear', from: attacker.id, skill: 'hc_stella_widow', label: `${attacker.name} vừa làm bạn mất máu.`, trigger: ['Đòi nợ', `Lấy 1 lá trước mặt ${attacker.name}`, 'steal'] });
      }
    }
    if (target.hp > 0 && this._monster('mo_sharks') && !this._shielded(target)) this._dropRandom(target);
    // Original BANG! order: Bart Vỏ Sắt & Kẻ Sương Mù trigger AFTER Rum/Sid self-save if target survived (hp > 0)!
    if (target.hp > 0 && this._is(target, 'base_iron_bart')) {
      addClaim(this, target, { kind: 'draw', n: amount, skill: 'base_iron_bart', label: `Bạn vừa mất ${amount} máu.`, log: `🛡️ ${this._capn('base_iron_bart')} (${target.name}) rút ${amount} lá sau khi trúng đòn!`, trigger: [`Trúng đòn +${amount} lá`, 'Rút bài phản công', 'draw'] });
    }

    // Kẻ Sương Mù (El Gringo): each time loses HP from another player's card, draw 1 random card from attacker
    if (target.hp > 0 && this._is(target, 'base_dust_stranger') && attacker && attacker.id !== target.id) {
      const n = Math.min(amount, attacker.hand.length);
      if (n) addClaim(this, target, { kind: 'steal', n, from: attacker.id, skill: 'base_dust_stranger', label: `${attacker.name} vừa làm bạn mất máu.`, log: `🌫️ ${this._capn('base_dust_stranger')} (${target.name}) rút trộm ${n} lá từ ${attacker.name}!`, trigger: ['Rút trộm bài', `Lấy bài từ ${attacker.name}`, 'steal'] });
    }

    if (target.hp <= 0) {
      target.hp = 0;
      target.alive = false;
      this._fx('sink', { from: attacker?.id || null, to: target.id });
      // Quạ Đen (Vulture Sam): takes ALL hand & inPlay cards of any eliminated ship!
      const crowSam = this.livingPlayers().find((p) => this._is(p, 'base_crow_sam') && p.id !== target.id);
      if (crowSam) {
        const loot = [...target.hand, ...target.inPlay];
        if (loot.length) addClaim(this, crowSam, { kind: 'loot', cards: loot, n: loot.length, from: target.id, skill: 'base_crow_sam', label: `Tàu ${target.name} vừa chìm.`, log: `🐦 ${this._capn('base_crow_sam')} (${crowSam.name}) thu gom toàn bộ ${loot.length} lá từ tàu chìm ${target.name}!`, trigger: [`Thu gom +${loot.length} lá`, `Từ tàu chìm ${target.name}`, 'steal'] });
      } else {
        for (const dc of [...target.hand, ...target.inPlay]) this._recordDiscard(dc);
      }
      target.hand = [];
      target.inPlay = [];
      for (const p of this.livingPlayers()) {
        if (this._is(p, 'dc_gravedigger_greg') && this._heal(p, 2)) this._emitSkillTrigger(p, 'Trục vớt', 'Hồi 2 máu', 'heal');
        if (this._is(p, 'dc_tracker_herb')) addClaim(this, p, { kind: 'draw', n: 2, skill: 'dc_tracker_herb', label: `Tàu ${target.name} vừa chìm.`, trigger: ['Săn xác', 'Rút 2 lá', 'draw'] });
      }
      const roleLabelVi = {
        marshal: this._rn('marshal'),
        deputy: this._rn('deputy'),
        bandit: this._rn('bandit'),
        drifter: this._rn('drifter'),
      }[target.role] || target.role;
      this._log(`☠️ Chiến hạm ${target.name} đã bị đánh chìm! (Vai trò: ${roleLabelVi})`);

      if (attacker && attacker.alive) {
        if (target.role === 'bandit') {
          addClaim(this, attacker, { kind: 'draw', n: 3, auto: true, trigger: [`Hạ ${this._rn('bandit')}, rút 3 lá`, 'Thưởng 3 lá vào tay', 'draw'], log: `💰 ${attacker.name} nhận thưởng 3 lá vì đánh chìm ${this._rn('bandit')}.` });
        } else if (target.role === 'deputy' && attacker.role === 'marshal') {
          const allLost = [...attacker.hand, ...attacker.inPlay];
          for (const lc of allLost) this._recordDiscard(lc);
          attacker.hand = [];
          attacker.inPlay = [];
          this._log(`⚠️ ${this._rn('marshal')} ${attacker.name} bắn nhầm ${this._rn('deputy')} — bỏ toàn bộ ${allLost.length} lá bài!`);
          this._checkSuzyEmpty(attacker);
        }
      } else if (!attacker && target.role === 'bandit') {
        this._log(`ℹ️ ${target.name} (${this._rn('bandit')}) tự chìm — không ai nhận thưởng 3 lá.`);
      }
    }
  }

  _discardFromHand(player, idx) {
    const [card] = player.hand.splice(idx, 1);
    this._fx('toss', { from: player.id, card: card.id });
    this._recordDiscard(card);
    if (this._is(player, 'dc_steady_molly') && this.currentPlayer?.id !== player.id) addClaim(this, player, { kind: 'draw', skill: 'dc_steady_molly', label: 'Bạn vừa dùng bài ngoài lượt của mình.' });
    this._checkSuzyEmpty(player);
  }

  _advanceTurnIndex() {
    for (let i = 1; i <= this.players.length; i++) {
      const n = this.players.length;
      const idx = (this.turnIndex + i * this.turnDirection + n * n) % n;
      if (this.players[idx].alive) {
        this.turnIndex = idx;
        // Đô Đốc còn sống tới hết trận, nên mỗi lần tới lượt Đô Đốc là một vòng mới
        if (this.players[idx].role === 'marshal') this.roundNumber += 1;
        return;
      }
    }
  }

  _checkWin() {
    const alive = this.livingPlayers();
    const marshalAlive = alive.some((p) => p.role === 'marshal');
    const banditsAlive = alive.some((p) => p.role === 'bandit');
    const driftersAlive = alive.some((p) => p.role === 'drifter');

    if (!marshalAlive) {
      this.phase = 'finished';
      if (alive.length === 1 && alive[0].role === 'drifter') {
        this.winner = { team: 'drifter', labelVi: `${this._rn('drifter')} chiến thắng!` };
      } else {
        this.winner = { team: 'bandit', labelVi: `${this._rn('bandit')} chiến thắng!` };
      }
      this._log(`🏆 ${this.winner.labelVi}`);
    } else if (!banditsAlive && !driftersAlive) {
      this.phase = 'finished';
      this.winner = { team: 'law', labelVi: `${this._rn('marshal')} & ${this._rn('deputy')} chiến thắng!` };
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
      if (publicPending.type === 'claim') publicPending = claimView(this, viewerId);
      else if (publicPending.type === 'draw_carl' && viewerId !== publicPending.targetId) {
        publicPending = { ...publicPending, cards: [] };
      } else if (publicPending.type === 'save_death') {
        const { resumePending, resumeStep, onHit, canRum, canSid, ...safePending } = publicPending;
        publicPending = viewerId === publicPending.targetId ? { ...safePending, canRum, canSid } : safePending; // có Rum hay không là bài kín, chỉ người đang tự cứu được biết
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
      nextEvent: this.eventDeck.at(-1) || null,
      eventRemaining: this.eventDeck.length,
      activeMonster: this.activeMonster,
      nextMonster: this.monsterDeck.at(-1) || null,
      monsterRemaining: this.monsterDeck.length,
      options: viewerId ? this.getOptions(viewerId) : null,
      activeStation: this.activeStation,
      activeRailcars: this.activeRailcars,
      deckCount: this.deck.length,
      discardCount: this.discardPile.length,
      lastCheck: this.lastCheck,
      turnSeq: this.turnSeq,
      checkHistory: this.checkHistory || [],
      lastSkillTrigger: this.lastSkillTrigger || null,
      fx: this.fx || [],
      tally: this.tally || {},
      lastDiscard: this.lastDiscard,
      lastShuffleAt: this.lastShuffleAt,
      log: this.log.slice(-60),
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
          handLimit: this.handLimit(p),
          range: this.getAttackRange(p),
          distance: viewerId && p.alive ? this.getDistance(viewerId, p.id) : null,
          gold: p.gold,
          fame: p.fame,
          isLegend: p.isLegend,
        };
      }),
    };
  }
}
