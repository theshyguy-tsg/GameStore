/**
 * Đoạn ghi âm trong tin nhắn riêng. Máy người gửi đã nén sẵn (Opus một kênh 16 kbps, khoảng 2 KB mỗi giây), máy chủ không nén lại.
 * Cất thành file trong server/data/voice_notes, không nằm trong cơ sở dữ liệu nên bản sao lưu không phình theo.
 * Ba mức chặn để không đầy ổ: quá DAYS ngày thì xóa, mỗi người giữ tối đa PER_USER, cả máy chủ giữ tối đa TOTAL. Vượt mức thì đoạn cũ nhất đi trước.
 * Tin nhắn vẫn còn, chỉ phần tiếng là hết hạn.
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { fail } from '../api/http.js';

export const LIMITS = { SECS: 60, BYTES: 240_000, DAYS: 14, PER_USER: 5 * 1024 * 1024, TOTAL: 200 * 1024 * 1024 };
const TYPE = { webm: 'audio/webm', ogg: 'audio/ogg', m4a: 'audio/mp4' };
const DB = process.env.TUBAN_DB;
const DIR = DB === ':memory:' ? fs.mkdtempSync(path.join(os.tmpdir(), 'tuban-voice-'))
  : path.join(DB ? path.dirname(path.resolve(DB)) : path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../data'), 'voice_notes');
if (DB === ':memory:') process.on('exit', () => fs.rmSync(DIR, { recursive: true, force: true }));

/** Nhìn vào mấy byte đầu, không tin vào kiểu file máy khách khai. */
function kindOf(b) {
  if (b.length < 64) return null;
  if (b.readUInt32BE(0) === 0x1a45dfa3) return 'webm';
  if (b.toString('latin1', 0, 4) === 'OggS') return 'ogg';
  return b.toString('latin1', 4, 8) === 'ftyp' ? 'm4a' : null;
}
const tag = (userId) => crypto.createHash('sha256').update(String(userId)).digest('hex').slice(0, 16);

let index = null; // mã -> { file, owner, bytes, at }
function notes() {
  if (index) return index;
  index = new Map();
  fs.mkdirSync(DIR, { recursive: true });
  for (const file of fs.readdirSync(DIR)) {
    const [id, owner, ext] = file.split('.');
    if (!TYPE[ext]) continue;
    const s = fs.statSync(path.join(DIR, file));
    index.set(id, { file, owner, bytes: s.size, at: s.mtimeMs });
  }
  return index;
}
function drop(id) {
  const n = notes().get(id);
  if (!n) return 0;
  index.delete(id);
  fs.rmSync(path.join(DIR, n.file), { force: true });
  return n.bytes;
}
/** Bỏ đoạn cũ nhất tới khi nhóm này vừa mức cho phép. */
function squeeze(list, max) {
  let total = list.reduce((sum, [, n]) => sum + n.bytes, 0);
  let gone = 0;
  for (const [id] of list.sort((a, b) => a[1].at - b[1].at)) {
    if (total <= max) break;
    total -= drop(id);
    gone += 1;
  }
  return gone;
}

export function saveVoiceNote(userId, buffer) {
  const ext = Buffer.isBuffer(buffer) ? kindOf(buffer) : null;
  if (!ext) throw fail(400, 'Đoạn ghi âm không đúng định dạng.');
  if (buffer.length > LIMITS.BYTES) throw fail(413, 'Đoạn ghi âm quá nặng, hãy ghi ngắn hơn.');
  const id = crypto.randomUUID();
  const owner = tag(userId);
  const file = `${id}.${owner}.${ext}`;
  notes();
  fs.writeFileSync(path.join(DIR, file), buffer);
  index.set(id, { file, owner, bytes: buffer.length, at: Date.now() });
  squeeze([...index].filter(([, n]) => n.owner === owner), LIMITS.PER_USER);
  squeeze([...index], LIMITS.TOTAL);
  return id;
}

/** null khi đoạn đã được dọn. */
export function readVoiceNote(id) {
  const n = notes().get(id);
  if (!n) return null;
  try { return { type: TYPE[n.file.split('.')[2]], buffer: fs.readFileSync(path.join(DIR, n.file)) }; } catch { index.delete(id); return null; }
}

export function sweepVoiceNotes(now = Date.now()) {
  let removed = 0;
  for (const [id, n] of [...notes()]) if (now - n.at > LIMITS.DAYS * 86_400_000) { drop(id); removed += 1; }
  return { removed: removed + squeeze([...index], LIMITS.TOTAL), ...voiceNoteStats() };
}
export function voiceNoteStats() {
  const list = [...notes().values()];
  return { files: list.length, bytes: list.reduce((sum, n) => sum + n.bytes, 0) };
}
