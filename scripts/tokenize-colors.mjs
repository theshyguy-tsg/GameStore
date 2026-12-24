/**
 * Đổi mã màu viết thẳng trong CSS của Loạn Biển thành biến có giá trị mặc định,
 * để Studio đổi được cả nhóm màu. Hiển thị không đổi vì mặc định chính là màu cũ.
 *
 *   #f3c86b                  → var(--c-f3c86b, #f3c86b)
 *   rgba(243, 200, 107, .4)  → rgba(var(--r-f3c86b, 243, 200, 107), .4)
 *   rgb(243 200 107 / .4)    → rgba(var(--r-f3c86b, 243, 200, 107), .4)
 *
 * Chạy lại bao nhiêu lần cũng được: node scripts/tokenize-colors.mjs [--check]
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { familyOf } from '../web-preview/games/loan-bien/theme/theme-tokens.js';

const DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../web-preview/themes/games/loan-bien');
/** card.css không nằm trong danh sách: mực và giấy của lá không nên đổi theo màu bàn. */
export const TOKENIZED_CSS = ['tabletop.css', 'arena.css', 'match.css', 'seats.css', 'deck.css', 'hand.css', 'combat.css', 'summary.css'];

const long = (h) => (h.length === 3 ? [...h].map((c) => c + c).join('') : h).toLowerCase();
const hexOf = (rgb) => rgb.map((v) => Number(v).toString(16).padStart(2, '0')).join('');

export function tokenizeCss(css) {
  let count = 0;
  const value = (text) => text
    .replace(/(var\(--[cr]-[0-9a-f]{6},[^)]*\))|#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})(?![\w-])/g, (all, done, hex) => {
      if (done || !familyOf(`#${long(hex)}`)) return all;
      count += 1;
      return `var(--c-${long(hex)}, #${long(hex)})`;
    })
    .replace(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(,|\))/g, (all, r, g, b, end) => {
      const hex = hexOf([r, g, b]);
      if (!familyOf(`#${hex}`)) return all;
      count += 1;
      return `rgba(var(--r-${hex}, ${r}, ${g}, ${b})${end === ')' ? ', 1)' : ','}`;
    })
    .replace(/rgba?\(\s*(\d+)\s+(\d+)\s+(\d+)\s*(?:\/\s*([\d.]+%?)\s*)?\)/g, (all, r, g, b, alpha = '1') => {
      const hex = hexOf([r, g, b]);
      if (!familyOf(`#${hex}`)) return all;
      count += 1;
      return `rgba(var(--r-${hex}, ${r}, ${g}, ${b}), ${alpha})`;
    });
  // Chỉ đụng phần giá trị trong { }, bỏ qua chú thích, bộ chọn và url()
  const out = css.replace(/(\/\*[\s\S]*?\*\/)|\{([^{}]*)\}/g, (all, comment, body) => (comment ? all : `{${body
    .split(/(\/\*[\s\S]*?\*\/|url\([^)]*\)|[\w-]+\s*:)/)
    .map((part, i) => (i % 2 ? part : value(part)))
    .join('')}}`));
  return { css: out, count };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const check = process.argv.includes('--check');
  for (const name of TOKENIZED_CSS) {
    const file = path.join(DIR, name);
    const { css, count } = tokenizeCss(fs.readFileSync(file, 'utf8'));
    if (!check && count) fs.writeFileSync(file, css);
    console.log(`${name}: ${count} mã màu ${check ? 'còn viết thẳng' : 'đã chuyển'}`);
  }
}
