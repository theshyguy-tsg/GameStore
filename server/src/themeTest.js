/** Mỗi theme của sảnh phải đủ file nó khai: logo, ảnh nhỏ, màn mở đầu. node server/src/themeTest.js */
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
const WEB = new URL('../../web-preview/', import.meta.url);
const file = (p) => new URL(p.replace(/^\//, '').split('?')[0], WEB);
const { DEFAULT, LOOKS } = await import(new URL('themes/hub/index.js', WEB));
assert.ok(LOOKS.some((l) => l.id === DEFAULT));
const page = fs.readFileSync(new URL('index.html', WEB), 'utf8');
for (const l of LOOKS) {
  for (const p of [l.preview, l.brand.logo, l.brand.small]) assert.ok(fs.existsSync(file(p)), `${l.id}: thiếu ${p}`);
  const css = fs.readFileSync(file(`themes/hub/${l.id}/intro.css`), 'utf8');
  for (const [, p] of css.matchAll(/url\('([^']+)'\)/g)) assert.ok(fs.existsSync(file(p)), `${l.id}: intro.css trỏ tới ${p} không có`);
  assert.ok(css.includes('--parts:') && css.includes('--side-img:') && css.includes('--word:'), `${l.id}: intro.css chưa đặt --parts, --side-img và --word`);
  for (const n of ['parts', 'edge']) assert.ok(fs.existsSync(file(`assets/platform/themes/${l.id}/brand/${n}.webp`)), `${l.id}: thiếu ${n}.webp, chạy python tools/themes/brand_parts.py`);
  // Màn mở đầu chạy lúc máy bận nhất: chỉ được đổi transform và opacity
  for (const [, body] of css.matchAll(/@keyframes [\w-]+ \{((?:[^{}]*\{[^{}]*\})*)[^{}]*\}/g)) for (const [, prop] of body.matchAll(/[{;]\s*([a-z-]+)\s*:/g)) assert.ok(['transform', 'opacity', 'animation-timing-function'].includes(prop), `${l.id}: intro.css đổi ${prop} trong @keyframes, sẽ khựng trên điện thoại`);
  const heavy = [`/assets/platform/themes/${l.id}/brand/parts.webp`, `/assets/platform/themes/${l.id}/brand/edge.webp`, `/themes/hub/${l.id}/intro.css`].reduce((n, p) => n + fs.statSync(file(p)).size, 0);
  assert.ok(heavy < 120_000, `${l.id}: màn mở đầu nặng ${heavy} byte`);
  assert.ok(!page.includes(`data-hub='${l.id}'] #boot`), `${l.id}: kiểu màn mở đầu phải nằm ở intro.css, không ở index.html`);
}
// Người đã cài: Chrome coi biểu tượng là mới khi địa chỉ đổi. Đổi theo nội dung hình, không theo số phiên bản, kẻo lần đưa lên nào máy họ cũng tải lại và bị hỏi
const app = JSON.parse(fs.readFileSync(new URL('app.webmanifest', WEB), 'utf8'));
for (const { src } of app.icons) assert.equal(src.split('?h=')[1], createHash('md5').update(fs.readFileSync(file(src))).digest('hex').slice(0, 8), `app.webmanifest: mã của ${src} không khớp hình, chạy lại python tools/themes/brand.py`);
console.log(`✓ ${LOOKS.length} theme sảnh đủ logo và màn mở đầu`);
