/** Kiểm nhiệm vụ, thưởng, bậc hạng và trang Kiểm tra trong Studio trên kho dữ liệu tạm: node server/src/missionsTest.js */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'tuban-missions-'));
process.env.TUBAN_DB = path.join(DIR, 'test.sqlite');
const { store } = await import('./db/store.js');
const { hubStore: hub } = await import('./db/hubStore.js');
const { getContent, guideSlugs } = await import('./content/hubContent.js');
const { cleanDoc, ACHIEVEMENT_KINDS, QUEST_KINDS } = await import('./content/hubSchema.js');
const { STAT_KEYS, claimDaily, claimQuest, leaderboard, missionsView, rankOf, splitRanks, tierOf, vnDay } = await import('./progression.js');
const { checkMissions } = await import('../../studio/adminStore.js');

const DAY = 86_400_000;
const M = getContent('missions');
const newUser = (name) => { hub.findOrCreateGuest(name); return Object.assign(hub.db.users.at(-1), { authProvider: 'google' }); };
const mate = newUser('Bạn chơi'); // trận chỉ tính hạng khi có từ hai người thật
const played = (u, won, gameId) => hub.recordMatch({ roomCode: 'TEST', gameId, expansions: [], winnerTeam: 'law', winnerLabel: 'Hải quân', rounds: 3, players: [
  { userId: u.id, name: 'x', role: won ? 'marshal' : 'bandit', character: { name: 'Wild Willy' }, alive: won, hp: 1 },
  { userId: mate.id, name: 'y', role: won ? 'bandit' : 'marshal', character: { name: 'Bart' }, alive: !won, hp: 0 },
  { name: 'Bot', isBot: true, role: 'bandit', character: { name: 'Bot' }, alive: false, hp: 0 }] });
const failures = () => { store.saveAll(); return checkMissions().report.checks.filter((c) => c.errors.length).map((c) => c.label); };

function run() {
  for (const n of ['missions', 'ranks', 'levels', 'ui', ...guideSlugs().map((s) => `guide.${s}`)]) assert.deepEqual(cleanDoc(n, getContent(n)), getContent(n), n);
  const keys = (list) => (Array.isArray(list) ? list.map((x) => (Array.isArray(x) ? x[0] : x)) : Object.keys(list)).sort();
  assert.deepEqual(keys(QUEST_KINDS), [...STAT_KEYS.day].sort());
  assert.deepEqual(keys(ACHIEVEMENT_KINDS), [...STAT_KEYS.life].sort());
  assert.throws(() => cleanDoc('missions', { ...M, daily: ['x'] }));
  console.log('✓ Nội dung hợp lệ, cách đếm khớp với bản mô tả');

  // Điểm danh đủ 7 ngày: giả lập bằng cách lùi lượt nhận về một ngày
  const a = newUser('An');
  const backDate = () => { for (const c of hub.db.dailyClaims) if (c.userId === a.id) { const old = c.dateKey; c.dateKey = vnDay(Date.parse(old) - DAY); hub.db.walletLedger.find((l) => l.userId === a.id && l.refId === old).refId = c.dateKey; } };
  const got = [];
  for (let i = 0; i < 8; i += 1) { if (i) backDate(); const r = claimDaily(hub, a.id); assert.ok(!r.error, r.error); got.push(hub.db.dailyClaims.at(-1).rewardCoins); }
  assert.deepEqual(got, [...M.daily, M.daily[0]]);
  assert.ok(claimDaily(hub, a.id).error);
  console.log('✓ Điểm danh trả đúng cả ngày 7, mỗi ngày một lần');
  backDate(); backDate();
  assert.deepEqual([missionsView(hub, a.id).daily.streak, missionsView(hub, a.id).daily.day], [0, 1]);
  console.log('✓ Bỏ một ngày thì chuỗi về đầu');

  const b = newUser('Bình');
  const quest = M.quests.find((q) => q.kind === 'play' && q.target === 1);
  assert.ok(claimQuest(hub, b.id, quest.id).error, 'chưa chơi mà nhận được');
  assert.equal(leaderboard(hub).entries.some((e) => e.userId === b.id), false);
  assert.equal(leaderboard(hub, { viewerId: b.id }).me.rank, null);
  played(b, true);
  const before = b.coins;
  assert.equal(claimQuest(hub, b.id, quest.id).coins, before + quest.rewardCoins);
  assert.ok(claimQuest(hub, b.id, quest.id).error, 'nhận hai lần');
  assert.ok(claimQuest(hub, b.id, 'khong_co').error);
  assert.equal(b.coins, before + quest.rewardCoins);
  assert.equal(leaderboard(hub, { viewerId: b.id }).me.rank, 1);
  console.log('✓ Nhiệm vụ chỉ nhận khi xong và chỉ một lần, chưa đánh trận thì chưa có hạng');

  const c = newUser('Chi');
  hub.recordMatch({ roomCode: 'TEST', expansions: [], winnerTeam: 'law', winnerLabel: 'Hải quân', rounds: 3, players: [b, c].map((u) => ({ userId: u.id, name: 'x', role: 'marshal', character: { name: 'x' }, alive: true, hp: 1 })) });
  const recent = () => hub.getFriendsData(b.id).recent.map((x) => x.id).filter((id) => id !== mate.id);
  assert.deepEqual(recent(), [c.id]); // máy và chính mình không tính
  hub.blockUser(c.id, b.id);
  assert.deepEqual([recent(), hub.searchUsers(c.username, b.id)], [[], []]);
  hub.unblockUser(c.id, b.id);
  hub.sendFriendRequest(b.id, c.username);
  assert.deepEqual(recent(), []);
  console.log('✓ Vừa chơi cùng: bỏ máy, người đã chặn và người đã mời');

  // Điểm hạng tách theo từng trò
  const seaBefore = { ...rankOf(b, 'loan_bien') };
  const total = b.gamesPlayed;
  played(b, true, 'ma_soi');
  assert.deepEqual(rankOf(b, 'loan_bien'), seaBefore, 'trận Ma Sói làm đổi điểm Loạn Biển');
  assert.deepEqual(rankOf(b, 'ma_soi'), { elo: 1000 + M.match.winElo, wins: 1, gamesPlayed: 1 });
  assert.equal(b.gamesPlayed, total + 1);
  assert.match(hub.db.walletLedger.findLast((l) => l.userId === b.id && l.reason.includes('điểm hạng')).reason, /trận Ma Sói/);
  assert.deepEqual(leaderboard(hub, { gameId: 'ma_soi', viewerId: c.id }).entries.map((e) => e.userId), [b.id, mate.id]);
  assert.equal(leaderboard(hub, { gameId: 'ma_soi', viewerId: c.id }).me.rank, null);
  assert.deepEqual(leaderboard(hub, { viewerId: b.id }).mine.map((m) => m.gameId).sort(), ['loan_bien', 'ma_soi']);
  for (const odd of ['__proto__', 'constructor', 'khong_co']) assert.equal(leaderboard(hub, { gameId: odd, viewerId: b.id }).ranked, 0);
  const legacy = [{ elo: 976, wins: 1, gamesPlayed: 5 }, { gamesPlayed: 0 }, { ranks: {}, gamesPlayed: 0 }];
  assert.equal(splitRanks(legacy), 2);
  assert.deepEqual(legacy, [{ wins: 1, gamesPlayed: 5, ranks: { loan_bien: { elo: 976, wins: 1, gamesPlayed: 5 } } }, { gamesPlayed: 0, ranks: {} }, { ranks: {}, gamesPlayed: 0 }]);
  assert.equal(splitRanks(legacy), 0);
  console.log('✓ Mỗi trò một điểm hạng riêng, điểm cũ chuyển nguyên sang Loạn Biển');

  // Hẹn báo ra mắt: chỉ báo khi trò chơi được, và chỉ báo một lần
  hub.updateSettings(c.id, { followGames: ['ma_soi', 'bai_thu', 'ma_soi', '<x>'] });
  const launches = () => hub.db.notifications.filter((x) => x.userId === c.id && x.kind === 'launch').length;
  const openGame = (isPlayable) => hub.announceLaunches([{ id: 'ma_soi', name: 'Ma Sói', isPlayable }]);
  openGame(false); assert.equal(launches(), 0);
  openGame(true); openGame(true); assert.equal(launches(), 1);
  assert.deepEqual(hub.db.settings.find((x) => x.userId === c.id).followGames, ['bai_thu']);
  console.log('✓ Hẹn báo ra mắt gửi đúng một thư');

  const { tiers } = getContent('ranks');
  tiers.forEach((t, i) => { assert.equal(tierOf(t.minElo).id, t.id); if (i) assert.equal(tierOf(t.minElo - 1).id, tiers[i - 1].id); });
  console.log('✓ Bậc hạng đúng ở mọi mốc');

  // Trang Kiểm tra: sạch thì im, sai chỗ nào báo đúng chỗ đó
  assert.deepEqual(failures(), []);
  b.coins += 7;
  assert.deepEqual(failures(), ['Số dư ví khớp dòng cuối trong sổ']);
  b.coins -= 7;
  hub.db.questClaims.at(-1).rewardCoins += 1;
  assert.deepEqual(failures(), ['Nhiệm vụ ngày khớp sổ xu']);
  hub.db.questClaims.at(-1).rewardCoins -= 1;
  hub.db.dailyClaims.push({ userId: b.id, dateKey: vnDay(), rewardCoins: 150, claimedAt: new Date().toISOString() });
  assert.deepEqual(failures(), ['Điểm danh khớp sổ xu']);
  console.log('✓ Trang Kiểm tra nhiệm vụ bắt đúng chỗ sai');
}

let code = 0;
try { run(); } catch (err) { code = 1; console.error('✗', err.message, err.stack.split('\n').slice(1, 4).join('\n')); }
store.close();
try { fs.rmSync(DIR, { recursive: true, force: true }); } catch { /* Windows còn giữ file, hệ thống tự dọn thư mục tạm */ }
process.exit(code);
