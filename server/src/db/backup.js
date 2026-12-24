/**
 * Sao lưu kho dữ liệu.
 *
 * Lịch tính theo tuổi của bản sao gần nhất trên đĩa, không theo đồng hồ của tiến trình: máy chủ khởi động lại bao nhiêu lần
 * thì cứ quá 6 giờ là có bản mới. Bản nào cũng được mở ra kiểm trước khi nhận, hỏng thì bỏ và báo lỗi.
 * Giữ lại: mọi bản trong 2 ngày gần nhất, rồi mỗi ngày một bản trong 30 ngày. Bản mới nhất không bao giờ bị xóa.
 * Chép ra ngoài: đặt thư mục bằng `node scripts/backup.mjs copy-to <thư mục>` (ổ rời, OneDrive…), mỗi bản mới tự chép sang đó kèm ảnh đại diện.
 */
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const HOUR = 3_600_000;
export const EVERY_MS = 6 * HOUR;
const KEEP_ALL_MS = 48 * HOUR;
const KEEP_DAYS = 30;
const NAME = /^tuban_(\d{4}-\d\d-\d\d)T(\d\d)-(\d\d)-(\d\d)-(\d+)Z_\w+\.sqlite$/;

/** Giờ chụp nằm trong tên file, nên chép đi chép lại cũng không sai. */
export const takenAt = (file) => { const m = NAME.exec(file); return m ? Date.parse(`${m[1]}T${m[2]}:${m[3]}:${m[4]}.${m[5]}Z`) : NaN; };
export const listBackups = (dir) => (fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => NAME.test(f)).sort((a, b) => takenAt(a) - takenAt(b)) : []);

/** Mở bản sao ra kiểm. Trả về số tài khoản và số trận, hỏng thì ném lỗi. */
export function inspect(file) {
  const db = new DatabaseSync(file, { readOnly: true });
  try {
    const state = db.prepare('PRAGMA integrity_check').get().integrity_check;
    if (state !== 'ok') throw new Error(`Bản sao hỏng: ${state}`);
    const count = (table) => db.prepare(`SELECT count(*) n FROM ${table}`).get().n;
    return { users: count('users'), matches: count('matches') };
  } finally { db.close(); }
}

/** Những bản được bỏ đi khi đã có `files` (cũ trước). */
export function expired(files, now = Date.now()) {
  const days = new Map(); // ngày -> bản mới nhất của ngày đó
  for (const f of files) days.set(new Date(takenAt(f)).toDateString(), f);
  const daily = new Set([...days.values()].slice(-KEEP_DAYS));
  return files.slice(0, -1).filter((f) => now - takenAt(f) > KEEP_ALL_MS && !daily.has(f));
}

const prune = (dir) => { for (const f of expired(listBackups(dir))) fs.rmSync(path.join(dir, f), { force: true }); };

export class Backups {
  constructor({ store, dir, extraDir = null, log = null }) {
    Object.assign(this, { store, dir, extraDir, log, error: null, copyError: null });
    this.configFile = path.join(path.dirname(dir), 'backup-copy.json');
  }

  copyDir() {
    try { return JSON.parse(fs.readFileSync(this.configFile, 'utf8')).dir || null; } catch { return null; }
  }

  take(reason = 'manual') {
    fs.mkdirSync(this.dir, { recursive: true });
    this.store.saveAll();
    const filename = `tuban_${new Date().toISOString().replace(/[:.]/g, '-')}_${reason}.sqlite`;
    const part = path.join(this.dir, `${filename}.part`);
    try {
      this.store.backupTo(part);
      const holds = inspect(part);
      fs.renameSync(part, path.join(this.dir, filename));
      this.error = null;
      prune(this.dir);
      const copied = this._copyOut(filename);
      return { filename, ...holds, copied, totalBackups: listBackups(this.dir).length, createdAt: new Date().toISOString() };
    } catch (err) {
      fs.rmSync(part, { force: true });
      this.error = err.message;
      throw err;
    }
  }

  /** Chép ra ngoài là phần thêm: ổ rời bị rút thì bản trong máy vẫn được tính là xong. */
  _copyOut(filename) {
    const out = this.copyDir();
    if (!out) return false;
    try {
      fs.mkdirSync(out, { recursive: true });
      const part = path.join(out, `${filename}.part`);
      fs.copyFileSync(path.join(this.dir, filename), part);
      inspect(part);
      fs.renameSync(part, path.join(out, filename));
      prune(out);
      if (this.extraDir && fs.existsSync(this.extraDir)) fs.cpSync(this.extraDir, path.join(out, 'uploads'), { recursive: true, force: false });
      this.copyError = null;
      return true;
    } catch (err) {
      this.copyError = err.message;
      this.log?.error('ops', 'backup_copy_failed', { error: err.message });
      return false;
    }
  }

  isDue(now = Date.now()) {
    const last = listBackups(this.dir).at(-1);
    return !last || now - takenAt(last) >= EVERY_MS;
  }

  /** Gọi lúc khởi động và vài phút một lần. */
  tick(reason = 'auto') {
    if (this.store.file === ':memory:' || !this.isDue()) return null;
    try {
      const done = this.take(reason);
      this.log?.info('ops', 'auto_backup', done);
      return done;
    } catch (err) {
      this.log?.error('ops', 'backup_failed', { error: err.message });
      return null;
    }
  }

  info() {
    const files = listBackups(this.dir);
    const latest = files.at(-1) || null;
    return { count: files.length, latest, latestAt: latest ? new Date(takenAt(latest)).toISOString() : null, error: this.error, copies: Boolean(this.copyDir()), copyError: this.copyError };
  }
}
