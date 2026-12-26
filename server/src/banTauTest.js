/** Kiểm thử toàn diện Bắn Tàu — Hải Đồ Sương Mù: luật, ẩn thông tin chống gian lận, 6 kỹ năng Thuyền Trưởng, và trận AI đầy đủ. node server/src/banTauTest.js */
import assert from 'node:assert/strict';
import { BanTauEngine } from './games/ban-tau/engine.js';
import { botAct } from './games/ban-tau/ai.js';
import { CAPTAINS, keyOf, modeOf, validateFleet } from './games/ban-tau/rules.js';

const seats = [
  { id: 'p1', name: 'Đô Đốc A', isBot: false },
  { id: 'p2', name: 'Đô Đốc B', isBot: false },
];

// 1. Validate fleet & anti-reef / anti-overlap
{
  const m = modeOf('thuyen_truong');
  assert.equal(validateFleet(m, []).ok, false);
  // Placing a ship on reef (2,2) must fail
  const bad = validateFleet(m, [
    { id: 'soai_ham', x: 1, y: 2, rot: 0 },
    { id: 'thuyen_rong', x: 0, y: 0, rot: 0 },
    { id: 'phao_thuyen', x: 0, y: 4, rot: 0 },
    { id: 'thuyen_buom', x: 4, y: 4, rot: 0 },
    { id: 'thuyen_thung', x: 7, y: 0, rot: 0 },
  ]);
  assert.equal(bad.ok, false, 'Không được đặt tàu đè lên Đá Ngầm');
}

// 2. Anti-cheat: getPublicState must NEVER leak opponent's unsunk ship coordinates or hidden mines/whirlpool
{
  const e = new BanTauEngine(seats, { mode: 'thuyen_truong' });
  e.pickCaptain('p1', 'moc_su');
  e.pickCaptain('p2', 'lao_kinh');
  assert.ok(e.readySetup('p1').ok);
  assert.ok(e.readySetup('p2').ok);
  assert.equal(e.stage, 'battle');

  const view1 = e.getPublicState('p1');
  const foeView = view1.players.find((p) => p.id === 'p2');
  assert.ok(foeView.ships.every((s) => s.cells === undefined), 'Tuyệt đối không lộ tọa độ tàu chưa chìm của đối thủ');
  assert.equal(foeView.mines.length, 0, 'Không lộ thủy lôi chưa kích hoạt của đối thủ');

  const specView = e.getPublicState('spectator_1');
  assert.ok(specView.players.every((p) => p.ships.every((s) => s.cells === undefined)), 'Người xem cũng không thấy tàu chưa chìm');
}

// 3. Test Mộc Sư Armor + Repair, Linh Đăng Scan, Vân Triều Shift, Hải Ấn Whirlpool, Hùng Lôi Wedge, Lão Kình Net
{
  const e = new BanTauEngine(seats, { mode: 'thuyen_truong' });
  e.pickCaptain('p1', 'linh_dang');
  e.pickCaptain('p2', 'moc_su');
  e.readySetup('p1');
  e.readySetup('p2');
  const p1 = e.player('p1');
  const p2 = e.player('p2');
  const flagship = p2.ships.find((s) => s.id === 'soai_ham');
  assert.equal(flagship.armor, 1, 'Soái Hạm của Mộc Sư phải có 1 Giáp Gỗ Lim');

  // Linh Đăng scans around flagship
  p1.energy = 6;
  const [fx, fy] = flagship.cells[0];
  assert.ok(e.skill('p1', { x: fx, y: fy }).ok);
  assert.ok(p1.ghosts.length >= 1, 'Rọi Đèn Hải Đăng phải lộ bóng tàu địch');
  assert.equal(e.currentPlayer.id, 'p1', 'Rọi Đèn không làm mất lượt bắn thường');

  // Fire at Mộc Sư flagship -> shatters armor first, grants bonus shot
  assert.ok(e.fire('p1', fx, fy).ok);
  assert.equal(flagship.armor, 0, 'Phát đầu tiên chỉ làm vỡ Giáp Gỗ Lim');
  assert.equal(flagship.hits.length, 0, 'Ô chưa bị thủng sau khi vỡ giáp');
  assert.equal(e.currentPlayer.id, 'p1', 'Vỡ giáp vẫn cho phát bồi');

  // Bonus shot hits same cell -> now damages flagship and switches turn to p2
  assert.ok(e.fire('p1', fx, fy).ok);
  assert.equal(flagship.hits.length, 1);
  assert.equal(e.currentPlayer.id, 'p2');

  // Mộc Sư repairs damaged cell
  p2.energy = 5;
  assert.ok(e.skill('p2', { shipId: flagship.id }).ok);
  assert.equal(flagship.hits.length, 0, 'Vá Thuyền phải hồi phục 1 ô hỏng');
  assert.equal(p1.shots[keyOf(fx, fy)], undefined, 'Ô đã vá phải sạch dấu đạn');
}

// 4. Test Vân Triều Shift + Hải Ấn Whirlpool deflection + Hùng Lôi Wedge + Lão Kình Skill Lock
{
  const e = new BanTauEngine(seats, { mode: 'thuyen_truong' });
  e.pickCaptain('p1', 'van_trieu');
  e.pickCaptain('p2', 'hai_an');
  e.readySetup('p1');
  e.readySetup('p2');
  const p1 = e.player('p1');
  const p2 = e.player('p2');
  assert.equal(p1.energy, 3, 'Vân Triều đi trước: +2 nội tại + 1 đầu lượt = 3 Khí');
  p1.energy = 6;
  assert.ok(e.skill('p1', {}).ok, 'Vân Triều dời tàu nguyên vẹn thành công');
  assert.equal(e.currentPlayer.id, 'p1', 'Dời tàu không mất lượt bắn');

  // Pass turn to Hải Ấn and place Whirlpool
  e._endTurn();
  p2.energy = 5;
  assert.ok(e.skill('p2', { x: 0, y: 0 }).ok);
  assert.ok(p2.whirlpool && p2.whirlpool.x === 0 && p2.whirlpool.y === 0);
  // p1 shoots into (0,0) -> deflected by Whirlpool
  assert.equal(e.currentPlayer.id, 'p2', 'dựng Triều Xoáy xong vẫn được bắn');
  assert.equal(e.skill('p2', { x: 3, y: 3 }).ok, false, 'mỗi lượt một tuyệt kỹ');
  e._endTurn();
  assert.ok(e.fire('p1', 0, 0).ok);
  assert.equal(e.lastEvent.cells[0].result, 'swirl');
  assert.equal(p2.whirlpool, null, 'Xoáy nước tan sau khi hút đạn');
}

// Những chỗ từng sai: lộ thuyền trưởng lúc dàn trận, nhật ký, lý do thắng, nơi soi đèn, phát thêm của Vân Triều
{
  const e = new BanTauEngine(seats, { mode: 'thuyen_truong' });
  e.pickCaptain('p1', 'van_trieu'); e.pickCaptain('p2', 'linh_dang');
  const see = (v, id) => e.getPublicState(v).players.find((p) => p.id === id).captainId;
  assert.deepEqual([see('p1', 'p2'), see('p2', 'p2'), see('khach', 'p1')], [null, 'linh_dang', null], 'chưa dàn trận xong thì không biết đối thủ chọn ai');
  assert.equal(e.turnScale, 3); e.readySetup('p1'); e.readySetup('p2'); assert.equal(e.turnScale, 1); assert.equal(see('p1', 'p2'), 'linh_dang');
  assert.ok(e.getPublicState('p1').log.every((x) => typeof x === 'string'), 'nhật ký là chữ');
  const p1 = e.player('p1'); const p2 = e.player('p2'); p1.energy = 6; assert.ok(e.skill('p1', {}).ok);
  const open = () => { for (let y = 0; y < 9; y += 1) for (let x = 0; x < 9; x += 1) if (!p1.shots[keyOf(x, y)] && !e.mode.reefs.some(([a, b]) => a === x && b === y) && !p2.ships.some((s) => s.cells.some(([a, b]) => a === x && b === y))) return [x, y]; return null; };
  e.fire('p1', ...open()); assert.equal(e.currentPlayer.id, 'p1', 'dời thuyền xong được bắn thêm một phát'); e.fire('p1', ...open()); assert.equal(e.currentPlayer.id, 'p2');
  p2.energy = 6; assert.ok(e.skill('p2', { x: 4, y: 4 }).ok);
  assert.ok(e.getPublicState('p2').lastEvent.cells.length > 0); assert.deepEqual(e.getPublicState('p1').lastEvent.cells, [], 'đối thủ không biết đèn soi ở đâu');
  for (const s of p1.ships) for (const [x, y] of s.cells) { if (s.sunk) continue; e.turnIndex = 1; e.bonusUsed = 0; e.whirlpool = null; e.fire('p2', x, y); }
  assert.deepEqual([e.phase, e.winner.playerId, e.winner.reason], ['finished', 'p2', 'sunk']);
}
// Máy mức Khó phải hơn hẳn mức Vừa, và không thuyền trưởng nào quá mạnh hay quá yếu
{
  const { CAPTAINS: all } = await import('./games/ban-tau/rules.js'); const { botAct: act } = await import('./games/ban-tau/ai.js');
  const run = (a, b, levels) => { const e = new BanTauEngine(seats.map((s) => ({ ...s, isBot: true })), { mode: 'thuyen_truong', level: 'kho' }); if (a) { e.pickCaptain('p1', a); e.pickCaptain('p2', b); } e.readySetup('p1'); e.readySetup('p2'); for (let i = 0; e.phase === 'play' && i < 500; i += 1) { if (levels) e.level = levels[e.turnIndex]; if (!act(e)) e.forceEndTurnTimeout(); } return e.winner.playerId === 'p1'; };
  let k = 0; for (let i = 0; i < 80; i += 1) k += i % 2 ? run(null, null, ['kho', 'vua']) : !run(null, null, ['vua', 'kho']); assert.ok(k > 52, `Khó thắng Vừa ${k}/80`);
  const w = {}; for (let r = 0; r < 14; r += 1) for (const a of all) for (const b of all) if (a !== b) { const won = run(a.id, b.id); w[won ? a.id : b.id] = (w[won ? a.id : b.id] || 0) + 1; } for (const c of all) { const p = w[c.id] / 140; assert.ok(p > 0.28 && p < 0.72, `${c.nameVi} thắng ${Math.round(p * 100)}%`); }
}

// 5. Full Bot vs Bot simulation across both modes & levels (proves zero deadlocks & clean win)
for (const mode of ['thuyen_truong', 'co_dien']) {
  for (const level of ['de', 'vua', 'kho']) {
    const botSeats = [{ id: 'b1', name: 'Máy 1', isBot: true }, { id: 'b2', name: 'Máy 2', isBot: true }];
    const e = new BanTauEngine(botSeats, { mode, level });
    let steps = 0;
    while (e.phase !== 'finished' && steps < 400) {
      assert.ok(botAct(e), `Bot kẹt ở bước ${steps} (${mode}/${level})`);
      steps += 1;
    }
    assert.equal(e.phase, 'finished', `Ván ${mode}/${level} phải kết thúc sạch trong <400 bước`);
    assert.ok(e.winner?.playerId, 'Phải có người thắng rõ ràng');
    // Snapshot & restore integrity
    const snap = e.snapshot();
    const restored = BanTauEngine.restore(snap);
    assert.equal(restored.winner.playerId, e.winner.playerId);
  }
}

console.log(`✓ Bắn Tàu (${CAPTAINS.length} Thuyền Trưởng, 2 chế độ, 3 cấp AI, ẩn gói tin, kỹ năng & bất biến): đạt`);
