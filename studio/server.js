import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.STUDIO_PORT || 8081);
const PUBLIC_DIR = path.join(__dirname, 'public');
const ASSETS_DIR = path.join(__dirname, 'assets');
const CHAR_ASSETS_DIR = path.join(ASSETS_DIR, 'characters');
const FX_ASSETS_DIR = path.join(ASSETS_DIR, 'effects');
const SPECS_DIR = path.join(__dirname, 'specs');
const REVIEWS_FILE = path.join(SPECS_DIR, 'asset_reviews.json');
const DRAFTS_FILE = path.join(SPECS_DIR, 'character_drafts.json');
const CARD_CONFIG_FILE = path.join(SPECS_DIR, 'card_design_config.json');
const SHARED_DATA_DIR = path.resolve(__dirname, '../shared/data');
const WEB_ASSETS_DIR = path.resolve(__dirname, '../web-preview/assets');
const CARD_OVERRIDES_CSS = path.resolve(__dirname, '../web-preview/themes/games/loan-bien/card-editor.overrides.css');

fs.mkdirSync(CHAR_ASSETS_DIR, { recursive: true });
fs.mkdirSync(FX_ASSETS_DIR, { recursive: true });
fs.mkdirSync(SPECS_DIR, { recursive: true });

function readReviewsStore() {
  try {
    if (!fs.existsSync(REVIEWS_FILE)) return { updatedAt: null, reviews: {} };
    const parsed = JSON.parse(fs.readFileSync(REVIEWS_FILE, 'utf8'));
    if (!parsed || typeof parsed !== 'object') return { updatedAt: null, reviews: {} };
    return { updatedAt: parsed.updatedAt || null, reviews: parsed.reviews && typeof parsed.reviews === 'object' ? parsed.reviews : {} };
  } catch {
    return { updatedAt: null, reviews: {} };
  }
}

function writeReviewsStore(store) {
  store.updatedAt = new Date().toISOString();
  const tmp = `${REVIEWS_FILE}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(store, null, 2), 'utf8');
  fs.renameSync(tmp, REVIEWS_FILE);
  return store;
}

function readDraftsStore() {
  try {
    if (!fs.existsSync(DRAFTS_FILE)) return { updatedAt: null, drafts: [] };
    const parsed = JSON.parse(fs.readFileSync(DRAFTS_FILE, 'utf8'));
    return {
      updatedAt: parsed?.updatedAt || null,
      drafts: Array.isArray(parsed?.drafts) ? parsed.drafts : [],
    };
  } catch {
    return { updatedAt: null, drafts: [] };
  }
}

function writeDraftsStore(store) {
  store.updatedAt = new Date().toISOString();
  const tmp = `${DRAFTS_FILE}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(store, null, 2), 'utf8');
  fs.renameSync(tmp, DRAFTS_FILE);
  return store;
}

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
        const cardsArtDir = path.join(WEB_ASSETS_DIR, 'games', 'loan-bien', 'cards', 'art');
        const enriched = cards.map((c) => {
          const baseId = String(c.id || '').replace(/^dc_/, '');
          const candidates = [`${c.id}.webp`, `${c.id}.png`, `${baseId}.webp`, `${baseId}.png`];
          const fileName = candidates.find((f) => fs.existsSync(path.join(cardsArtDir, f))) || null;
          return {
            ...c,
            hasArt: Boolean(fileName),
            artUrl: fileName ? `/assets/games/loan-bien/cards/art/${encodeURIComponent(fileName)}` : null,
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
      if (pathname === '/api/reviews' && req.method === 'GET') {
        const store = readReviewsStore();
        res.end(JSON.stringify({ ok: true, ...store }));
        return;
      }
      if (pathname === '/api/review' && req.method === 'POST') {
        const body = await readBodyJson(req);
        const fname = safeFileName(body.filename);
        const status = String(body.status || '').toLowerCase();
        if (!['approved', 'rejected', 'review', 'reset'].includes(status)) {
          throw new Error('Trạng thái không hợp lệ (approved | rejected | review | reset).');
        }
        const note = String(body.note || '').trim().slice(0, 300);
        const store = readReviewsStore();
        if (status === 'reset') {
          delete store.reviews[fname];
        } else {
          store.reviews[fname] = {
            status,
            note,
            updatedAt: new Date().toISOString(),
          };
        }
        writeReviewsStore(store);
        res.end(JSON.stringify({ ok: true, filename: fname, ...store }));
        return;
      }
      if (pathname === '/api/drafts' && req.method === 'GET') {
        res.end(JSON.stringify({ ok: true, ...readDraftsStore() }));
        return;
      }
      if (pathname === '/api/draft' && req.method === 'POST') {
        const body = await readBodyJson(req);
        const id = safeFileName(body.id || `custom_${Date.now()}`).replace(/\.(png|gif)$/i, '');
        const draft = {
          id,
          name: String(body.name || 'Nhân vật mới').trim().slice(0, 60),
          title: String(body.title || '').trim().slice(0, 60),
          expansion: String(body.expansion || 'custom').trim().slice(0, 32),
          maxHp: Math.max(2, Math.min(6, Number(body.maxHp) || 4)),
          archetype: String(body.archetype || '').trim().slice(0, 40),
          props: String(body.props || '').trim().slice(0, 140),
          styleNotes: String(body.styleNotes || '').trim().slice(0, 260),
          abilityVi: String(body.abilityVi || '').trim().slice(0, 300),
          palette: Array.isArray(body.palette) ? body.palette.slice(0, 6).map((c) => String(c).slice(0, 16)) : [],
          spriteFile: body.spriteFile ? safeFileName(body.spriteFile) : null,
          updatedAt: new Date().toISOString(),
        };
        const store = readDraftsStore();
        const idx = store.drafts.findIndex((d) => d.id === id);
        if (idx >= 0) store.drafts[idx] = draft;
        else store.drafts.unshift(draft);
        writeDraftsStore(store);
        res.end(JSON.stringify({ ok: true, draft, ...store }));
        return;
      }
      if (pathname === '/api/draft' && req.method === 'DELETE') {
        const id = safeFileName(url.searchParams.get('id') || '');
        const store = readDraftsStore();
        store.drafts = store.drafts.filter((d) => d.id !== id);
        writeDraftsStore(store);
        res.end(JSON.stringify({ ok: true, ...store }));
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
      if (pathname === '/api/card-config' && req.method === 'GET') {
        const cfg = fs.existsSync(CARD_CONFIG_FILE)
          ? JSON.parse(fs.readFileSync(CARD_CONFIG_FILE, 'utf8'))
          : null;
        res.end(JSON.stringify({ ok: true, config: cfg }));
        return;
      }
      if (pathname === '/api/card-config' && req.method === 'POST') {
        const body = await readBodyJson(req);
        const cfg = body.config && typeof body.config === 'object' ? body.config : {};
        cfg.updatedAt = new Date().toISOString();
        const tmp = `${CARD_CONFIG_FILE}.tmp`;
        fs.writeFileSync(tmp, JSON.stringify(cfg, null, 2), 'utf8');
        fs.renameSync(tmp, CARD_CONFIG_FILE);
        if (typeof body.gameCss === 'string') {
          fs.writeFileSync(CARD_OVERRIDES_CSS, `/* Auto-generated by Card Editor Tool (${cfg.updatedAt}) */\n${body.gameCss}\n`, 'utf8');
        }
        res.end(JSON.stringify({ ok: true, config: cfg, appliedCss: typeof body.gameCss === 'string' }));
        return;
      }
      if (pathname === '/api/card-art-upload' && req.method === 'POST') {
        const body = await readBodyJson(req);
        const cardId = safeFileName(body.cardId || '').replace(/\.[a-z0-9]+$/i, '');
        if (!cardId) throw new Error('Thiếu mã lá bài (cardId).');
        const dataUrl = String(body.dataUrl || '');
        const b64 = dataUrl.includes(',') ? dataUrl.split(',')[1] : dataUrl;
        if (!b64) throw new Error('Thiếu dữ liệu ảnh.');
        const tmpRaw = path.join(ASSETS_DIR, `_tmp_${cardId}.img`);
        const destWebp = path.join(WEB_ASSETS_DIR, 'games', 'loan-bien', 'cards', 'art', `${cardId}.webp`);
        fs.writeFileSync(tmpRaw, Buffer.from(b64, 'base64'));
        try {
          execFileSync('python', [
            '-c',
            'import sys; from PIL import Image, ImageFilter; im=Image.open(sys.argv[1]).convert("RGB").resize((512,512), Image.LANCZOS).filter(ImageFilter.UnsharpMask(radius=0.7, percent=75, threshold=3)); im.save(sys.argv[2], "WEBP", quality=88, method=6)',
            tmpRaw,
            destWebp,
          ], { timeout: 15000 });
        } finally {
          if (fs.existsSync(tmpRaw)) fs.unlinkSync(tmpRaw);
        }
        const st = fs.statSync(destWebp);
        res.end(JSON.stringify({
          ok: true,
          cardId,
          sizeBytes: st.size,
          artUrl: `/assets/games/loan-bien/cards/art/${encodeURIComponent(`${cardId}.webp`)}`,
        }));
        return;
      }
      if (pathname === '/api/export' && req.method === 'POST') {
        const body = await readBodyJson(req);
        const kind = body.kind === 'effects' ? 'effects' : 'characters';
        const fname = safeFileName(body.filename);
        const src = path.join(kind === 'effects' ? FX_ASSETS_DIR : CHAR_ASSETS_DIR, fname);
        if (!fs.existsSync(src)) throw new Error('Không tìm thấy file nguồn.');
        const subDir = kind === 'effects' ? path.join('games', 'loan-bien', 'fx') : path.join('games', 'loan-bien', 'characters');
        const destDir = path.join(WEB_ASSETS_DIR, subDir);
        fs.mkdirSync(destDir, { recursive: true });
        fs.copyFileSync(src, path.join(destDir, fname));
        res.end(JSON.stringify({ ok: true, exportedTo: `web-preview/assets/${subDir.replace(/\\/g, '/')}/${fname}` }));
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
      path.join(WEB_ASSETS_DIR, rel),
      path.join(WEB_ASSETS_DIR, 'games', 'loan-bien', rel),
      path.join(WEB_ASSETS_DIR, 'games', 'loan-bien', 'cards', 'art', rel.replace(/^cards[\\/]/, '')),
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
