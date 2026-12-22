import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.resolve(__dirname, '../../games/loan-bien/data');

function readJson(filename) {
  return JSON.parse(fs.readFileSync(path.join(DATA_DIR, filename), 'utf8'));
}

export function loadCatalog() {
  return {
    expansions: readJson('expansions.json'),
    roles: readJson('roles.json'),
    characters: readJson('characters.json'),
    cards: readJson('cards.json'),
    events: readJson('events.json'),
    train: readJson('train.json'),
    legends: readJson('legends.json'),
  };
}
