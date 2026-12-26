/**
 * Kiểm chữ và bản dịch: node scripts/workflow/text.mjs [slug trò]
 *   - tiếng nào thiếu khóa, thừa khóa, sai chỗ điền {name}
 *   - khóa gọi trong mã mà không có, khóa có mà không ai gọi
 *   - chữ tiếng Việt còn viết cứng trong mã của trò đã tách chữ
 *   - câu dịch dài hơn bản gốc quá nhiều, dễ tràn nút (chỉ nhắc)
 * Trò nào có thư mục web-preview/games/<slug>/text/ thì được kiểm. Quy tắc viết: docs/workflow/CHU_VA_NGON_NGU.md
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const VI = /[àáảãạăằắẳẵặâầấẩẫậèéẻẽẹêềếểễệìíỉĩịòóỏõọôồốổỗộơờớởỡợùúủũụưừứửữựỳýỷỹỵđ]/i;
const slots = (s) => [...new Set([...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]))].sort().join();
/** Bỏ chú thích, giữ nguyên số dòng. */
const code = (s) => s.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' ')).replace(/(^|[\s;{}(,])\/\/[^\n]*/g, '$1');
/** Bề rộng ước chừng: chữ Nhật, Hàn, Trung rộng gấp đôi. */
const wide = (s) => [...s.replace(/\{\w+\}/g, 'xxxxx')].reduce((n, c) => n + (/[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]/.test(c) ? 1.9 : 1), 0);

export async function checkText(root, only = null) {
  const out = []; const games = path.join(root, 'web-preview/games');
  for (const slug of fs.readdirSync(games)) {
    const dir = path.join(games, slug, 'text');
    if ((only && slug !== only) || !fs.existsSync(path.join(dir, 'vi.js'))) continue;
    const say = (level, f, text) => out.push([level, `web-preview/games/${slug}/${f}`, text]);
    const load = async (f) => (await import(`${pathToFileURL(path.join(dir, f)).href}?t=${fs.statSync(path.join(dir, f)).mtimeMs}`)).default;
    const vi = await load('vi.js'); const keys = Object.keys(vi);
    for (const f of fs.readdirSync(dir).filter((x) => /^[a-z]{2}\.js$/.test(x) && x !== 'vi.js')) {
      const own = await load(f);
      for (const k of keys) {
        if (!(k in own)) { say('lỗi', `text/${f}`, `Thiếu "${k}": ${vi[k]}`); continue; }
        if (slots(own[k]) !== slots(vi[k])) say('lỗi', `text/${f}`, `"${k}" sai chỗ điền: cần {${slots(vi[k])}}, đang có {${slots(own[k])}}`);
        const [a, b] = [wide(vi[k]), wide(own[k])]; if (/^(act|opt\.\w+\.\w+|room\.(start|ready|unready|invite|add_bot)|sort)\b/.test(k) && !k.endsWith('.note') && b > 12 && b > a * 1.7) say('nhắc', `text/${f}`, `"${k}" dài gần gấp đôi bản gốc, xem lại nút: ${own[k]}`);
      }
      for (const k of Object.keys(own)) if (!(k in vi) && !(k.endsWith('.one') && k.slice(0, -4) in vi)) say('lỗi', `text/${f}`, `Thừa "${k}", bản gốc không có.`);
    }
    const files = fs.readdirSync(path.join(games, slug)).filter((f) => f.endsWith('.js')); const all = files.map((f) => [f, code(fs.readFileSync(path.join(games, slug, f), 'utf8'))]);
    for (const [f, s] of all) s.split('\n').forEach((line, i) => { if (VI.test(line)) say('lỗi', f, `Dòng ${i + 1} còn chữ viết cứng: ${line.trim().slice(0, 90)}`); });
    const text = all.map(([, s]) => s).join('\n') + fs.readFileSync(path.join(dir, 'index.js'), 'utf8');
    for (const m of text.matchAll(/\bt\('([\w.]+)'/g)) if (!(m[1] in vi)) say('lỗi', 'text/vi.js', `Mã gọi "${m[1]}" mà chưa có câu nào.`);
    const heads = [...text.matchAll(/`([\w.]+\.)\$\{/g)].map((m) => m[1]); // t(`color.${c}`): khóa ghép lúc chạy
    for (const k of keys) if (!text.includes(`'${k}'`) && !heads.some((h) => k.startsWith(h))) say('nhắc', 'text/vi.js', `"${k}" không thấy ai dùng.`);
  }
  return out;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'); const list = await checkText(root, process.argv[2] || null);
  for (const [level, f, text] of list) console.log(`${level === 'lỗi' ? '✗' : '·'} ${f}  ${text}`);
  const bad = list.filter(([l]) => l === 'lỗi').length; console.log(bad ? `${bad} lỗi chữ` : `✓ Chữ và bản dịch khớp nhau${list.length ? `, ${list.length} chỗ nên xem` : ''}`); process.exit(bad ? 1 : 0);
}
