/**
 * Mặt dây chuyền giữ vai của Loạn Biển: thân, nắp ngoài khắc mỏ neo, mặt trong của nắp. Nắp bật bằng CSS (deck.css, lớp .lk).
 * node tools/packs/locket.mjs <thư mục tạm>, rồi thu về 200px webp vào assets/games/loan-bien/hud/locket_{case,lid,back}.webp
 */
import path from 'node:path'; import { shot } from './shot.mjs';
const INK = '#1c0f06';
const defs = `<defs>
  <linearGradient id="rim" x1="0" y1="0" x2=".7" y2="1"><stop offset="0" stop-color="#fff0c2"/><stop offset=".3" stop-color="#e2ad54"/><stop offset=".62" stop-color="#9a6224"/><stop offset="1" stop-color="#d79a45"/></linearGradient>
  <radialGradient id="dome" cx=".36" cy=".28" r=".85"><stop offset="0" stop-color="#ffeab0"/><stop offset=".34" stop-color="#dda650"/><stop offset=".74" stop-color="#a06827"/><stop offset="1" stop-color="#6e4216"/></radialGradient>
  <radialGradient id="well" cx=".5" cy=".4" r=".62"><stop offset="0" stop-color="#4a1f1c"/><stop offset=".7" stop-color="#2a100f"/><stop offset="1" stop-color="#140706"/></radialGradient>
  <radialGradient id="inner" cx=".6" cy=".7" r=".8"><stop offset="0" stop-color="#e9bf72"/><stop offset=".55" stop-color="#a87130"/><stop offset="1" stop-color="#5d3813"/></radialGradient></defs>`;
const ring = (r, w, c, o = 1) => `<circle cx="100" cy="100" r="${r}" fill="none" stroke="${c}" stroke-width="${w}" opacity="${o}"/>`;
const beads = (r, n, s) => Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2; const x = 100 + r * Math.cos(a); const y = 100 + r * Math.sin(a); return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${s}" fill="#ffe3a0" stroke="#5a3410" stroke-width="1.4"/>`; }).join('');
const hinge = `<rect x="78" y="6" width="44" height="13" rx="5" fill="url(#rim)" stroke="${INK}" stroke-width="4"/><path d="M92 8v9M108 8v9" stroke="#6b421a" stroke-width="2.5"/>`;
const engrave = (d, w) => `<path d="${d}" fill="none" stroke="#fff0c0" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" opacity=".55" transform="translate(1.6 2)"/><path d="${d}" fill="none" stroke="#4d2b0b" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const anchor = 'M100 66a9 9 0 1 0 0-18a9 9 0 0 0 0 18zM100 66v78M80 82h40M62 112c2 22 18 34 38 34s36-12 38-34M62 112l-7 11M62 112l12 7M138 112l7 11M138 112l-12 7';
const star = Array.from({ length: 16 }, (_, i) => { const a = (i / 16) * Math.PI * 2; const r1 = 63; const r2 = i % 4 === 0 ? 74 : 69; return `M${(100 + r1 * Math.cos(a)).toFixed(1)} ${(100 + r1 * Math.sin(a)).toFixed(1)}L${(100 + r2 * Math.cos(a)).toFixed(1)} ${(100 + r2 * Math.sin(a)).toFixed(1)}`; }).join('');
const parts = [
  `${hinge}<circle cx="100" cy="104" r="86" fill="url(#rim)" stroke="${INK}" stroke-width="6"/><g transform="translate(0 4)">${ring(78, 2.5, '#5a3410', 0.8)}${beads(76, 28, 3.1)}<circle cx="100" cy="100" r="68" fill="url(#well)" stroke="#3a1c08" stroke-width="5"/>${ring(64, 2, '#c98a3a', 0.55)}</g>`,
  `<circle cx="100" cy="104" r="86" fill="url(#dome)" stroke="${INK}" stroke-width="6"/><g transform="translate(0 4)">${ring(79, 5, '#7d4c18', 0.55)}${ring(76, 1.8, '#ffe9b0', 0.7)}${engrave(star, 3)}${ring(58, 2.4, '#5a3410', 0.75)}${engrave(anchor, 7.5)}</g><path d="M42 66a72 72 0 0 1 58 -36" stroke="#fffbe6" stroke-width="6" stroke-linecap="round" fill="none" opacity=".75"/><path d="M90 188q10 6 20 0l-3 8h-14z" fill="url(#rim)" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>`,
  `<circle cx="100" cy="104" r="86" fill="url(#inner)" stroke="${INK}" stroke-width="6"/><g transform="translate(0 4)">${ring(78, 3, '#5a3410', 0.7)}${ring(66, 1.6, '#ffe6ae', 0.45)}${ring(50, 1.6, '#5a3410', 0.35)}${ring(34, 1.6, '#ffe6ae', 0.3)}</g>`,
];
shot(path.resolve(process.argv[2]), 'locket', 600, 200, `<svg width="600" height="200" viewBox="0 0 600 200">${defs}${parts.map((p, i) => `<g transform="translate(${i * 200} 0)">${p}</g>`).join('')}</svg>`, 2);
