/**
 * Tai nghe của phần thoại: nút bật tắt nghe (hp_on, hp_off), mỗi theme một chất liệu cho hợp với micro nằm cạnh.
 *   go: đồng và da, đi với gỗ của Loạn Biển · sao: trắng tím và xanh ngọc, đi với Đêm Sao
 * node tools/packs/speaker.mjs <thư mục tạm>, rồi thu về 96px vào assets/platform/icons và assets/platform/themes/sao/icons.
 * Dấu nhỏ cạnh tên và nét mực của Cờ Caro là nét vẽ một màu, nằm ở themes/features.css và games/co-caro/pen.js.
 */
import path from 'node:path'; import { R } from './brush.mjs'; import { shot } from './shot.mjs';
const BAND = 'M37 112V100a63 63 0 0 1 126 0v12';
const line = (d, c, w) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
/** Một bộ: viền, vòng đầu, nắp chụp, đệm tai, ánh sáng. */
const kit = ({ id, ink, band, shine, cap, pad, dot }) => {
  const grad = (n, stops) => `<linearGradient id="${id}${n}" x1="0" y1="0" x2="0" y2="1">${stops.map((c, i) => `<stop offset="${i / (stops.length - 1)}" stop-color="${c}"/>`).join('')}</linearGradient>`;
  const cup = `<path d="${R(20, 104, 33, 66, 15)}" fill="url(#${id}c)" stroke="${ink}" stroke-width="7"/><path d="${R(51, 110, 17, 54, 8)}" fill="${pad}" stroke="${ink}" stroke-width="7"/>${line('M29 118v22', shine, 5)}${dot ? `<circle cx="37" cy="151" r="5" fill="${dot}"/>` : ''}`;
  return `<defs>${grad('b', band)}${grad('c', cap)}</defs>${line(BAND, ink, 28)}<path d="${BAND}" fill="none" stroke="url(#${id}b)" stroke-width="14" stroke-linecap="round"/>${line('M51 78a50 50 0 0 1 30 -25', shine, 5)}${cup}<g transform="matrix(-1 0 0 1 200 0)">${cup}</g>`;
};
const slash = (ink, c, c2) => line('M34 44L166 172', ink, 27) + line('M34 44L166 172', c, 14) + line('M35 41L150 153', c2, 3.5);
const go = { ink: '#1b0f08', band: ['#ffe9b4', '#e0ab52', '#a86f2b'], shine: '#fff6d8', cap: ['#ffdf96', '#cf9540', '#8a5623'], pad: '#6d2f22', dot: '#6b421a' };
const dim = { ink: '#15100d', band: ['#8d857a', '#655d54', '#453f39'], shine: '#a79f94', cap: ['#8d857a', '#5f574f', '#3f3933'], pad: '#332c28', dot: '#2f2a26' };
const sao = { ink: '#1b1e4b', band: ['#ffffff', '#dfe2ff', '#b9bff5'], shine: '#ffffff', cap: ['#8ff3cd', '#5fdcb0', '#38b48d'], pad: '#f0f1ff', dot: '' };
const night = { ink: '#171a42', band: ['#5f64bd', '#4d52a6', '#40458f'], shine: '#7c81d6', cap: ['#5f64bd', '#4a4fa2', '#3c4188'], pad: '#6b70c8', dot: '' };
const all = [[go, ''], [dim, slash('#2a0605', '#cf2c2c', '#ff8a7a')], [sao, ''], [night, slash('#1b1e4b', '#ff8278', '#ffc3bb')]];
shot(path.resolve(process.argv[2]), 'tai', 960, 240, `<svg width="960" height="240" viewBox="0 0 800 200">${all.map(([k, top], i) => `<g transform="translate(${i * 200} 0)">${kit({ id: `k${i}`, ...k })}${top}</g>`).join('')}</svg>`, 2);
