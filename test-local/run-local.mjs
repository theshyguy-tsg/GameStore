// Node.js 22.13+ — khởi động Tụ Bàn trên máy cá nhân.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { once } from 'node:events';
import { createServer } from 'node:net';

const repo = fs.realpathSync.native(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'));
const web = path.join(repo, 'web-preview');
const host = '127.0.0.1';
const args = process.argv.slice(2);
const port = Number(args.find(arg => arg !== '--stop') || 8080);
if (!Number.isInteger(port) || port < 1024 || port > 65535) throw Error('Cổng phải từ 1024 đến 65535.');
const origin = 'http://' + host + ':' + port;
const scratch = path.join(repo, 'test-local', 'runtime', String(port));
const signal = path.join(scratch, 'control.txt');
for (const dir of [path.join(repo, 'test-local'), path.dirname(scratch), scratch]) {
  if (fs.existsSync(dir) && fs.lstatSync(dir).isSymbolicLink()) throw Error('Thư mục local không được dùng liên kết.');
}
if (args.includes('--stop')) {
  if (fs.existsSync(signal)) {
    fs.writeFileSync(signal, 'stop');
    console.log('Đã gửi yêu cầu dừng Tụ Bàn local.');
  } else console.log('Tụ Bàn local chưa chạy.');
  process.exit(0);
}
const [major, minor] = process.versions.node.split('.').map(Number);
if (major < 22 || (major === 22 && minor < 13)) throw Error('Cần Node.js 22.13 trở lên.');

// Kiểm tra cổng trước khi mở SQLite hay đồng bộ mã nguồn.
const probe = createServer();
try {
  probe.listen(port, host);
  await once(probe, 'listening');
} catch (error) {
  if (error.code !== 'EADDRINUSE') throw error;
  const active = await fetch(origin + '/health', {signal: AbortSignal.timeout(2000)})
    .then(r => r.json()).catch(() => null);
  if (active?.service !== 'loan-bien-hub') {
    throw Error(`Cổng ${port} đang bận. Hãy dừng ứng dụng đang giữ cổng hoặc chọn cổng khác.`);
  }
  console.log('Tụ Bàn đang chạy tại ' + origin);
  process.exit(0);
}
await new Promise(resolve => probe.close(resolve));
if (!fs.existsSync(path.join(web, 'index.html'))) throw Error('Không tìm thấy TuBan/web-preview/index.html');
const runtime = path.join(scratch, 'server');
const data = path.join(runtime, 'data');
const src = path.join(runtime, 'src');
const template = path.join(repo, 'server', 'src');
fs.mkdirSync(data, { recursive: true });
if (path.relative(data, fs.realpathSync.native(data))) throw Error('Thư mục local không được dùng liên kết.');
fs.writeFileSync(path.join(runtime, 'package.json'), '{"type":"module"}\n');
for (const name of Object.keys(process.env)) {
  if (/^(GOOGLE_|GMAIL_|MAIL_|TURN_|R2_|RESEND_|ADMIN_|DATABASE_|TUBAN_|OTP_)/i.test(name)) delete process.env[name];
}
Object.assign(process.env, { PORT: String(port), NODE_ENV: 'development',
  TUBAN_DB: path.join(data, 'local.sqlite'), ALLOWED_ORIGINS: origin });

// Dùng bản sao backend cho SQLite, ảnh tải lên và log. Không sửa file nguồn của server.
// Các module chỉ đọc dùng dữ liệu gốc trong repo, kể cả thiết kế lá và nội dung sảnh.
const readers = new Set(['dataLoader.js', 'gameRegistry.js', 'designSync.js', 'realtime.js',
  'api/content.js', 'content/hubContent.js', 'shop/shopService.js']);
const replaceOnce = (s, find, replacement) => {
  if (s.split(find).length !== 2) throw Error('Cần cập nhật launcher cho dòng ' + find);
  return s.replace(find, () => replacement);
};
function stage(dir) {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const source = path.join(dir, ent.name);
    if (ent.isSymbolicLink()) throw Error('Không dùng liên kết thư mục trong server/src.');
    if (ent.isDirectory()) { stage(source); continue; }
    if (!ent.name.endsWith('.js') || ent.name.endsWith('Test.js')) continue;
    const rel = path.relative(template, source).split(path.sep).join('/');
    const dest = path.join(src, rel);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    let text = fs.readFileSync(source, 'utf8').replace(/\r\n/g, '\n');
    if (readers.has(rel)) text = text.replaceAll('import.meta.url', JSON.stringify(pathToFileURL(source).href));
    if (rel === 'dataLoader.js') text = replaceOnce(text, "'../../web-preview/games/loan-bien/card/card-content.js'",
      JSON.stringify(pathToFileURL(path.join(web, 'games/loan-bien/card/card-content.js')).href));
    if (rel === 'index.js') {
      text = replaceOnce(text, 'if (fs.existsSync(ENV_FILE))', 'if (false)');
      text = replaceOnce(text, "const WEB_DIR = path.resolve(__dirname, '../../web-preview');", 'const WEB_DIR = '+JSON.stringify(web)+';');
      text = replaceOnce(text, 'const serveStatic = createStatic(WEB_DIR);', [
        'const site = createStatic(WEB_DIR);',
        "const uploads = createStatic(path.resolve(__dirname, '../../web-preview'));",
        "const serveStatic = (req, res, name) => (name.startsWith('/assets/uploads/') ? uploads : site)(req, res, name);"
      ].join('\n'));
      text = replaceOnce(text, 'server.listen(PORT, () => {', "server.listen(PORT, '127.0.0.1', () => {");
      text = text.replaceAll('http://localhost:', 'http://127.0.0.1:');
      text += '\nexport { server };\n';
    }
    fs.writeFileSync(dest, text);
  }
}
stage(template);
const { server } = await import(pathToFileURL(path.join(src, 'index.js')).href);
if (!server.listening) await once(server, 'listening');
fs.writeFileSync(signal, 'running');
process.once('exit', () => {
  if (fs.existsSync(signal)) fs.unlinkSync(signal);
});
fs.watchFile(signal, { interval: 350 }, () => {
  if (fs.existsSync(signal) && fs.readFileSync(signal, 'utf8') === 'stop') {
    fs.unwatchFile(signal);
    process.emit('SIGTERM');
  }
});
console.log('Tụ Bàn local đã sẵn sàng tại ' + origin + '/');
console.log('Giữ cửa sổ này khi chơi. Dừng bằng Ctrl+C hoặc Stop-TuBan.cmd.');
