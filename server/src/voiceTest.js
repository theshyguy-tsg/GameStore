/** Tiếng đi vòng qua máy chủ: chỉ tới đúng người xin, đúng kiểu nén, tắt mic hay chặn nhau là dừng. Dùng kết nối giả. */
process.env.TUBAN_DB = ':memory:';
const assert = (await import('node:assert/strict')).default;
const { loadCatalog } = await import('./dataLoader.js');
const { RoomManager } = await import('./roomManager.js');
const { hubStore } = await import('./db/hubStore.js');

const rooms = new RoomManager(loadCatalog());
const join = (name, code) => {
  const id = `u_${name}`;
  const c = { userId: id, inbox: [], sound: [], lastSeen: Date.now(), sendJson(m) { this.inbox.push(m); }, sendBinary(b) { this.sound.push(Buffer.from(b)); }, ping() {}, terminate() {} };
  rooms.registerClient(c);
  if (code) rooms.joinRoom(c, code, { userId: id, name }); else c.code = rooms.createRoom(c, { userId: id, name, enabledExpansions: ['base'] }).code;
  return c;
};
const last = (c, type) => c.inbox.filter((m) => m.type === type).at(-1);
const say = (c, flags = 1, text = 'xin chao') => rooms.voice.frame(c, Buffer.concat([Buffer.from([0xa1, flags, 0, 7]), Buffer.from(text)]));
const state = (c, mic, can) => rooms.handleAction(c, { type: 'voice_state', on: true, mic, can });
const want = (c, ...who) => rooms.handleAction(c, { type: 'voice_relay', want: who.map((w) => w.userId) });

const an = join('An');
const binh = join('Binh', an.code);
const chi = join('Chi', an.code);
state(an, true, 'opus'); state(binh, false, 'opus'); state(chi, false, 'ulaw');

say(an);
assert.equal(binh.sound.length + chi.sound.length, 0, 'chưa ai xin thì không chuyển');
assert.ok(!last(an, 'voice_feed'), 'chưa ai cần thì không bảo người nói gửi lên');

want(binh, an);
assert.deepEqual({ ...last(an, 'voice_feed') }, { type: 'voice_feed', opus: true, ulaw: false });
say(an);
assert.equal(binh.sound.length, 1);
assert.equal(chi.sound.length, 0);
const sid = last(binh, 'voice_members').members.find((m) => m.id === an.userId).sid;
const got = binh.sound[0];
assert.deepEqual([got[0], got[1], got.readUInt32BE(2), got.readUInt16BE(6), got.subarray(8).toString()], [0xa1, 1, sid, 7, 'xin chao']);

want(chi, an);
assert.deepEqual({ ...last(an, 'voice_feed') }, { type: 'voice_feed', opus: true, ulaw: true }, 'máy không có Opus thì xin kiểu μ-law');
say(an, 0);
assert.deepEqual([binh.sound.length, chi.sound.length], [1, 1], 'mỗi người chỉ nhận kiểu nén mình mở được');

say(binh);
assert.equal(an.sound.length, 0, 'chưa mở mic thì không gửi được tiếng');
rooms.voice.frame(an, Buffer.alloc(4000, 0xa1));
rooms.voice.frame(an, Buffer.from('rac'));
assert.equal(binh.sound.length, 1, 'gói quá to hoặc hỏng thì bỏ');
for (let i = 0; i < 400; i += 1) say(an);
assert.ok(binh.sound.length <= 161, `gửi dồn dập phải bị chặn, đang nhận ${binh.sound.length}`);

const n = binh.sound.length;
state(an, false, 'opus');
say(an);
assert.equal(binh.sound.length, n, 'tắt mic là dừng');
assert.deepEqual({ ...last(an, 'voice_feed') }, { type: 'voice_feed', opus: false, ulaw: false });
state(an, true, 'opus');
assert.equal(last(an, 'voice_feed').opus, true, 'mở lại mic thì người đang xin vẫn nghe được');

hubStore.db.blockedUsers.push({ id: 'b1', userId: binh.userId, targetUserId: an.userId, createdAt: new Date().toISOString() });
rooms.voice.recheck();
const m = binh.sound.length;
await new Promise((r) => setTimeout(r, 1050));
say(an);
assert.equal(binh.sound.length, m, 'chặn nhau thì không nghe nhau');
say(an, 0);
assert.equal(chi.sound.length, 2);

const old = join('Cu', an.code); // trang mở từ trước khi có đường dự phòng
rooms.handleAction(old, { type: 'voice_state', on: true, mic: true });
rooms.handleAction(old, { type: 'voice_state', on: true, mic: true });
assert.equal(old.inbox.filter((x) => x.type === 'voice_refused' && x.what === 'old').length, 1, 'bản cũ được nhắc tải lại đúng một lần');
assert.ok(!last(an, 'voice_refused') && !last(chi, 'voice_refused'), 'bản mới không bị nhắc');
assert.equal(last(an, 'voice_members').members.find((x) => x.id === old.userId).relay, false);

const dan = join('Dan'); // bàn khác
state(dan, false, 'opus'); want(dan, an);
say(an);
assert.equal(dan.sound.length, 0, 'bàn khác không nghe được');
console.log('Thoại qua máy chủ: đạt');
process.exit(0);
