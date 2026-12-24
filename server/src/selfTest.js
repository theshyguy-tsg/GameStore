import { loadCardContent, loadCatalog } from './dataLoader.js';
import { GameEngine } from './gameEngine.js';
import { runBotStep } from './botAI.js';

const catalog = loadCatalog();
loadCardContent(catalog);
console.log('Loaded catalog:', {
  expansions: catalog.expansions.length,
  characters: catalog.characters.length,
  cardDefs: catalog.cards.length,
  events:
    catalog.events.high_noon.length +
    catalog.events.a_fistful_of_cards.length +
    catalog.events.wild_west_show.length,
  railcars: catalog.train.railcars.length,
  stations: catalog.train.stations.length,
  legends: catalog.legends.legendaryCharacters.length,
});

const allExpansionIds = catalog.expansions.map((e) => e.id);
const players = Array.from({ length: 6 }, (_, i) => ({
  id: `bot_${i + 1}`,
  name: `Bot ${i + 1}`,
  isBot: true,
}));

const engine = new GameEngine(catalog, players, allExpansionIds);
let steps = 0;
while (engine.phase !== 'finished' && steps < 1000) {
  runBotStep(engine);
  steps++;
}

console.log(`Simulation finished in ${steps} steps | phase=${engine.phase} | round=${engine.roundNumber}`);
if (engine.winner) console.log('Winner:', engine.winner.labelVi);
else console.log('Last log:', engine.log.slice(-3));
