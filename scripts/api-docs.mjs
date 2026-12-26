/** Sinh docs/code/API.md từ chính bảng đường API của máy chủ, nên tài liệu không bao giờ lệch với code. Chạy: node scripts/api-docs.mjs */
import { writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

process.env.TUBAN_DB ||= ':memory:';
export const FILE = new URL('../docs/code/API.md', import.meta.url);

export async function apiDocs() {
  const { PARTS } = await import('../server/src/api/router.js');
  const { LOBBY, IN_ROOM } = await import('../server/src/api/socket.js');
  const WHO = { all: 'Ai cũng gọi được', user: 'Cần đăng nhập', admin: 'Chủ game' };
  const count = PARTS.reduce((n, p) => n + Object.keys(p.routes).length, 0);
  const table = (rows) => rows.map((r) => `| ${r.join(' | ')} |`).join('\n');
  const part = (p) => `## ${p.nameVi}\n\nFile: \`server/src/api/${p.id}.js\`\n\n| Đường | Việc | Ai gọi được | Giới hạn |\n|---|---|---|---|\n${table(Object.entries(p.routes).map(([key, r]) => [`\`${key}\``, `${r.about}${r.old ? ' (đường cũ, đừng dùng mới)' : ''}`, WHO[r.who], r.limit ? `${r.limit[0]} lần mỗi ${r.limit[1]} giây` : '']))}`;
  const types = (list) => `| type | Việc |\n|---|---|\n${table(Object.entries(list).map(([type, d]) => [`\`${type}\``, d.about || d]))}`;
  return `# API Tụ Bàn

File này do \`node scripts/api-docs.mjs\` sinh ra từ bảng đường của máy chủ. Đừng sửa tay.

${PARTS.length} phần, ${count} đường. Mỗi phần là một file trong \`server/src/api/\`; thêm một đường là thêm một dòng vào file của phần đó.

- Gửi mã phiên ở đầu tin \`Authorization: Bearer <mã phiên>\`. Thân tin là JSON.
- Xong thì trả \`{ "ok": true, ... }\`. Lỗi thì trả \`{ "ok": false, "error": "lời báo tiếng Việt" }\` kèm mã 400, 401 (chưa đăng nhập), 403 (không đủ quyền), 404 hoặc 429 (gọi quá nhanh).

${PARTS.map(part).join('\n\n')}

## Trực tiếp trong bàn (WebSocket \`/ws\`)

File: \`server/src/api/socket.js\`. Máy gửi \`{ "type": "...", ... }\`, máy chủ trả \`room_state\` hoặc \`game_state\` cho từng người, hoặc \`error\` cho người gửi.

### Chuẩn bị bàn

${types(LOBBY)}

### Trong bàn và trong trận

${types(IN_ROOM)}
`;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  writeFileSync(FILE, await apiDocs());
  console.log('Đã ghi docs/code/API.md');
  process.exit(0);
}
