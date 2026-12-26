/**
 * Phát file giao diện: nén sẵn, và trả 304 khi máy người chơi đã có đúng bản đó.
 * Sửa file là nhận bản mới ngay ở lần tải sau, vì trình duyệt luôn hỏi lại trước khi dùng bản cũ.
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { promisify } from 'node:util';

const gzip = promisify(zlib.gzip);
const brotli = promisify(zlib.brotliCompress);
const BR_OPTS = { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 5 } };
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
  '.mp3': 'audio/mpeg',
  '.m4a': 'audio/mp4',
  '.wav': 'audio/wav',
};
const TEXT = new Set(['.html', '.css', '.js', '.json', '.webmanifest', '.svg']);

export function createStatic(root) {
  const packed = new Map(); // `${enc}:${full}` -> { tag, body } đã nén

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
    // Hình và tiếng có số phiên bản (?v=): lưu bất biến 1 năm để không bao giờ hỏi lại máy chủ.
    // Script và CSS luôn hỏi lại để sửa là thấy ngay.
    const isVersionedAsset = !TEXT.has(ext) && /[?&]v=/.test(req.url || '');
    res.setHeader('Cache-Control', isVersionedAsset ? 'public, max-age=31536000, immutable' : 'no-cache');
    res.setHeader('ETag', tag);
    if (String(req.headers['if-none-match'] || '').includes(tag.slice(2))) {
      res.statusCode = 304;
      res.end();
      return true;
    }
    if (TEXT.has(ext)) {
      res.setHeader('Vary', 'Accept-Encoding');
      const accept = req.headers['accept-encoding'] || '';
      const enc = stat.size > 1024 ? (/\bbr\b/.test(accept) ? 'br' : /\bgzip\b/.test(accept) ? 'gzip' : '') : '';
      if (enc) {
        const key = `${enc}:${full}`;
        let hit = packed.get(key);
        if (hit?.tag !== tag) {
          const raw = await fs.promises.readFile(full);
          hit = { tag, body: enc === 'br' ? await brotli(raw, BR_OPTS) : await gzip(raw) };
          packed.set(key, hit);
        }
        res.setHeader('Content-Encoding', enc);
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
