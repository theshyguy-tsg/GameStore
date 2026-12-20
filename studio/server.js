import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.STUDIO_PORT || 8081);
const PUBLIC_DIR = path.join(__dirname, 'public');
const ASSETS_DIR = path.join(__dirname, 'assets');
const CHAR_ASSETS_DIR = path.join(ASSETS_DIR, 'characters');
const FX_ASSETS_DIR = path.join(ASSETS_DIR, 'effects');
const SHARED_DATA_DIR = path.resolve(__dirname, '../shared/data');

fs.mkdirSync(CHAR_ASSETS_DIR, { recursive: true });
fs.mkdirSync(FX_ASSETS_DIR, { recursive: true });

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
};

function readBodyJson(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (c) => {
      raw += c;
      if (raw.length > 15_000_000) reject(new Error('File quá lớn (tối đa 10MB).'));
    });
    req.on('end', () => {
      try { resolve(raw ? JSON.parse(raw) : {}); } catch { reject(new Error('JSON không hợp lệ')); }
    });
    req.on('error', reject);
  });
}

function listFiles(dir, prefix) {
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((f) => /\.(png|gif|webp|svg|jpg|jpeg)$/i.test(f))
    .map((name) => {
      const st = fs.statSync(path.join(dir, name));
      return { name, url: `${prefix}/${encodeURIComponent(name)}`, sizeBytes: st.size, updatedAt: st.mtime.toISOString() };
    });
}

function safeFileName(name) {
  return String(name || 'sprite.png')
    .replace(/[^a-zA-Z0-9._-]/g, '_')
    .slice(0, 80);
}

const server = http.createServer(async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, DELETE, OPTIONS');
  if (req.method === 'OPTIONS') { res.statusCode = 204; res.end(); return; }

  const url = new URL(req.url || '/', `http://localhost:${PORT}`);
  const pathname = url.pathname;

  if (pathname.startsWith('/api/') || pathname === '/health') {
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    try {
      if (pathname === '/health') {
        res.end(JSON.stringify({ ok: true, service: 'loan-bien-sprite-studio', port: PORT }));
        return;
      }
      if (pathname === '/api/characters') {
        const chars = JSON.parse(fs.readFileSync(path.join(SHARED_DATA_DIR, 'characters.json'), 'utf8'));
        const roles = JSON.parse(fs.readFileSync(path.join(SHARED_DATA_DIR, 'roles.json'), 'utf8'));
        res.end(JSON.stringify({ ok: true, roles: roles.roles, characters: chars }));
        return;
      }
      if (pathname === '/api/cards') {
        const cards = JSON.parse(fs.readFileSync(path.join(SHARED_DATA_DIR, 'cards.json'), 'utf8'));
        const cardsArtDir = path.join(PUBLIC_DIR, 'assets', 'cards');
        const enriched = cards.map((c) => {
          const direct = path.join(cardsArtDir, `${c.id}.png`);
          const fallback = path.join(cardsArtDir, `${String(c.id || '').replace(/^dc_/, '')}.png`);
          const hasDirect = fs.existsSync(direct);
          const hasFallback = !hasDirect && fs.existsSync(fallback);
          const fileName = hasDirect ? `${c.id}.png` : (hasFallback ? `${String(c.id || '').replace(/^dc_/, '')}.png` : null);
          return {
            ...c,
            hasArt: Boolean(fileName),
            artUrl: fileName ? `/assets/cards/${encodeURIComponent(fileName)}` : null,
          };
        });
        res.end(JSON.stringify({ ok: true, cards: enriched }));
        return;
      }
      if (pathname === '/api/assets') {
        res.end(JSON.stringify({
          ok: true,
          characters: listFiles(CHAR_ASSETS_DIR, '/assets/characters'),
          effects: listFiles(FX_ASSETS_DIR, '/assets/effects'),
        }));
        return;
      }
      if (pathname === '/api/upload' && req.method === 'POST') {
        const body = await readBodyJson(req);
        const kind = body.kind === 'effects' ? 'effects' : 'characters';
        const targetDir = kind === 'effects' ? FX_ASSETS_DIR : CHAR_ASSETS_DIR;
        const fname = safeFileName(body.filename);
        const dataUrl = String(body.dataUrl || '');
        const b64 = dataUrl.includes(',') ? dataUrl.split(',')[1] : dataUrl;
        if (!b64) throw new Error('Thiếu dữ liệu ảnh.');
        fs.writeFileSync(path.join(targetDir, fname), Buffer.from(b64, 'base64'));
        res.end(JSON.stringify({ ok: true, name: fname, url: `/assets/${kind}/${encodeURIComponent(fname)}` }));
        return;
      }
      if (pathname === '/api/export' && req.method === 'POST') {
        const body = await readBodyJson(req);
        const kind = body.kind === 'effects' ? 'effects' : 'characters';
        const fname = safeFileName(body.filename);
        const src = path.join(kind === 'effects' ? FX_ASSETS_DIR : CHAR_ASSETS_DIR, fname);
        if (!fs.existsSync(src)) throw new Error('Không tìm thấy file nguồn.');
        const destDir = path.resolve(__dirname, `../web-preview/assets/${kind}`);
        fs.mkdirSync(destDir, { recursive: true });
        fs.copyFileSync(src, path.join(destDir, fname));
        res.end(JSON.stringify({ ok: true, exportedTo: `web-preview/assets/${kind}/${fname}` }));
        return;
      }
      res.statusCode = 404;
      res.end(JSON.stringify({ ok: false, error: 'Not found' }));
    } catch (e) {
      res.statusCode = 400;
      res.end(JSON.stringify({ ok: false, error: e.message }));
    }
    return;
  }

  if (pathname.startsWith('/assets/')) {
    const rel = path.normalize(pathname.replace(/^\/assets\//, '')).replace(/^(\.\.(\/|\\|$))+/, '');
    const candidates = [
      path.join(ASSETS_DIR, rel),
      path.join(PUBLIC_DIR, 'assets', rel),
      path.resolve(__dirname, '../web-preview/assets', rel),
    ];
    for (const full of candidates) {
      if (fs.existsSync(full) && !fs.statSync(full).isDirectory()) {
        res.setHeader('Content-Type', MIME[path.extname(full)] || 'application/octet-stream');
        res.end(fs.readFileSync(full));
        return;
      }
    }
    res.statusCode = 404;
    res.end('Asset not found');
    return;
  }

  const staticRel = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
  const fullStatic = path.join(PUBLIC_DIR, path.normalize(staticRel).replace(/^(\.\.(\/|\\|$))+/, ''));
  if (fullStatic.startsWith(PUBLIC_DIR) && fs.existsSync(fullStatic) && !fs.statSync(fullStatic).isDirectory()) {
    res.setHeader('Content-Type', MIME[path.extname(fullStatic)] || 'application/octet-stream');
    res.end(fs.readFileSync(fullStatic));
    return;
  }

  res.statusCode = 404;
  res.end('Not found');
});

server.listen(PORT, () => {
  console.log(`Loạn Biển Sprite & VFX Studio running at http://localhost:${PORT}`);
});
