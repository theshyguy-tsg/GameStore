// Chỉ cộng các ván hoàn thành. Ván lỗi và quá giới hạn bước nằm trong thống kê gốc.
const wins = () => ({ law: 0, bandit: 0, drifter: 0 });

export function createBotReport() {
  const report = {
    winRatePct: {}, minRounds: null, maxRounds: null,
    vsMarshal: { deputy: {}, bandit: {}, drifter: {}, drifterFinal: {} },
    eligible: 0, probeGames: 0, firstRoundProbes: 0, banditFollowGames: 0,
    probeWinners: wins(), noProbeEligibleWinners: wins(),
    attackedDeputyGames: 0, killedDeputyGames: 0, deputyOpportunities: 0, deputySelected: 0,
    attacksAfterDeputy: 0, gamesAfterDeputy: 0, finalDuelGames: 0,
    anomalyCount: 0, anomalies: [],
  };

  function add(engine, match) {
    const row = engine.observation;
    const eligible = engine.players.some((p) => p.role === 'drifter' && p.probeMarshal !== undefined);
    const winner = engine.winner?.team;
    report.minRounds = Math.min(report.minRounds ?? Infinity, engine.roundNumber);
    report.maxRounds = Math.max(report.maxRounds ?? 0, engine.roundNumber);
    for (const { role, kind } of row.attacks) {
      const counts = report.vsMarshal[role];
      counts[kind] = (counts[kind] || 0) + 1;
    }
    if (eligible) report.eligible++;
    if (row.probes) {
      report.probeGames++;
      if (row.firstRoundProbe) report.firstRoundProbes++;
      if (row.banditFollow) report.banditFollowGames++;
      if (winner) report.probeWinners[winner]++;
    } else if (eligible && winner) {
      report.noProbeEligibleWinners[winner]++;
    }
    if (row.attackedDeputy) report.attackedDeputyGames++;
    if (row.killedDeputy) report.killedDeputyGames++;
    report.deputyOpportunities += row.deputyOpportunities;
    report.deputySelected += row.deputySelected;
    report.attacksAfterDeputy += row.attackedBanditAfterDeputy;
    if (row.attackedBanditAfterDeputy) report.gamesAfterDeputy++;
    if (row.finalDuel) report.finalDuelGames++;
    report.anomalyCount += row.anomalies.length;
    for (const issue of row.anomalies) {
      if (report.anomalies.length >= 12) break;
      report.anomalies.push({ match, ...issue });
    }
  }

  function finish({ winners, completed }) {
    for (const [team, count] of Object.entries(winners)) {
      report.winRatePct[team] = completed ? Number((100 * count / completed).toFixed(2)) : null;
    }
    return report;
  }

  return { add, finish };
}
