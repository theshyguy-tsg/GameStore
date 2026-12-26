/** Bút vẽ véc tơ của các gói họa tiết đời hai: viền mực, ba mảng sáng tối. Cùng nét với tools/avatars/draw.mjs. */
export const INK = '#17142f'; let uid = 0; export const nid = (p = 'k') => `${p}${(uid += 1)}`;
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)); const hex = (c) => `#${c.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('')}`;
export const mix = (a, b, t) => { const [x, y] = [rgb(a), rgb(b)]; return hex(x.map((v, i) => v + (y[i] - v) * t)); };
export const lo = (c, t = 0.3) => mix(c, '#24175a', t); export const hi = (c, t = 0.5) => mix(c, '#ffffff', t);
/** Mảng đặc: `ink` bề dày viền, `dy`,`dx` hướng bóng, `dark` màu bóng, `rim` màu ánh sáng hắt ở mép. */
export const f = (d, c, { ink = 4, dy = 9, dx = -3, lit = true, dark = lo(c), rim = '', line = INK } = {}) => { const id = nid(); return `${ink ? `<path d="${d}" fill="${line}" stroke="${line}" stroke-width="${ink * 2}" stroke-linejoin="round" stroke-linecap="round"/>` : ''}<clipPath id="${id}"><path d="${d}"/></clipPath><g clip-path="url(#${id})"><path d="${d}" fill="${dark}"/><path d="${d}" fill="${c}" transform="translate(${dx} ${-dy})"/>${lit ? `<path d="${d}" fill="none" stroke="${hi(c)}" stroke-width="5" transform="translate(2 3.4)" opacity=".8"/>` : ''}${rim ? `<path d="${d}" fill="none" stroke="${rim}" stroke-width="9" transform="translate(-3 -3)" opacity=".9"/>` : ''}</g>`; };
export const flat = (d, c, o = 1) => `<path d="${d}" fill="${c}" opacity="${o}"/>`;
export const pen = (d, c = INK, w = 5, o = 1) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" opacity="${o}"/>`;
export const E = (x, y, rx, ry = rx) => `M${x - rx} ${y}a${rx} ${ry} 0 1 0 ${2 * rx} 0a${rx} ${ry} 0 1 0 ${-2 * rx} 0z`;
export const R = (x, y, w, h, r) => `M${x + r} ${y}h${w - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${h - 2 * r}a${r} ${r} 0 0 1 ${-r} ${r}h${-(w - 2 * r)}a${r} ${r} 0 0 1 ${-r} ${-r}v${-(h - 2 * r)}a${r} ${r} 0 0 1 ${r} ${-r}z`;
export const star = (x, y, r, k = 0.5, n = 5) => `M${Array.from({ length: n * 2 }, (_, i) => { const a = -Math.PI / 2 + (i * Math.PI) / n; const q = i % 2 ? r * k : r; return `${(x + q * Math.cos(a)).toFixed(1)} ${(y + q * Math.sin(a)).toFixed(1)}`; }).join('L')}z`;
export const g = (x, y, s, rot, inner, cx = 100, cy = 100) => `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${Array.isArray(s) ? s.join(' ') : s}) translate(${-cx} ${-cy})">${inner}</g>`;
export const two = (draw) => draw((x) => x, 1) + draw((x) => 200 - x, -1); export const flip = (inner) => `<g>${inner}</g><g transform="matrix(-1 0 0 1 200 0)">${inner}</g>`;
export const glow = (x, y, r, c, o = 0.8) => { const id = nid('g'); return `<radialGradient id="${id}"><stop stop-color="${c}" stop-opacity="${o}"/><stop offset=".45" stop-color="${c}" stop-opacity="${o * 0.4}"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient><circle cx="${x}" cy="${y}" r="${r}" fill="url(#${id})"/>`; };
export const spark = (x, y, r, c = '#fff') => glow(x, y, r * 1.5, c, 0.7) + flat(star(x, y, r, 0.16, 4), '#fff'); 
/** Ngọn lửa hay chỏm lông: gốc ở (x, y), dài `len`, rộng `w`, uốn theo `bend`. */
export const tongue = (len, w, bend = 0) => `M${-w * 0.42} 0C${-w * 0.9} ${-len * 0.36} ${-w * 0.42 + bend * 0.2} ${-len * 0.66} ${bend} ${-len}C${w * 0.3 + bend * 0.4} ${-len * 0.72} ${w * 0.95} ${-len * 0.4} ${w * 0.42} 0Q0 ${w * 0.34} ${-w * 0.42} 0z`;
export const flame = (x, y, len, w, rot, [a, b, c], bend = 0, ink = 4) => g(x, y, 1, rot, f(tongue(len, w, bend), a, { ink, dy: 3, dx: -2 }) + g(0, -2, 0.66, 0, flat(tongue(len, w, bend), b), 0, 0) + g(0, -3, 0.36, 0, flat(tongue(len, w, bend), c), 0, 0), 0, 0);

/* Mặt, theo khung 200 x 200 */
export const eye = (x, y, { rx = 9, ry = 12, c = INK, iris = '' } = {}) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${c}"/>${iris ? `<ellipse cx="${x}" cy="${y + ry * 0.34}" rx="${rx * 0.74}" ry="${ry * 0.56}" fill="${iris}"/>` : ''}<circle cx="${x - rx * 0.28}" cy="${y - ry * 0.36}" r="${rx * 0.4}" fill="#fff"/><circle cx="${x + rx * 0.34}" cy="${y + ry * 0.42}" r="${rx * 0.2}" fill="#fff"/>`;
export const eyes = (y = 100, gap = 25, o) => eye(100 - gap, y, o) + eye(100 + gap, y, o);
export const shut = (x, y, w = 11) => pen(`M${x - w} ${y + 2}q${w} -11 ${2 * w} 0`, INK, 5.5);
export const blush = (y = 118, gap = 41, c = '#ff6f91', o = 0.55) => flat(E(100 - gap, y, 9, 5.5), c, o) + flat(E(100 + gap, y, 9, 5.5), c, o);
export const smile = (y = 120, w = 9, d = 7) => pen(`M${100 - w} ${y}q${w} ${d} ${2 * w} 0`, INK, 5); export const cat = (y = 117) => pen(`M88 ${y}q6 7 12 0q6 7 12 0`, INK, 4.6);
export const laugh = (y = 116, w = 14, h = 15) => `<path d="M${100 - w} ${y}h${2 * w}a${w} ${h} 0 0 1 ${-2 * w} 0z" fill="#7a2140" stroke="${INK}" stroke-width="4.5" stroke-linejoin="round"/><ellipse cx="100" cy="${y + h * 0.78}" rx="${w * 0.56}" ry="${h * 0.3}" fill="#ff7f95"/>`;
export const nose = (y, c = INK, w = 7, h = 5) => `<path d="M${100 - w} ${y - h * 0.6}q${w} -${h * 0.7} ${2 * w} 0q-1 ${h * 1.4} -${w} ${h * 1.5}q-${w - 1} -${h * 0.1} -${w} -${h * 1.5}z" fill="${c}"/>`; export const brow = (y, t = 7, gap = 25) => pen(`M${100 - gap - 11} ${y - t}l22 ${t}M${100 + gap + 11} ${y - t}l-22 ${t}`, INK, 6);
