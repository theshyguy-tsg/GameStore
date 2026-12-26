/** Hướng dẫn của mọi trò: đúng khuôn, lá và hình nhắc tới có thật, chương đầu dạy được người mới. node server/src/guideTest.js */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { getContent, guideSlugs } from './content/hubContent.js';
const ROOT = new URL('../../', import.meta.url);
const read = (p) => fs.readFileSync(new URL(p, ROOT), 'utf8');
const list = (v) => (Array.isArray(v) ? v : Object.values(v).find(Array.isArray));
const ids = { card: new Set(list(JSON.parse(read('shared/data/cards.json'))).map((x) => x.id)), captain: new Set(list(JSON.parse(read('shared/data/characters.json'))).map((x) => x.id)), role: new Set(JSON.parse(read('shared/data/roles.json')).roles.map((x) => x.id)) };
const figures = { 'tac-ke': read('web-preview/games/tac-ke/figures.js'), 'ban-tau': read('web-preview/games/ban-tau/figures.js') };
const TYPES = new Set([...read('web-preview/features/guide.js').matchAll(/^ {4}(\w+)(?:: \(b\) =>|\(b\) \{)/gm)].map((m) => m[1]));
for (const slug of guideSlugs()) {
  const doc = JSON.parse(read(`shared/data/hub/guide.${slug}.json`));
  assert.deepEqual(Object.keys(getContent(`guide.${slug}`)), Object.keys(doc), `${slug}: máy chủ không nhận file này`);
  const where = (c, t) => `${slug}, chương "${c.title}": ${t}`;
  assert.ok(doc.players.length <= 16 && doc.minutes.length <= 16, `${slug}: số người hoặc thời gian dài quá, bị cắt trên điện thoại`);
  assert.equal(doc.chapters[0].blocks[0].type, 'goal', `${slug}: chương đầu phải mở bằng ba ô mục tiêu`);
  for (const c of doc.chapters) {
    for (const b of c.blocks) {
      assert.ok(TYPES.has(b.type), where(c, `chưa có cách vẽ khối ${b.type}`));
      for (const it of b.items || []) {
        const text = `${it.title} ${it.text}`;
        assert.equal((text.match(/\*\*/g) || []).length % 2, 0, where(c, `"${it.title}" thiếu một cặp dấu sao`));
        for (const [, kind, id] of text.matchAll(/\{(card|captain|role):([a-z0-9_]+)\}/g)) assert.ok(ids[kind].has(id), where(c, `không có ${kind} ${id}`));
        if (!it.card) continue;
        if (slug === 'loan-bien') assert.ok(ids.card.has(it.card), where(c, `không có lá ${it.card}`));
        else if (figures[slug] && !it.card.startsWith('cap_')) assert.ok(new RegExp(`\\b${it.card}: |'${it.card}'`).test(figures[slug]), where(c, `không có hình ${it.card}`));
      }
    }
  }
}
console.log(`✓ Hướng dẫn ${guideSlugs().length} trò đúng khuôn, hình và tên lá đều có thật`);
