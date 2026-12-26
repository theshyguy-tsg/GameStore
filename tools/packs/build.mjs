/**
 * Dựng cả bộ hình của mười gói họa tiết đời hai (vẽ véc tơ viết tay, không dùng AI tạo ảnh).
 *   node tools/packs/build.mjs <thư mục tạm> [mã gói…]  &&  python tools/packs/pack.py <thư mục tạm> [mã gói…]
 * Nhân vật: cast.mjs · cảnh: scenes.mjs · khung: rings.mjs. Thêm gói: thêm một mục vào CAST, SCENE, BITS, RING, FRAME rồi khai báo ở catalog.tu-ban.json và pack-scenes.js.
 */
import fs from 'node:fs'; import path from 'node:path'; import { CAST } from './cast.mjs'; import { BITS, SCENE } from './scenes.mjs'; import { FRAME, RING } from './rings.mjs'; import { shot } from './shot.mjs'; import { g, glow, spark } from './brush.mjs';
const T = path.resolve(process.argv[2]); fs.mkdirSync(T, { recursive: true }); const want = process.argv.slice(3); const ids = Object.keys(CAST).filter((k) => !want.length || want.includes(k));
const actor = (c, x, y, h) => { const [vx, vy, vw, vh] = c.vb.split(' ').map(Number); const s = h / vh; return `<g transform="translate(${x - (vw * s) / 2} ${y - h}) scale(${s}) translate(${-vx} ${-vy})">${c.full()}</g>`; };
const at = (x, y, w, h, vb, inner) => `<svg class="at" style="left:${x}px;top:${y}px" width="${w}" height="${h}" viewBox="${vb}">${inner}</svg>`;
const wide = (c) => Math.min(430, (560 / Number(c.vb.split(' ')[2])) * Number(c.vb.split(' ')[3])); // nhân vật bè ngang thì thấp lại cho vừa khung
for (const k of ids) {
  const c = CAST[k]; const [a, b] = BITS[k];
  const pop = glow(300, 320, 300, c.pal[1], 0.55) + [[70, 150, 0.5, -16, a], [530, 130, 0.56, 14, b], [40, 380, 0.4, 10, b], [556, 380, 0.44, -14, a]].map(([x, y, s, r, m]) => g(x, y, s, r, m())).join('') + actor(c, 300, 590, Math.min(560, (590 / Number(c.vb.split(' ')[2])) * Number(c.vb.split(' ')[3]))) + spark(150, 60, 24) + spark(480, 250, 18);
  shot(T, `goi_${k}`, 1640, 1640, at(0, 0, 1600, 500, '0 0 1600 500', SCENE[k](1600) + actor(c, 1290, 497, wide(c)))
    + at(0, 510, 1120, 192, '0 170 1600 274.300', SCENE[k](1600) + actor(c, 1330, 548, wide(c))).replace('274.300', '274.3')
    + at(0, 712, 720, 456, '0 0 789.500 500', SCENE[k](789.5) + actor(c, 560, 497, wide(c) * 0.94)).replace('789.500', '789.5')
    + at(730, 712, 384, 384, '0 0 384 384', RING[k]()) + at(1124, 712, 512, 512, '0 0 512 512', FRAME[k]())
    + at(0, 1178, 440, 440, '0 0 600 600', pop) + at(450, 1178, 160, 160, '-6 -6 212 212', a()) + at(620, 1178, 160, 160, '-6 -6 212 212', b()) + at(790, 1178, 240, 240, c.vb.split(' ').map((v, i) => { const [x, y, w, h] = c.vb.split(' ').map(Number); const s = Math.max(w, h) + 12; return [x - (s - w) / 2, y - (s - h) + 6, s, s][i]; }).join(' '), c.full()), 1.5);
}
console.log('đã chụp', ids.join(', '));
