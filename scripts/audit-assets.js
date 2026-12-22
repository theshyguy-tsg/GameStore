/**
 * Tụ Bàn — Asset Auditor & Manifest Generator
 * Usage: node scripts/audit-assets.js
 *
 * 1. Scans web-preview/assets/ (excluding uploads/) and generates web-preview/assets/manifest.json
 * 2. Checks naming rules (snake_case, no spaces/accents) & size budget (> 250 KB warning)
 * 3. Scans web-preview/{index.html,styles.css,app.js,assets-registry.js} & studio/public/app.js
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

const IMAGE_EXTS = new Set(['.png', '.webp', '.gif', '.svg', '.jpg', '.jpeg']);

function walk(dir, relBase = '') {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'uploads' && relBase === '') continue;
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

function collectCss(dir) {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith('_')) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...collectCss(full));
    else if (entry.name.endsWith('.css')) out.push(full);
  }
  return out;
}

// Audit code references
const codeFiles = [
  path.join(ROOT, 'web-preview', 'index.html'),
  path.join(ROOT, 'web-preview', 'styles.css'),
  ...collectCss(path.join(ROOT, 'web-preview', 'themes')),
  path.join(ROOT, 'web-preview', 'app.js'),
  path.join(ROOT, 'studio', 'public', 'app.js'),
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

console.log(`=== Tụ Bàn Asset Audit ===`);
console.log(`Manifest updated: web-preview/assets/manifest.json (${files.length} files, ${manifest.totalKB} KB)`);
console.log(`Oversized (> ${MAX_RECOMMENDED_KB} KB non-GIF): ${oversized.length}`);
for (const o of oversized) console.log(`  [WARN] ${o.path} (${o.sizeKB} KB)`);
console.log(`Invalid filenames: ${badNames.length}`);
for (const b of badNames) console.log(`  [WARN] ${b}`);
console.log(`Legacy path refs: ${legacyRefs.length}`);
for (const l of legacyRefs) console.log(`  [ERR] ${l}`);
console.log(`Broken static refs (404): ${brokenRefs.length}`);
for (const b of brokenRefs) console.log(`  [ERR] ${b}`);

if (legacyRefs.length > 0 || brokenRefs.length > 0) {
  process.exit(1);
}
