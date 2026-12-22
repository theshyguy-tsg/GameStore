import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { discoverDatabaseFiles } from '../../../database/migrate.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
void __dirname;

let pool = null;
let initialized = false;

export function isPostgresEnabled() {
  return Boolean(process.env.DATABASE_URL);
}

/**
 * Lazy-load PostgreSQL pool (supports Neon Postgres via `pg` package).
 * Install in server/ when connecting production DB: `npm install pg`
 */
export async function getPool() {
  if (!isPostgresEnabled()) return null;
  if (pool) return pool;

  const { Pool } = await import('pg');
  pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: process.env.PGSSLMODE === 'disable' ? false : { rejectUnauthorized: false },
    max: Number(process.env.PG_POOL_MAX || 10),
    idleTimeoutMillis: 30_000,
  });
  return pool;
}

export async function query(text, params = []) {
  const p = await getPool();
  if (!p) throw new Error('DATABASE_URL is not configured');
  return p.query(text, params);
}

export async function initSchema() {
  if (!isPostgresEnabled() || initialized) return false;
  const { migrations, seeds } = discoverDatabaseFiles();
  for (const m of migrations) {
    const sql = fs.readFileSync(m.file, 'utf8');
    await query(sql);
  }
  for (const s of seeds) {
    const sql = fs.readFileSync(s.file, 'utf8');
    await query(sql);
  }
  initialized = true;
  return true;
}

export async function checkPostgresHealth() {
  if (!isPostgresEnabled()) return { enabled: false, ok: false, mode: 'local_json' };
  try {
    const res = await query('SELECT NOW() AS now');
    return { enabled: true, ok: true, mode: 'neon_postgres', now: res.rows[0]?.now };
  } catch (err) {
    return { enabled: true, ok: false, mode: 'neon_postgres', error: err.message };
  }
}
