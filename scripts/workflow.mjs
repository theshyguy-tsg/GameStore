/**
 * Quy trình làm việc của Tụ Bàn, dùng chung cho mọi người và mọi model.
 *
 *   node scripts/workflow.mjs map [file…]                       các mảng, hoặc file này thuộc mảng nào
 *   node scripts/workflow.mjs new <tên-việc> --mang a[,b] [--muon file,…]   tạo chỗ làm riêng, chép từ bản đang chạy
 *   node scripts/workflow.mjs run [--port 8097]                 mở game thử với dữ liệu giả, có sẵn hai tài khoản
 *   node scripts/workflow.mjs check [--nhanh]                   tự kiểm: sửa lấn mảng, lỗi hay gặp, bài thử của mảng
 *   node scripts/workflow.mjs borrow <file…>                  xin sửa thêm file dùng chung hoặc file của mảng khác
 *   node scripts/workflow.mjs revert <file…>                  trả file về như lúc bắt đầu
 *   node scripts/workflow.mjs sync                              kéo thay đổi mới của bản chạy về chỗ làm
 *   node scripts/workflow.mjs ship [--that]                     xem trước, thêm --that mới đưa lên thật
 *   node scripts/workflow.mjs undo [tên-bản-sao-lưu] [--that]   lùi lại một lần đưa lên
 *
 * Đọc trước: AGENTS.md và docs/workflow/README.md. `check` và `ship` nhận thêm --cho-phep gia,xoa khi chủ game đã đồng ý.
 */
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { changes, hash, hit, loadMap, nextVersion, put, SECRET, setVersion, textOf, versionOf, walk } from './workflow/files.mjs';
import { lint } from './workflow/lint.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const WORK = path.join(ROOT, '.work'); const TASK = path.join(WORK, 'task.json'); const BASE = path.join(WORK, 'base');
const [cmd, ...rest] = process.argv.slice(2);
const flag = (name) => { const i = rest.indexOf(`--${name}`); return i < 0 ? null : rest[i + 1] && !rest[i + 1].startsWith('--') ? rest[i + 1] : true; };
const list = (v) => (typeof v === 'string' ? v.split(',').map((x) => x.trim()).filter(Boolean) : []);
const words = rest.filter((x, i) => !x.startsWith('--') && !(rest[i - 1]?.startsWith('--') && !['--nhanh', '--that'].includes(rest[i - 1])));
const stop = (text) => { console.error(`\n✗ ${text}`); process.exit(1); };
const map = loadMap(ROOT);
const task = () => { if (!fs.existsSync(TASK)) stop('Đây chưa phải chỗ làm riêng. Chạy: node scripts/workflow.mjs new <tên-việc> --mang <mảng>'); return JSON.parse(fs.readFileSync(TASK, 'utf8')); };
const save = (t) => fs.writeFileSync(TASK, JSON.stringify(t, null, 1));
const time = () => new Date().toLocaleString('sv-SE').replace(/[ :]/g, '-');
const copy = (from, to) => { fs.mkdirSync(path.dirname(to), { recursive: true }); fs.copyFileSync(from, to); };
/** Bản gốc của file chữ được giữ lại để so từng dòng và để gộp ba chiều. */
const keepBase = (f) => { const p = path.join(ROOT, f); if (textOf(p) !== null) copy(p, path.join(BASE, f)); };

/* ---------- map ---------- */
function showMap() {
  if (words.length) { for (const f of words.map((x) => x.replace(/\\/g, '/'))) { const id = map.areaOf(f); console.log(`${f}\n  mảng: ${id ? `${id} (${map.areas[id].name})` : 'chưa có, khai báo trong docs/workflow/areas.json'}${map.sharedOf(f) ? `\n  dùng chung: ${map.sharedOf(f)}` : ''}${map.lockedOf(f) ? `\n  KHÓA: ${map.lockedOf(f)}` : ''}`); } return; }
  const files = walk(ROOT, map.ignore); const count = {}; const lost = [];
  for (const f of files) { const id = map.areaOf(f); if (id) count[id] = (count[id] || 0) + 1; else if (!map.sharedOf(f) && !map.lockedOf(f) && !hit(map.generated, f)) lost.push(f); }
  for (const [id, a] of Object.entries(map.areas)) console.log(`${id.padEnd(16)} ${String(count[id] || 0).padStart(4)} file  ${a.name}${a.ask ? '  [phải hỏi]' : ''}`);
  console.log(`\nFile dùng chung: ${Object.keys(map.shared).length} mục. File khóa: ${Object.keys(map.locked).length} mục.`);
  if (lost.length) console.log(`\nChưa thuộc mảng nào (${lost.length}):\n  ${lost.slice(0, 40).join('\n  ')}`);
}

/* ---------- new ---------- */
function create() {
  const name = words[0]; if (!/^[a-z0-9][a-z0-9-]{2,40}$/.test(name || '')) stop('Tên việc viết thường không dấu, nối bằng gạch ngang, ví dụ: cua-hang-dep-hon');
  const areas = list(flag('mang')); const borrow = list(flag('muon')); if (!areas.length) stop(`Phải chọn mảng: --mang ${Object.keys(map.areas).join(' | ')}`);
  for (const a of areas) if (!map.areas[a]) stop(`Không có mảng "${a}". Xem: node scripts/workflow.mjs map`);
  if (fs.existsSync(TASK)) stop('Bạn đang đứng trong một chỗ làm riêng. Hãy chạy lệnh này ở thư mục gốc của dự án.');
  const home = path.resolve(process.env.TUBAN_WORK || path.join(ROOT, '..', 'gamestore-viec')); const dir = path.join(home, name); if (fs.existsSync(dir)) stop(`${dir} đã có sẵn. Chọn tên khác, hoặc vào đó làm tiếp.`);
  const base = {}; const files = walk(ROOT, map.ignore);
  for (const f of files) { copy(path.join(ROOT, f), path.join(dir, f)); base[f] = hash(path.join(dir, f)); if (textOf(path.join(dir, f)) !== null) copy(path.join(dir, f), path.join(dir, '.work/base', f)); }
  const log = path.join(ROOT, 'docs/workflow/NHAT_KY.md'); if (fs.existsSync(log)) copy(log, path.join(dir, 'docs/workflow/NHAT_KY.md'));
  fs.writeFileSync(path.join(dir, '.work/task.json'), JSON.stringify({ name, areas, borrow, live: ROOT, createdAt: new Date().toISOString(), base }, null, 1));
  console.log(`✓ Chỗ làm riêng: ${dir} (${files.length} file)\n  Mảng: ${areas.map((a) => map.areas[a].name).join('; ')}`);
  for (const a of areas) if (map.areas[a].ask) console.log(`  ⚠ ${map.areas[a].ask}`);
  console.log(`\nTiếp theo, đứng ở thư mục đó:\n  node scripts/workflow.mjs run      mở game thử\n  node scripts/workflow.mjs check    trước khi báo xong`);
}

/* ---------- run ---------- */
async function run() {
  task(); const port = String(flag('port') || 8097); if (['8080', '8081'].includes(port)) stop('8080 là game thật, 8081 là Studio. Dùng cổng khác.');
  const db = path.join(WORK, 'test/tuban.sqlite'); fs.mkdirSync(path.dirname(db), { recursive: true });
  const env = { ...process.env, TUBAN_DB: db, PORT: port, GOOGLE_CLIENT_ID: 'off' }; const who = path.join(WORK, 'test/people.json');
  if (!fs.existsSync(who)) { const r = spawnSync(process.execPath, [path.join(ROOT, 'scripts/workflow/seed.mjs'), who], { env, stdio: 'inherit' }); if (r.status) stop('Không tạo được tài khoản thử.'); }
  const people = JSON.parse(fs.readFileSync(who, 'utf8'));
  console.log(`Game thử: http://localhost:${port}  (dữ liệu giả ở .work/test, xóa thư mục đó là làm lại từ đầu)\nĐăng nhập nhanh: mở trang, dán vào Console rồi tải lại:`);
  for (const p of people) console.log(`  ${p.name}: localStorage.setItem('lb_token','${p.token}')`);
  spawn(process.execPath, [path.join(ROOT, 'server/src/index.js')], { env, stdio: 'inherit', cwd: ROOT }).on('exit', (code) => process.exit(code || 0));
}

/* ---------- check ---------- */
/** Bài thử cần chạy, theo những gì thật sự đổi. */
function plan(t, diff) {
  const suites = new Set(); let e2e = false; const server = diff.all.some((f) => /^(server|shared\/data|games)\//.test(f)); const sharedServer = diff.all.some((f) => f.startsWith('server/') && map.sharedOf(f));
  const touched = new Set(diff.all.map((f) => map.areaOf(f)).filter(Boolean)); const near = new Set(touched); for (const a of touched) for (const b of Object.keys(map.areas[a].affects || {})) near.add(b);
  if (server) for (const a of near) for (const s of map.areas[a].tests || []) suites.add(s);
  if (sharedServer) for (const f of fs.readdirSync(path.join(ROOT, 'server/src'))) { const m = f.match(/^(\w+)Test\.js$/); if (m) suites.add(m[1]); }
  if (diff.all.some((f) => (map.areas[map.areaOf(f)]?.e2e && /^(web-preview|server)\/.*\.(js|css)$/.test(f)) || (f.startsWith('web-preview/') && map.sharedOf(f) && !hit(map.free, f)))) e2e = true;
  return { suites: [...suites], e2e, near: [...near].filter((a) => !touched.has(a)), touched: [...touched] };
}
const quiet = (args, ms) => new Promise((done) => { const p = spawn(process.execPath, args, { cwd: ROOT, env: { ...process.env, TUBAN_DB: undefined } }); let out = ''; p.stdout.on('data', (d) => { out += d; }); p.stderr.on('data', (d) => { out += d; }); const z = setTimeout(() => { out += '\nQUÁ GIỜ'; p.kill(); }, ms); p.on('exit', (code) => { clearTimeout(z); done({ code: code ?? 1, out }); }); });

async function check({ fast = Boolean(flag('nhanh')) } = {}) {
  const t = task(); const allow = list(flag('cho-phep')); recolor(t); docs(t); const diff = changes(ROOT, t, map); const bad = []; const note = [];
  if (!diff.all.length) { console.log('Chưa sửa file nào.'); return { ok: false, diff }; }
  for (const f of diff.all) {
    if (hit(map.generated, f)) continue;
    const lock = map.lockedOf(f); if (lock) { bad.push([f, `File khóa: ${lock}. Trả lại: node scripts/workflow.mjs revert ${f}`]); continue; }
    const why = map.sharedOf(f); if (why && !hit(map.free, f)) { if (hit(t.borrow, f)) note.push([f, `Dùng chung. ${why}`]); else bad.push([f, `File dùng chung, chưa khai báo mượn. ${why} Thật sự cần thì: node scripts/workflow.mjs borrow ${f}`]); continue; }
    if (why) continue;
    const id = map.areaOf(f); if (!id) bad.push([f, 'Chưa thuộc mảng nào. Khai báo trong docs/workflow/areas.json.']); else if (!t.areas.includes(id)) bad.push([f, `SỬA LẤN sang mảng "${map.areas[id].name}" (${id}). Việc này chỉ thuộc ${t.areas.join(', ')}. Trả lại bằng lệnh revert, hoặc hỏi chủ game rồi: node scripts/workflow.mjs borrow ${f}`]);
  }
  const words = [...diff.added, ...diff.edited].some((f) => f.startsWith('web-preview/games/')) ? await (await import('./workflow/text.mjs')).checkText(ROOT) : [];
  for (const [level, f, text] of [...lint({ root: ROOT, baseDir: BASE, map, diff, allow }), ...words]) (level === 'lỗi' ? bad : note).push([f, text]);
  const p = plan(t, diff);
  console.log(`Việc: ${t.name}. ${diff.added.length} file mới, ${diff.edited.length} file sửa, ${diff.removed.length} file xóa.`);
  for (const [f, text] of note) console.log(`  · ${f}: ${text}`); for (const [f, text] of bad) console.log(`  ✗ ${f}: ${text}`);
  let failed = 0;
  if (!fast && !bad.length) {
    const jobs = p.suites.map((s) => [s, [`server/src/${s}Test.js`], 150_000]); if (p.e2e) for (const size of ['pc', 'doc', 'ngang']) jobs.push([`bàn chơi ${size}`, ['tools/e2e/table.mjs', size], 170_000]);
    if (jobs.length) console.log(`Chạy ${jobs.length} bài thử…`);
    for (let i = 0; i < jobs.length; i += 8) for (const [name, r] of await Promise.all(jobs.slice(i, i + 8).map(async ([n, a, ms]) => [n, await quiet(a, ms)]))) { console.log(`  ${r.code ? '✗' : '✓'} ${name}`); if (r.code) { failed += 1; console.log(r.out.trim().split('\n').slice(-12).map((l) => `      ${l}`).join('\n')); } }
  } else if (fast) console.log('Bỏ qua bài thử vì có --nhanh. Trước khi đưa lên phải chạy đủ.');
  const hand = [...p.touched, ...p.near].flatMap((a) => (map.areas[a].try || []).map((x) => `${map.areas[a].name}: ${x}`)); if (hand.length) console.log(`\nMáy không thử hộ được, phải tự mở game xem:\n${hand.map((x) => `  [ ] ${x}`).join('\n')}`);
  if (!diff.all.some((f) => /^docs\/(workflow\/KINH_NGHIEM|DESIGN_AND_ANIMATION_MEMORY)\.md$/.test(f))) console.log('\nNhớ ghi lại: việc này gặp lỗi gì, cách nào hiệu quả? Thêm vào docs/workflow/KINH_NGHIEM.md trước khi đưa lên.');
  const ok = !bad.length && !failed; console.log(ok ? '\n✓ Đạt.' : `\n✗ Chưa đạt: ${bad.length} lỗi, ${failed} bài thử hỏng.`); return { ok, diff, plan: p };
}
/** Hai file tự sinh theo nguồn: màu của theme và mục lục API. Quên chạy là lệch nên máy chạy hộ. */
function recolor(t) { if (changes(ROOT, t, map).edited.some((f) => /^web-preview\/(styles\.css|themes\/[^/]+\.css)$/.test(f))) { const r = spawnSync('python', ['tools/themes/recolor.py', 'sao'], { cwd: ROOT, env: { ...process.env, PYTHONUTF8: '1' }, encoding: 'utf8' }); if (r.status) console.log(`  · Không chạy được recolor.py (${(r.stderr || r.error?.message || '').trim().split('\n').at(-1)}). Màu của theme Đêm Sao có thể chưa theo kịp.`); } }
function docs(t) { if (changes(ROOT, t, map).all.some((f) => f.startsWith('server/src/api/'))) spawnSync(process.execPath, ['scripts/api-docs.mjs'], { cwd: ROOT }); }

function borrow() { const t = task(); if (!words.length) stop('Thiếu tên file.'); for (const f of words) { if (map.lockedOf(f)) stop(`${f} bị khóa: ${map.lockedOf(f)}`); if (!t.borrow.includes(f)) t.borrow.push(f); } save(t); if (words.some((f) => !map.sharedOf(f))) note(words, t); console.log(`Được sửa thêm: ${t.borrow.join(', ')}`); }
/** Mượn file của mảng khác thì mảng đó cũng phải được thử. */
function note(files, t) { for (const f of files) { const id = map.areaOf(f); if (id && !map.sharedOf(f) && !t.areas.includes(id)) { t.areas.push(id); console.log(`⚠ Việc này giờ gồm cả mảng "${map.areas[id].name}".`); } } save(t); }

/** Trả file về đúng bản gốc. File mới tạo thì gỡ sang .work/da-go chứ không xóa. */
function revert() {
  const t = task(); if (!words.length) stop('Thiếu tên file.');
  for (const f of words.map((x) => x.replace(/\\/g, '/'))) {
    const p = path.join(ROOT, f); if (!(f in t.base)) { if (fs.existsSync(p)) { copy(p, path.join(WORK, 'da-go', f)); fs.rmSync(p); console.log(`Đã gỡ file mới ${f} (còn một bản ở .work/da-go).`); } continue; }
    const from = [path.join(BASE, f), path.join(t.live, f)].find((x) => hash(x) === t.base[f]); if (!from) { console.log(`Không còn bản gốc của ${f}, hãy chạy sync.`); continue; } copy(from, p); console.log(`Đã trả ${f}.`);
  }
}

/* ---------- sync ---------- */
function sync() {
  const t = task(); const live = walk(t.live, map.ignore); let took = 0; let merged = 0; const clash = [];
  for (const f of live) {
    const now = hash(path.join(t.live, f)); if (now === t.base[f]) continue; const mine = path.join(ROOT, f); const from = path.join(t.live, f);
    if (hash(mine) === (t.base[f] || null) || hash(mine) === now) { copy(from, mine); took += 1; } else {
      const old = path.join(BASE, f); if (textOf(from) === null || !fs.existsSync(old)) { clash.push(f); continue; }
      const r = spawnSync('git', ['merge-file', '-p', '-L', 'cua-ban', '-L', 'goc', '-L', 'ban-chay', mine, old, from], { encoding: 'utf8', maxBuffer: 1 << 26 }); if (r.error || r.status < 0 || r.status > 127) { clash.push(f); continue; }
      fs.writeFileSync(mine, r.stdout); merged += 1; if (r.status) clash.push(f);
    }
    t.base[f] = now; if (textOf(from) !== null) copy(from, path.join(BASE, f));
  }
  for (const f of Object.keys(t.base)) if (!fs.existsSync(path.join(t.live, f)) && hash(path.join(ROOT, f)) === t.base[f]) { fs.rmSync(path.join(ROOT, f), { force: true }); delete t.base[f]; took += 1; }
  save(t); console.log(`Đã lấy ${took} file mới từ bản chạy, gộp ${merged} file cả hai cùng sửa.`); if (clash.length) stop(`Phải tự gộp tay ${clash.length} file (tìm dấu <<<<<<<):\n  ${clash.join('\n  ')}`);
}

/* ---------- ship và undo ---------- */
/** Một lúc chỉ một người đưa lên. */
function lock(live, job) { const file = path.join(live, '.work-ship.lock'); try { fs.writeFileSync(file, String(process.pid), { flag: 'wx' }); } catch { stop(`Đang có người khác đưa bản lên (${file}). Chờ họ xong. Nếu chắc chắn không còn ai thì xóa file đó.`); } process.on('exit', () => fs.rmSync(file, { force: true })); try { return job(); } finally { fs.rmSync(file, { force: true }); } }
const vault = (live) => path.resolve(process.env.TUBAN_WORK || path.join(live, '..', 'gamestore-viec'), '_sao-luu');
function diary(live, line) { const f = path.join(live, 'docs/workflow/NHAT_KY.md'); const head = '# Nhật ký đưa lên\n\nMỗi lần đưa lên, lệnh workflow tự ghi một dòng, mới nhất ở trên.\n\n'; const old = fs.existsSync(f) ? fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n').replace(head, '') : ''; put(f, `${head}${line}\n${old}`); }
/** Giữ kiểu xuống dòng của file đang chạy. */
const bytes = (from, over) => { const s = textOf(from); if (s === null) return fs.readFileSync(from); const lf = s.replace(/\r\n/g, '\n'); return fs.existsSync(over) && fs.readFileSync(over, 'utf8').includes('\r\n') ? lf.replace(/\n/g, '\r\n') : lf; };

async function ship() {
  const t = task(); const { ok, diff } = await check({ fast: false }); if (!ok) stop('Chưa đạt thì chưa đưa lên.');
  const files = diff.all.filter((f) => f !== 'web-preview/assets/manifest.json'); const late = files.filter((f) => hash(path.join(t.live, f)) !== (t.base[f] || null));
  if (late.length) stop(`Bản chạy vừa có người khác sửa ${late.length} file này:\n  ${late.join('\n  ')}\nChạy sync, thử lại, rồi mới đưa lên. Đừng chép đè.`);
  const restart = files.some((f) => /^(server\/(?!.*Test\.js)|games\/)/.test(f)); const v = nextVersion(versionOf(t.live));
  console.log(`\nSẽ đưa lên ${files.length} file, số phiên bản ${versionOf(t.live)} → ${v}.${restart ? ' Có sửa máy chủ nên phải khởi động lại game sau đó.' : ' Không phải khởi động lại, người đang chơi không bị ngắt.'}`);
  if (!flag('that')) return console.log('Đây mới là xem trước. Đúng ý thì chạy lại với --that.');
  const id = `${time()}-${t.name}`; const safe = path.join(vault(t.live), id);
  lock(t.live, () => {
    for (const f of files) { const p = path.join(t.live, f); if (fs.existsSync(p)) copy(p, path.join(safe, 'files', f)); }
    fs.mkdirSync(safe, { recursive: true });
    for (const f of files) { const p = path.join(t.live, f); if (diff.removed.includes(f)) fs.rmSync(p, { force: true }); else put(p, bytes(path.join(ROOT, f), p)); }
    setVersion(t.live, map, v); setVersion(ROOT, map, v);
    const wrong = files.filter((f) => hash(path.join(t.live, f)) !== hash(path.join(ROOT, f)));
    fs.writeFileSync(path.join(safe, 'ship.json'), JSON.stringify({ id, name: t.name, areas: t.areas, version: v, at: new Date().toISOString(), restart, files: Object.fromEntries(files.map((f) => [f, { was: t.base[f] || null, now: hash(path.join(ROOT, f)) }])) }, null, 1));
    diary(t.live, `- ${new Date().toLocaleString('vi-VN')} **${t.name}** (${t.areas.join(', ')}), bản ${v}, ${files.length} file. Lùi lại: \`node scripts/workflow.mjs undo ${id}\``);
    if (wrong.length) stop(`Chép xong mà ${wrong.length} file không khớp: ${wrong.join(', ')}. Lùi lại bằng: node scripts/workflow.mjs undo ${id} --that`);
  });
  for (const f of files) { if (diff.removed.includes(f)) { delete t.base[f]; continue; } t.base[f] = hash(path.join(ROOT, f)); keepBase(f); } save(t);
  console.log(`✓ Đã đưa lên bản ${v}. Sao lưu: ${safe}`);
  if (restart) console.log('Còn một bước: khởi động lại máy chủ, chỉ khi không có trận nào đang chơi.\n  1. Mở http://localhost:8080/api/rooms, thấy "activeGames":0 mới làm.\n  2. Trong thư mục đang chạy: node scripts/backup.mjs now, rồi node scripts/run-online.mjs restart');
  console.log('Mở trang thật xem lại đúng màn vừa sửa, rồi mới báo xong.');
}

function undo() {
  const live = fs.existsSync(TASK) ? task().live : ROOT; const home = vault(live); const all = fs.existsSync(home) ? fs.readdirSync(home).filter((d) => fs.existsSync(path.join(home, d, 'ship.json'))).sort() : [];
  if (!words[0]) return console.log(all.length ? `Các lần đưa lên, mới nhất ở cuối:\n  ${all.slice(-12).join('\n  ')}` : 'Chưa có lần đưa lên nào.');
  const dir = path.join(home, words[0]); if (!all.includes(words[0])) stop(`Không có bản sao lưu ${words[0]}.`); const s = JSON.parse(fs.readFileSync(path.join(dir, 'ship.json'), 'utf8'));
  const later = Object.entries(s.files).filter(([f, x]) => hash(path.join(live, f)) !== x.now).map(([f]) => f); if (later.length) stop(`Sau lần đó đã có người sửa tiếp ${later.length} file, lùi sẽ mất việc của họ:\n  ${later.join('\n  ')}`);
  console.log(`Sẽ trả ${Object.keys(s.files).length} file về trước lần "${s.name}".${s.restart ? ' Sau đó phải khởi động lại máy chủ khi không có trận.' : ''}`); if (!flag('that')) return console.log('Đây mới là xem trước. Thêm --that để làm thật.');
  lock(live, () => {
    for (const f of Object.keys(s.files)) { const old = path.join(dir, 'files', f); const p = path.join(live, f); if (fs.existsSync(old)) put(p, fs.readFileSync(old)); else { copy(p, path.join(dir, 'da-go', f)); fs.rmSync(p, { force: true }); } }
    const v = nextVersion(versionOf(live) > s.version ? versionOf(live) : s.version); setVersion(live, map, v); diary(live, `- ${new Date().toLocaleString('vi-VN')} **Lùi lại** ${s.name}, bản ${v}.`); console.log(`✓ Đã lùi, bản ${v}.`);
  });
}

const jobs = { map: showMap, new: create, run, check: async () => { if (!(await check()).ok) process.exitCode = 1; }, borrow, revert, sync, ship, undo };
if (!jobs[cmd]) { console.log(fs.readFileSync(fileURLToPath(import.meta.url), 'utf8').match(/\/\*\*([\s\S]*?)\*\//)[1].replace(/^ \* ?/gm, '')); process.exit(cmd ? 1 : 0); }
await jobs[cmd]();
