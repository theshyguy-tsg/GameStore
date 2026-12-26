/** Nhóm, hội, cuộc gọi thoại và hòm thư: quyền ra vào, tin tới đúng người, gọi nhỡ, rớt mạng, thư gộp. Dùng kết nối giả. */
process.env.TUBAN_DB = ':memory:';
const { mock } = await import('node:test');
const assert = (await import('node:assert/strict')).default;
const { loadCatalog } = await import('./dataLoader.js');
const { RoomManager } = await import('./roomManager.js');
const { hubStore } = await import('./db/hubStore.js');
const { Realtime } = await import('./realtime.js');
const { default: groups } = await import('./api/groups.js');
const { default: clans } = await import('./api/clans.js');
const { default: chat } = await import('./api/chat.js');
const { groupsView } = await import('./social/groups.js');

mock.timers.enable({ apis: ['setTimeout', 'Date'], now: Date.parse('2026-12-24T12:00:00Z') });
const tick = (ms) => mock.timers.tick(ms);
const rooms = new RoomManager(loadCatalog());
new Realtime(rooms);
const db = hubStore.db;
const person = (name) => {
  const id = `u_${name}`;
  db.users.push({ id, username: name.toLowerCase(), coins: 0 });
  db.profiles.push({ userId: id, displayName: name, avatarId: 'av_navy_01' });
  return id;
};
const online = (id) => {
  const c = { userId: id, inbox: [], sound: [], lastSeen: Date.now(), sendJson(m) { this.inbox.push(JSON.parse(JSON.stringify(m))); }, sendBinary(b) { this.sound.push(b); }, ping() {}, terminate() {} };
  rooms.registerClient(c);
  return c;
};
const befriend = (a, b) => db.friendships.push({ id: `${a}${b}`, fromUserId: a, toUserId: b, status: 'accepted' });
const [an, binh, chi, dung, la] = ['An', 'Binh', 'Chi', 'Dung', 'La'].map(person);
befriend(an, binh); befriend(an, chi); befriend(binh, dung);
const A = online(an), B = online(binh), C = online(chi), L = online(la);
const run = (part, key, me, body = {}) => { tick(5); try { return part.routes[key].run({ me, body, rooms, query: new URLSearchParams(body), account: hubStore.getAccount(me) }); } catch (e) { return { error: e.message, status: e.status }; } };
const last = (c, type) => c.inbox.filter((m) => m.type === type).at(-1);
const mails = (id) => hubStore.getNotifications(id);

/* Nhóm */
assert.match(run(groups, 'POST /api/groups/create', an, { name: 'X', memberIds: [la] }).error, /ít nhất một người bạn/, 'không kéo được người lạ');
const made = run(groups, 'POST /api/groups/create', an, { name: '  Hội   nhậu ', memberIds: [binh, chi, la, binh] });
const ch = made.channel; const gid = ch.slice(6);
assert.deepEqual([made.items[0].name, made.items[0].members.map((m) => m.id)], ['Hội nhậu', [an, binh, chi]]);
assert.equal(last(B, 'group_message').message.text, 'An đã lập nhóm Hội nhậu.');
assert.deepEqual([mails(binh)[0].kind, mails(binh)[0].data.channel], ['group', ch]);
tick(50);
assert.equal(last(B, 'sync').groups[0].channel, ch, 'người được thêm thấy nhóm ngay');
run(groups, 'POST /api/groups/send', an, { channel: ch, text: 'chào cả nhà' });
assert.equal(last(C, 'group_message').message.text, 'chào cả nhà');
assert.ok(!last(L, 'group_message'), 'người ngoài không nhận tin');
assert.deepEqual([groupsView(binh)[0].unread, groupsView(an)[0].unread], [1, 0]);
assert.equal(run(groups, 'POST /api/groups/send', la, { channel: ch, text: 'x' }).status, 403);
assert.equal(run(groups, 'GET /api/groups/messages', la, { channel: ch }).status, 403);
assert.equal(run(chat, 'GET /api/chat/history', la, { channel: ch }).status, 403);
assert.equal(run(chat, 'GET /api/chat/history', binh, { channel: ch }).messages.length, 2);
assert.equal(run(groups, 'GET /api/groups/messages', binh, { channel: ch }).messages.at(-1).displayName, 'An');
assert.equal(groupsView(binh)[0].unread, 0, 'mở ra là đã đọc');
assert.match(run(groups, 'POST /api/groups/kick', binh, { groupId: gid, userId: chi }).error, /trưởng nhóm/);
assert.match(run(groups, 'POST /api/groups/rename', binh, { groupId: gid, name: 'Khác' }).error, /trưởng nhóm/);
assert.ok(run(groups, 'POST /api/groups/add', binh, { groupId: gid, memberIds: [dung] }).ok, 'thành viên thêm được bạn của mình');
assert.equal(groupsView(dung)[0].unread, 0, 'người mới không bị báo đầy tin cũ');
console.log('✓ Nhóm: lập, nhắn, đọc, thêm người, đúng quyền');

/* Cuộc gọi nhóm */
rooms.handleAction(A, { type: 'call_join', channel: ch });
assert.equal(last(A, 'call_joined').code, `call:${ch}`);
assert.deepEqual(last(B, 'call_state').people.map((p) => p.id), [an]);
rooms.handleAction(L, { type: 'call_join', channel: ch });
assert.equal(last(L, 'call_left').why, 'refused');
rooms.handleAction(B, { type: 'call_join', channel: ch });
for (const c of [A, B]) rooms.handleAction(c, { type: 'voice_state', on: true, mic: true, can: 'opus' });
assert.deepEqual(last(A, 'voice_members').members.map((m) => m.id), [an, binh]);
rooms.handleAction(B, { type: 'voice_relay', want: [an] });
rooms.voice.frame(A, Buffer.from([0xa1, 1, 0, 7, 1, 2]));
assert.equal(B.sound.length, 1, 'tiếng đi vòng qua máy chủ cũng chạy trong cuộc gọi');
tick(65_000);
rooms.calls.drop(B); rooms.unregisterClient(B);
assert.deepEqual(last(A, 'call_state').people.map((p) => p.lost), [false, true], 'rớt mạng thì giữ chỗ');
const B2 = online(binh); rooms.calls.hello(B2);
assert.equal(last(B2, 'call_state').people.length, 2, 'mở lại app thấy cuộc gọi đang diễn ra');
rooms.handleAction(B2, { type: 'call_join', channel: ch });
tick(20_000);
assert.equal(last(A, 'call_state').people.length, 2, 'vào lại kịp thì không bị loại');
run(groups, 'POST /api/groups/kick', an, { groupId: gid, userId: binh });
assert.equal(last(B2, 'call_left').why, 'left', 'bị mời ra khỏi nhóm thì rời luôn cuộc gọi');
assert.equal(groupsView(binh).length, 0);
rooms.handleAction(A, { type: 'call_leave' });
assert.match(last(C, 'group_message').message.text, /^Cuộc gọi đã kết thúc, dài 1 phút 2\d giây\.$/);
assert.equal(rooms.calls.live.size, 0);
console.log('✓ Gọi nhóm: đúng quyền, nói nghe được, rớt mạng giữ chỗ, hết người thì kết thúc');

/* Gọi riêng */
rooms.handleAction(A, { type: 'call_join', channel: `dm:${la}` });
assert.match(last(A, 'call_left').message, /bạn bè/);
rooms.handleAction(A, { type: 'call_join', channel: `dm:${binh}` });
assert.deepEqual([last(B2, 'call_state').channel, last(B2, 'call_state').by], [`dm:${an}`, an]);
tick(46_000);
assert.deepEqual([last(A, 'call_left').why, last(B2, 'dm_received').message.kind, last(B2, 'dm_received').message.secs], ['missed', 'call', 0]);
assert.equal(mails(binh)[0].kind, 'call');
rooms.handleAction(A, { type: 'call_join', channel: `dm:${binh}` });
rooms.handleAction(B2, { type: 'call_decline', channel: `dm:${an}` });
assert.equal(last(A, 'call_left').why, 'declined');
assert.deepEqual([mails(binh)[0].data.count, mails(binh).filter((m) => m.kind === 'call').length], [2, 1], 'gọi nhỡ hai lần là một lá thư');
rooms.handleAction(A, { type: 'call_join', channel: `dm:${binh}` });
rooms.handleAction(B2, { type: 'call_join', channel: `dm:${an}` });
tick(30_000);
hubStore.blockUser(binh, an); tick(50);
assert.equal(rooms.calls.live.size, 0, 'chặn nhau thì cuộc gọi dừng');
assert.equal(last(A, 'dm_received').message.secs, 30);
console.log('✓ Gọi riêng: chỉ bạn bè, gọi nhỡ, từ chối, chặn là dừng');

/* Đang ngồi bàn thì gọi: rời thoại của bàn, gác máy thì về lại bàn */
rooms.createRoom(A, { userId: an, name: 'An', enabledExpansions: ['base'] });
rooms.handleAction(A, { type: 'voice_state', on: true, mic: true, can: 'opus' });
const room = [...rooms.rooms.values()][0];
assert.equal(rooms.voice.members.get(room).size, 1);
rooms.handleAction(A, { type: 'call_join', channel: `dm:${chi}` });
assert.equal(rooms.voice.members.get(room).size, 0);
rooms.handleAction(A, { type: 'call_leave' });
rooms.handleAction(A, { type: 'voice_state', on: true, mic: true, can: 'opus' });
assert.equal(rooms.voice.members.get(room).size, 1);
assert.ok(rooms.clientRoom.get(A), 'vẫn giữ ghế ở bàn');
console.log('✓ Đang ở bàn vẫn gọi được, gác máy thì về lại thoại của bàn');

/* Hội */
const clan = run(clans, 'POST /api/clans/create', an, { name: 'Hải Âu', tag: 'HAU' }).clan;
assert.equal(groupsView(an).find((g) => g.kind === 'clan').lastMessage.text, 'An đã lập hội.');
assert.match(run(clans, 'POST /api/clans/invite', an, { userId: la }).error, /bạn bè/);
assert.ok(run(clans, 'POST /api/clans/invite', an, { userId: chi }).ok);
assert.deepEqual([mails(chi)[0].kind, mails(chi)[0].data.clanId], ['clan_invite', clan.id]);
assert.ok(run(clans, 'POST /api/clans/join', chi, { clanId: clan.id }).ok);
assert.equal(last(A, 'group_message').message.text, 'Chi đã vào hội.');
run(groups, 'POST /api/groups/send', chi, { channel: `clan:${clan.id}`, text: 'xin chào hội' });
assert.equal(last(A, 'group_message').message.text, 'xin chào hội');
assert.match(run(clans, 'POST /api/clans/kick', chi, { userId: an }).error, /trưởng hội/);
run(clans, 'POST /api/clans/kick', an, { userId: chi });
assert.equal(groupsView(chi).some((g) => g.kind === 'clan'), false);
console.log('✓ Hội: có kênh chat riêng, mời bằng thư, trưởng hội mời ra');

/* Thích hồ sơ */
assert.deepEqual([hubStore.likeProfile(binh, chi, true).likes, hubStore.likeProfile(binh, chi, true).likes, hubStore.likeProfile(dung, chi, true).likes], [1, 1, 2], 'mỗi người một lượt');
assert.deepEqual([hubStore.getUserContextSummary(chi, { viewerId: binh }).user.liked, hubStore.getUserContextSummary(chi, { viewerId: la }).user.liked], [true, false]);
assert.equal(hubStore.likeProfile(binh, chi, false).likes, 1);
assert.match(hubStore.likeProfile(chi, chi, true).error, /của mình/);
assert.match(hubStore.likeProfile(binh, an, true).error, /Không tìm thấy/, 'chặn nhau thì không thích được');
console.log('✓ Thích hồ sơ: mỗi người một lượt, bấm lại là bỏ');

/* Hòm thư */
hubStore.sendDirectMessage(chi, an, 'câu một'); hubStore.sendDirectMessage(chi, an, 'câu hai');
const dms = mails(an).filter((m) => m.kind === 'dm');
assert.deepEqual([dms.length, dms[0].body, dms[0].data.count, dms[0].data.from.displayName], [1, 'câu hai', 2, 'Chi']);
assert.equal(hubStore.markNotificationsRead(an, [dms[0].id]), 1);
hubStore.sendDirectMessage(chi, an, 'câu ba');
assert.equal(mails(an).filter((m) => m.kind === 'dm').length, 2, 'đọc rồi thì tin mới là thư mới');
assert.equal(hubStore.markNotificationsRead(la, [mails(an)[0].id]), 0, 'không đụng được thư người khác');
hubStore.deleteNotifications(la, { ids: [mails(an)[0].id] });
assert.equal(mails(an).filter((m) => m.kind === 'dm').length, 2);
hubStore.deleteNotifications(an, { read: true });
assert.equal(mails(an).filter((m) => m.kind === 'dm').length, 1);
for (let i = 0; i < 120; i += 1) hubStore.addNotification(la, { title: `thư ${i}` });
assert.deepEqual([mails(la).length, mails(an).filter((m) => m.kind === 'dm').length], [80, 1], 'người nhận nhiều thư không đẩy mất thư người khác');

/* Đoạn ghi âm */
{
  db.blockedUsers = [];
  if (!hubStore.areFriends(an, binh)) befriend(an, binh);
  if (!hubStore.areFriends(an, chi)) befriend(an, chi);
  const { LIMITS, sweepVoiceNotes, voiceNoteStats } = await import('./storage/voiceNotes.js');
  const clip = (n = 4000) => { const b = Buffer.alloc(n, 7); b.writeUInt32BE(0x1a45dfa3, 0); return b; };
  const post = (me, to, body, secs = 5) => { tick(5); try { return chat.routes['POST /api/dm/voice'].run({ me, body, rooms, query: new URLSearchParams({ to, secs, wave: '0a<f' }), account: hubStore.getAccount(me) }); } catch (e) { return { error: e.message, status: e.status }; } };
  const get = (me, id) => { try { return chat.routes['GET /api/dm/voice/:id'].run({ me, params: { id } }); } catch (e) { return { status: e.status }; } };
  const { message } = post(an, binh, clip());
  assert.deepEqual([message.kind, message.secs, message.wave, last(B2, 'dm_received').message.note], ['voice', 5, '0af', message.note]);
  assert.deepEqual([get(binh, message.note).buffer.length, get(an, message.note).type, get(la, message.note).status], [4000, 'audio/webm', 404], 'người ngoài không nghe được');
  assert.deepEqual([post(an, la, clip()).status, post(an, binh, Buffer.alloc(900)).status, post(an, binh, clip(), 61).status, post(an, binh, clip(LIMITS.BYTES + 1)).status], [403, 400, 400, 413]);
  const many = Math.ceil(LIMITS.PER_USER / 200_000) + 3;
  for (let i = 0; i < many; i += 1) post(an, chi, clip(200_000));
  assert.ok(voiceNoteStats().bytes <= LIMITS.PER_USER, 'mỗi người có mức riêng');
  assert.equal(get(binh, message.note).status, 410, 'đoạn cũ nhất đi trước, tin vẫn còn');
  tick(LIMITS.DAYS * 86_400_000 + 1000);
  sweepVoiceNotes();
  assert.equal(voiceNoteStats().files, 0, 'quá hạn thì dọn hết');
  console.log('✓ Ghi âm: đúng người nghe, đúng cỡ, tự dọn');
}
/* Góc hẹn hò và thông báo đẩy */
{
  const { seal, setSender, subscribe, publicKey } = await import('./social/webPush.js');
  const { createDecipheriv, createECDH, hkdfSync } = await import('node:crypto');
  // Mẫu trong RFC 8291, phụ lục A
  const sample = { p256dh: 'BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4', auth: 'BTBZMqHH6r4Tts7J_aSIgg' };
  assert.equal(seal('When I grow up, I want to be a watermelon', sample, { priv: 'yfWPiYE-n46HLnH0KqZOF1fJJU3MYrct3AELtAQ-oRw', salt: 'DGv6ra1nlYgDCS1FRnbzlw' }).toString('base64url'),
    'DGv6ra1nlYgDCS1FRnbzlwAAEABBBP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A_yl95bQpu6cVPTpK4Mqgkf1CXztLVBSt2Ks3oZwbuwXPXLWyouBWLVWGNWQexSgSxsj_Qulcy4a-fN');
  assert.equal(Buffer.from(publicKey(), 'base64url').length, 65);
  const phone = createECDH('prime256v1'); phone.generateKeys();
  const keys = { p256dh: phone.getPublicKey().toString('base64url'), auth: Buffer.alloc(16, 9).toString('base64url') };
  const open = (buf) => { // mở như trình duyệt
    const [salt, theirs, box] = [buf.subarray(0, 16), buf.subarray(21, 86), buf.subarray(86)];
    const h = (s, i, info, n) => Buffer.from(hkdfSync('sha256', i, s, info, n));
    const ikm = h(Buffer.alloc(16, 9), phone.computeSecret(theirs), Buffer.concat([Buffer.from('WebPush: info\0'), phone.getPublicKey(), theirs]), 32);
    const d = createDecipheriv('aes-128-gcm', h(salt, ikm, 'Content-Encoding: aes128gcm\0', 16), h(salt, ikm, 'Content-Encoding: nonce\0', 12));
    d.setAuthTag(box.subarray(-16));
    return JSON.parse(Buffer.concat([d.update(box.subarray(0, -16)), d.final()]).toString().replace(/\x02$/, ''));
  };
  const out = []; let status = 201;
  setSender(async (url, init) => { out.push({ url, init }); return { status }; });
  const settle = () => new Promise((r) => { setImmediate(r); });
  for (const bad of ['http://fcm.googleapis.com/x', 'https://localhost/x', 'https://fcm.googleapis.com.xau.vn/x', 'https://fcm.googleapis.com:8443/x']) assert.ok(subscribe(chi, { endpoint: bad, keys }).error, bad);
  assert.ok(subscribe(chi, { endpoint: 'https://fcm.googleapis.com/fcm/send/a1', keys: { ...keys, auth: 'aa' } }).error);
  assert.ok(subscribe(chi, { endpoint: 'https://fcm.googleapis.com/fcm/send/a1', keys }).ok);
  const say = (me, to, text) => { tick(4); return run(chat, 'POST /api/dm/send', me, { toUserId: to, text }); };
  const pair = (me, peerId, act, more = {}) => { tick(4); return run(chat, 'POST /api/dm/pair', me, { peerId, act, ...more }); };
  C.away = false; say(an, chi, 'đang mở thì thôi'); await settle();
  assert.equal(out.length, 0, 'đang mở Tụ Bàn thì không đẩy');
  C.away = true; say(an, chi, 'về chơi đi'); await settle();
  assert.deepEqual([open(out[0].init.body).body, open(out[0].init.body).channel, /^vapid t=.+, k=/.test(out[0].init.headers.Authorization)], ['về chơi đi', `dm:${an}`, true]);
  // Nút trên thông báo: trả lời, thích bằng vé, vé của người khác hay vé sửa thì hỏng
  {
    const { icon, ticket } = open(out[0].init.body);
    assert.match(icon, /^\/assets\/games\/loan-bien\/roles\/role_deputy\.webp$/);
    const act = (body) => { tick(5); try { return chat.routes['POST /api/push/act'].run({ body, rooms }); } catch (e) { return { status: e.status }; } };
    assert.equal(act({ ticket, act: 'reply', text: 'ok 9h' }).text, 'ok 9h');
    assert.deepEqual([last(A, 'dm_received').message.text, last(A, 'dm_received').sender.id, last(A, 'dm_seen').by], ['ok 9h', chi, chi]);
    assert.equal(act({ ticket, act: 'like' }).text, '👍');
    const forged = Buffer.from(JSON.stringify({ u: binh, c: `dm:${an}`, e: Date.now() + 1e6 })).toString('base64url');
    for (const bad of ['', 'a.b', `${forged}.${ticket.split('.')[1]}`]) assert.equal(act({ ticket: bad, act: 'like' }).status, 401);
    out.length = 0; C.away = true;
  }
  assert.match(pair(la, chi, 'ask').error, /bạn bè/);
  assert.deepEqual(pair(an, chi, 'ask').pair, { state: 'asked', mine: true, since: null, tone: 'rose', vanish: false });
  assert.match(pair(an, chi, 'accept').error, /đồng ý/, 'không tự đồng ý thay được');
  assert.equal(pair(chi, an, 'accept').pair.state, 'on');
  await settle(); out.length = 0;
  say(an, chi, 'bí mật'); await settle();
  assert.equal(open(out[0].init.body).body, 'Bạn có tin nhắn mới', 'thông báo không lộ nội dung');
  assert.equal(mails(chi).find((m) => m.kind === 'dm').body, 'Bạn có tin nhắn mới.');
  assert.equal(pair(chi, an, 'set', { tone: 'night', vanish: true }).pair.vanish, true);
  say(an, chi, 'mai là hết');
  const texts = () => hubStore.getDirectMessages(chi, an, 100).map((m) => m.text);
  assert.ok(texts().includes('mai là hết'));
  tick(86_400_000 + 5);
  assert.deepEqual([texts().includes('mai là hết'), texts().includes('bí mật'), hubStore.sweepVanished()], [false, true, 1]);
  assert.equal(pair(an, chi, 'end').pair, null);
  assert.equal(hubStore.getDmConversations(an).find((c) => c.peerId === chi).lastMessage.text, 'đã đóng Góc hẹn hò');
  say(chi, an, 'thấy chưa'); C.inbox.length = 0;
  run(chat, 'GET /api/dm/messages', an, { peerId: chi });
  assert.equal(last(C, 'dm_seen').by, an, 'người gửi biết đã xem');
  status = 410; await settle(); C.away = true; say(an, chi, 'máy đã gỡ'); await settle(); await settle();
  assert.equal(db.pushSubs.length, 0, 'máy gỡ quyền thì tự bỏ khỏi danh sách');
  C.away = false;
  console.log('✓ Góc hẹn hò: hai bên đồng ý, giấu nội dung, tin tự biến mất. Thông báo đẩy: đúng mẫu RFC, chỉ gửi khi vắng');
}
console.log('✓ Hòm thư: gộp tin cùng người, đánh dấu, xóa đúng của mình');
process.exit(0);
