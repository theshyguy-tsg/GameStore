/**
 * Kiểm máy chủ thật qua HTTP + WebSocket với kho dữ liệu tạm: node server/src/liveTest.js
 * Bạn bè, lời mời, đồng bộ ví, phòng chờ, trận 7 người, và khởi động lại giữa trận.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const PORT = 8190 + Math.floor(Math.random() * 100);
const DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'tuban-test-'));
const ENTRY = path.join(path.dirname(fileURLToPath(import.meta.url)), 'index.js');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let child;

async function boot() {
  child = spawn(process.execPath, [ENTRY], { env: { ...process.env, PORT: String(PORT), TUBAN_DB: path.join(DIR, 'test.sqlite') }, stdio: ['ignore', 'ignore', 'inherit'] });
  for (let i = 0; i < 60; i += 1) {
    if (await fetch(`http://127.0.0.1:${PORT}/health`).then((r) => r.ok, () => false)) return;
    await sleep(100);
  }
  throw new Error('Máy chủ không lên');
}
const halt = () => new Promise((r) => { child.once('exit', r); child.kill(); });

class Player {
  constructor(name) { this.name = name; this.msgs = []; this.errors = []; }
  async api(p, body) {
    const r = await fetch(`http://127.0.0.1:${PORT}${p}`, { method: body ? 'POST' : 'GET', headers: { 'Content-Type': 'application/json', ...(this.token && { Authorization: `Bearer ${this.token}` }) }, body: body && JSON.stringify(body) });
    return r.json();
  }
  async login() {
    const r = await this.api('/api/auth/guest', { displayName: this.name });
    this.token = r.token; this.id = r.account.user.id; this.username = r.account.user.username;
    await this.connect();
  }
  connect() {
    this.room = null;
    this.ws = new WebSocket(`ws://127.0.0.1:${PORT}/ws`);
    this.ws.onmessage = (e) => {
      const m = JSON.parse(e.data);
      this.msgs.push(m);
      if (m.type === 'room_state' || m.type === 'game_state') this.room = m;
      if (m.type === 'left_room') this.room = null;
      if (m.type === 'error') this.errors.push(m.message);
    };
    return new Promise((r) => { this.ws.onopen = () => { this.send({ type: 'hello', token: this.token }); r(); }; });
  }
  send(m) { this.ws.send(JSON.stringify(m)); }
  async until(what, fn, ms = 3000) {
    for (const end = Date.now() + ms; Date.now() < end; await sleep(15)) { const v = fn(this); if (v) return v; }
    throw new Error(`${this.name}: chờ mãi không thấy ${what} (lỗi gần nhất: ${this.errors.at(-1)})`);
  }
  last(fn) { return this.msgs.findLast(fn); }
}

async function run() {
  await boot();
  const a = new Player('An');
  const b = new Player('Bình');
  await a.login(); await b.login();

  // Bạn bè: người kia thấy ngay, không phải tải lại
  assert.equal((await a.api('/api/friends/request', { username: b.username })).ok, true);
  const inc = await b.until('lời mời kết bạn', (p) => p.last((m) => m.type === 'sync' && m.friends?.incoming.length));
  await b.api('/api/friends/respond', { requestId: inc.friends.incoming[0].id, accept: true });
  await a.until('bạn mới đang online', (p) => p.last((m) => m.friends?.friends[0]?.presence.status === 'online'));
  console.log('✓ Kết bạn đồng bộ hai phía');

  // Phòng: bạn bè thấy mình đang ở bàn nào; bản mở rộng chưa có luật thì không bật được
  a.send({ type: 'create_room', name: 'An', enabledExpansions: ['base', 'hidden_chart', 'gold_rush'] });
  await a.until('phòng', (p) => p.room);
  assert.deepEqual(a.room.enabledExpansions, ['base', 'hidden_chart']);
  await b.until('An ở phòng chờ', (p) => p.last((m) => m.friends?.friends[0]?.presence.roomCode === a.room.roomCode));
  const code = a.room.roomCode;
  assert.equal((await a.api('/api/rooms/invite', { roomCode: code, targetUserId: b.id })).ok, true);
  await b.until('thư mời', (p) => p.last((m) => m.type === 'room_invite' && m.roomCode === code));
  b.send({ type: 'join_room', code, name: 'Bình' });
  await a.until('Bình vào', (p) => p.room.players.length === 2);
  await b.until('số người ở bàn của An', (p) => p.last((m) => m.friends?.friends[0]?.presence.playerCount === 2));
  a.send({ type: 'toggle_privacy' });
  await a.until('riêng tư', (p) => p.room.roomSettings.isPrivate);
  const stranger = new Player('Người lạ');
  assert.deepEqual((await stranger.api('/api/rooms')).rooms.map((x) => [x.code, x.viewerSeat]), [['', 'locked']]); // thấy có bàn, không thấy mã
  console.log('✓ Mời, vào phòng, phòng riêng tư không lộ mã');

  // Trò chuyện: ba loại kênh chung một đường lịch sử, mỗi kênh chỉ người trong cuộc đọc được
  for (let i = 1; i <= 55; i += 1) await a.api('/api/chat/world', { text: `tin ${i}` });
  const now = (await stranger.api('/api/chat/world')).messages;
  assert.deepEqual([now.length, now[0].text, now[0].userId], [50, 'tin 6', a.id]);
  const old = await stranger.api(`/api/chat/history?channel=world&before=${now[0].id}`);
  assert.deepEqual([old.messages.map((m) => m.text), old.more], [['tin 1', 'tin 2', 'tin 3', 'tin 4', 'tin 5'], false]);
  assert.ok(old.messages.every((m) => Date.parse(m.createdAt) && m.avatarId)); // đủ ngày giờ và ảnh để vẽ lại
  a.send({ type: 'chat_message', scope: 'room', text: 'chỉ bàn mình biết' });
  await b.until('chat bàn', (p) => p.room.chatMessages.some((m) => m.text === 'chỉ bàn mình biết'));
  const third = new Player('Cúc');
  await third.login();
  assert.ok(JSON.stringify(await b.api('/api/chat/history?channel=room')).includes('chỉ bàn mình biết'));
  for (const p of [third, stranger]) assert.ok((await p.api('/api/chat/history?channel=room')).error);
  await a.api('/api/dm/send', { toUserId: b.id, text: 'nói riêng' });
  assert.deepEqual((await b.api(`/api/chat/history?channel=dm:${a.id}`)).messages.map((m) => m.text), ['nói riêng']);
  assert.deepEqual((await third.api(`/api/chat/history?channel=dm:${a.id}`)).messages, []);
  assert.ok((await stranger.api(`/api/chat/history?channel=dm:${a.id}`)).error);
  const { summary: card } = await third.api(`/api/users/${a.id}/summary?scope=world`);
  assert.deepEqual([card.user.displayName, card.total.gamesPlayed], ['An', 0]);
  assert.ok(!/email|token|settings|coins/i.test(JSON.stringify(card))); // thẻ công khai không lộ chuyện riêng
  await a.api('/api/users/block', { targetUserId: third.id });
  assert.equal((await third.api(`/api/users/${a.id}/summary?scope=world`)).summary.total, null);
  await a.api('/api/users/unblock', { targetUserId: third.id });
  third.ws.close();
  console.log('✓ Lịch sử chat, tin riêng không lộ, thẻ hồ sơ mini');

  // Rớt mạng ở phòng chờ: giữ chỗ, vào lại tự về bàn
  b.ws.close();
  await a.until('Bình mất kết nối', (p) => p.room.players.find((x) => x.id === b.id)?.online === false);
  await b.connect();
  await b.until('tự về bàn', (p) => p.room?.roomCode === code);
  await sleep(900);
  await halt(); await boot();
  await a.connect(); await b.connect();
  await a.until('bàn chờ còn sau khi khởi động lại', (p) => p.room?.players.every((x) => x.online));
  assert.equal(a.room.hostId, a.id);
  console.log('✓ Phòng chờ sống qua rớt mạng và khởi động lại máy chủ');

  // Trận 7 người
  b.send({ type: 'toggle_ready' });
  for (let i = 0; i < 5; i += 1) a.send({ type: 'add_bot' });
  await a.until('đủ 7', (p) => p.room.players.length === 7 && p.room.players.every((x) => x.ready || x.id === a.id));
  a.send({ type: 'start_game' });
  await a.until('vào trận', (p) => p.room.game);
  assert.equal(a.room.game.players.length, 7);
  // Xem bài: chưa ai đi được, máy cũng đứng yên, hai người cùng một đồng hồ; đủ người bấm xong thì vào trận
  await b.until('Bình cũng xem bài', (p) => p.room?.opening);
  assert.ok(a.room.opening.leftMs > 6000 && Math.abs(a.room.opening.leftMs - b.room.opening.leftMs) < 200);
  const still = JSON.stringify([a.room.game.log, a.room.game.turnPlayerId]);
  await sleep(1900);
  a.send({ type: 'end_turn' });
  await sleep(100);
  assert.equal(JSON.stringify([a.room.game.log, a.room.game.turnPlayerId]), still);
  a.send({ type: 'opening_ready' });
  await b.until('An xem xong', (p) => p.room.opening?.ready.includes(a.id));
  b.send({ type: 'opening_ready' });
  await a.until('vào trận sớm', (p) => p.room.opening === null);
  console.log('✓ Đầu trận mọi người cùng xem bài, chưa ai đi trước được');
  await sleep(2600);
  const before = a.room.game;
  await halt(); await boot();
  await a.connect(); await b.connect();
  await a.until('trận còn nguyên', (p) => p.room?.game && !p.room.paused);
  assert.ok(a.room.game.roundNumber >= before.roundNumber);
  assert.deepEqual(a.room.game.players.map((p) => p.character?.id), before.players.map((p) => p.character?.id));
  console.log('✓ Trận 7 người tiếp tục sau khi khởi động lại');

  // Skin: ví và đồ tự về, giá lấy ở máy chủ
  const cat = (await a.api('/api/shop/catalog?game=loan-bien')).catalog;
  const buy = cat.items.find((i) => !i.isDefault && i.available !== false && i.price?.gold > 0 && i.price.gold <= 500);
  if (buy) {
    assert.equal((await a.api('/api/shop/purchase', { skinId: buy.id })).ok, true);
    await a.api('/api/shop/equip', { gameId: 'loan-bien', slot: buy.slot, skinId: buy.id });
    await a.until('đồ mới', (p) => p.last((m) => m.loadout?.inventory.includes(buy.id) && m.loadout.wallet.gold === 500 - buy.price.gold));
    await b.until('thấy skin của An', (p) => Object.values(p.room.players.find((x) => x.id === a.id).skins).includes(buy.id));
    console.log(`✓ Mua và dùng "${buy.nameVi}", người cùng bàn thấy ngay`);
  } else console.log('- Chưa có skin giá ≤ 500 xu để thử mua');

  // Thoại: chỉ người cùng bàn, mic theo quyền, chuyển lời chào đúng người
  a.send({ type: 'voice_state', on: true, mic: true });
  b.send({ type: 'voice_state', on: true, mic: false });
  const voiceOf = (p) => p.last((m) => m.type === 'voice_members');
  const both = await b.until('hai người trong kênh', (p) => voiceOf(p)?.members.length === 2 && voiceOf(p));
  assert.equal(both.members.find((m) => m.id === a.id).mic, true);
  assert.equal(both.members.find((m) => m.id === b.id).mic, false);
  a.send({ type: 'voice_signal', to: b.id, data: { hello: 1 } });
  const hi = await b.until('lời chào kết nối', (p) => p.last((m) => m.type === 'voice_signal'));
  assert.deepEqual([hi.from, hi.data], [a.id, { hello: 1 }]);
  const c = new Player('Cường');
  await c.login();
  c.send({ type: 'join_room', name: 'Cường', code: a.room.roomCode });
  await c.until('vào xem', (p) => p.room?.isSpectator);
  c.send({ type: 'voice_signal', to: b.id, data: { sneaky: 1 } }); // chưa vào kênh thì không gửi được
  c.send({ type: 'voice_state', on: true, mic: true });
  const heard = await c.until('người xem chỉ được nghe', (p) => voiceOf(p)?.members.length === 3 && voiceOf(p));
  assert.equal(heard.members.find((m) => m.id === c.room.youId).mic, false);
  assert.deepEqual(heard.rights, { hear: true, speak: false });
  assert.ok(c.last((m) => m.type === 'voice_refused'));
  assert.ok(!b.last((m) => m.data?.sneaky));
  await a.api('/api/users/block', { targetUserId: b.id });
  await b.until('chặn thì không nghe thấy nhau', (p) => !voiceOf(p).members.some((m) => m.id === a.id));
  await a.until('danh sách chặn', (p) => p.last((m) => m.friends)?.friends.blocked.length === 1);
  await a.api('/api/users/unblock', { targetUserId: b.id });
  await a.until('bỏ chặn', (p) => p.last((m) => m.friends)?.friends.blocked.length === 0);
  c.ws.close();
  await b.until('rời bàn là rời kênh', (p) => voiceOf(p).members.length === 2);
  console.log('✓ Kênh thoại: quyền nghe nói, chuyển kết nối, chặn, rời bàn');
  await a.api('/api/friends/request', { username: b.username });
  const again = await b.until('mời lại sau khi chặn', (p) => p.last((m) => m.friends)?.friends.incoming[0]);
  await b.api('/api/friends/respond', { requestId: again.id, accept: true });
  await a.until('bạn lại', (p) => p.last((m) => m.friends)?.friends.friends.length === 1);

  await a.api('/api/friends/remove', { userId: b.id });
  await b.until('không còn là bạn', (p) => p.last((m) => m.friends)?.friends.friends.length === 0);
  console.log('✓ Hủy kết bạn đồng bộ');
  a.ws.close(); b.ws.close();
}

let code = 0;
try { await run(); } catch (err) { code = 1; console.error('✗', err.message, err.stack.split('\n')[1]); }
await halt();
fs.rmSync(DIR, { recursive: true, force: true });
process.exit(code);
