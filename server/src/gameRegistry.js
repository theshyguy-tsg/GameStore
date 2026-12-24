import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const GAMES_DIR = path.resolve(__dirname, '../../games');

export function loadGameModules() {
  if (!fs.existsSync(GAMES_DIR)) return [];
  const entries = fs.readdirSync(GAMES_DIR, { withFileTypes: true });
  const modules = [];
  for (const ent of entries) {
    if (!ent.isDirectory()) continue;
    const cfgPath = path.join(GAMES_DIR, ent.name, 'game.config.json');
    if (!fs.existsSync(cfgPath)) continue;
    try {
      modules.push(JSON.parse(fs.readFileSync(cfgPath, 'utf8')));
    } catch {
      // ignore invalid config
    }
  }
  return modules.sort((a, b) => Number(b.isPlayable) - Number(a.isPlayable));
}

let names = null;
/** Tên trò để ghi vào sổ xu và thông báo. */
export function gameName(gameId) {
  names ??= new Map(loadGameModules().map((g) => [g.id, g.name]));
  return names.get(gameId) || 'Tụ Bàn';
}
