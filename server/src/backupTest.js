/** Kiểm sao lưu và phục hồi trên thư mục tạm: node server/src/backupTest.js */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { EVERY_MS, expired, inspect, listBackups, takenAt } from './db/backup.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'tuban-backup-'));
const DB = path.join(TMP, 'data', 'tuban.sqlite');
const DIR = path.join(TMP, 'data', 'backups');
const PORT = 8300 + Math.floor(Math.random() * 90);
const env = { ...process.env, TUBAN_DB: DB, PORT: String(PORT) };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const nameAt = (ms) => `tuban_${new Date(ms).toISOString().replace(/[:.]/g, '-')}_auto.sqlite`;
const script = (...args) => spawnSync(process.execPath, [path.join(ROOT, 'scripts/backup.mjs'), ...args], { env, encoding: 'utf8' });

let child;
async function boot() {
  child = spawn(process.execPath, [path.join(ROOT, 'server/src/index.js')], { env, stdio: ['ignore', 'ignore', 'inherit'] });
  for (let i = 0; i < 80; i += 1) { if (await fetch(`http://127.0.0.1:${PORT}/health`).then((r) => r.ok, () => false)) return sleep(200); await sleep(100); }
  throw new Error('Máy chủ không lên');
}
const kill = () => new Promise((r) => { child.once('exit', r); child.kill('SIGKILL'); });
const join = (displayName) => fetch(`http://127.0.0.1:${PORT}/api/auth/guest`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ displayName }) }).then((r) => r.json());
/** Làm như bản gần nhất đã được chụp từ lâu. */
const age = (ms) => { const f = listBackups(DIR).at(-1); fs.renameSync(path.join(DIR, f), path.join(DIR, nameAt(takenAt(f) - ms))); };

try {
  // Luật giữ bản: 40 ngày, mỗi 6 giờ một bản
  const now = Date.parse('2026-12-24T12:00:00Z');
  let files = [];
  for (let t = now - 40 * 86_400_000; t <= now; t += EVERY_MS) { files.push(nameAt(t)); const gone = new Set(expired(files, t)); files = files.filter((f) => !gone.has(f)); }
  const old = files.filter((f) => now - takenAt(f) > 48 * 3_600_000);
  assert.equal(files.at(-1), nameAt(now));
  assert.equal(new Set(old.map((f) => new Date(takenAt(f)).toDateString())).size, old.length); // ngày cũ chỉ còn một bản
  assert.ok(files.length >= 34 && files.length <= 40, `còn ${files.length} bản`);
  assert.deepEqual(expired([nameAt(now - 90 * 86_400_000)], now), []); // chỉ còn một bản thì không xóa, dù rất cũ
  console.log('✓ Giữ đủ 2 ngày gần nhất và mỗi ngày một bản trong 30 ngày');

  await boot();
  assert.equal(listBackups(DIR).length, 1);
  await join('An'); await kill(); await boot();
  assert.equal(listBackups(DIR).length, 1); // vừa sao lưu xong thì không chụp thêm
  await kill(); age(7 * 3_600_000); await boot();
  assert.equal(listBackups(DIR).length, 2);
  assert.equal(inspect(path.join(DIR, listBackups(DIR).at(-1))).users, 1);
  console.log('✓ Bị tắt ngang nhiều lần vẫn sao lưu đúng khi quá 6 giờ, bản sao có đủ dữ liệu');

  const out = path.join(TMP, 'ngoai');
  assert.equal(script('copy-to', out).status, 0);
  assert.equal(listBackups(out).length, 1);
  await kill(); age(7 * 3_600_000); await boot();
  assert.equal(listBackups(out).length, 2);
  await kill(); age(7 * 3_600_000);
  fs.rmSync(out, { recursive: true }); fs.writeFileSync(out, 'ổ rời đã rút');
  await boot();
  assert.equal(listBackups(DIR).length, 4); // không chép ra ngoài được thì bản trong máy vẫn có
  assert.ok(!fs.readdirSync(DIR).some((f) => f.endsWith('.part')));
  console.log('✓ Tự chép ra ngoài; nơi chép hỏng thì vẫn sao lưu trong máy');

  const good = listBackups(DIR).at(-1);
  await join('Bình');
  assert.match(script('restore', good).stderr, /đang chạy/); // không cho đè dữ liệu khi game đang chạy
  await kill();
  assert.equal(script('restore', good).status, 0);
  assert.equal(inspect(DB).users, 1);
  await boot();
  fs.writeFileSync(path.join(DIR, nameAt(Date.now())), 'rác');
  assert.match(script().stdout, /HỎNG/);
  await kill();
  assert.notEqual(script('restore', listBackups(DIR).at(-1)).status, 0); // bản hỏng thì không phục hồi, dữ liệu đang có giữ nguyên
  assert.equal(inspect(DB).users, 1);
  console.log('✓ Phục hồi được, không đè khi game đang chạy, không nhận bản hỏng');
} finally {
  child?.kill('SIGKILL');
  await sleep(300);
  fs.rmSync(TMP, { recursive: true, force: true });
}
