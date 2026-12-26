/**
 * Giữ game, Studio và đường hầm Cloudflare chạy nền, không cần cửa sổ lệnh nào.
 *
 *   node scripts/run-online.mjs            chạy (tệp khởi động của Windows gọi lệnh này)
 *   node scripts/run-online.mjs status     xem đang chạy ra sao
 *   node scripts/run-online.mjs restart    bật lại game và Studio, đường hầm giữ nguyên
 *   node scripts/run-online.mjs stop       tắt hết
 *   node scripts/run-online.mjs install    tự chạy mỗi khi đăng nhập Windows
 *   node scripts/run-online.mjs uninstall  bỏ tự chạy
 *
 * Đường ống có tên vừa để nhận lệnh, vừa bảo đảm chỉ có một bản chạy. Nhật ký ở server/logs/.
 */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { METRICS, createWatch } from './tunnel-watch.mjs';

const SELF = fileURLToPath(import.meta.url);
const ROOT = path.resolve(path.dirname(SELF), '..');
const LOGS = path.join(ROOT, 'server/logs');
const PIPE = '\\\\.\\pipe\\tuban-online';
const HEALTH = `http://127.0.0.1:${process.env.PORT || 8080}/health`;
const STUDIO = `http://127.0.0.1:${process.env.STUDIO_PORT || 8081}/health`;
const STARTUP = path.join(process.env.APPDATA || '', 'Microsoft/Windows/Start Menu/Programs/Startup/TuBanOnline.vbs');
const CLOUDFLARED = [process.env.CLOUDFLARED, 'C:/Program Files (x86)/cloudflared/cloudflared.exe', 'C:/Program Files/cloudflared/cloudflared.exe'].find((f) => f && fs.existsSync(f)) || 'cloudflared';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const healthy = (url = HEALTH) => fetch(url, { signal: AbortSignal.timeout(3000) }).then((r) => r.ok, () => false);
const ask = (word) => new Promise((resolve) => {
  let out = '';
  const c = net.connect(PIPE, () => c.write(word));
  c.on('data', (d) => { out += d; }).on('end', () => resolve(out)).on('error', () => resolve(null));
});

/** Một chương trình được giữ sống: thoát thì bật lại, thoát liên tiếp thì giãn dần tới 60 giây. */
function keep(name, file, args, { ready = async () => true } = {}) {
  let child = null; let wait = 0; let timer = null; let off = false; let bornAt = 0;
  const log = path.join(LOGS, `${name}.log`);
  const say = (text) => fs.appendFileSync(log, `[${new Date().toLocaleString('vi-VN')}] ${text}\n`);
  const later = (ms) => { clearTimeout(timer); timer = setTimeout(start, ms); };
  async function start() {
    if (off || child) return;
    if (!(await ready())) return later(5000); // bản khác đang giữ cổng, chờ nó nghỉ rồi tiếp quản
    if (off || child) return;
    if (fs.existsSync(log) && fs.statSync(log).size > 5_000_000) fs.renameSync(log, `${log}.old`);
    const out = fs.openSync(log, 'a');
    bornAt = Date.now();
    say(`Bật ${name}.`);
    const me = spawn(file, args, { cwd: ROOT, stdio: ['ignore', out, out], windowsHide: true });
    child = me;
    fs.closeSync(out);
    let gone = false;
    const end = (why) => {
      if (gone) return;
      gone = true;
      if (child === me) child = null;
      wait = Date.now() - bornAt > 60_000 ? 500 : Math.min(60_000, Math.max(1000, wait * 2));
      if (off) return;
      say(`${name} dừng (${why}). Bật lại sau ${wait / 1000} giây.`);
      later(wait);
    };
    me.on('error', (e) => end(e.message)).on('exit', (code, signal) => end(code ?? signal));
  }
  start();
  return {
    pid: () => child?.pid || null,
    say,
    stop() { off = true; clearTimeout(timer); child?.kill(); },
    restart() { wait = 0; if (child) child.kill(); else later(0); },
  };
}

function run() {
  fs.mkdirSync(LOGS, { recursive: true });
  let game; let tunnel; let studio;
  const server = net.createServer((c) => c.on('error', () => {}).once('data', async (d) => {
    const word = String(d).trim();
    if (word === 'restart') { game.restart(); studio.restart(); }
    if (word === 'stop') { game.stop(); studio.stop(); tunnel.stop(); }
    c.end(JSON.stringify({ game: game.pid(), tunnel: tunnel.pid(), studio: studio.pid() }));
    if (word === 'stop') setTimeout(() => process.exit(0), 1500); // máy chủ con tự ghi dữ liệu khi mất người gác
  }));
  server.on('error', () => { console.log('Đã có một bản đang chạy.'); process.exit(0); });
  server.listen(PIPE, () => {
    game = keep('game', process.execPath, [path.join(ROOT, 'server/guard.js')], { ready: async () => !(await healthy()) });
    studio = keep('studio', process.execPath, [path.join(ROOT, 'studio/server.js')], { ready: async () => !(await healthy(STUDIO)) }); // cổng 8081 chỉ nghe trên máy này, từ xa đi qua server/src/studioGate.js
    tunnel = keep('tunnel', CLOUDFLARED, ['tunnel', '--edge-ip-version', '4', '--metrics', METRICS, '--protocol', 'http2', 'run']); // IPv6 qua WARP hay chết sau mỗi lần mạng chớp
    setInterval(createWatch({ restart: () => tunnel.restart(), say: (text) => tunnel.say(text) }), 2000);
  });
}

const vbs = `CreateObject("WScript.Shell").Run """${process.execPath}"" ""${SELF}""", 0, False\r\n`;
const COMMANDS = {
  run,
  async status() {
    const s = JSON.parse((await ask('status')) || 'null');
    console.log(s ? `Bản chạy nền: có. Game: ${s.game ? 'đang giữ' : 'chờ tiếp quản'}. Đường hầm: ${s.tunnel ? 'đang chạy' : 'đang bật lại'}.` : 'Bản chạy nền: không.');
    console.log(`Game trả lời ở cổng 8080: ${(await healthy()) ? 'có' : 'không'}.`);
    console.log(`Studio trả lời ở cổng 8081: ${(await healthy(STUDIO)) ? 'có' : 'không'}.`);
    console.log(`Tự chạy cùng Windows: ${fs.existsSync(STARTUP) ? 'có' : 'không'}.`);
  },
  async restart() {
    if (!(await ask('restart'))) return console.log('Bản chạy nền không hoạt động.');
    await sleep(3000);
    for (let i = 0; i < 20 && !(await healthy()); i += 1) await sleep(1000);
    console.log((await healthy()) ? 'Game đã bật lại.' : 'Game chưa lên, xem server/logs/game.log.');
  },
  async stop() { console.log((await ask('stop')) ? 'Đã tắt game, Studio và đường hầm.' : 'Bản chạy nền không hoạt động.'); },
  install() { fs.writeFileSync(STARTUP, vbs, 'latin1'); console.log(`Đã đặt tự chạy: ${STARTUP}`); },
  uninstall() { fs.rmSync(STARTUP, { force: true }); console.log('Đã bỏ tự chạy. Bản đang chạy vẫn giữ nguyên.'); },
};
const word = process.argv[2] || 'run';
if (COMMANDS[word]) COMMANDS[word](); else { console.log(`Không có lệnh "${word}".`); process.exit(1); }
