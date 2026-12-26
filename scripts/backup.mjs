/**
 * Bản sao lưu dữ liệu. Chạy ở thư mục gốc của dự án.
 *
 *   node scripts/backup.mjs                      xem các bản đang có
 *   node scripts/backup.mjs now                  chụp ngay một bản, game đang chạy cũng được
 *   node scripts/backup.mjs copy-to <thư mục>    từ nay mỗi bản mới tự chép thêm sang đây (ổ rời, thư mục đám mây…)
 *   node scripts/backup.mjs copy-off             thôi chép ra ngoài
 *   node scripts/backup.mjs restore <tên bản>    đưa dữ liệu về bản đó. Phải tắt game trước: node scripts/run-online.mjs stop
 */
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync, backup } from 'node:sqlite';
import { fileURLToPath } from 'node:url';
import { inspect, listBackups, takenAt } from '../server/src/db/backup.js';

const LIVE = path.resolve(process.env.TUBAN_DB || path.join(path.dirname(fileURLToPath(import.meta.url)), '../server/data/tuban.sqlite'));
const DATA = path.dirname(LIVE);
const DIR = path.join(DATA, 'backups');
const CONFIG = path.join(DATA, 'backup-copy.json');
const when = (f) => new Date(takenAt(f)).toLocaleString('vi-VN');
const stop = (text) => { console.error(text); process.exit(1); };
const [word = 'list', arg] = process.argv.slice(2);

const COMMANDS = {
  list() {
    const files = listBackups(DIR);
    for (const f of files) { let holds; try { const n = inspect(path.join(DIR, f)); holds = `${n.users} tài khoản, ${n.matches} trận`; } catch (e) { holds = `HỎNG: ${e.message}`; } console.log(`${when(f)}  ${holds}  ${f}`); }
    if (!files.length) console.log('Chưa có bản nào.');
    let out = null; try { out = JSON.parse(fs.readFileSync(CONFIG, 'utf8')).dir; } catch { /* chưa đặt */ }
    console.log(out ? `Chép thêm sang: ${out}` : 'Chưa chép ra ngoài máy.');
  },
  async now() {
    fs.mkdirSync(DIR, { recursive: true });
    const name = `tuban_${new Date().toISOString().replace(/[:.]/g, '-')}_tay.sqlite`; const file = path.join(DIR, name);
    const db = new DatabaseSync(LIVE, { readOnly: true });
    try { await backup(db, file); } finally { db.close(); }
    const n = inspect(file); // đọc lại bản vừa chụp, hỏng thì báo ngay
    console.log(`Đã sao lưu: ${n.users} tài khoản, ${n.matches} trận, ${name}`);
  },
  'copy-to'() {
    if (!arg) stop('Thiếu thư mục. Ví dụ: node scripts/backup.mjs copy-to "E:/TuBan"');
    const dir = path.resolve(arg);
    fs.mkdirSync(dir, { recursive: true });
    const last = listBackups(DIR).at(-1);
    if (last) { fs.copyFileSync(path.join(DIR, last), path.join(dir, last)); inspect(path.join(dir, last)); }
    fs.writeFileSync(CONFIG, JSON.stringify({ dir }, null, 2));
    console.log(`Đã đặt nơi chép: ${dir}.${last ? ` Đã chép bản ${when(last)}.` : ''} Không cần khởi động lại game.`);
  },
  'copy-off'() { fs.rmSync(CONFIG, { force: true }); console.log('Đã thôi chép ra ngoài. Các bản đã chép vẫn còn.'); },
  async restore() {
    const from = arg && [path.join(DIR, path.basename(arg)), path.resolve(arg)].find((f) => fs.existsSync(f));
    if (!from) stop('Không thấy bản này. Xem tên bằng: node scripts/backup.mjs');
    if (await fetch(`http://127.0.0.1:${process.env.PORT || 8080}/health`, { signal: AbortSignal.timeout(2000) }).then(() => true, () => false)) stop('Game đang chạy. Tắt trước bằng: node scripts/run-online.mjs stop');
    const holds = inspect(from);
    if (fs.existsSync(LIVE)) {
      const aside = path.join(DIR, `truoc-phuc-hoi-${Date.now()}`);
      fs.mkdirSync(aside, { recursive: true });
      for (const end of ['', '-wal', '-shm']) if (fs.existsSync(LIVE + end)) fs.renameSync(LIVE + end, path.join(aside, path.basename(LIVE) + end));
      console.log(`Dữ liệu cũ cất ở: ${aside}`);
    }
    fs.copyFileSync(from, LIVE);
    console.log(`Đã phục hồi: ${holds.users} tài khoản, ${holds.matches} trận. Bật lại game bằng: wscript "$env:APPDATA\\Microsoft\\Windows\\Start Menu\\Programs\\Startup\\TuBanOnline.vbs"`);
  },
};
if (!COMMANDS[word]) stop(`Không có lệnh "${word}".`);
await COMMANDS[word]();
