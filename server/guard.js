/**
 * Người gác máy chủ game: chạy `node server/guard.js` thay cho `node server/src/index.js`.
 *
 * - Máy chủ sập thì bật lại ngay. Sập liên tiếp thì giãn dần, tối đa 30 giây, để không quay vòng làm nóng máy.
 * - Cứ 10 giây hỏi /health một lần. Treo ba lần liền thì tắt rồi bật lại.
 * - Cửa sổ lệnh bị đóng: máy chủ con thấy mất người gác thì tự ghi dữ liệu rồi thoát, không bị bỏ lại chạy ngầm.
 * - Ctrl + C: tắt máy chủ cho nó kịp ghi dữ liệu, rồi mới thoát.
 */
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { logger } from './src/logger.js';

const ENTRY = path.resolve(path.dirname(fileURLToPath(import.meta.url)), 'src/index.js');
const HEALTH = `http://127.0.0.1:${process.env.PORT || 8080}/health`;
const CHECK_MS = Number(process.env.GUARD_CHECK_MS) || 10_000;
const STEADY_MS = 60_000; // chạy yên chừng này thì coi như đã khỏe

let child = null;
let startedAt = 0;
let wait = 0;
let misses = 0;
let stopping = false;
const say = (text) => console.log(`[gác ${new Date().toLocaleTimeString('vi-VN')}] ${text}`);

function start() {
  startedAt = Date.now();
  misses = 0;
  child = spawn(process.execPath, [ENTRY], { stdio: ['inherit', 'inherit', 'inherit', 'ipc'] });
  child.on('exit', (code, signal) => {
    child = null;
    if (stopping) process.exit(0);
    wait = Date.now() - startedAt > STEADY_MS ? 500 : Math.min(30_000, Math.max(500, wait * 2));
    logger.fatal('guard', 'server_exited', { code, signal, restartInMs: wait });
    say(`Máy chủ dừng (mã ${code ?? signal}). Bật lại sau ${wait / 1000} giây.`);
    setTimeout(() => { if (!stopping) start(); }, wait);
  });
}

async function check() {
  if (!child || Date.now() - startedAt < 8_000) return;
  try {
    const res = await fetch(HEALTH, { signal: AbortSignal.timeout(5_000) });
    if (!res.ok) throw new Error(String(res.status));
    misses = 0;
  } catch {
    misses += 1;
    if (misses < 3 || !child) return;
    logger.fatal('guard', 'server_hung', { misses });
    say('Máy chủ không trả lời ba lần liền, bật lại.');
    child.kill('SIGKILL');
  }
}

for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP', 'SIGBREAK']) {
  process.on(signal, () => {
    if (stopping) return;
    stopping = true;
    if (!child) process.exit(0);
    // Ctrl + C ở cửa sổ lệnh đã tới cả máy chủ con. Chỉ ép tắt nếu quá lâu.
    setTimeout(() => { child?.kill('SIGKILL'); process.exit(0); }, 4_000);
  });
}

start();
setInterval(check, CHECK_MS);
