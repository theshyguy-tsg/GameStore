/**
 * Loạn Biển — Bộ tính điểm MVP & Danh hiệu trận đấu (Single Source of Truth).
 * Dùng chung cho bảng tổng kết trực tiếp (`room.lastMatch`) và dữ liệu lưu trữ DB (`hubStore.recordMatch`),
 * đảm bảo chỉ số, MVP và danh hiệu luôn đồng nhất 100% ở mọi nơi.
 */

export const AWARD_DEFS = [
  { id: 'lone_wolf', label: 'Sói Cô Độc', desc: 'Lính đánh thuê sống sót giành chiến thắng', tone: 'royal', unique: false },
  { id: 'iron_marshal', label: 'Thống Soái Bất Bại', desc: 'Đô Đốc giữ biển đến giây cuối cùng', tone: 'gold', unique: false },
  { id: 'phantom_raider', label: 'Hải Tặc Khét Tiếng', desc: 'Hải Tặc hạ tàu và chiếm lĩnh vùng biển', tone: 'fire', unique: true },
  { id: 'bodyguard', label: 'Cận Vệ Trung Thành', desc: 'Sĩ Quan bảo vệ Đô Đốc toàn vẹn', tone: 'gold', unique: false },
  { id: 'sniper', label: 'Xạ Thủ Hủy Diệt', desc: 'Đánh chìm nhiều tàu nhất trong trận', tone: 'fire', unique: true },
  { id: 'firepower', label: 'Hỏa Lực Mạnh Nhất', desc: 'Gây nhiều sát thương lên tàu địch nhất', tone: 'fire', unique: true },
  { id: 'ghost', label: 'Bóng Ma Né Đòn', desc: 'Né hoặc đỡ nhiều đòn tấn công nhất', tone: 'tide', unique: true },
  { id: 'tank', label: 'Khiên Thép Biển Cả', desc: 'Chịu nhiều sát thương nhất trận', tone: 'iron', unique: true },
  { id: 'medic', label: 'Quân Y Tài Ba', desc: 'Hồi máu và vá tàu nhiều nhất', tone: 'verdant', unique: true },
  { id: 'tactician', label: 'Bậc Thầy Mưu Lược', desc: 'Đánh nhiều lá bài chiến thuật nhất', tone: 'tide', unique: true },
  { id: 'survivor', label: 'Thoát Chết Gang Tấc', desc: 'Sống sót chiến thắng khi chỉ còn 1 máu', tone: 'verdant', unique: false },
  { id: 'pacifist', label: 'Tay Chơi Hòa Bình', desc: 'Sống sót cuối trận mà không gây sát thương', tone: 'iron', unique: false },
];

const emptyTally = (t = {}) => ({
  played: Number(t.played || 0),
  fired: Number(t.fired || 0),
  dealt: Number(t.dealt || 0),
  taken: Number(t.taken || 0),
  dodged: Number(t.dodged || 0),
  healed: Number(t.healed || 0),
  sunk: Number(t.sunk || 0),
});

/** Công thức điểm đóng góp để xét MVP trận đấu. */
export function calcMvpScore(p, won = false) {
  const t = emptyTally(p.tally);
  const alive = Boolean(p.alive);
  const hp = Math.max(0, Number(p.hp || 0));
  let score = 0;
  score += t.sunk * 30;
  score += t.dealt * 10;
  score += t.dodged * 8;
  score += t.healed * 9;
  score += t.played * 2;
  score += won ? 28 : 0;
  score += alive ? 16 : 0;
  score += hp * 4;
  if (p.role === 'marshal' && won) score += 10;
  if (p.role === 'drifter' && won) score += 18;
  if (t.taken >= 4 && alive) score += 6;
  return Math.round(score);
}

const TEAM = { marshal: 'law', deputy: 'law', bandit: 'bandit', drifter: 'drifter' };

/**
 * Tính MVP & danh sách danh hiệu cho toàn bộ người chơi trong một trận.
 * Trả về:
 *  - `mvp`: { id, name, role, characterName, score } | null
 *  - `scores`: { [playerId]: number }
 *  - `awards`: { [playerId]: Array<{ id, label, desc, tone }> }
 */
export function computeMatchAwards(players = [], winnerTeam = '') {
  const rows = players.map((p) => {
    const id = p.id || p.userId || p.name;
    const won = Boolean(p.won ?? (winnerTeam && TEAM[p.role] === winnerTeam));
    const tally = emptyTally(p.tally);
    const score = calcMvpScore({ ...p, tally }, won);
    return { ...p, _key: id, won, tally, score };
  });

  const scores = Object.fromEntries(rows.map((r) => [r._key, r.score]));
  const awards = Object.fromEntries(rows.map((r) => [r._key, []]));
  const push = (row, def) => {
    if (!row || awards[row._key].length >= 2) return;
    if (awards[row._key].some((a) => a.id === def.id)) return;
    awards[row._key].push({ id: def.id, label: def.label, desc: def.desc, tone: def.tone });
  };
  const byId = (id) => AWARD_DEFS.find((d) => d.id === id);

  // 1. MVP: ưu tiên người thắng có điểm cao nhất; nếu hoà/không có thì lấy điểm cao nhất toàn bàn.
  const mvpRow = rows.slice().sort((a, b) =>
    (b.won - a.won) || (b.score - a.score) || (b.tally.sunk - a.tally.sunk) || (b.tally.dealt - a.tally.dealt) || (b.alive - a.alive)
  )[0] || null;

  // 2. Danh hiệu theo vai trò & tình huống đặc biệt
  for (const r of rows) {
    if (r.role === 'drifter' && r.won) push(r, byId('lone_wolf'));
    else if (r.role === 'marshal' && r.won && r.alive) push(r, byId('iron_marshal'));
    else if (r.role === 'deputy' && r.won && r.alive) push(r, byId('bodyguard'));
    if (r.won && r.alive && Number(r.hp || 0) === 1) push(r, byId('survivor'));
    if (r.alive && r.tally.dealt === 0 && r.tally.played >= 4) push(r, byId('pacifist'));
  }

  // 3. Danh hiệu duy nhất theo chỉ số cao nhất trận
  const pickTop = (id, filterFn, valFn) => {
    const def = byId(id);
    const best = rows
      .filter((r) => filterFn(r) && awards[r._key].length < 2)
      .sort((a, b) => valFn(b) - valFn(a) || b.score - a.score)[0];
    if (best) push(best, def);
  };

  pickTop('phantom_raider', (r) => r.role === 'bandit' && r.won && r.tally.sunk >= 1, (r) => r.tally.sunk * 10 + r.tally.dealt);
  pickTop('sniper', (r) => r.tally.sunk >= 1, (r) => r.tally.sunk);
  pickTop('firepower', (r) => r.tally.dealt >= 2, (r) => r.tally.dealt);
  pickTop('ghost', (r) => r.tally.dodged >= 2, (r) => r.tally.dodged);
  pickTop('tank', (r) => r.tally.taken >= 3, (r) => r.tally.taken);
  pickTop('medic', (r) => r.tally.healed >= 2, (r) => r.tally.healed);
  pickTop('tactician', (r) => r.tally.played >= 8, (r) => r.tally.played);

  return {
    mvp: mvpRow ? {
      id: mvpRow._key,
      userId: mvpRow.userId || null,
      name: mvpRow.name,
      role: mvpRow.role,
      characterName: mvpRow.character?.name || mvpRow.characterName || '',
      score: mvpRow.score,
    } : null,
    scores,
    awards,
  };
}
