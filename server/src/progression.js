/**
 * Tiến trình của người chơi: điểm danh, nhiệm vụ ngày, thành tựu, thưởng sau trận và bảng xếp hạng.
 *
 * Ba thước đo, mỗi thứ một việc (chi tiết ở docs/PROGRESSION.md):
 *   - Cấp của từng trò: `user.play[gameId]` là số giây đã chơi, playLevel() đổi ra cấp. Chỉ tăng, khách cũng có.
 *   - Điểm hạng của từng trò: `user.ranks[gameId] = { elo, wins, gamesPlayed }`, đọc bằng rankOf(). Chỉ tài khoản
 *     Google, và chỉ trận có đủ người thật (ranks.json, minRanked).
 *   - Kinh nghiệm chung `user.xp`, `user.level`, `user.wins`, `user.gamesPlayed` và xu: của chung mọi trò.
 * Mọi con số và chữ nằm ở shared/data/hub/missions.json và ranks.json (Studio sửa được). File này chỉ có cách đếm.
 * `hub` là kho người chơi (HubStore). Hàm nào cộng xu cũng ghi một dòng vào sổ xu, để trang Kiểm tra trong Studio đối chiếu.
 */
import { getContent } from './content/hubContent.js';
import { gameName } from './gameRegistry.js';

const VN_MS = 7 * 3600_000;
const DAY_MS = 86_400_000;
/** Ngày theo giờ Việt Nam, "2026-12-23". Mọi thứ làm mới lúc 0 giờ Việt Nam. */
export const vnDay = (at = Date.now()) => new Date(new Date(at).getTime() + VN_MS).toISOString().slice(0, 10);
const nextReset = () => (Math.floor((Date.now() + VN_MS) / DAY_MS) + 1) * DAY_MS - VN_MS;

const mine = (m, userId) => m.players?.find((p) => p.userId === userId && !p.isBot);
const captainsIn = (matches, userId) => new Set(matches.map((m) => mine(m, userId)?.characterName).filter(Boolean)).size;
const matchesOf = (hub, userId) => hub.db.matches.filter((m) => mine(m, userId));

/** Nhiệm vụ ngày. Khóa trùng với QUEST_KINDS trong hubSchema.js. */
const DAY_STATS = {
  play: ({ today }) => today.length,
  win: ({ today, userId }) => today.filter((m) => mine(m, userId).won).length,
  daily: ({ claimedToday }) => (claimedToday ? 1 : 0),
  captains: ({ today, userId }) => captainsIn(today, userId),
};
/** Thành tựu trọn đời. Khóa trùng với ACHIEVEMENT_KINDS trong hubSchema.js. */
const LIFE_STATS = {
  play: (u) => u.gamesPlayed || 0,
  win: (u) => u.wins || 0,
  streak: (u, hub) => streakOf(hub, u.id),
  coins: (u) => u.coins || 0,
  level: (u) => u.level || 1,
  friends: (u, hub) => friendIdsOf(hub, u.id).length,
  captains: (u, hub) => captainsIn(matchesOf(hub, u.id), u.id),
  google: (u) => (isMember(u) ? 1 : 0),
  hours: (u) => Math.floor(totalPlay(u) / 3600),
  gameLevel: (u) => Math.max(0, ...Object.values(u.play || {}).map((s) => playLevel(s).level)),
};
export const STAT_KEYS = { day: Object.keys(DAY_STATS), life: Object.keys(LIFE_STATS) };

/** Tài khoản có danh tính thật. Khách chơi được mọi trò nhưng không có hạng. */
export const isMember = (u) => u?.authProvider === 'google';

/* ---------- Giờ chơi và cấp của từng trò ---------- */
export const totalPlay = (u) => Object.values(u?.play || {}).reduce((sum, s) => sum + s, 0);

/** Số giây đã chơi -> { level, into, need }: đang ở cấp nào, đã được bao nhiêu giây trên đường lên cấp kế. */
export function playLevel(seconds = 0) {
  const { minutesPerLevel, slowFromLevel, slowMinutesPerLevel } = getContent('levels');
  const fast = minutesPerLevel * 60;
  const slow = slowMinutesPerLevel * 60;
  const turn = fast * slowFromLevel; // tổng số giây để chạm mốc lên chậm
  const [base, from, need] = seconds < turn ? [0, 0, fast] : [slowFromLevel, turn, slow];
  return { level: base + Math.floor((seconds - from) / need), into: Math.floor((seconds - from) % need), need };
}

/** Giờ chơi của một người ở mọi trò, nhiều nhất trước. */
export const playOf = (user) => Object.entries(user?.play || {})
  .map(([gameId, seconds]) => ({ gameId, seconds: Math.round(seconds), ...playLevel(seconds) }))
  .sort((a, b) => b.seconds - a.seconds);

/** Đồng hồ (playClock.js) gọi mỗi khi một quãng chơi khép lại. Đây là chỗ duy nhất cộng giờ chơi. */
export function addPlayTime(hub, userId, gameId, seconds) {
  const user = hub.db.users.find((u) => u.id === userId);
  if (!user || !(seconds > 0)) return null;
  const before = playLevel(user.play?.[gameId]).level;
  user.play = { ...user.play, [gameId]: Math.round(((user.play?.[gameId] || 0) + seconds) * 10) / 10 };
  dayOf(hub, user, gameId).seconds += seconds;
  const { level } = playLevel(user.play[gameId]);
  if (level > before) hub.addNotification(userId, { kind: 'level', title: `${gameName(gameId)} lên cấp ${level}`, body: `Bạn đã chơi ${Math.floor(user.play[gameId] / 3600)} giờ trò này.`, data: { gameId, level, hours: Math.floor(user.play[gameId] / 3600) } });
  evaluateAchievements(hub, userId);
  hub._save();
  return level;
}

/** Dòng số liệu của một người trong một ngày (bảng user_days), kèm phần của một trò. Studio đọc bảng này. */
export function dayOf(hub, user, gameId = null) {
  const day = vnDay();
  let row = hub.db.userDays.findLast((d) => d.day === day && d.userId === user.id);
  if (!row) {
    row = { day, userId: user.id, guest: !isMember(user), online: 0, hours: [], games: {} };
    hub.db.userDays.push(row);
  }
  row.guest = !isMember(user);
  if (!gameId) return row;
  row.games[gameId] ||= { seconds: 0, matches: 0, wins: 0 };
  return row.games[gameId];
}

const friendIdsOf = (hub, userId) => hub.db.friendships
  .filter((f) => f.status === 'accepted' && (f.fromUserId === userId || f.toUserId === userId))
  .map((f) => (f.fromUserId === userId ? f.toUserId : f.fromUserId));

function pay(hub, user, coins, reason, refId) {
  user.coins = (user.coins || 0) + coins;
  hub.addLedgerEntry(user.id, coins, user.coins, reason, refId);
}

/* ---------- Điểm danh ---------- */
/** Bỏ một ngày là chuỗi về đầu. `day` là ô của hôm nay (1 tới 7). */
function dailyState(hub, userId) {
  const { daily } = getContent('missions');
  const today = vnDay();
  const last = hub.db.dailyClaims.filter((c) => c.userId === userId).reduce((max, c) => (c.dateKey > max ? c.dateKey : max), '');
  const claimed = last === today;
  const alive = claimed || last === vnDay(Date.now() - DAY_MS);
  const streak = alive ? hub.db.users.find((u) => u.id === userId)?.streak || 0 : 0;
  const day = ((claimed ? Math.max(streak, 1) - 1 : streak) % daily.length) + 1;
  return {
    claimed,
    streak,
    day,
    rewardCoins: daily[day - 1],
    days: daily.map((coins, i) => ({ day: i + 1, coins, state: i + 1 < day || (i + 1 === day && claimed) ? 'done' : i + 1 === day ? 'today' : 'next' })),
  };
}

/** Số ngày điểm danh liền nhau tính tới hôm nay. */
export const streakOf = (hub, userId) => dailyState(hub, userId).streak;

export function claimDaily(hub, userId) {
  const user = hub.db.users.find((x) => x.id === userId);
  if (!user) return { error: 'Không tìm thấy tài khoản.' };
  const now = dailyState(hub, userId);
  if (now.claimed) return { error: 'Bạn đã điểm danh hôm nay rồi.' };
  const dateKey = vnDay();
  user.streak = now.streak + 1;
  hub.db.dailyClaims.push({ userId, dateKey, rewardCoins: now.rewardCoins, claimedAt: new Date().toISOString() });
  pay(hub, user, now.rewardCoins, `Điểm danh ngày ${dateKey}`, dateKey);
  evaluateAchievements(hub, userId);
  hub._save();
  return { ok: true, coins: user.coins, rewardCoins: now.rewardCoins, streak: user.streak };
}

/* ---------- Nhiệm vụ ngày ---------- */
function questsOf(hub, userId) {
  const dateKey = vnDay();
  const ctx = {
    userId,
    today: userId ? matchesOf(hub, userId).filter((m) => !m.short && vnDay(m.endedAt) === dateKey) : [],
    claimedToday: hub.db.dailyClaims.some((c) => c.userId === userId && c.dateKey === dateKey),
  };
  return getContent('missions').quests.map((q) => {
    const progress = Math.min(DAY_STATS[q.kind](ctx), q.target);
    return { ...q, progress, completed: progress >= q.target, claimed: hub.db.questClaims.some((c) => c.userId === userId && c.dateKey === dateKey && c.questId === q.id) };
  });
}

export function claimQuest(hub, userId, questId) {
  const user = hub.db.users.find((x) => x.id === userId);
  if (!user) return { error: 'Không tìm thấy tài khoản.' };
  const q = questsOf(hub, userId).find((x) => x.id === questId);
  if (!q) return { error: 'Nhiệm vụ này không còn nữa.' };
  if (!q.completed) return { error: 'Bạn chưa hoàn thành nhiệm vụ này.' };
  if (q.claimed) return { error: 'Bạn đã nhận thưởng nhiệm vụ này hôm nay.' };
  const dateKey = vnDay();
  hub.db.questClaims.push({ userId, dateKey, questId: q.id, rewardCoins: q.rewardCoins, claimedAt: new Date().toISOString() });
  pay(hub, user, q.rewardCoins, `Nhiệm vụ: ${q.title}`, `${dateKey}:${q.id}`);
  evaluateAchievements(hub, userId);
  hub._save();
  return { ok: true, coins: user.coins, rewardCoins: q.rewardCoins };
}

/* ---------- Thành tựu ---------- */
/** Mở và trả thưởng các thành tựu vừa đạt. Người gọi tự lưu; trả về danh sách vừa mở. */
export function evaluateAchievements(hub, userId) {
  const user = hub.db.users.find((x) => x.id === userId);
  if (!user) return [];
  const have = new Set(hub.db.userAchievements.filter((a) => a.userId === userId).map((a) => a.achievementId));
  // Xét điều kiện trước rồi mới trả thưởng, để xu thưởng của mục này không tự mở mục khác trong cùng lượt
  const unlocked = getContent('missions').achievements.filter((a) => !have.has(a.id) && LIFE_STATS[a.kind](user, hub) >= a.target);
  for (const a of unlocked) {
    hub.db.userAchievements.push({ userId, achievementId: a.id, rewardCoins: a.rewardCoins, unlockedAt: new Date().toISOString() });
    pay(hub, user, a.rewardCoins, `Thành tựu: ${a.title}`, a.id);
    hub.addNotification(userId, { kind: 'achievement', title: `Mở khóa thành tựu: ${a.title}`, body: a.desc || a.description || 'Phần thưởng đã vào ví của bạn.', data: { coins: a.rewardCoins, achievement: a.title } });
  }
  return unlocked;
}

function achievementsOf(hub, userId) {
  const user = hub.db.users.find((x) => x.id === userId);
  return getContent('missions').achievements.map((a) => {
    const rec = hub.db.userAchievements.find((x) => x.userId === userId && x.achievementId === a.id);
    const progress = rec ? a.target : Math.min(user ? LIFE_STATS[a.kind](user, hub) : 0, a.target);
    return { ...a, progress, unlocked: Boolean(rec), unlockedAt: rec?.unlockedAt || null };
  });
}

/** Trọn màn Nhiệm vụ trong một gói. Chưa đăng nhập (`userId` rỗng) thì tiến độ bằng 0. */
export function missionsView(hub, userId = null) {
  if (userId && evaluateAchievements(hub, userId).length) hub._save();
  return { resetAt: nextReset(), daily: dailyState(hub, userId), quests: questsOf(hub, userId), achievements: achievementsOf(hub, userId), xpPerLevel: getContent('missions').match.xpPerLevel };
}

/* ---------- Điểm hạng của từng trò ---------- */
export const START_ELO = 1000;
/** Chưa chơi trò này thì đứng ở mức khởi đầu, chưa có hạng. */
export const rankOf = (user, gameId) => (Object.hasOwn(user?.ranks || {}, gameId) && user.ranks[gameId]) || { elo: START_ELO, wins: 0, gamesPlayed: 0 };
/** Trò mạnh nhất của một người: { gameId, elo, ... } hoặc null khi chưa chơi trận nào. */
export const bestRank = (user) => Object.entries(user?.ranks || {})
  .map(([gameId, r]) => ({ gameId, ...r }))
  .reduce((top, r) => (!top || r.elo > top.elo ? r : top), null);
/** Tài khoản có từ trước khi tách điểm: mọi trận cũ đều là Loạn Biển, nên điểm cũ chuyển nguyên sang trò đó. */
export function splitRanks(users) {
  const old = users.filter((u) => !u.ranks);
  for (const u of old) {
    u.ranks = u.gamesPlayed ? { loan_bien: { elo: u.elo || START_ELO, wins: u.wins || 0, gamesPlayed: u.gamesPlayed } } : {};
    delete u.elo;
  }
  return old.length;
}
/** Gộp hai tài khoản: giờ chơi cộng lại. */
export function mergePlay(keep, from) {
  keep.play = { ...keep.play };
  for (const [gameId, s] of Object.entries(from.play || {})) keep.play[gameId] = (keep.play[gameId] || 0) + s;
}

/* ---------- Thưởng sau trận ---------- */
export const levelOf = (xp) => 1 + Math.floor((xp || 0) / getContent('missions').match.xpPerLevel);

/** Trận có đủ người thật để tính điểm hạng không. */
export function isRankedMatch(hub, players) {
  const members = new Set(players.filter((p) => !p.isBot && isMember(hub.db.users.find((u) => u.id === p.userId))).map((p) => p.userId));
  return members.size >= getContent('ranks').minRanked;
}

/**
 * Đấu tay đôi: thắng người mạnh hơn được nhiều, thắng người yếu hơn được ít, hòa thì nhích về phía người yếu hơn.
 * Người này được bao nhiêu thì người kia mất bấy nhiêu, nên đánh qua đánh lại với bạn không cày được điểm. Trả về { mã người trong trận: điểm }.
 */
const DUEL_K = 32;
const DUEL_GAMES = new Set(['co_caro', 'tac_ke', 'ban_tau']); // điểm tùy sức đối thủ
export function duelShift(hub, match) {
  const [a, b] = match.players;
  const elo = (p) => rankOf(hub.db.users.find((u) => u.id === p.userId), match.gameId).elo;
  const score = a.won ? 1 : b.won ? 0 : 0.5;
  const d = Math.round(DUEL_K * (score - 1 / (1 + 10 ** ((elo(b) - elo(a)) / 400))));
  return { [a.id]: d, [b.id]: -d };
}

/**
 * Trò nhiều người, mỗi người một phe: so từng cặp người thật theo thứ hạng về đích rồi lấy trung bình, nên về nhì vẫn hơn về bét.
 * Tổng điểm cả bàn cộng lại xấp xỉ 0. Máy không tính.
 */
export function placeShift(hub, match) {
  const list = match.players.filter((p) => !p.isBot && p.userId).map((p) => ({ p, elo: rankOf(hub.db.users.find((u) => u.id === p.userId), match.gameId).elo }));
  return Object.fromEntries(list.map(({ p, elo }) => {
    const sum = list.reduce((n, x) => (x.p === p ? n : n + (p.place < x.p.place ? 1 : p.place > x.p.place ? 0 : 0.5) - 1 / (1 + 10 ** ((x.elo - elo) / 400))), 0);
    return [p.id, Math.round((DUEL_K * sum) / Math.max(1, list.length - 1))];
  }));
}

/** `pay`: phần xu và kinh nghiệm được nhận (1 là đủ). `draw`: ván hòa. `shift`: điểm hạng thay đổi, bỏ trống thì tính theo mức chung. */
export function rewardMatch(hub, user, won, { id: matchId, gameId, ranked = true }, { pay: part = 1, draw = false, shift = null } = {}) {
  if (!part) return { coins: 0, draw, xp: 0, elo: null, unranked: 'short', levelUp: null, bonus: 0 }; // ván bỏ dở quá sớm: không tính vào gì cả, kể cả số trận
  const m = getContent('missions').match;
  const before = { xp: user.xp || 0, level: user.level || 1 };
  const old = rankOf(user, gameId);
  const by = (win, loss) => Math.round((draw ? (win + loss) / 2 : won ? win : loss) * part);
  const base = by(m.winCoins, m.lossCoins);
  const coins = base + Math.round((base * (hub.vipBonus?.(user.id) || 0)) / 100); // VIP được thêm xu, không thêm điểm hạng hay kinh nghiệm
  user.gamesPlayed = (user.gamesPlayed || 0) + 1;
  if (won) user.wins = (user.wins || 0) + 1;
  user.xp = before.xp + by(m.winXp, m.lossXp);
  user.level = levelOf(user.xp);
  let elo = null; // null: trận này không tính hạng
  if (ranked && isMember(user)) {
    const now = { elo: Math.max(m.minElo, old.elo + (shift ?? (won ? m.winElo : -m.lossElo))), wins: old.wins + (won ? 1 : 0), gamesPlayed: old.gamesPlayed + 1 };
    user.ranks = { ...user.ranks, [gameId]: now };
    elo = now.elo - old.elo;
  }
  const day = dayOf(hub, user, gameId);
  day.matches += 1;
  if (won) day.wins += 1;
  if (coins > 0) pay(hub, user, coins, `${won ? 'Thắng' : draw ? 'Hòa' : 'Hoàn thành'} trận ${gameName(gameId)}${elo === null ? '' : ` (${elo >= 0 ? '+' : ''}${elo} điểm hạng)`}`, matchId);
  const bonus = evaluateAchievements(hub, user.id).reduce((sum, a) => sum + a.rewardCoins, 0);
  return { coins, draw, xp: user.xp - before.xp, elo, unranked: elo !== null ? null : isMember(user) ? 'bots' : 'guest', levelUp: user.level > before.level ? user.level : null, bonus };
}

/* ---------- Xếp hạng ---------- */
export function tierOf(elo) {
  const { tiers } = getContent('ranks');
  const at = Math.max(0, tiers.findLastIndex((t) => elo >= t.minElo));
  const next = tiers[at + 1] || null;
  return { id: tiers[at].id, next: next && { id: next.id, need: next.minElo - elo, progress: (elo - tiers[at].minElo) / (next.minElo - tiers[at].minElo) } };
}

/**
 * Bảng của một trò. Chỉ xếp tài khoản Google đã đánh ít nhất một trận tính điểm ở trò đó; khách không bao giờ có mặt. `me` là vị trí của người xem, kể cả khi nằm ngoài
 * danh sách. `mine` là hạng của người xem ở mọi trò đã chơi.
 */
export function leaderboard(hub, { gameId = 'loan_bien', viewerId = null, friendsOnly = false, limit = 50 } = {}) {
  const circle = friendsOnly ? new Set([viewerId, ...friendIdsOf(hub, viewerId)]) : null;
  const pool = hub.db.users.filter((u) => isMember(u) && (!circle || circle.has(u.id)));
  const row = (u, rank) => {
    const p = hub.db.profiles.find((x) => x.userId === u.id);
    const { elo, wins, gamesPlayed } = rankOf(u, gameId);
    return { userId: u.id, rank, username: u.username, displayName: p?.displayName || u.username, avatarId: p?.avatarId || 'av_navy_01', level: playLevel(u.play?.[gameId]).level, seconds: Math.round(u.play?.[gameId] || 0), elo, tier: tierOf(elo).id, wins, gamesPlayed };
  };
  const ranked = pool.map((u) => [u, rankOf(u, gameId)]).filter(([, r]) => r.gamesPlayed > 0)
    .sort(([a, x], [b, y]) => y.elo - x.elo || y.wins - x.wins || (b.xp || 0) - (a.xp || 0))
    .map(([u]) => u);
  const viewer = viewerId && hub.db.users.find((u) => u.id === viewerId);
  const at = viewer ? ranked.indexOf(viewer) : -1;
  const count = {}; for (const u of ranked) { const id = tierOf(rankOf(u, gameId).elo).id; count[id] = (count[id] || 0) + 1; }
  const { winElo, lossElo, minElo } = getContent('missions').match;
  return {
    gameId,
    tiers: getContent('ranks').tiers.map((t) => ({ ...t, people: count[t.id] || 0 })), // people: đang có bao nhiêu người ở bậc này
    points: { win: winElo, loss: lossElo, floor: minElo, duel: DUEL_GAMES.has(gameId) ? DUEL_K : 0 }, // cách tính điểm, để màn Xếp hạng giải thích
    entries: ranked.slice(0, limit).map((u, i) => row(u, i + 1)),
    ranked: ranked.length,
    waiting: pool.length - ranked.length,
    minRanked: getContent('ranks').minRanked,
    me: isMember(viewer) ? { ...row(viewer, at + 1 || null), next: tierOf(rankOf(viewer, gameId).elo).next } : null,
    play: playOf(viewer),
    mine: Object.entries((isMember(viewer) && viewer.ranks) || {}).map(([id, r]) => ({ gameId: id, ...r, tier: tierOf(r.elo).id })),
  };
}
