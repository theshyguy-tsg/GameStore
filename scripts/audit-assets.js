/**
 * Tụ Bàn — Asset Auditor & Manifest Generator
 * Usage: node scripts/audit-assets.js
 *
 * 1. Scans web-preview/assets/ (excluding uploads/) and generates web-preview/assets/manifest.json
 * 2. Checks naming rules (snake_case, no spaces/accents) & size budget (> 250 KB warning)
 * 3. Scans web-preview/{index.html,styles.css,app.js,themes/} & studio/public/
 *    for broken /assets/... paths (404 check) and legacy paths (/assets/{ui,brand,icons,characters,cards,effects}/).
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const ASSETS_ROOT = path.join(ROOT, 'web-preview', 'assets');
const MANIFEST_PATH = path.join(ASSETS_ROOT, 'manifest.json');
const MAX_RECOMMENDED_KB = 250;
const MAX_PNG_KB = 30;
const MAX_GIF_KB = 200;

const IMAGE_EXTS = new Set(['.png', '.webp', '.gif', '.svg', '.jpg', '.jpeg']);

function walk(dir, relBase = '') {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if ((entry.name === 'uploads' || entry.name === 'eco') && relBase === '') continue;
    const full = path.join(dir, entry.name);
    const rel = relBase ? `${relBase}/${entry.name}` : entry.name;
    if (entry.isDirectory()) {
      out.push(...walk(full, rel));
    } else if (IMAGE_EXTS.has(path.extname(entry.name).toLowerCase())) {
      const st = fs.statSync(full);
      out.push({
        path: rel,
        url: `/assets/${rel}`,
        ext: path.extname(entry.name).toLowerCase(),
        sizeBytes: st.size,
        sizeKB: Number((st.size / 1024).toFixed(1)),
      });
    }
  }
  return out;
}

const files = walk(ASSETS_ROOT).sort((a, b) => a.path.localeCompare(b.path));
const fileSet = new Set(files.map((f) => f.url));

// Build grouped manifest
const groups = {};
let totalBytes = 0;
const oversized = [];
const largePng = [];
const largeGif = [];
const badNames = [];

for (const f of files) {
  totalBytes += f.sizeBytes;
  const parts = f.path.split('/');
  const groupKey = parts.slice(0, -1).join('/') || 'root';
  if (!groups[groupKey]) groups[groupKey] = [];
  groups[groupKey].push({ file: parts[parts.length - 1], url: f.url, sizeKB: f.sizeKB });

  if (f.sizeKB > MAX_RECOMMENDED_KB && f.ext !== '.gif') {
    oversized.push(f);
  }
  if (f.ext === '.png' && f.sizeKB > MAX_PNG_KB) {
    largePng.push(f);
  }
  if (f.ext === '.gif' && f.sizeKB > MAX_GIF_KB) {
    largeGif.push(f);
  }
  const base = parts[parts.length - 1];
  if (!/^[a-z0-9_.-]+$/.test(base)) {
    badNames.push(f.path);
  }
}

const manifest = {
  brand: 'Tụ Bàn',
  generatedAt: new Date().toISOString(),
  totalFiles: files.length,
  totalKB: Number((totalBytes / 1024).toFixed(1)),
  groups,
};

fs.writeFileSync(MANIFEST_PATH, JSON.stringify(manifest, null, 2) + '\n', 'utf8');

function collectFiles(dir, pattern) {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith('_')) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...collectFiles(full, pattern));
    else if (pattern.test(entry.name)) out.push(full);
  }
  return out;
}

// Audit code references
const codeFiles = [
  path.join(ROOT, 'web-preview', 'index.html'),
  path.join(ROOT, 'web-preview', 'styles.css'),
  ...collectFiles(path.join(ROOT, 'web-preview', 'themes'), /\.css$/),
  path.join(ROOT, 'web-preview', 'app.js'),
  ...collectFiles(path.join(ROOT, 'studio', 'public'), /\.(?:css|js|html)$/),
];

const brokenRefs = [];
const legacyRefs = [];
const LEGACY_RE = /\/assets\/(?:ui|brand|icons|characters|cards|effects)\/[^\s'"`)]+/g;
const STATIC_ASSET_RE = /\/assets\/[a-z0-9/_.-]+\.(?:png|webp|gif|svg|jpg|jpeg)/gi;

for (const cf of codeFiles) {
  if (!fs.existsSync(cf)) continue;
  const content = fs.readFileSync(cf, 'utf8');
  const shortName = path.relative(ROOT, cf).replace(/\\/g, '/');

  const leg = content.match(LEGACY_RE) || [];
  for (const m of leg) legacyRefs.push(`${shortName}: ${m}`);

  const statics = content.match(STATIC_ASSET_RE) || [];
  for (const m of statics) {
    if (m.startsWith('/assets/uploads/')) continue;
    if (!fileSet.has(m)) {
      brokenRefs.push(`${shortName}: ${m}`);
    }
  }
}

// Âm thanh: file được dùng trong sounds.json phải có thật, đúng tên và đủ nhẹ
const MAX_SOUND_KB = 600;
const badSounds = [];
const musicDir = path.join(ASSETS_ROOT, 'platform', 'audio'); // nhạc nền dài nên được nặng hơn tiếng trong trận
const MAX_MUSIC_KB = 700;
for (const f of fs.existsSync(musicDir) ? fs.readdirSync(musicDir) : []) {
  if (!/^[a-z0-9_]+\.(?:mp3|m4a)$/.test(f)) badSounds.push(`platform/${f}: tên hoặc định dạng không hợp lệ`);
  if (fs.statSync(path.join(musicDir, f)).size > MAX_MUSIC_KB * 1024) badSounds.push(`platform/${f}: nặng hơn ${MAX_MUSIC_KB} KB`);
}
for (const game of fs.readdirSync(path.join(ROOT, 'web-preview', 'games'))) {
  const audioDir = path.join(ASSETS_ROOT, 'games', game, 'audio');
  const onDisk = fs.existsSync(audioDir) ? fs.readdirSync(audioDir).filter((f) => !f.startsWith('.')) : [];
  for (const f of onDisk) {
    if (!/^[a-z0-9_]+\.(?:mp3|m4a|wav)$/.test(f)) badSounds.push(`${game}/${f}: tên hoặc định dạng không hợp lệ`);
    if (fs.statSync(path.join(audioDir, f)).size > MAX_SOUND_KB * 1024) badSounds.push(`${game}/${f}: nặng hơn ${MAX_SOUND_KB} KB`);
  }
  const list = path.join(ROOT, 'web-preview', 'games', game, 'design', 'sounds.json');
  if (!fs.existsSync(list)) continue;
  for (const [key, entry] of Object.entries(JSON.parse(fs.readFileSync(list, 'utf8')).sounds)) {
    if (entry.source === 'file' && !onDisk.includes(entry.file)) badSounds.push(`${game}: tiếng "${key}" trỏ tới file không có: ${entry.file}`);
  }
}

// Kiểm tra eco-manifest.json (mọi đường dẫn phải tồn tại dưới assets/eco/)
const ecoManifestPath = path.join(ASSETS_ROOT, 'eco-manifest.json');
let ecoInfo = null;
const brokenEco = [];
if (fs.existsSync(ecoManifestPath)) {
  ecoInfo = JSON.parse(fs.readFileSync(ecoManifestPath, 'utf8'));
  for (const p of ecoInfo.paths || []) {
    const ecoFile = path.join(ASSETS_ROOT, 'eco', p.replace(/^\/assets\//, ''));
    if (!fs.existsSync(ecoFile)) brokenEco.push(p);
  }
}

console.log(`=== Tụ Bàn Asset Audit ===`);
console.log(`Manifest updated: web-preview/assets/manifest.json (${files.length} files, ${manifest.totalKB} KB)`);
if (ecoInfo) {
  console.log(`Eco variants: ${ecoInfo.count} files, ${ecoInfo.origKB} KB -> ${ecoInfo.ecoKB} KB (saved ${ecoInfo.savedKB} KB, VRAM ${ecoInfo.vramOrigMB} MB -> ${ecoInfo.vramEcoMB} MB)`);
}
console.log(`Oversized (> ${MAX_RECOMMENDED_KB} KB non-GIF): ${oversized.length}`);
for (const o of oversized) console.log(`  [WARN] ${o.path} (${o.sizeKB} KB)`);
console.log(`Large PNG (> ${MAX_PNG_KB} KB): ${largePng.length}`);
for (const p of largePng) console.log(`  [WARN] ${p.path} (${p.sizeKB} KB)`);
console.log(`Large GIF (> ${MAX_GIF_KB} KB): ${largeGif.length}`);
for (const g of largeGif) console.log(`  [WARN] ${g.path} (${g.sizeKB} KB)`);
console.log(`Broken eco variants: ${brokenEco.length}`);
for (const b of brokenEco) console.log(`  [ERR] ${b}`);
console.log(`Invalid filenames: ${badNames.length}`);
for (const b of badNames) console.log(`  [WARN] ${b}`);
console.log(`Legacy path refs: ${legacyRefs.length}`);
for (const l of legacyRefs) console.log(`  [ERR] ${l}`);
console.log(`Broken static refs (404): ${brokenRefs.length}`);
for (const b of brokenRefs) console.log(`  [ERR] ${b}`);
console.log(`Sound problems: ${badSounds.length}`);
for (const b of badSounds) console.log(`  [ERR] ${b}`);

if (legacyRefs.length > 0 || brokenRefs.length > 0 || brokenEco.length > 0 || badSounds.length > 0) {
  process.exit(1);
}
