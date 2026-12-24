/**
 * Phát file giao diện: nén sẵn, và trả 304 khi máy người chơi đã có đúng bản đó.
 * Sửa file là nhận bản mới ngay ở lần tải sau, vì trình duyệt luôn hỏi lại trước khi dùng bản cũ.
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { promisify } from 'node:util';

const gzip = promisify(zlib.gzip);
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
  '.mp3': 'audio/mpeg',
  '.m4a': 'audio/mp4',
  '.wav': 'audio/wav',
};
const TEXT = new Set(['.html', '.css', '.js', '.json', '.svg']);

export function createStatic(root) {
  const packed = new Map(); // đường dẫn -> { tag, body } đã nén

  return async function serve(req, res, pathname) {
    let name;
    try { name = decodeURIComponent(pathname === '/' ? '/index.html' : pathname); } catch { return false; }
    const full = path.join(root, path.normalize(name));
    if (full !== root && !full.startsWith(root + path.sep)) return false;
    const stat = await fs.promises.stat(full).catch(() => null);
    if (!stat?.isFile()) return false;

    const ext = path.extname(full);
    const tag = `W/"${stat.size.toString(36)}-${Math.round(stat.mtimeMs).toString(36)}"`;
    res.setHeader('Content-Type', MIME[ext] || 'application/octet-stream');
    // Hình và tiếng có số phiên bản: để Cloudflare giữ hộ 4 giờ, người chơi lấy ở trạm gần nhất chứ không phải chờ máy này.
    // Script và CSS luôn hỏi lại để sửa là thấy ngay.
    const keep = req.headers['cf-ray'] && !TEXT.has(ext) && /[?&]v=/.test(req.url || '');
    res.setHeader('Cache-Control', keep ? 'public, max-age=14400' : 'no-cache');
    res.setHeader('ETag', tag);
    if (String(req.headers['if-none-match'] || '').includes(tag.slice(2))) {
      res.statusCode = 304;
      res.end();
      return true;
    }
    if (TEXT.has(ext)) {
      res.setHeader('Vary', 'Accept-Encoding');
      if (/\bgzip\b/.test(req.headers['accept-encoding'] || '') && stat.size > 1024) {
        let hit = packed.get(full);
        if (hit?.tag !== tag) {
          hit = { tag, body: await gzip(await fs.promises.readFile(full)) };
          packed.set(full, hit);
        }
        res.setHeader('Content-Encoding', 'gzip');
        res.setHeader('Content-Length', hit.body.length);
        res.end(hit.body);
        return true;
      }
    }
    res.setHeader('Content-Length', stat.size);
    const stream = fs.createReadStream(full);
    stream.on('error', () => res.destroy());
    stream.pipe(res);
    return true;
  };
}
