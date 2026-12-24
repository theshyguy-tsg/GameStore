import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { applyContentText, normalizeContent } from '../../web-preview/games/loan-bien/card/card-content.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CONTENT_FILE = path.resolve(__dirname, '../../web-preview/games/loan-bien/card/design/card-content.json');
const DATA_DIR = path.resolve(__dirname, '../../games/loan-bien/data');

function readJson(filename) {
  return JSON.parse(fs.readFileSync(path.join(DATA_DIR, filename), 'utf8'));
}

/** Đọc bản thiết kế lá đã duyệt trong Studio và ghi chữ của nó lên catalog. */
export function loadCardContent(catalog) {
  const content = normalizeContent(JSON.parse(fs.readFileSync(CONTENT_FILE, 'utf8')));
  applyContentText(catalog, content);
  catalog.roleCards = content.role;
  return content.revision;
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
