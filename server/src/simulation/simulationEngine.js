import { GameEngine } from '../gameEngine.js';
import { optionsFor } from '../rules/effects.js';

const direct = ['shot', 'attack', 'duel'];
const hostile = [...direct, 'steal', 'discard', 'jail', 'trap', 'swap'];
const area = ['shot_all', 'attack_all'];

// Chỉ simulator khởi tạo lớp này. Phòng thật vẫn dùng GameEngine nguyên bản.
export class SimulationEngine extends GameEngine {
  observation = {
    attacks: [], anomalies: [], probes: 0, firstRoundProbe: false, banditFollow: false,
    attackedDeputy: false, killedDeputy: false, attackedBanditAfterDeputy: 0,
    deputyOpportunities: 0, deputySelected: 0, finalDuel: false,
  };

  playCard(...args) {
    return this.observeCard(args, false, () => super.playCard(...args));
  }

  useInPlay(...args) {
    return this.observeCard(args, true, () => super.useInPlay(...args));
  }

  observeCard([id, uid, targetId], fromPlay, play) {
    const actor = this.currentPlayer;
    const card = (fromPlay ? actor.inPlay : actor.hand).find((c) => c.uid === uid);
    if (!card || actor.id !== id || actor.role === 'marshal') return play();

    // Xét đúng lá còn trên tay hoặc trước mặt khi bot quyết định, trước khi engine bỏ lá.
    const { kind, targets } = optionsFor(this, actor, card, fromPlay);
    const target = this.players.find((p) => p.id === targetId);
    const marshal = this.players.find((p) => p.role === 'marshal');
    const alive = this.livingPlayers();
    const deputies = alive.filter((p) => p.role === 'deputy');
    const suspected = deputies.filter((p) => targets?.[p.id] === '' && this.hostilityToMarshal?.[p.id] < 0);
    const removesCards = ['wave', 'discard_all'].includes(kind) && (marshal.hand.length || marshal.inPlay.length);
    const hitsMarshal = area.includes(kind) && this._areaTargets(actor, card).includes(marshal);
    const probeAllowed = kind === 'shot' && this.roundNumber <= 2 && !actor.fired
      && marshal.hp >= 3 && alive.length >= 4 && deputies.length > 0;
    const result = play();
    if (!result.ok) return result;

    if (hitsMarshal || removesCards || (target === marshal && hostile.includes(kind))) {
      this.recordMarshalAction(actor, hitsMarshal ? 'area' : kind, alive.length, probeAllowed);
    }
    if (actor.role === 'drifter' && target && target !== marshal && direct.includes(kind)) {
      const row = this.observation;
      if (target.role === 'deputy') row.attackedDeputy = true;
      if (!deputies.length && target.role === 'bandit' && this.players.some((p) => p.role === 'deputy')) {
        row.attackedBanditAfterDeputy++;
      }
      if (suspected.length) {
        row.deputyOpportunities++;
        if (suspected.includes(target)) row.deputySelected++;
      }
    }
    return result;
  }

  recordMarshalAction(actor, kind, living, probeAllowed = false) {
    const row = this.observation;
    const final = actor.role === 'drifter' && living === 2;
    const attack = direct.includes(kind) || kind === 'area';
    row.attacks.push({ role: final ? 'drifterFinal' : actor.role, kind });
    if (final && attack) row.finalDuel = true;
    if (actor.role === 'bandit' && row.probes && direct.includes(kind)) row.banditFollow = true;
    if (actor.role === 'drifter' && !final && probeAllowed && !row.probes) {
      row.probes++;
      row.firstRoundProbe = this.roundNumber === 1;
    } else if (actor.role === 'deputy' || (actor.role === 'drifter' && !final)) {
      row.anomalies.push({ round: this.roundNumber, role: actor.role, kind });
    }
  }

  resolveDrawChoice(id, choice = {}) {
    const pending = this.pending;
    if (!['draw_jesse', 'draw_pat'].includes(pending?.type)) return super.resolveDrawChoice(id, choice);
    const actor = this.players.find((p) => p.id === id);
    const jesse = pending?.type === 'draw_jesse' && !choice.fromDeck;
    const pat = pending?.type === 'draw_pat';
    const ownerId = pat ? pending.candidates.find((c) => c.cardUid === choice.cardUid)?.id : choice.targetId;
    const marshal = this.players.find((p) => p.role === 'marshal');
    const result = super.resolveDrawChoice(id, choice);
    if (result.ok && (jesse || pat) && ownerId === marshal.id) {
      this.recordMarshalAction(actor, jesse ? 'jesse' : 'pat', this.livingPlayers().length);
    }
    return result;
  }

  _fx(kind, data) {
    super._fx(kind, data);
    if (kind === 'sink' && this.observation) {
      const attacker = this.players.find((p) => p.id === data.from);
      const victim = this.players.find((p) => p.id === data.to);
      if (attacker?.role === 'drifter' && victim?.role === 'deputy') this.observation.killedDeputy = true;
    }
  }
}
