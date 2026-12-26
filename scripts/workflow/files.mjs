/** Đọc bản đồ mảng, liệt kê file, so bản gốc với bản đang sửa. Không ghi gì. */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

/** Không bao giờ chép sang chỗ làm việc: dữ liệu người chơi, mã bí mật, bản nháp riêng của chủ game. */
export const SECRET = ['.env', '.env.local', '.env.production', 'server/data/**', '**/*.sqlite*', 'shared/data/hub/login.json', 'shared/data/hub/payment.json', 'web-preview/assets/uploads/**', '.cloudflared/**', 'studio/drafts/**'];

const cache = new Map();
/** `**` là mọi cấp thư mục, `*` là một đoạn tên. */
export function glob(p) {
  if (!cache.has(p)) cache.set(p, new RegExp(`^${p.split(/(\*\*\/|\*\*|\*)/).map((x) => (x === '**/' ? '(?:.*/)?' : x === '**' ? '.*' : x === '*' ? '[^/]*' : x.replace(/[.+?^${}()|[\]\\]/g, '\\$&'))).join('')}$`));
  return cache.get(p);
}
export const hit = (list, f) => list.some((p) => glob(p).test(f));

export function loadMap(root) {
  const map = JSON.parse(fs.readFileSync(path.join(root, 'docs/workflow/areas.json'), 'utf8'));
  const rules = Object.entries(map.areas).flatMap(([id, a]) => a.files.map((p) => ({ id, p, weight: p.replace(/\*.*$/, '').length + (p.includes('*') ? 0 : 1000) }))).sort((a, b) => b.weight - a.weight);
  return {
    ...map,
    /** Mảng của một file: mẫu dài hơn, cụ thể hơn thì thắng. */
    areaOf: (f) => rules.find((r) => glob(r.p).test(f))?.id || null,
    sharedOf: (f) => Object.entries(map.shared).find(([p]) => glob(p).test(f))?.[1] || null,
    lockedOf: (f) => Object.entries(map.locked).find(([p]) => glob(p).test(f))?.[1] || null,
  };
}

/** Mọi file của dự án, đường dẫn kiểu a/b/c. */
export function walk(root, ignore) {
  const out = []; const skipDir = (d) => hit(ignore, `${d}/x`) || hit(SECRET, `${d}/x`);
  (function go(dir) {
    for (const e of fs.readdirSync(path.join(root, dir), { withFileTypes: true })) {
      const f = dir ? `${dir}/${e.name}` : e.name;
      if (e.isDirectory()) { if (!skipDir(f)) go(f); } else if (e.isFile() && !hit(ignore, f) && !hit(SECRET, f)) out.push(f);
    }
  }('')); return out;
}

export const VERSION = /(\?v=|ASSET_VERSION = ')(20\d{6}[a-z])\b/g;
const isText = (b) => !b.subarray(0, 8000).includes(0);
/** Nội dung để so: bỏ khác biệt xuống dòng và số phiên bản, vì hai thứ đó đổi ở mọi lần đưa lên. */
export const plain = (buf) => (isText(buf) ? Buffer.from(buf.toString('utf8').replace(/\r\n/g, '\n').replace(VERSION, '$1VER')) : buf);
export const hash = (file) => (fs.existsSync(file) ? crypto.createHash('sha1').update(plain(fs.readFileSync(file))).digest('hex') : null);
export const textOf = (file) => { const b = fs.readFileSync(file); return isText(b) ? b.toString('utf8') : null; };

/** So chỗ làm với bản gốc lúc bắt đầu việc. */
export function changes(root, task, map) {
  const now = new Set(walk(root, map.ignore)); const base = task.base; const out = { added: [], edited: [], removed: [] };
  for (const f of now) { if (!(f in base)) out.added.push(f); else if (hash(path.join(root, f)) !== base[f]) out.edited.push(f); }
  for (const f of Object.keys(base)) if (!now.has(f)) out.removed.push(f);
  out.all = [...out.added, ...out.edited, ...out.removed].sort(); return out;
}

/** Ghi trọn vẹn rồi mới thay, vì trò chơi đang đọc các file này. Windows đang giữ file thì chờ một nhịp. */
export function put(file, buf) {
  fs.mkdirSync(path.dirname(file), { recursive: true }); const tmp = `${file}.tmp-ship`; fs.writeFileSync(tmp, buf);
  for (let i = 0; ; i += 1) { try { fs.renameSync(tmp, file); return; } catch (err) { if (i > 7) { fs.rmSync(tmp, { force: true }); throw err; } Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 200); } }
}

/** Số phiên bản kế tiếp: x → y → z → ngày sau a. */
export function nextVersion(v) { const c = v.at(-1); return c < 'z' ? v.slice(0, -1) + String.fromCharCode(c.charCodeAt(0) + 1) : `${Number(v.slice(0, -1)) + 1}a`; }
export const versionOf = (root) => fs.readFileSync(path.join(root, 'web-preview/assets-registry.js'), 'utf8').match(/ASSET_VERSION = '(20\d{6}[a-z])'/)?.[1];
/** Đặt cùng một số cho mọi file. `index.html` sau cùng, để không ai tải trang mới mà nhận script cũ. */
export function setVersion(root, map, v) {
  const files = walk(root, map.ignore).filter((f) => /^(web-preview|studio|server\/src|shared)\//.test(f) && /\.(js|css|html|json|webmanifest)$/.test(f)).sort((a, b) => a.endsWith('index.html') - b.endsWith('index.html')); let n = 0;
  for (const f of files) { const p = path.join(root, f); const a = fs.readFileSync(p, 'utf8'); const b = a.replace(VERSION, `$1${v}`); if (a !== b) { put(p, b); n += 1; } }
  return n;
}
