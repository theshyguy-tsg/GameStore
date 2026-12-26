import { loadCatalog, loadCardContent } from '../dataLoader.js';
import { runSimulation } from '../simulator.js';

const [matches = 50, playerCount = 5] = process.argv.slice(2).map(Number);
if (!Number.isInteger(matches) || matches < 1 || matches > 200 ||
    !Number.isInteger(playerCount) || playerCount < 3 || playerCount > 8) {
  console.error('Cách dùng: node server/src/simulation/run.js [1-200 ván] [3-8 người]');
  process.exitCode = 1;
} else {
  const catalog = loadCatalog();
  loadCardContent(catalog);
  const report = runSimulation(catalog, { matches, playerCount });
  console.log(JSON.stringify({ report }, null, 2));
  if (report.crashed || report.timedOut || !report.invariantsPassed || report.bot.anomalyCount) {
    process.exitCode = 1;
  }
}
