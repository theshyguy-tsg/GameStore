/** Các lỗi từng làm hỏng bản chạy, bắt lại bằng máy. Mỗi mục trả về [mức, file, lời nhắn]. */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { VERSION, textOf, versionOf, walk } from './files.mjs';

const bare = (css) => css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/url\((?:"[^"]*"|'[^']*'|[^)]*)\)/g, '').replace(/"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'/g, '');
const names = (s, re) => new Set([...s.matchAll(re)].map((m) => m[1]));
const fresh = (now, old, re) => { const was = names(old, re); return [...names(now, re)].filter((x) => !was.has(x)); };
/** Dòng mới so với bản gốc, đủ để không trách người sửa về lỗi có từ trước. */
const newLines = (now, old) => { const was = new Set(old.split(/\r?\n/)); return now.split(/\r?\n/).filter((l) => !was.has(l)); };

function prices(json) {
  const out = {}; (function go(x, at) {
    if (Array.isArray(x)) x.forEach((v, i) => go(v, `${at}/${v?.id ?? i}`));
    else if (x && typeof x === 'object') for (const [k, v] of Object.entries(x)) { if (/^(price|cost|gold|gem|off|rate|rates|weight|pity|vnd|amount|bonus|points|daily|gacha)$/i.test(k)) out[`${at}/${k}`] = JSON.stringify(v); else go(v, `${at}/${k}`); }
  }(json, '')); return out;
}

export function lint({ root, baseDir, map, diff, allow }) {
  const out = []; const say = (level, f, text) => out.push([level, f, text]);
  const live = [...diff.added, ...diff.edited]; const old = (f) => { const p = path.join(baseDir, f); return fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : ''; };
  const version = versionOf(root);

  // Ai nắm nút nào: delegate('sp', …) nghĩa là mọi data-sp đều chạy vào file đó
  const owners = {}; const handled = {};
  for (const f of walk(root, map.ignore).filter((x) => /^web-preview\/.*\.js$/.test(x))) for (const m of fs.readFileSync(path.join(root, f), 'utf8').matchAll(/delegate\('([\w-]+)'/g)) (owners[m[1]] ||= new Set()).add(f);
  for (const f of walk(root, map.ignore).filter((x) => /^web-preview\/features\/.*\.js$/.test(x))) for (const m of fs.readFileSync(path.join(root, f), 'utf8').matchAll(/target\.closest\?\.\('\[data-([\w-]+)\]'\)/g)) (handled[m[1]] ||= new Set()).add(f);

  for (const f of live) {
    const file = path.join(root, f); const name = path.basename(f); const s = textOf(file); const before = old(f);
    if (f.startsWith('web-preview/assets/')) {
      const size = fs.statSync(file).size; const cap = /\.png$/i.test(f) ? 30 : /\.(webp|jpe?g)$/i.test(f) ? 250 : 0;
      if (!/^[a-z0-9_]+(\.[a-z0-9_]+)+$/.test(name)) say('lỗi', f, 'Tên hình phải là chữ thường không dấu, nối bằng gạch dưới.');
      if (cap && size > cap * 1024) say('lỗi', f, `Hình ${Math.round(size / 1024)} KB, vượt mức ${cap} KB.`);
    }
    if (s === null) continue;
    if (/^(<{7}|>{7}) /m.test(s)) say('lỗi', f, 'Còn dấu xung đột chưa gộp xong.');
    if (/\.(js|mjs)$/.test(f)) { const r = spawnSync(process.execPath, ['--input-type=module', '--check'], { input: s, encoding: 'utf8' }); if (r.status) say('lỗi', f, `Sai cú pháp: ${r.stderr.split('\n').find((l) => /Error/.test(l)) || r.stderr.slice(0, 160)}`); }
    if (/\.json$/.test(f)) {
      try {
        const now = JSON.parse(s);
        if (/^shared\/data\/(shop\/|hub\/(vip|season|shopfront))/.test(f) && before) {
          const a = prices(JSON.parse(before)); const b = prices(now); const moved = [...new Set([...Object.keys(a), ...Object.keys(b)])].filter((k) => a[k] !== b[k]);
          if (moved.length && !allow.includes('gia')) say('lỗi', f, `Đổi giá, tỉ lệ hoặc quà ở ${moved.length} chỗ (${moved.slice(0, 3).map((k) => `${k}: ${a[k] ?? 'chưa có'} → ${b[k] ?? 'bỏ'}`).join('; ')}). Phải hỏi chủ game; họ đồng ý rồi thì thêm --cho-phep gia.`);
        }
      } catch (err) { say('lỗi', f, `JSON hỏng: ${err.message}`); }
    }
    if (/\.css$/.test(f)) {
      let depth = 0; let line = 1; let bad = 0; for (const c of bare(s)) { if (c === '\n') line += 1; else if (c === '{') depth += 1; else if (c === '}' && (depth -= 1) < 0) { bad = line; break; } }
      if (bad) say('lỗi', f, 'Thừa một dấu } nên luật ngay sau nó bị trình duyệt bỏ qua.'); else if (depth) say('lỗi', f, `Thiếu ${depth} dấu }.`);
      if (/^web-preview\/themes\/(?!games\/|hub\/|platform\.tokens)/.test(f)) { const hard = newLines(s, before).join('\n').match(/#[0-9a-f]{3,8}\b/gi)?.length; if (hard) say('nhắc', f, `${hard} mã màu viết cứng. Dùng --pg-* hoặc --sf-* để đổi theme thì màu đổi theo, hoặc chạy python tools/themes/recolor.py sao.`); }
    }
    if (/^web-preview\/.*\.js$/.test(f)) {
      const lost = [...s.matchAll(/(?:from |import\()'(\.[^']+\.js)'/g)].map((m) => m[1]); if (lost.length) say('lỗi', f, `import thiếu ?v=${version}: ${lost.slice(0, 3).join(', ')}. Thiếu số này thì một file chạy thành hai bản.`);
      for (const k of fresh(s, before, /delegate\('([\w-]+)'/g)) if (owners[k]?.size > 1) say('lỗi', f, `delegate('${k}') đã có ở ${[...owners[k]].filter((x) => x !== f).join(', ')}. Hai nơi cùng nhận một nút, hãy đặt tên khác.`);
      for (const k of fresh(s, before, /\bdata-([a-z][\w-]*)=/g)) { const who = owners[k] || handled[k]; if (who && !who.has(f)) say('nhắc', f, `data-${k} do ${[...who][0]} xử lý. Cố ý gọi sang thì được, còn trùng tên thì trang sẽ hỏng (đã gặp với data-vp).`); }
    }
    if (/^web-preview\/.*\.(js|css|html)$/.test(f)) { const odd = [...new Set([...s.matchAll(VERSION)].map((m) => m[2]))].filter((v) => v !== version); if (odd.length) say('lỗi', f, `Số phiên bản lệch: ${odd.join(', ')}, cả dự án đang là ${version}.`); }
    if (/^(web-preview|shared)\/.*\.(js|css|html|json)$/.test(f) && newLines(s, before).some((l) => /\p{Emoji_Presentation}/u.test(l))) say('nhắc', f, 'Có emoji mới. Chủ game không dùng emoji trong giao diện, hãy dùng icon của game.');
  }
  if (diff.removed.length && !allow.includes('xoa')) for (const f of diff.removed) say('lỗi', f, 'File bị xóa. Phải hỏi chủ game; họ đồng ý rồi thì thêm --cho-phep xoa.');
  return out;
}
