/** Vẽ mã QR ngay trên máy người chơi (chế độ byte, sửa lỗi mức M, cỡ 1 tới 10), để số tài khoản không phải gửi qua trang nào khác. */
const SPEC = [null, [10, [16]], [16, [28]], [26, [44]], [18, [32, 32]], [24, [43, 43]], [16, [27, 27, 27, 27]], [18, [31, 31, 31, 31]], [22, [38, 38, 39, 39]], [22, [36, 36, 36, 37, 37]], [26, [43, 43, 43, 43, 44]]];
const ALIGN = [null, [], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34], [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50]];
const EXP = []; const LOG = []; for (let i = 0, x = 1; i < 255; i += 1) { EXP[i] = x; LOG[x] = i; x <<= 1; if (x & 256) x ^= 0x11d; }
const mul = (a, b) => (a && b ? EXP[(LOG[a] + LOG[b]) % 255] : 0);
function parity(data, n) {
  let g = [1]; for (let i = 0; i < n; i += 1) { const next = Array(g.length + 1).fill(0); g.forEach((c, k) => { next[k] ^= c; next[k + 1] ^= mul(c, EXP[i]); }); g = next; }
  const r = [...data, ...Array(n).fill(0)]; for (let i = 0; i < data.length; i += 1) { const c = r[i]; if (c) g.forEach((v, k) => { r[i + k] ^= mul(v, c); }); }
  return r.slice(data.length);
}
const MASK = [(r, c) => (r + c) % 2, (r) => r % 2, (r, c) => c % 3, (r, c) => (r + c) % 3, (r, c) => (Math.floor(r / 2) + Math.floor(c / 3)) % 2, (r, c) => ((r * c) % 2) + ((r * c) % 3), (r, c) => (((r * c) % 2) + ((r * c) % 3)) % 2, (r, c) => (((r + c) % 2) + ((r * c) % 3)) % 2];
const bch = (value, poly, bits) => { let v = value << bits; const top = 32 - Math.clz32(poly); while (32 - Math.clz32(v) >= top) v ^= poly << (32 - Math.clz32(v) - top); return (value << bits) | v; };

/** Trả về lưới ô: true là ô đen. */
export function qrMatrix(text) {
  const bytes = [...new TextEncoder().encode(text)];
  const ver = SPEC.findIndex((s, v) => s && s[1].reduce((a, b) => a + b, 0) >= bytes.length + (v > 9 ? 3 : 2)); if (ver < 0) throw new Error('Nội dung quá dài cho mã QR.');
  const [ecc, blocks] = SPEC[ver]; const room = blocks.reduce((a, b) => a + b, 0);
  let bits = '0100' + bytes.length.toString(2).padStart(ver > 9 ? 16 : 8, '0') + bytes.map((b) => b.toString(2).padStart(8, '0')).join(''); bits += '0'.repeat(Math.min(4, room * 8 - bits.length)); bits = bits.padEnd(Math.ceil(bits.length / 8) * 8, '0');
  const words = bits.match(/.{8}/g).map((b) => parseInt(b, 2)); for (let i = 0; words.length < room; i += 1) words.push(i % 2 ? 0x11 : 0xec);
  let at = 0; const data = blocks.map((n) => words.slice(at, (at += n))); const ec = data.map((d) => parity(d, ecc)); const all = [];
  for (let i = 0; i < Math.max(...blocks); i += 1) for (const d of data) if (i < d.length) all.push(d[i]);
  for (let i = 0; i < ecc; i += 1) for (const e of ec) all.push(e[i]);
  const n = 17 + ver * 4; const m = Array.from({ length: n }, () => Array(n).fill(null)); // null: ô còn trống cho dữ liệu
  const finder = (r0, c0) => { for (let r = -1; r < 8; r += 1) for (let c = -1; c < 8; c += 1) { const y = r0 + r; const x = c0 + c; if (y < 0 || x < 0 || y >= n || x >= n) continue; const e = Math.max(Math.abs(r - 3), Math.abs(c - 3)); m[y][x] = e !== 2 && e < 4; } };
  finder(0, 0); finder(0, n - 7); finder(n - 7, 0);
  for (const r of ALIGN[ver]) for (const c of ALIGN[ver]) { if (m[r][c] !== null) continue; for (let y = -2; y < 3; y += 1) for (let x = -2; x < 3; x += 1) m[r + y][c + x] = Math.max(Math.abs(y), Math.abs(x)) !== 1; }
  for (let i = 8; i < n - 8; i += 1) { m[6][i] ??= i % 2 === 0; m[i][6] ??= i % 2 === 0; }
  m[n - 8][8] = true; for (let i = 0; i < 9; i += 1) { m[8][i] ??= false; m[i][8] ??= false; if (i < 8) { m[8][n - 1 - i] ??= false; m[n - 1 - i][8] ??= false; } }
  if (ver > 6) { const v = bch(ver, 0x1f25, 12); for (let i = 0; i < 18; i += 1) { const on = Boolean((v >> i) & 1); m[Math.floor(i / 3)][n - 11 + (i % 3)] = on; m[n - 11 + (i % 3)][Math.floor(i / 3)] = on; } }
  const free = m.map((row) => row.map((v) => v === null)); const stream = all.map((b) => b.toString(2).padStart(8, '0')).join(''); let k = 0;
  for (let c = n - 1, up = true; c > 0; c -= 2, up = !up) { if (c === 6) c -= 1; for (let i = 0; i < n; i += 1) { const r = up ? n - 1 - i : i; for (const x of [c, c - 1]) if (free[r][x]) { m[r][x] = stream[k] === '1'; k += 1; } } }
  const dress = (mask) => { const g = m.map((row, r) => row.map((v, c) => (free[r][c] ? v !== (MASK[mask](r, c) === 0) : v))); const f = bch(mask, 0x537, 10) ^ 0x5412; for (let i = 0; i < 15; i += 1) { const on = Boolean((f >> i) & 1); if (i < 6) g[i][8] = on; else if (i < 8) g[i + 1][8] = on; else g[n - 15 + i][8] = on; if (i < 8) g[8][n - 1 - i] = on; else if (i < 9) g[8][7] = on; else g[8][14 - i] = on; } g[n - 8][8] = true; return g; };
  const score = (g) => { let s = 0; const lines = [...g, ...g[0].map((_, c) => g.map((row) => row[c]))]; for (const l of lines) { let run = 1; for (let i = 1; i <= n; i += 1) { if (l[i] === l[i - 1]) run += 1; else { if (run > 4) s += run - 2; run = 1; } } const t = l.map((v) => (v ? 1 : 0)).join(''); for (const p of ['10111010000', '00001011101']) for (let i = t.indexOf(p); i >= 0; i = t.indexOf(p, i + 1)) s += 40; } for (let r = 1; r < n; r += 1) for (let c = 1; c < n; c += 1) if (g[r][c] === g[r - 1][c] && g[r][c] === g[r][c - 1] && g[r][c] === g[r - 1][c - 1]) s += 3; const dark = g.flat().filter(Boolean).length / (n * n); return s + Math.floor(Math.abs(dark * 100 - 50) / 5) * 10; };
  return MASK.map((_, i) => dress(i)).reduce((best, g) => { const s = score(g); return !best || s < best.s ? { g, s } : best; }, null).g;
}
/** Mã QR thành SVG, viền trắng bốn ô theo chuẩn. */
export function qrSvg(text) { const g = qrMatrix(text); const n = g.length + 8; return `<svg viewBox="0 0 ${n} ${n}" shape-rendering="crispEdges" role="img" aria-label="Mã QR chuyển khoản"><path fill="#fff" d="M0 0h${n}v${n}H0z"/><path fill="#10131a" d="${g.flatMap((row, r) => row.map((v, c) => (v ? `M${c + 4} ${r + 4}h1v1h-1z` : ''))).join('')}"/></svg>`; }
