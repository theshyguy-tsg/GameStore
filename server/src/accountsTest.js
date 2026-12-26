/** Kiểm tài khoản Google, gộp khách, giờ chơi và cấp theo trò trên kho dữ liệu tạm: node server/src/accountsTest.js */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'tuban-accounts-'));
process.env.TUBAN_DB = path.join(DIR, 'test.sqlite');
for (const k of ['GOOGLE_CLIENT_ID', 'GOOGLE_CLIENT_ID_ANDROID', 'GOOGLE_CLIENT_ID_IOS']) process.env[k] = 'off'; // không dùng mã thật trong login.json
delete process.env.NODE_ENV;
const { store } = await import('./db/store.js');
const { hubStore: hub } = await import('./db/hubStore.js');
const { allowsTypedEmail } = await import('./api/account.js');
const { verifyGoogleAccessToken, verifyGoogleIdToken } = await import('./mail/gmailService.js');
const { checkHandle, checkName } = await import('./profile/identity.js');
const { getContent } = await import('./content/hubContent.js');
const { addPlayTime, claimDaily, leaderboard, playLevel, vnDay } = await import('./progression.js');
const { PlayClock } = await import('./playClock.js');
const { checkMissions } = await import('../../studio/adminStore.js');
const { getAudience } = await import('../../studio/audienceStore.js');

const user = (r) => hub.db.users.find((u) => u.id === r.account.user.id);
const google = (email, more = {}) => user(hub.findOrCreateGoogleUser({ email, name: 'Người thật', sub: `sub-${email}`, verified: true, ...more }));
const guest = (name) => user(hub.findOrCreateGuest(name));
const match = (...people) => hub.recordMatch({ roomCode: 'T', gameId: 'loan_bien', expansions: [], winnerTeam: 'law', winnerLabel: '', rounds: 1, startedAt: new Date(Date.now() - 600_000).toISOString(),
  players: [...people.map((u, i) => ({ userId: u.id, name: 'x', role: i ? 'bandit' : 'marshal', alive: true, hp: 1 })), { name: 'Máy 1', isBot: true, role: 'bandit' }] });

async function run() {
  // Gõ email chỉ dùng được trên chính máy chạy game
  const req = (headers, remoteAddress = '127.0.0.1') => ({ headers, socket: { remoteAddress } });
  assert.equal(allowsTypedEmail(req({ host: 'localhost:8080' })), true);
  assert.equal(allowsTypedEmail(req({ host: 'loanbien.k3mdenz.site', 'cf-connecting-ip': '1.2.3.4' })), false);
  assert.equal(allowsTypedEmail(req({ host: 'localhost:8080', 'cf-ray': 'x' })), false);
  assert.equal(allowsTypedEmail(req({ host: 'loanbien.k3mdenz.site' })), false);
  assert.equal(allowsTypedEmail(req({ host: 'localhost:8080' }, '192.168.1.9')), false);
  await assert.rejects(verifyGoogleIdToken('x'), /chưa được bật/);
  process.env.GOOGLE_CLIENT_ID = 'web'; process.env.GOOGLE_CLIENT_ID_ANDROID = 'android';
  assert.equal(allowsTypedEmail(req({ host: 'localhost:8080' })), false);
  const realFetch = globalThis.fetch;
  const ticket = (more) => { globalThis.fetch = async () => ({ ok: true, json: async () => ({ aud: 'web', iss: 'https://accounts.google.com', email_verified: 'true', email: 'A@gmail.com', sub: '1', ...more }) }); return verifyGoogleIdToken('t'); };
  assert.equal((await ticket({ aud: 'android' })).email, 'a@gmail.com');
  await assert.rejects(ticket({ aud: 'app-khac' }), /không phải của Tụ Bàn/);
  await assert.rejects(ticket({ iss: 'evil' }), /Google cấp/);
  await assert.rejects(ticket({ email_verified: 'false' }));
  // Vé của nút riêng: cũng phải cấp cho đúng ứng dụng, tên lấy từ đúng người đó
  const popup = (info, me = {}) => { globalThis.fetch = async (url) => ({ ok: true, json: async () => (String(url).includes('tokeninfo') ? { aud: 'web', email_verified: 'true', email: 'B@gmail.com', sub: '2', ...info } : { sub: '2', name: 'Bình', ...me }) }); return verifyGoogleAccessToken('t'); };
  assert.deepEqual(await popup({}), { sub: '2', email: 'b@gmail.com', name: 'Bình', picture: null });
  assert.equal((await popup({}, { sub: '3', name: 'Người khác' })).name, 'b');
  await assert.rejects(popup({ aud: 'app-khac' }), /không phải của Tụ Bàn/);
  await assert.rejects(popup({ email_verified: 'false' }));
  await assert.rejects(popup({ email: '' }));
  const { cleanDoc } = await import('./content/hubSchema.js');
  assert.equal(cleanDoc('login', { web: ' 12-ab.apps.googleusercontent.com ' }).web, '12-ab.apps.googleusercontent.com');
  assert.throws(() => cleanDoc('login', { web: 'GOCSPX-bimat' }), /Client secret/);
  globalThis.fetch = realFetch;
  console.log('✓ Chỉ nhận vé do Google cấp cho đúng ứng dụng, không nhận email gõ tay từ ngoài');

  // Ai đó gõ trước Gmail của người khác: chủ thật vào thì phiên cũ bị đóng
  const fake = hub.findOrCreateGoogleUser({ email: 'chu@gmail.com', name: 'x' });
  const owner = google('chu@gmail.com');
  assert.equal(owner.id, fake.account.user.id);
  assert.equal(hub.getUserByToken(fake.token), null);
  assert.equal(google('ten-moi@gmail.com', { sub: 'sub-chu@gmail.com' }).id, owner.id, 'đổi Gmail thì vẫn là tài khoản cũ');
  console.log('✓ Nhận người theo mã Google, đóng phiên chưa xác minh');

  // Hạng: khách không có mặt, đánh với máy không tính
  const [an, binh, khach] = [google('an@gmail.com'), google('binh@gmail.com'), guest('Khách')];
  assert.equal(match(an).players[0].reward.unranked, 'bots');
  assert.equal(match(an, khach).ranked, false);
  assert.deepEqual(an.ranks, {});
  const m = match(an, binh, khach);
  assert.deepEqual([m.ranked, m.seconds, m.players[2].reward.unranked], [true, 600, 'guest']);
  assert.deepEqual(khach.ranks, {});
  khach.ranks = { loan_bien: { elo: 1300, wins: 9, gamesPlayed: 9 } }; // điểm khách từ bản cũ
  assert.deepEqual(leaderboard(hub, { viewerId: khach.id }).entries.map((e) => e.userId), [an.id, binh.id]);
  assert.equal(leaderboard(hub, { viewerId: khach.id }).me, null);
  console.log('✓ Bảng xếp hạng chỉ có tài khoản Google, trận với máy không tính điểm');

  // Cấp theo giờ
  const H = 3600;
  const L = getContent('levels');
  assert.deepEqual([L.minutesPerLevel, L.slowFromLevel, L.slowMinutesPerLevel], [60, 20, 120]);
  assert.deepEqual([0, H - 1, H, 19.5 * H, 20 * H, 21.9 * H, 22 * H, 30 * H].map((s) => playLevel(s).level), [0, 0, 1, 19, 20, 20, 21, 25]);
  assert.deepEqual(playLevel(21 * H), { level: 20, into: H, need: 2 * H });
  addPlayTime(hub, an.id, 'loan_bien', 3 * H); addPlayTime(hub, an.id, 'ma_soi', H / 2);
  const games = hub.getAccount(an.id).user.games;
  assert.deepEqual(games.map((g) => [g.gameId, g.level]), [['loan_bien', 3], ['ma_soi', 0]]);
  assert.ok(hub.db.userAchievements.some((x) => x.userId === an.id && x.achievementId === 'ach_hours_1'));
  assert.ok(hub.getNotifications(an.id).some((n) => n.title === 'Loạn Biển lên cấp 3'));
  console.log('✓ 1 giờ một cấp, từ cấp 20 là 2 giờ, mỗi trò tính riêng');

  // Đồng hồ: chỉ chạy khi đang nối mạng và trận đang diễn ra
  const clock = new PlayClock(hub);
  const p = { id: binh.id, userId: binh.id, client: {} };
  const room = { code: 'T', gameId: 'loan_bien', players: [p, { id: 'bot_1', client: null }], engine: { phase: 'play' }, opening: {} };
  const back = (s) => { for (const r of clock.running.values()) r.since -= s * 1000; };
  clock.startRoom(room); assert.equal(clock.running.size, 0, 'đang xem bài thì chưa tính');
  room.opening = null; clock.startRoom(room); back(90); clock.start(room, p); clock.commit(); back(30); clock.stop(room, p.id);
  assert.equal(Math.round(binh.play.loan_bien), 120);
  clock.stop(room, p.id); p.client = null; clock.startRoom(room); assert.equal(clock.running.size, 0);
  console.log('✓ Đồng hồ giờ chơi không tính lúc xem bài và lúc mất mạng');

  // Gộp khách
  const k1 = guest('K1');
  const token = hub.createSession(k1.id).token;
  match(binh, k1); addPlayTime(hub, k1.id, 'loan_bien', 600); claimDaily(hub, k1.id);
  const up = hub.upgradeGuestToGoogle(k1.id, { email: 'k1@gmail.com', name: 'K1', sub: 'k1', verified: true });
  assert.equal(up.account.user.id, k1.id);
  assert.equal(hub.getUserByToken(token), null);
  assert.equal(hub.getUserByToken(up.token).user.authProvider, 'google');
  const k2 = guest('K2');
  match(binh, k2); addPlayTime(hub, k2.id, 'loan_bien', 1200); claimDaily(hub, k2.id); claimDaily(hub, an.id);
  hub.sendFriendRequest(k2.id, binh.username);
  const before = { coins: an.coins, games: an.gamesPlayed, play: an.play.loan_bien, k: k2.coins };
  assert.equal(hub.upgradeGuestToGoogle(k2.id, { email: 'an@gmail.com', name: 'An', sub: 'sub-an@gmail.com', verified: true }).account.user.id, an.id);
  assert.deepEqual([an.coins, an.gamesPlayed, an.play.loan_bien], [before.coins + before.k - 500, before.games + 1, before.play + 1200]);
  assert.equal(JSON.stringify(Object.values(store.db)).includes(`"userId":"${k2.id}"`), false, 'còn sót dòng của khách đã gộp');
  assert.equal(hub.db.userDays.filter((d) => d.userId === an.id && d.day === vnDay()).length, 1);
  assert.equal(hub.getFriendsData(an.id).outgoing.length, 1);
  store.saveAll();
  assert.deepEqual(checkMissions().report.checks.filter((c) => c.errors.length), []);
  const empty = guest('Rỗng'); const c0 = an.coins;
  hub.upgradeGuestToGoogle(empty.id, { email: 'an@gmail.com', sub: 'sub-an@gmail.com', verified: true });
  assert.equal(an.coins, c0, 'mở tài khoản khách trống rồi gộp mà vẫn được xu');
  console.log('✓ Khách đăng nhập Google giữ đủ trận, giờ, bạn bè; sổ xu vẫn khớp, không gom được xu tặng');

  // Luật tên và sửa hồ sơ
  const ok = (v) => !checkName(v).error;
  assert.deepEqual(['Mây', 'Nguyễn Văn Ân', "O'Neil", 'Máy bay'].map(ok), [true, true, true, true]);
  assert.deepEqual(['A', 'x'.repeat(21), 'Hệ Thống', 'he_thong', 'Admin 1', 'Máy 2', 'a@b.com', 'vao web.xyz', '0912 345 678', '\u200b\u200b', '...'].map(ok), Array(11).fill(false));
  assert.deepEqual(['an_9', 'AN_9', '@an9', '12345', 'admin', 'guest_1', 'ân'].map((v) => !checkHandle(v).error), [true, true, true, false, false, false, false]);
  const fails = (id, body, field) => assert.equal(hub.updateProfile(id, body).field, field, JSON.stringify(body));
  const was = JSON.stringify(hub.getAccount(an.id));
  fails(an.id, { displayName: 'Tên Mới', username: 'x' }, 'username');
  assert.equal(JSON.stringify(hub.getAccount(an.id)), was, 'một ô sai mà ô kia vẫn bị đổi');
  fails(an.id, { avatarId: 'custom:/assets/uploads/cua-nguoi-khac.png' }, 'avatarId');
  hub.updateProfile(an.id, { displayName: '  An   Nhiên ', username: 'an_nhien', bio: 'Chào' });
  assert.deepEqual([hub.getAccount(an.id).profile.displayName, an.username], ['An Nhiên', 'an_nhien']);
  fails(an.id, { username: 'an_nhien_2' }, 'username');
  fails(binh.id, { username: 'an_nhien' }, 'username');
  const le = guest('Khách lẻ');
  hub.updateProfile(le.id, { displayName: 'Khách quen' });
  assert.equal(hub.getAccount(le.id).profile.displayName, 'Khách quen');
  fails(le.id, { username: 'khachquen' }, 'username');
  console.log('✓ Luật tên, mã @, ảnh đại diện; một ô sai thì không ô nào bị đổi');

  // Tạo người chơi: Gmail không lộ ra ngoài, một ô sai thì không ghi gì, chỉ làm được một lần
  const moi = google('tran.thi.moi@gmail.com', { name: 'Trần Thị Mới' });
  const tam = hub.getAccount(moi.id);
  assert.deepEqual([tam.user.setup.name, /^nguoi_choi_\d+$/.test(tam.user.username), tam.profile.displayName.startsWith('Người chơi ')], ['Trần Thị Mới', true, true]);
  assert.equal(JSON.stringify([tam.user.username, tam.profile]).includes('moi'), false, 'tên hoặc Gmail lộ ra trước khi người chơi chọn');
  assert.equal(hub.checkIdentity(moi.id, { displayName: 'An Nhiên' }).username, undefined);
  const seen = hub.checkIdentity(moi.id, { displayName: 'An Nhiên', username: '' }).username;
  assert.match(seen.error, /@an_nhien đã có người dùng/); assert.equal(seen.suggest.length, 3);
  assert.equal(hub.checkIdentity(moi.id, { username: seen.suggest[0] }).username.value, seen.suggest[0]);
  const half = JSON.stringify(hub.getAccount(moi.id));
  for (const [body, field] of [
    [{ displayName: 'Mới', username: 'an_nhien' }, 'username'], [{ displayName: 'Mới' }, 'username'], [{ displayName: 'địt', username: 'moi_9' }, 'displayName'],
    [{ displayName: { a: 1 }, username: 'moi_9' }, 'displayName'], [{ displayName: 'Mới', username: 'moi_9', avatarId: 'custom:/x.png' }, 'avatarId'],
  ]) assert.equal(hub.completeSetup(moi.id, body).field, field, JSON.stringify(body));
  assert.equal(JSON.stringify(hub.getAccount(moi.id)), half);
  assert.equal(hub.completeSetup(moi.id, { displayName: ' Mới  Toanh ', username: '@Moi_9', avatarId: 'base_iron_bart' }).user.username, 'moi_9');
  assert.deepEqual([hub.getAccount(moi.id).profile.displayName, hub.getAccount(moi.id).user.setup], ['Mới Toanh', undefined]);
  assert.match(hub.completeSetup(moi.id, { displayName: 'Lần hai', username: 'moi_10' }).error, /đã tạo xong/);
  assert.equal(hub.updateProfile(moi.id, { username: 'moi_11' }).user?.username, 'moi_11', 'lần chọn đầu không tính vào hạn 14 ngày');
  assert.equal(google('tran.thi.moi@gmail.com').id, moi.id);
  assert.equal(hub.getAccount(moi.id).user.setup, undefined, 'người cũ vào lại mà bị hỏi tên');
  assert.equal(new Set(Array.from({ length: 60 }, () => guest('Đông').username)).size, 60);
  assert.deepEqual(['Lon Ton', 'Du Mèo', 'Edit Me', 'Buổi Sáng'].map(ok), Array(4).fill(true));
  assert.deepEqual(['Đ ị t', 'f.u.c.k', 'xXfuckXx', 'Óc Chó'].map(ok), Array(4).fill(false));
  console.log('✓ Tạo người chơi: kiểm hết rồi mới ghi, gợi ý mã còn trống, không lộ Gmail');

  // Avatar mặc định: hai mươi người mới là hai mươi mặt khác nhau, máy dùng bộ riêng, ảnh cũ vẫn giữ được
  { const { PEOPLE, BOTS, pickFace } = await import('./profile/avatars.js'); const fs2 = await import('node:fs'); assert.equal(PEOPLE.length, 20); assert.equal(new Set([...PEOPLE.map((p) => p.id), ...BOTS]).size, 26);
    for (const id of [...PEOPLE.map((p) => p.id), ...BOTS]) assert.ok(fs2.existsSync(new URL(`../../web-preview/assets/platform/avatars/${id}.webp`, import.meta.url)), id);
    const used = []; for (let i = 0; i < 40; i += 1) used.push(pickFace(used)); assert.equal(new Set(used.slice(0, 20)).size, 20); assert.equal(new Set(used.slice(20)).size, 20);
    const a = guest('Mặt Mới'); assert.ok(PEOPLE.some((p) => p.id === hub.getAccount(a.id).profile.avatarId)); assert.equal(hub.updateProfile(a.id, { avatarId: 'av_rong' }).error, undefined); assert.equal(hub.updateProfile(a.id, { avatarId: 'av_navy_01' }).error, undefined); assert.equal(hub.updateProfile(a.id, { avatarId: 'av_khong_co' }).field, 'avatarId'); }
  // Đồ đang mặc: chỉ ai đeo khung hay biển tên khác đồ phát sẵn mới có trong bảng gửi cho mọi máy
  assert.equal(hub.lookOf({ frameId: 'fr_teal_wave', nameplateId: 'np_default' }), null); assert.deepEqual(hub.lookOf({ frameId: 'tb_frame_trang' }), { frame: 'tb_frame_trang', plate: '' }); assert.ok(hub.looksRoster());
  console.log('✓ Avatar mặc định khác nhau, người và máy không lẫn');

  // Lệnh từ Studio có tác dụng thật, mỗi việc chỉ làm một lần
  const { applyModerationAction: order, getPlayersOverview } = await import('../../studio/moderationStore.js');
  const { barOf, muteText, sync } = await import('./moderation.js');
  const of = (id) => getPlayersOverview().players.find((x) => x.id === id);
  const push = (body) => { store.saveAll(); order(body); sync(); store.saveAll(); };
  const had = moi.coins;
  const adjust = (currency, delta) => push({ action: 'adjust_currency', userId: moi.id, currency, delta, reason: 'Thử' });
  adjust('gold', 300); adjust('gem', 5); adjust('sapphire', 2); adjust('gold', -999999);
  push({ action: 'warn', userId: moi.id, reason: 'Nói lời hay' });
  assert.deepEqual([of(moi.id).coins, of(moi.id).gem, of(moi.id).sapphire], [had + 300, 5, 2]);
  assert.deepEqual(of(moi.id).adjusts.map((x) => x.state), ['Số dư không đủ.', 'ok', 'ok', 'ok']);
  assert.equal(hub.getNotifications(moi.id).filter((n) => n.body === 'Nói lời hay').length, 1);
  push({ action: 'mute', userId: moi.id, duration: '1h', reason: 'Ồn' }); assert.match(muteText(moi.id), /khóa chat.*Ồn/);
  push({ action: 'unmute', userId: moi.id }); assert.equal(muteText(moi.id), '');
  push({ action: 'ban', userId: moi.id, duration: '7d', reason: 'Thử' }); assert.equal(barOf({ userId: moi.id }).reason, 'Thử');
  push({ action: 'unban', userId: moi.id }); assert.equal(barOf({ userId: moi.id }), null);
  push({ action: 'ban_ip', ip: '203.0.113.9', duration: 'perm', reason: 'Thử' });
  assert.deepEqual([barOf({ ip: '203.0.113.9' }).kind, barOf({ ip: '127.0.0.1' })], ['ip', null]);
  push({ action: 'rename', userId: moi.id, reason: 'Tên giả danh' });
  assert.deepEqual([hub.getAccount(moi.id).user.setup.nameOnly, of(moi.id).setup, of(moi.id).rename.state], [true, 'rename', 'ok']);
  assert.equal(hub.completeSetup(moi.id, { displayName: 'Tên Lành', username: 'bi_bo_qua' }).user.username, 'moi_11', 'đặt lại tên thì mã @ giữ nguyên');
  assert.equal(moi.coins, had + 300, 'lệnh cũ bị làm lại');
  assert.throws(() => order({ action: 'ban', userId: 'khong-co', reason: 'x' }), /Không tìm thấy/);
  const quanLy = google('quanly@example.com'); quanLy.role = 'admin'; store.saveAll();
  assert.throws(() => order({ action: 'ban', userId: quanLy.id, reason: 'x' }), /chủ sở hữu/);
  hub.recordLoginAudit(moi.id, 'google', { ip: '203.0.113.20', userAgent: 'may thu' }); store.saveAll();
  assert.equal(of(moi.id).lastIp, '203.0.113.20');
  console.log('✓ Cấm, khóa chat, nhắc nhở, cộng trừ tiền, đặt lại tên từ Studio có tác dụng và không làm hai lần');

  // Trang Người dùng trong Studio đọc đúng các dòng vừa ghi, không lộ email
  store.saveAll();
  const a = getAudience({ days: 7 }).report;
  assert.equal(a.accounts.google, hub.db.users.filter((u) => u.authProvider === 'google').length);
  assert.equal(a.accounts.guest, hub.db.users.filter((u) => u.authProvider === 'guest').length);
  assert.equal(a.games.find((g) => g.gameId === 'loan_bien').seconds, Math.round(hub.db.userDays.reduce((n, d) => n + (d.games.loan_bien?.seconds || 0), 0)));
  assert.equal(JSON.stringify(a).includes('@gmail.com'), false);
  console.log('✓ Trang Người dùng khớp số liệu gốc');
}

let code = 0;
try { await run(); } catch (err) { code = 1; console.error('✗', err.message, err.stack.split('\n').slice(1, 4).join('\n')); }
store.close();
try { fs.rmSync(DIR, { recursive: true, force: true }); } catch { /* Windows còn giữ file, hệ thống tự dọn thư mục tạm */ }
process.exit(code);
