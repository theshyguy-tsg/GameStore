/**
 * Tụ Bàn — Multi-Game Asset & Design Studio Server (Port 8081)
 * Single Source of Truth: reads & exports directly to ../web-preview/assets/
 * Bản nháp và duyệt cho Loạn Biển nằm ở designRoutes.js + designStore.js.
 */

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { handleDesign } from './designRoutes.js';
import { handleAdmin } from './adminRoutes.js';
import { handleSprites } from './spriteRoutes.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.STUDIO_PORT || 8081);
const ROOT_DIR = path.resolve(__dirname, '..');
const PUBLIC_DIR = path.join(__dirname, 'public');
const GAMES_DIR = path.join(ROOT_DIR, 'games');
const SHARED_DATA_DIR = path.join(ROOT_DIR, 'shared', 'data');
const WEB_DIR = path.join(ROOT_DIR, 'web-preview');
const WEB_ASSETS_DIR = path.join(WEB_DIR, 'assets');
const THEMES_GAMES_DIR = path.join(WEB_DIR, 'themes', 'games');
/** Game đã có luồng nháp và duyệt: không cho tải đè thẳng vào kho ảnh đang chạy. */
const REVIEWED_GAMES = new Set(['loan-bien']);

const ALLOWED_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]'].map((h) => `${h}:${PORT}`));

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.mp3': 'audio/mpeg',
  '.m4a': 'audio/mp4',
  '.wav': 'audio/wav',
};

const ASSET_BUCKETS = {
  cards_art: 'cards/art',
  cards_frames: 'cards/frames',
  characters: 'characters',
  table: 'table',
  hud: 'hud',
  fx: 'fx',
  roles: 'roles',
  expansions: 'expansions',
  skins: 'skins',
};

function isLocalRequest(req) {
  const host = String(req.headers.host || '');
  if (!ALLOWED_HOSTS.has(host)) return false;
  const origin = req.headers.origin;
  return !origin || ALLOWED_HOSTS.has(origin.replace(/^https?:\/\//, ''));
}

function readJsonSafe(file, fallback = null) {
  try {
    if (!fs.existsSync(file)) return fallback;
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    return fallback;
  }
}

function readBodyJson(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (c) => {
      raw += c;
      if (raw.length > 18_000_000) reject(new Error('File quá lớn (tối đa 12MB).'));
    });
    req.on('end', () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        reject(new Error('JSON không hợp lệ.'));
      }
    });
    req.on('error', reject);
  });
}

function safeSlug(slug) {
  const clean = String(slug || '').toLowerCase().replace(/[^a-z0-9-]/g, '');
  if (!clean || clean.includes('..')) throw new Error('Mã game không hợp lệ.');
  return clean;
}

function safeSnakeFilename(name) {
  const ext = path.extname(String(name || '')).toLowerCase();
  if (!['.webp', '.png', '.gif', '.svg'].includes(ext)) {
    throw new Error('Chỉ hỗ trợ định dạng .webp, .png, .gif, .svg.');
  }
  const stem = path
    .basename(String(name || 'asset'), ext)
    .toLowerCase()
    .replace(/[^a-z0-9_]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 64);
  if (!stem) throw new Error('Tên file không hợp lệ.');
  return `${stem}${ext}`;
}

function listImages(dir, urlPrefix) {
  if (!fs.existsSync(dir)) return [];
  const items = [];
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) {
      items.push(...listImages(full, `${urlPrefix}/${encodeURIComponent(ent.name)}`));
    } else if (/\.(webp|png|gif|svg|jpg|jpeg)$/i.test(ent.name)) {
      const st = fs.statSync(full);
      const ext = path.extname(ent.name).toLowerCase();
      const sizeKb = +(st.size / 1024).toFixed(1);
      items.push({
        name: ent.name,
        stem: ent.name.replace(/\.[^.]+$/, ''),
        ext,
        url: `${urlPrefix}/${encodeURIComponent(ent.name)}?t=${Math.floor(st.mtimeMs)}`,
        sizeBytes: st.size,
        sizeKb,
        overBudget: ext !== '.gif' && st.size > 250 * 1024,
        updatedAt: st.mtime.toISOString(),
      });
    }
  }
  return items.sort((a, b) => a.name.localeCompare(b.name));
}

function resolveBoxArt(gameId, slug) {
  const idSnake = String(gameId || slug).replace(/-/g, '_');
  const candidates = [
    `platform/hub/boxes/${slug}/box_base.webp`,
    `platform/hub/boxes/box_${idSnake}.webp`,
    `platform/hub/boxes/${slug}/box_soon.webp`,
    `platform/hub/plaques/plaque_${idSnake}.webp`,
  ];
  for (const rel of candidates) {
    if (fs.existsSync(path.join(WEB_ASSETS_DIR, rel))) {
      return `/assets/${rel}`;
    }
  }
  return null;
}

function scanAllGames() {
  if (!fs.existsSync(GAMES_DIR)) return [];
  const entries = fs.readdirSync(GAMES_DIR, { withFileTypes: true }).filter((d) => d.isDirectory());
  const games = [];
  for (const ent of entries) {
    const cfgPath = path.join(GAMES_DIR, ent.name, 'game.config.json');
    const cfg = readJsonSafe(cfgPath);
    if (!cfg) continue;
    const slug = cfg.slug || ent.name;
    const gameAssetRoot = path.join(WEB_ASSETS_DIR, 'games', slug);
    const counts = {
      cardsArt: listImages(path.join(gameAssetRoot, 'cards', 'art'), `/assets/games/${slug}/cards/art`).length,
      cardsFrames: listImages(path.join(gameAssetRoot, 'cards', 'frames'), `/assets/games/${slug}/cards/frames`).length,
      characters: listImages(path.join(gameAssetRoot, 'characters'), `/assets/games/${slug}/characters`).length,
      table: listImages(path.join(gameAssetRoot, 'table'), `/assets/games/${slug}/table`).length,
      hud: listImages(path.join(gameAssetRoot, 'hud'), `/assets/games/${slug}/hud`).length,
      fx: listImages(path.join(gameAssetRoot, 'fx'), `/assets/games/${slug}/fx`).length,
      roles: listImages(path.join(gameAssetRoot, 'roles'), `/assets/games/${slug}/roles`).length,
      expansions: listImages(path.join(gameAssetRoot, 'expansions'), `/assets/games/${slug}/expansions`).length,
      skins: listImages(path.join(gameAssetRoot, 'skins'), `/assets/games/${slug}/skins`).length,
    };
    const shopCatalog = readJsonSafe(path.join(SHARED_DATA_DIR, 'shop', `catalog.${slug}.json`));
    const hasTheme = fs.existsSync(path.join(THEMES_GAMES_DIR, slug, 'theme.css'));
    const totalAssets = Object.values(counts).reduce((s, n) => s + n, 0);
    games.push({
      id: cfg.id || slug.replace(/-/g, '_'),
      slug,
      name: cfg.name || slug,
      category: cfg.category || 'board',
      categoryVi: cfg.categoryVi || (cfg.category === 'hidden_role' ? 'Ẩn vai' : cfg.category === 'card' ? 'Game bài' : cfg.category === 'party' ? 'Tiệc vui' : cfg.category === 'classic' ? 'Cổ điển' : 'Board game'),
      tagline: cfg.tagline || '',
      minPlayers: cfg.minPlayers || 2,
      maxPlayers: cfg.maxPlayers || 6,
      accentColor: cfg.accentColor || '#dfa93f',
      isPlayable: Boolean(cfg.isPlayable),
      version: cfg.version || '0.1.0',
      boxArt: resolveBoxArt(cfg.id, slug),
      hasTheme,
      hasAssetFolder: fs.existsSync(gameAssetRoot),
      shopItemCount: Array.isArray(shopCatalog?.items) ? shopCatalog.items.length : 0,
      counts,
      totalAssets,
    });
  }
  // Sort playable flagship first, then by total assets desc, then name
  return games.sort((a, b) => Number(b.isPlayable) - Number(a.isPlayable) || b.totalAssets - a.totalAssets || a.name.localeCompare(b.name, 'vi'));
}

function buildGameWorkspace(slug) {
  const games = scanAllGames();
  const game = games.find((g) => g.slug === slug);
  if (!game) return null;

  const gameAssetRoot = path.join(WEB_ASSETS_DIR, 'games', slug);
  const buckets = {};
  for (const [key, rel] of Object.entries(ASSET_BUCKETS)) {
    buckets[key] = listImages(path.join(gameAssetRoot, rel), `/assets/games/${slug}/${rel}`);
  }

  // Load structured card & character data if present (e.g. Loạn Biển)
  let cardsData = [];
  let charactersData = [];
  let rolesData = [];
  if (slug === 'loan-bien') {
    const rawCards = readJsonSafe(path.join(SHARED_DATA_DIR, 'cards.json'), []);
    const artByStem = new Map(buckets.cards_art.map((a) => [a.stem, a]));
    cardsData = (Array.isArray(rawCards) ? rawCards : []).map((c) => {
      const baseId = String(c.id || '').replace(/^dc_/, '');
      const art = artByStem.get(c.id) || artByStem.get(baseId) || null;
      return {
        id: c.id,
        nameVi: c.nameVi || c.name || c.id,
        category: c.category || 'action',
        border: c.border || 'brown',
        range: c.range || null,
        expansion: c.expansion || 'base',
        descriptionVi: c.descriptionVi || '',
        artUrl: art ? art.url : null,
        artKb: art ? art.sizeKb : null,
        hasArt: Boolean(art),
      };
    });

    const rawChars = readJsonSafe(path.join(SHARED_DATA_DIR, 'characters.json'), []);
    const charArtByStem = new Map(buckets.characters.map((a) => [a.stem, a]));
    charactersData = (Array.isArray(rawChars) ? rawChars : []).map((ch) => {
      const art = charArtByStem.get(ch.id) || null;
      return {
        id: ch.id,
        name: ch.name || ch.nameVi || ch.id,
        hp: ch.hp || ch.maxHp || 4,
        expansion: ch.expansion || (String(ch.id).startsWith('base_') ? 'base' : 'expansion'),
        abilityVi: ch.abilityVi || ch.descriptionVi || '',
        artUrl: art ? art.url : null,
        artKb: art ? art.sizeKb : null,
        hasArt: Boolean(art),
      };
    });

    const rawRoles = readJsonSafe(path.join(SHARED_DATA_DIR, 'roles.json'), {});
    rolesData = Array.isArray(rawRoles?.roles) ? rawRoles.roles : [];
  } else {
    const customCards = readJsonSafe(path.join(GAMES_DIR, slug, 'data', 'cards.json'), []);
    const customChars = readJsonSafe(path.join(GAMES_DIR, slug, 'data', 'characters.json'), []);
    cardsData = Array.isArray(customCards) ? customCards : [];
    charactersData = Array.isArray(customChars) ? customChars : [];
  }

  const shopCatalog = readJsonSafe(path.join(SHARED_DATA_DIR, 'shop', `catalog.${slug}.json`), { gameSlug: slug, items: [] });
  const themeDir = path.join(THEMES_GAMES_DIR, slug);
  const themeFiles = fs.existsSync(themeDir)
    ? fs.readdirSync(themeDir).filter((f) => f.endsWith('.css')).map((f) => ({
        name: f,
        path: `web-preview/themes/games/${slug}/${f}`,
        sizeKb: +(fs.statSync(path.join(themeDir, f)).size / 1024).toFixed(1),
      }))
    : [];

  return {
    game,
    buckets,
    cardsData,
    charactersData,
    rolesData,
    shopCatalog,
    themeFiles,
  };
}

function runAuditScript() {
  const script = path.join(ROOT_DIR, 'scripts', 'audit-assets.js');
  if (!fs.existsSync(script)) return { ok: false, output: 'Không tìm thấy scripts/audit-assets.js' };
  try {
    const stdout = execFileSync(process.execPath, [script], { cwd: ROOT_DIR, encoding: 'utf8', timeout: 15000 });
    return { ok: true, output: stdout.trim() };
  } catch (err) {
    return { ok: false, output: `${err.stdout || ''}\n${err.stderr || err.message}`.trim() };
  }
}

function serveStaticFile(res, baseDir, relPath) {
  const safeRel = path.normalize(decodeURIComponent(relPath)).replace(/^(\.\.(\/|\\|$))+/, '');
  let fullPath = path.join(baseDir, safeRel);
  if (!fullPath.startsWith(baseDir)) return false;
  if (fs.existsSync(fullPath) && fs.statSync(fullPath).isDirectory()) {
    fullPath = path.join(fullPath, 'index.html');
  }
  if (!fs.existsSync(fullPath) || !fs.statSync(fullPath).isFile()) return false;
  const ext = path.extname(fullPath).toLowerCase();
  res.setHeader('Content-Type', MIME[ext] || 'application/octet-stream');
  // Script của game gắn ?v=... cho người chơi; trong Studio bỏ đi để mỗi module chỉ có một bản
  if (ext === '.js') res.end(fs.readFileSync(fullPath, 'utf8').replace(/(\.js)\?v=[0-9a-z]+(?=['"`])/g, '$1'));
  else fs.createReadStream(fullPath).pipe(res);
  return true;
}

const server = http.createServer(async (req, res) => {
  if (!isLocalRequest(req)) {
    res.statusCode = 403;
    res.end('Tụ Bàn Studio chỉ chạy cục bộ trên máy này (localhost:8081).');
    return;
  }
  res.setHeader('Cache-Control', 'no-store');

  const url = new URL(req.url || '/', `http://localhost:${PORT}`);
  const pathname = url.pathname;

  if (await handleDesign(req, res, url, { readBodyJson, serveStaticFile, webDir: WEB_DIR })) return;
  if (await handleAdmin(req, res, url, { readBodyJson })) return;
  if (await handleSprites(req, res, url, { readBodyJson, rootDir: ROOT_DIR, assetsDir: WEB_ASSETS_DIR })) return;

  if (pathname.startsWith('/api/') || pathname === '/health') {
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    try {
      if (pathname === '/health') {
        res.end(JSON.stringify({ ok: true, service: 'tu-ban-design-studio', port: PORT }));
        return;
      }

      if (pathname === '/api/studio/games' && req.method === 'GET') {
        const games = scanAllGames();
        const manifest = readJsonSafe(path.join(WEB_ASSETS_DIR, 'manifest.json'), null);
        res.end(JSON.stringify({
          ok: true,
          games,
          manifestSummary: manifest ? {
            totalFiles: manifest.totalFiles || (manifest.files ? Object.keys(manifest.files).length : 0),
            generatedAt: manifest.generatedAt || null,
          } : null,
        }));
        return;
      }

      const gameMatch = pathname.match(/^\/api\/studio\/game\/([a-z0-9-]+)$/);
      if (gameMatch && req.method === 'GET') {
        const ws = buildGameWorkspace(safeSlug(gameMatch[1]));
        if (!ws) {
          res.statusCode = 404;
          res.end(JSON.stringify({ ok: false, error: 'Không tìm thấy game.' }));
          return;
        }
        res.end(JSON.stringify({ ok: true, ...ws }));
        return;
      }

      const uploadMatch = pathname.match(/^\/api\/studio\/game\/([a-z0-9-]+)\/upload$/);
      if (uploadMatch && req.method === 'POST') {
        const slug = safeSlug(uploadMatch[1]);
        if (REVIEWED_GAMES.has(slug)) throw new Error('Ảnh của game này đi qua bản nháp. Hãy thay trong khu tương ứng rồi bấm Duyệt.');
        const body = await readBodyJson(req);
        const bucketRel = ASSET_BUCKETS[body.bucket];
        if (!bucketRel) {
          res.statusCode = 400;
          res.end(JSON.stringify({ ok: false, error: 'Nhóm asset (bucket) không hợp lệ.' }));
          return;
        }
        const fname = safeSnakeFilename(body.filename || 'asset.webp');
        const b64 = String(body.dataUrl || '').replace(/^data:[^;]+;base64,/, '');
        if (!b64) {
          res.statusCode = 400;
          res.end(JSON.stringify({ ok: false, error: 'Thiếu dữ liệu ảnh.' }));
          return;
        }
        const buf = Buffer.from(b64, 'base64');
        const targetDir = path.join(WEB_ASSETS_DIR, 'games', slug, bucketRel);
        fs.mkdirSync(targetDir, { recursive: true });
        const dest = path.join(targetDir, fname);
        fs.writeFileSync(`${dest}.tmp`, buf);
        fs.renameSync(`${dest}.tmp`, dest);
        const audit = runAuditScript();
        res.end(JSON.stringify({
          ok: true,
          filename: fname,
          sizeKb: +(buf.length / 1024).toFixed(1),
          url: `/assets/games/${slug}/${bucketRel}/${encodeURIComponent(fname)}?t=${Date.now()}`,
          audit,
        }));
        return;
      }

      const scaffoldMatch = pathname.match(/^\/api\/studio\/game\/([a-z0-9-]+)\/scaffold$/);
      if (scaffoldMatch && req.method === 'POST') {
        const slug = safeSlug(scaffoldMatch[1]);
        const created = [];
        for (const rel of Object.values(ASSET_BUCKETS)) {
          const dir = path.join(WEB_ASSETS_DIR, 'games', slug, rel);
          if (!fs.existsSync(dir)) {
            fs.mkdirSync(dir, { recursive: true });
            created.push(`web-preview/assets/games/${slug}/${rel}`);
          }
        }
        const themeDir = path.join(THEMES_GAMES_DIR, slug);
        const tplPath = path.join(THEMES_GAMES_DIR, '_template', 'theme.css');
        if (!fs.existsSync(path.join(themeDir, 'theme.css')) && fs.existsSync(tplPath)) {
          fs.mkdirSync(themeDir, { recursive: true });
          const tpl = fs.readFileSync(tplPath, 'utf8').replace(/<game-slug>/g, slug);
          fs.writeFileSync(path.join(themeDir, 'theme.css'), tpl, 'utf8');
          created.push(`web-preview/themes/games/${slug}/theme.css`);
        }
        res.end(JSON.stringify({ ok: true, created }));
        return;
      }

      if (pathname === '/api/studio/audit' && req.method === 'POST') {
        // Tìm thấy lỗi vẫn là một lần kiểm tra thành công: giao diện cần nội dung báo cáo
        res.end(JSON.stringify({ ok: true, output: runAuditScript().output }));
        return;
      }

      // Legacy compatibility routes
      if (pathname === '/api/cards') {
        const ws = buildGameWorkspace('loan-bien');
        res.end(JSON.stringify({ ok: true, cards: ws?.cardsData || [] }));
        return;
      }
      if (pathname === '/api/characters') {
        const ws = buildGameWorkspace('loan-bien');
        res.end(JSON.stringify({ ok: true, roles: ws?.rolesData || [], characters: ws?.charactersData || [] }));
        return;
      }
      if (pathname === '/api/expansions') {
        const raw = readJsonSafe(path.join(SHARED_DATA_DIR, 'expansions.json'), []);
        res.end(JSON.stringify({ ok: true, expansions: Array.isArray(raw) ? raw : (raw.expansions || []) }));
        return;
      }

      res.statusCode = 404;
      res.end(JSON.stringify({ ok: false, error: 'API không tồn tại.' }));
      return;
    } catch (err) {
      res.statusCode = 400;
      res.end(JSON.stringify({ ok: false, error: err.message || 'Lỗi máy chủ Studio.' }));
      return;
    }
  }

  // Static serving: /assets/* -> web-preview/assets/ (Single Source of Truth!)
  if (pathname.startsWith('/assets/')) {
    if (serveStaticFile(res, WEB_ASSETS_DIR, pathname.slice('/assets/'.length))) return;
  }

  // Static serving: studio/public/* (including /card-studio/ once merged!)
  const relPub = pathname === '/' ? 'index.html' : pathname.slice(1);
  if (serveStaticFile(res, PUBLIC_DIR, relPub)) return;

  res.statusCode = 404;
  res.end('Not found');
});

// Studio ghi thẳng vào game nên chỉ mở cho chính máy này, không mở ra mạng LAN
server.listen(PORT, '127.0.0.1', () => {
  console.log(`Tụ Bàn Design Studio running at http://localhost:${PORT}`);
  console.log(`  - Studio Hub UI:  http://localhost:${PORT}/`);
  console.log(`  - Assets Source:  ${WEB_ASSETS_DIR}`);
});
