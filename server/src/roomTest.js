/**
 * Kiểm vòng đời một bàn: hết trận có tổng kết, ai về phòng chờ lúc nào tùy họ, không ai bị đẩy ra ngoài.
 * Chạy: node server/src/roomTest.js (dữ liệu nằm trong thư mục tạm, không đụng dữ liệu thật)
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'tuban-room-'));
process.env.TUBAN_DB = path.join(DIR, 'room.sqlite');
const { loadCatalog } = await import('./dataLoader.js');
const { RoomManager } = await import('./roomManager.js');

const rooms = new RoomManager(loadCatalog());
const client = (name) => ({ name, box: [], readyState: 1, sendJson(m) { this.box.push(m); }, get last() { return this.box.filter((m) => m.type === 'game_state' || m.type === 'room_state').at(-1); } });
const an = client('An');
const binh = client('Bình');
const { code: roomCode } = rooms.createRoom(an, { name: 'An', gameId: 'loan_bien', enabledExpansions: ['base'] });
rooms.joinRoom(binh, roomCode, { name: 'Bình' });
for (let i = 0; i < 3; i += 1) rooms.addBot(an);
rooms.toggleReady(binh);
assert.ok(!rooms.startGame(an)?.error);
const room = rooms.rooms.get(roomCode);

rooms.handleAction(an, { type: 'back_to_room' });
assert.ok(room.engine, 'Đang đánh thì không ai kéo cả bàn về phòng chờ được');
assert.equal(an.last.lastMatch ?? null, null);

// Đánh chìm hết trừ Đô Đốc để trận kết thúc
const e = room.engine;
for (const p of e.players) if (p.role !== 'marshal') { p.alive = false; p.hp = 0; }
e.phase = 'finished';
e.winner = { team: 'law', labelVi: 'Phe Luật thắng' };
rooms.broadcast(room);
rooms._persistIfFinished(room);
rooms.broadcast(room);
for (const c of [an, binh]) {
  assert.equal(c.last.lastMatch.players.length, 5);
  assert.ok(c.last.lastMatch.players.every((p) => p.role && p.character.id && p.tally));
  assert.equal(c.last.lastMatch.rewards, undefined);
}
console.log('✓ Hết trận: ai cũng nhận bản tổng kết, chỉ thấy thưởng của mình');

rooms.handleAction(an, { type: 'back_to_room' });
assert.equal(an.last.game ?? null, null);
assert.equal(room.players.length, 5);
const seen = (c, name) => c.last.players.find((p) => p.name === name);
assert.deepEqual([seen(an, 'An').viewing, seen(an, 'Bình').viewing], [false, true]);
assert.ok(binh.last.lastMatch, 'Bình vẫn giữ bản tổng kết dù An đã về phòng');
rooms.handleAction(binh, { type: 'back_to_room' });
assert.equal(seen(an, 'Bình').viewing, false);
assert.equal(seen(an, 'Bình').ready, false);
console.log('✓ Mỗi người tự về phòng chờ, cả bàn còn nguyên chỗ');

rooms.toggleReady(binh);
assert.ok(!rooms.startGame(an)?.error);
assert.equal(an.last.lastMatch ?? null, null);
assert.equal(an.last.game.players.length, 5);
console.log('✓ Ván mới mở được ngay từ phòng chờ');
try { fs.rmSync(DIR, { recursive: true, force: true }); } catch { /* Windows còn giữ file dữ liệu, hệ thống sẽ dọn thư mục tạm */ }
process.exit(0);
