/**
 * Tụ Bàn Studio — Character Sprite Sheet & Frame Animation API (/api/sprites/*)
 * Lưu chuẩn game asset theo từng nhân vật tại:
 *   web-preview/assets/games/<slug>/characters/sprites/<character_id>/
 *     - animation.json  (metadata: clips, frameW, frameH, fps, durationsMs, anchor, palette)
 *     - sheet_<action>.webp  (strip/grid sprite sheet nền trong suốt, <= 250 KB)
 */

import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const VALID_ACTIONS = new Set(['idle', 'skill', 'hit', 'victory', 'intro', 'extra']);

function safeSlug(v) {
  const s = String(v || 'loan-bien').toLowerCase().replace(/[^a-z0-9-]/g, '');
  if (!s || s.includes('..')) throw new Error('Mã game không hợp lệ.');
  return s;
}

function safeId(v) {
  const s = String(v || '').toLowerCase().replace(/[^a-z0-9_]/g, '');
  if (!s || s.length > 64) throw new Error('Mã nhân vật không hợp lệ.');
  return s;
}

function safeAction(v) {
  const s = String(v || 'idle').toLowerCase().trim();
  if (!VALID_ACTIONS.has(s)) throw new Error(`Hành động không hợp lệ: ${s}`);
  return s;
}

function readJsonSafe(file, fallback = null) {
  try {
    if (!fs.existsSync(file)) return fallback;
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    return fallback;
  }
}

function writeAtomic(file, content) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const tmp = `${file}.tmp`;
  fs.writeFileSync(tmp, content);
  fs.renameSync(tmp, file);
}

/** Đọc bảng màu gợi ý từ concepts/characters.json (nếu có) để hiển thị thanh Palette kiểu Sprites Inc. */
function loadConceptPalettes(rootDir) {
  const candidates = [
    path.join(rootDir, 'studio', 'public', 'concepts', 'characters.json'),
    path.join(rootDir, '.claude', 'worktrees', 'card-studio', 'studio', 'public', 'concepts', 'characters.json'),
  ];
  for (const file of candidates) {
    const doc = readJsonSafe(file);
    if (Array.isArray(doc?.characters)) {
      const map = {};
      for (const c of doc.characters) {
        if (c?.id && Array.isArray(c.colors)) {
          map[c.id] = {
            colors: c.colors,
            motifVi: c.motifVi || '',
            accessoriesVi: c.accessoriesVi || '',
          };
        }
      }
      return map;
    }
  }
  return {};
}

function readCharacterSprite(assetsDir, slug, charId) {
  const dir = path.join(assetsDir, 'games', slug, 'characters', 'sprites', charId);
  const metaPath = path.join(dir, 'animation.json');
  const meta = readJsonSafe(metaPath, null);
  if (!meta) return null;

  const clips = {};
  for (const [act, clip] of Object.entries(meta.clips || {})) {
    if (!clip?.sheet) continue;
    const sheetFull = path.join(dir, path.basename(clip.sheet));
    if (!fs.existsSync(sheetFull)) continue;
    const st = fs.statSync(sheetFull);
    clips[act] = {
      ...clip,
      sheet: path.basename(clip.sheet),
      url: `/assets/games/${slug}/characters/sprites/${charId}/${encodeURIComponent(path.basename(clip.sheet))}?t=${Math.floor(st.mtimeMs)}`,
      sizeKb: +(st.size / 1024).toFixed(1),
      updatedAt: st.mtime.toISOString(),
    };
  }
  return {
    version: meta.version || 1,
    gameSlug: slug,
    characterId: charId,
    anchor: meta.anchor || { x: 0.5, y: 1.0, scale: 1.0, offsetY: 0 },
    palette: Array.isArray(meta.palette) ? meta.palette : [],
    defaultAction: meta.defaultAction || 'idle',
    updatedAt: meta.updatedAt || null,
    clips,
  };
}

function scanAllSprites(assetsDir, slug) {
  const root = path.join(assetsDir, 'games', slug, 'characters', 'sprites');
  const out = {};
  if (!fs.existsSync(root)) return out;
  for (const ent of fs.readdirSync(root, { withFileTypes: true })) {
    if (!ent.isDirectory()) continue;
    const data = readCharacterSprite(assetsDir, slug, ent.name);
    if (data) out[ent.name] = data;
  }
  return out;
}

function runAuditQuiet(rootDir) {
  const script = path.join(rootDir, 'scripts', 'audit-assets.js');
  if (!fs.existsSync(script)) return { ok: true, output: '' };
  try {
    const output = execFileSync(process.execPath, [script], { cwd: rootDir, encoding: 'utf8', timeout: 15000 }).trim();
    return { ok: true, output };
  } catch (err) {
    return { ok: false, output: `${err.stdout || ''}\n${err.stderr || err.message}`.trim() };
  }
}

export async function handleSprites(req, res, url, { readBodyJson, rootDir, assetsDir }) {
  const { pathname } = url;
  if (!pathname.startsWith('/api/sprites')) return false;

  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  try {
    if (pathname === '/api/sprites' && req.method === 'GET') {
      const slug = safeSlug(url.searchParams.get('game') || 'loan-bien');
      const sprites = scanAllSprites(assetsDir, slug);
      const concepts = loadConceptPalettes(rootDir);
      res.end(JSON.stringify({ ok: true, gameSlug: slug, sprites, concepts }));
      return true;
    }

    if (pathname === '/api/sprites/save-clip' && req.method === 'POST') {
      const body = await readBodyJson(req);
      const slug = safeSlug(body.gameSlug || 'loan-bien');
      const charId = safeId(body.characterId);
      const action = safeAction(body.action);
      const dir = path.join(assetsDir, 'games', slug, 'characters', 'sprites', charId);
      fs.mkdirSync(dir, { recursive: true });

      const sheetName = `sheet_${action}.webp`;
      const sheetFull = path.join(dir, sheetName);

      if (body.dataUrl) {
        const b64 = String(body.dataUrl).replace(/^data:[^;]+;base64,/, '');
        if (!b64) throw new Error('Thiếu dữ liệu ảnh sprite sheet.');
        const buf = Buffer.from(b64, 'base64');
        if (buf.length > 6 * 1024 * 1024) throw new Error('Sprite sheet vượt quá 6 MB.');
        writeAtomic(sheetFull, buf);
      } else if (!fs.existsSync(sheetFull)) {
        throw new Error('Chưa có ảnh sprite sheet để lưu.');
      }

      const metaPath = path.join(dir, 'animation.json');
      const existing = readJsonSafe(metaPath, {
        version: 1,
        gameSlug: slug,
        characterId: charId,
        defaultAction: 'idle',
        anchor: { x: 0.5, y: 1.0, scale: 1.0, offsetY: 0 },
        palette: [],
        clips: {},
      });

      const cols = Math.max(1, Math.min(32, Number(body.cols || 4)));
      const rows = Math.max(1, Math.min(16, Number(body.rows || 1)));
      const frames = Math.max(1, Math.min(cols * rows, Number(body.frames || cols * rows)));
      const fps = Math.max(1, Math.min(30, Number(body.fps || 8)));
      const frameW = Math.max(16, Math.min(1024, Number(body.frameW || 256)));
      const frameH = Math.max(16, Math.min(1024, Number(body.frameH || 256)));
      const loop = ['loop', 'pingpong', 'once'].includes(body.loop) ? body.loop : (action === 'idle' ? 'loop' : 'once');
      const durationsMs = Array.isArray(body.durationsMs) && body.durationsMs.length === frames
        ? body.durationsMs.map((n) => Math.max(30, Math.min(2000, Math.round(Number(n) || Math.round(1000 / fps)))))
        : Array.from({ length: frames }, () => Math.round(1000 / fps));

      if (body.anchor && typeof body.anchor === 'object') {
        existing.anchor = {
          x: Number(body.anchor.x ?? 0.5),
          y: Number(body.anchor.y ?? 1.0),
          scale: Math.max(0.5, Math.min(2.0, Number(body.anchor.scale ?? 1.0))),
          offsetY: Math.max(-80, Math.min(80, Number(body.anchor.offsetY ?? 0))),
        };
      }
      if (Array.isArray(body.palette) && body.palette.length) {
        existing.palette = body.palette.filter((c) => /^#[0-9a-f]{3,8}$/i.test(String(c))).slice(0, 12);
      }

      existing.clips = existing.clips || {};
      existing.clips[action] = {
        sheet: sheetName,
        cols,
        rows,
        frames,
        frameW,
        frameH,
        fps,
        loop,
        durationsMs,
      };
      existing.updatedAt = new Date().toISOString();

      writeAtomic(metaPath, JSON.stringify(existing, null, 2) + '\n');
      const audit = runAuditQuiet(rootDir);
      const saved = readCharacterSprite(assetsDir, slug, charId);
      res.end(JSON.stringify({ ok: true, sprite: saved, audit }));
      return true;
    }

    if (pathname === '/api/sprites/save-meta' && req.method === 'POST') {
      const body = await readBodyJson(req);
      const slug = safeSlug(body.gameSlug || 'loan-bien');
      const charId = safeId(body.characterId);
      const dir = path.join(assetsDir, 'games', slug, 'characters', 'sprites', charId);
      const metaPath = path.join(dir, 'animation.json');
      const existing = readJsonSafe(metaPath, {
        version: 1,
        gameSlug: slug,
        characterId: charId,
        defaultAction: 'idle',
        anchor: { x: 0.5, y: 1.0, scale: 1.0, offsetY: 0 },
        palette: [],
        clips: {},
      });
      if (body.anchor && typeof body.anchor === 'object') {
        existing.anchor = {
          x: Number(body.anchor.x ?? 0.5),
          y: Number(body.anchor.y ?? 1.0),
          scale: Math.max(0.5, Math.min(2.0, Number(body.anchor.scale ?? 1.0))),
          offsetY: Math.max(-80, Math.min(80, Number(body.anchor.offsetY ?? 0))),
        };
      }
      if (Array.isArray(body.palette)) {
        existing.palette = body.palette.filter((c) => /^#[0-9a-f]{3,8}$/i.test(String(c))).slice(0, 12);
      }
      if (body.defaultAction && VALID_ACTIONS.has(body.defaultAction)) {
        existing.defaultAction = body.defaultAction;
      }
      existing.updatedAt = new Date().toISOString();
      writeAtomic(metaPath, JSON.stringify(existing, null, 2) + '\n');
      res.end(JSON.stringify({ ok: true, sprite: readCharacterSprite(assetsDir, slug, charId) }));
      return true;
    }

    if (pathname === '/api/sprites/delete-clip' && req.method === 'POST') {
      const body = await readBodyJson(req);
      const slug = safeSlug(body.gameSlug || 'loan-bien');
      const charId = safeId(body.characterId);
      const action = safeAction(body.action);
      const dir = path.join(assetsDir, 'games', slug, 'characters', 'sprites', charId);
      const metaPath = path.join(dir, 'animation.json');
      const existing = readJsonSafe(metaPath, null);
      if (existing?.clips?.[action]) {
        const sheetFull = path.join(dir, path.basename(existing.clips[action].sheet || `sheet_${action}.webp`));
        if (fs.existsSync(sheetFull)) fs.unlinkSync(sheetFull);
        delete existing.clips[action];
        existing.updatedAt = new Date().toISOString();
        writeAtomic(metaPath, JSON.stringify(existing, null, 2) + '\n');
        runAuditQuiet(rootDir);
      }
      res.end(JSON.stringify({ ok: true, sprite: readCharacterSprite(assetsDir, slug, charId) }));
      return true;
    }

    res.statusCode = 404;
    res.end(JSON.stringify({ ok: false, error: 'Không tìm thấy endpoint sprite.' }));
    return true;
  } catch (err) {
    res.statusCode = 400;
    res.end(JSON.stringify({ ok: false, error: err.message || 'Lỗi xử lý sprite.' }));
    return true;
  }
}
