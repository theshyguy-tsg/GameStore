import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const MIGRATIONS_DIR = path.join(__dirname, 'migrations');
const SEEDS_DIR = path.join(__dirname, 'seeds');
const GAMES_DIR = path.join(ROOT_DIR, 'games');

const REQUIRED_TABLES = [
  'schema_migrations',
  'users',
  'user_sessions',
  'email_otps',
  'avatar_items',
  'user_profiles',
  'user_inventory',
  'user_settings',
  'games',
  'game_expansions',
  'rooms',
  'room_expansions',
  'room_players',
  'room_settings',
  'room_spectators',
  'matches',
  'match_players',
  'match_logs',
  'leaderboard_ratings',
  'system_logs',
  'friendships',
  'chat_groups',
  'chat_messages',
  'avatar_interactions',
  'daily_challenges',
  'daily_claims',
];

function listSqlFiles(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((f) => f.endsWith('.sql'))
    .sort()
    .map((f) => path.join(dir, f));
}

export function discoverDatabaseFiles() {
  const migrations = listSqlFiles(MIGRATIONS_DIR).map((file) => ({
    version: `hub/${path.basename(file)}`,
    file,
  }));

  const seeds = listSqlFiles(SEEDS_DIR).map((file) => ({
    name: `hub/${path.basename(file)}`,
    file,
  }));

  if (fs.existsSync(GAMES_DIR)) {
    const gameSlugs = fs
      .readdirSync(GAMES_DIR, { withFileTypes: true })
      .filter((d) => d.isDirectory())
      .map((d) => d.name)
      .sort();

    for (const slug of gameSlugs) {
      const gameMigrationsDir = path.join(GAMES_DIR, slug, 'db', 'migrations');
      for (const file of listSqlFiles(gameMigrationsDir)) {
        migrations.push({ version: `game:${slug}/${path.basename(file)}`, file });
      }
      const gameSeed = path.join(GAMES_DIR, slug, 'db', 'seed.sql');
      if (fs.existsSync(gameSeed)) {
        seeds.push({ name: `game:${slug}/seed.sql`, file: gameSeed });
      }
    }
  }

  return { migrations, seeds };
}

function validateSchema(migrations) {
  const combinedSql = migrations.map((m) => fs.readFileSync(m.file, 'utf8')).join('\n');
  const missing = REQUIRED_TABLES.filter((table) => {
    const re = new RegExp(`CREATE\\s+TABLE\\s+(IF\\s+NOT\\s+EXISTS\\s+)?${table}\\b`, 'i');
    return !re.test(combinedSql);
  });
  return { missing, totalBytes: combinedSql.length };
}

async function applyToPostgres(migrations, seeds, runSeeds) {
  const { Pool } = await import('pg');
  const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: process.env.PGSSLMODE === 'disable' ? false : { rejectUnauthorized: false },
  });

  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        version VARCHAR(120) PRIMARY KEY,
        applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);

    const appliedRes = await pool.query('SELECT version FROM schema_migrations');
    const applied = new Set(appliedRes.rows.map((r) => r.version));

    for (const m of migrations) {
      if (applied.has(m.version)) {
        console.log(`  [skip]  ${m.version}`);
        continue;
      }
      const sql = fs.readFileSync(m.file, 'utf8');
      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        await client.query(sql);
        await client.query('INSERT INTO schema_migrations (version) VALUES ($1) ON CONFLICT DO NOTHING', [m.version]);
        await client.query('COMMIT');
        console.log(`  [apply] ${m.version}`);
      } catch (err) {
        await client.query('ROLLBACK');
        throw err;
      } finally {
        client.release();
      }
    }

    if (runSeeds) {
      for (const s of seeds) {
        const sql = fs.readFileSync(s.file, 'utf8');
        await pool.query(sql);
        console.log(`  [seed]  ${s.name}`);
      }
    }
  } finally {
    await pool.end();
  }
}

async function main() {
  const args = new Set(process.argv.slice(2));
  const shouldApply = args.has('--apply');
  const shouldSeed = args.has('--seed');

  const { migrations, seeds } = discoverDatabaseFiles();
  const { missing, totalBytes } = validateSchema(migrations);

  if (missing.length > 0) {
    console.error('Migration check FAILED. Missing tables:', missing.join(', '));
    process.exit(1);
  }

  console.log(`Migration schema check PASSED: ${REQUIRED_TABLES.length}/${REQUIRED_TABLES.length} tables across ${migrations.length} migration(s) (${totalBytes} bytes).`);
  for (const m of migrations) {
    console.log(`  - migration: ${m.version}`);
  }
  for (const s of seeds) {
    console.log(`  - seed:      ${s.name}`);
  }

  if (shouldApply) {
    if (!process.env.DATABASE_URL) {
      console.error('Cannot run --apply without DATABASE_URL set.');
      process.exit(1);
    }
    console.log('\nApplying migrations to PostgreSQL...');
    await applyToPostgres(migrations, seeds, shouldSeed);
    console.log('Done.');
  } else {
    console.log(`  - DATABASE_URL configured: ${process.env.DATABASE_URL ? 'YES (run with --apply --seed to execute)' : 'NO (local JSON store active)'}`);
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((err) => {
    console.error('Migration failed:', err);
    process.exit(1);
  });
}
