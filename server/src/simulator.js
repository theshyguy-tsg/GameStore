import { SimulationEngine } from './simulation/simulationEngine.js';
import { createBotReport } from './simulation/botReport.js';
import { runBotStep } from './botAI.js';

/**
 * Runs headless automated BANG! / Loạn Biển matches to stress-test logic & invariants.
 * Returns detailed pass/fail metrics and any discovered edge-case anomalies.
 */
export function runSimulation(catalog, { matches = 20, playerCount = 6, maxSteps = 1500, expansions = [] } = {}) {
  const nMatches = Math.max(1, Math.min(200, Number(matches) || 20));
  const nPlayers = Math.max(3, Math.min(8, Number(playerCount) || 6));
  const expList = ['base', ...new Set([...(nPlayers >= 8 ? ['dodge_city'] : []), ...expansions])];

  const stats = {
    matchesRun: nMatches,
    playerCount: nPlayers,
    completed: 0,
    timedOut: 0,
    crashed: 0,
    avgRounds: 0,
    winners: { law: 0, bandit: 0, drifter: 0 },
    shuffles: 0,
    totalChecks: 0,
    invariantsPassed: true,
    issues: [],
  };

  const botReport = createBotReport();
  let sumRounds = 0;

  for (let m = 1; m <= nMatches; m++) {
    try {
      const players = Array.from({ length: nPlayers }, (_, i) => ({
        id: `sim_${i}`,
        name: `Bot ${i + 1}`,
        isBot: true,
      }));
      const engine = new SimulationEngine(catalog, players, expList);
      const countAllCards = () =>
        engine.deck.length +
        engine.discardPile.length +
        (engine.pending?.pool?.length || 0) +
        (engine.pending?.cards?.length || 0) +
        engine.players.reduce((s, p) => s + p.hand.length + p.inPlay.length, 0);
      const initialTotal = countAllCards();

      // Invariant 1: Marshal takes Turn 1 (or was skipped by no jail at start)
      const marshal = engine.players.find((p) => p.role === 'marshal');
      if (!marshal) {
        stats.issues.push({ match: m, type: 'NO_MARSHAL', detail: 'Không tìm thấy Đô Đốc!' });
        stats.invariantsPassed = false;
      }

      let steps = 0;
      let lastShuffleAt = engine.lastShuffleAt;
      let lastCheckAt = engine.lastCheck?.at || 0;

      while (engine.phase !== 'finished' && steps < maxSteps) {
        steps += 1;
        const ok = runBotStep(engine);
        if (!ok && engine.phase === 'play') {
          engine.endTurn(engine.currentPlayer.id);
        }

        if (engine.lastShuffleAt && engine.lastShuffleAt !== lastShuffleAt) {
          lastShuffleAt = engine.lastShuffleAt;
          stats.shuffles += 1;
        }
        if (engine.lastCheck && engine.lastCheck.at !== lastCheckAt) {
          lastCheckAt = engine.lastCheck.at;
          stats.totalChecks += 1;
        }

        // Invariant 2: card conservation (including temporary pending pools like Chợ Nổi & Carl Hoa Tiêu)
        const nowTotal = countAllCards();
        if (nowTotal !== initialTotal) {
          stats.issues.push({
            match: m,
            step: steps,
            type: 'CARD_CONSERVATION',
            detail: `Tổng bài lệch: ban đầu ${initialTotal}, hiện tại ${nowTotal}`,
          });
          stats.invariantsPassed = false;
          break;
        }

        // Hạm Đội Ma cho phép tàu đã chìm trở lại với 0 máu chỉ trong lượt của chính nó.
        for (const p of engine.players) {
          const saving = engine.pending?.type === 'save_death' && engine.pending.targetId === p.id;
          const ghostTurn = p.ghost && p.hp === 0 && p === engine.currentPlayer && engine._weather('hn_ghost_town');
          if (p.alive && p.hp <= 0 && !saving && !ghostTurn) {
            stats.issues.push({ match: m, step: steps, type: 'LIVING_ZERO_HP', detail: `${p.name} còn sống nhưng hp=${p.hp}` });
            stats.invariantsPassed = false;
          }
          if (p.role === 'marshal' && p.inPlay.some((c) => c.id === 'stockade')) {
            stats.issues.push({ match: m, step: steps, type: 'JAILED_MARSHAL', detail: `Đô Đốc ${p.name} bị nhốt Hầm Giam!` });
            stats.invariantsPassed = false;
          }
          const blueIds = p.inPlay.filter((c) => c.border === 'blue' && c.category !== 'weapon').map((c) => c.id);
          if (new Set(blueIds).size !== blueIds.length) {
            stats.issues.push({ match: m, step: steps, type: 'DUPLICATE_BLUE', detail: `${p.name} trùng trang bị xanh: ${blueIds.join(',')}` });
            stats.invariantsPassed = false;
          }
        }
      }

      if (engine.phase === 'finished') {
        botReport.add(engine, m);
        stats.completed += 1;
        sumRounds += engine.roundNumber;
        if (engine.winner?.team && stats.winners[engine.winner.team] !== undefined) {
          stats.winners[engine.winner.team] += 1;
        }
      } else {
        stats.timedOut += 1;
      }
    } catch (err) {
      stats.crashed += 1;
      stats.invariantsPassed = false;
      stats.issues.push({ match: m, type: 'CRASH', detail: String(err?.message || err) });
    }
  }

  stats.avgRounds = stats.completed > 0 ? Number((sumRounds / stats.completed).toFixed(1)) : 0;
  stats.issues = stats.issues.slice(0, 12);
  stats.bot = botReport.finish(stats);
  return stats;
}
