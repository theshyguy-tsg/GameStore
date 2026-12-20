import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const schemaPath = path.join(__dirname, 'schema.sql');
const seedPath = path.join(__dirname, 'seed.sql');

const REQUIRED_TABLES = [
  'users',
  'user_sessions',
  'avatar_items',
  'user_profiles',
  'user_inventory',
  'games',
  'game_expansions',
  'rooms',
  'room_expansions',
  'room_players',
  'matches',
  'match_players',
  'match_logs',
  'friendships',
  'avatar_interactions',
  'system_logs',
  'user_settings',
  'room_settings',
  'room_spectators',
  'chat_groups',
  'daily_challenges',
  'leaderboard_ratings',
];

const schema = fs.readFileSync(schemaPath, 'utf8');
const seed = fs.readFileSync(seedPath, 'utf8');

const missing = REQUIRED_TABLES.filter((t) => {
  const re = new RegExp(`CREATE\\s+TABLE\\s+(IF\\s+NOT\\s+EXISTS\\s+)?${t}\\b`, 'i');
  return !re.test(schema);
});

if (missing.length > 0) {
  console.error('Migration check FAILED. Missing tables:', missing.join(', '));
  process.exit(1);
}

console.log(`Migration schema check PASSED: ${REQUIRED_TABLES.length}/${REQUIRED_TABLES.length} tables defined.`);
console.log(`  - schema.sql: ${schema.length} bytes`);
console.log(`  - seed.sql:   ${seed.length} bytes`);
console.log(`  - DATABASE_URL configured: ${process.env.DATABASE_URL ? 'YES (ready for pg/Supabase apply)' : 'NO (local JSON store active)'}`);
