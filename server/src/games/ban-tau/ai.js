/**
 * Máy chơi Bắn Tàu 3 cấp độ: Dễ (bắn ngẫu nhiên có nhớ), Vừa (Truy Sát ô kề vết trúng), Khó (Bản đồ xác suất Heatmap + dùng Tuyệt kỹ thông minh).
 */
import { CAPTAIN_BY_ID, CAPTAINS, inside, isBeacon, isReef, keyOf, randomFleet, shipCells, wedgeCells } from './rules.js';

export function botSetup(engine, bot) {
  const m = engine.mode;
  if (m.useCaptains) {
    const pick = CAPTAINS[Math.floor(Math.random() * CAPTAINS.length)];
    engine.pickCaptain(bot.id, pick.id);
  }
  bot.ships = randomFleet(m);
  return engine.readySetup(bot.id).ok;
}

/** Mọi cách đặt được của từng tàu trên từng hải đồ, tính một lần rồi dùng mãi. */
const SPOTS = new Map();
function spotsOf(mode, spec) {
  const key = `${mode.id}:${spec.id}`;
  if (!SPOTS.has(key)) {
    const seen = new Map();
    for (let rot = 0; rot < 4; rot += 1) for (let y = 0; y < mode.size; y += 1) for (let x = 0; x < mode.size; x += 1) {
      const cells = shipCells(spec, x, y, rot);
      if (cells.every(([cx, cy]) => inside(mode.size, cx, cy) && !isReef(mode, cx, cy))) seen.set(cells.map(([cx, cy]) => cy * 16 + cx).sort((a, b) => a - b).join(), cells);
    }
    SPOTS.set(key, [...seen.values()]);
  }
  return SPOTS.get(key);
}
/**
 * Mỗi ô có bao nhiêu cách để một tàu chưa chìm nằm qua đó. Ô bắn trượt và ô của tàu đã chìm thì không tàu nào nằm được nữa;
 * cách đặt nào đi qua ô đang cháy, đang lộ bóng thì đáng tin hơn hẳn.
 */
function buildHeatmap(mode, me, sunkKeys, remainingShipIds) {
  const N = mode.size; const score = Array.from({ length: N }, () => Array(N).fill(0)); const mark = new Map();
  for (const [k, s] of Object.entries(me.shots)) mark.set(k, sunkKeys.has(k) || s.result === 'miss' ? 'no' : 'hit');
  for (const g of me.ghosts) if (!mark.has(keyOf(g.x, g.y))) mark.set(keyOf(g.x, g.y), 'glow');
  for (const spec of mode.fleet) {
    if (!remainingShipIds.includes(spec.id)) continue;
    for (const cells of spotsOf(mode, spec)) {
      let hot = 0; let ok = true;
      for (const [cx, cy] of cells) { const m = mark.get(keyOf(cx, cy)); if (m === 'no') { ok = false; break; } if (m) hot += 1; }
      if (!ok) continue;
      const weight = hot ? 14 * hot ** 2.2 : 1;
      for (const [cx, cy] of cells) if (mark.get(keyOf(cx, cy)) !== 'hit' || me.shots[keyOf(cx, cy)]?.result === 'armor') score[cy][cx] += weight;
    }
  }
  return score;
}

export function botAct(engine) {
  const me = engine.currentPlayer;
  if (engine.phase !== 'play' || !me?.isBot) return false;
  if (engine.stage === 'setup') return botSetup(engine, me);

  const foe = engine.other(me.id);
  const m = engine.mode;
  const level = engine.level || 'vua';

  // Thu thập ô bắn hợp lệ
  const valid = [];
  const sunkKeys = new Set(foe.ships.filter((s) => s.sunk).flatMap((s) => s.cells.map(([x, y]) => keyOf(x, y))));
  const liveHits = [];
  for (let y = 0; y < m.size; y += 1) {
    for (let x = 0; x < m.size; x += 1) {
      if (isReef(m, x, y)) continue;
      const k = keyOf(x, y);
      const s = me.shots[k];
      if (!s || s.result === 'armor') valid.push([x, y]);
      if (s && (s.result === 'hit' || s.result === 'armor') && !sunkKeys.has(k)) liveHits.push([x, y]);
    }
  }
  if (!valid.length) return false;

  const heatNow = () => buildHeatmap(m, me, sunkKeys, foe.ships.filter((s) => !s.sunk).map((s) => s.id));
  /** Ô đáng nhắm nhất theo `sum`: cộng điểm của cả vùng tuyệt kỹ. Mức Vừa thì nhắm quanh vết trúng. */
  const bestSpot = (sum) => {
    if (level !== 'kho') return liveHits[0] || valid[Math.floor(Math.random() * valid.length)];
    const heat = heatNow(); let top = -1; let at = valid[0];
    for (const [vx, vy] of valid) { const v = sum(heat, vx, vy) + Math.random() * 0.01; if (v > top) { top = v; at = [vx, vy]; } }
    return at;
  };
  const at = (heat, x, y) => heat[y]?.[x] || 0;
  // Thử dùng Tuyệt kỹ ở cấp Vừa và Khó khi đủ Khí
  if (m.useCaptains && level !== 'de' && !me.skillLocked && me.captainId) {
    const cap = CAPTAIN_BY_ID[me.captainId];
    if (cap && me.energy >= cap.cost && (level === 'kho' || Math.random() < 0.55)) {
      const hurt = me.ships.filter((s) => !s.sunk && s.hits.length > 0);
      if (cap.id === 'moc_su' && hurt.some((s) => s.cells.length - s.hits.length === 1 || level !== 'kho')) { // vá đúng lúc tàu chỉ còn một ô, không thì để dành lượt bắn
        if (engine.skill(me.id, {}).ok) return true;
      }
      if (cap.id === 'hai_an' && !me.whirlpool && !engine.freeSkillUsed) { // che con tàu đang bị săn, chỗ đối thủ sắp bắn tiếp
        const prey = hurt[0] || (me.energy >= 6 && me.ships.find((s) => !s.sunk));
        const cell = prey && prey.cells.find(([cx, cy]) => !prey.hits.includes(keyOf(cx, cy)));
        if (cell && engine.skill(me.id, { x: cell[0], y: cell[1] }).ok) return true;
      }
      if (cap.id === 'linh_dang' && !engine.freeSkillUsed && !me.ghosts.length && !liveHits.length) {
        const [gx, gy] = bestSpot((h, x, y) => at(h, x, y) + at(h, x - 1, y) + at(h, x + 1, y) + at(h, x, y - 1) + at(h, x, y + 1));
        if (engine.skill(me.id, { x: gx, y: gy }).ok) return true;
      }
      if (cap.id === 'hung_loi') {
        const heat = heatNow(); let best = null;
        for (const [ax, ay] of level === 'kho' ? valid : [bestSpot()]) for (let rot = 0; rot < 4; rot += 1) {
          const cells = wedgeCells(m.size, ax, ay, rot).filter(([cx, cy]) => !isReef(m, cx, cy) && !me.shots[keyOf(cx, cy)]);
          const v = cells.reduce((n, [cx, cy]) => n + at(heat, cx, cy), 0); if (cells.length >= 2 && (!best || v > best.v)) best = { v, ax, ay, rot };
        }
        if (best && engine.skill(me.id, { x: best.ax, y: best.ay, rot: best.rot }).ok) return true;
      }
      if (cap.id === 'lao_kinh') {
        const [tx, ty] = bestSpot(at);
        if (engine.skill(me.id, { x: tx, y: ty }).ok) return true;
      }
      if (cap.id === 'van_trieu' && !engine.freeSkillUsed) { // dời con tàu có nhiều phát trượt sát bên nhất
        const seen = (s) => s.cells.reduce((n, [cx, cy]) => n + [[-1, 0], [1, 0], [0, -1], [0, 1]].filter(([dx, dy]) => foe.shots[keyOf(cx + dx, cy + dy)]).length, 0);
        const intact = me.ships.filter((s) => !s.sunk && s.hits.length === 0).sort((a, b) => seen(b) - seen(a))[0];
        if (intact && (seen(intact) > 1 || foe.ghosts.length || me.energy >= 6) && engine.skill(me.id, { shipId: intact.id }).ok) return true;
      }
    }
  }

  // 1. Ưu tiên bắn ngay ô bóng soi sáng (nếu Linh Đăng / Lão Kình vừa lộ tàu địch!)
  const ghostHit = me.ghosts.find((g) => valid.some(([vx, vy]) => vx === g.x && vy === g.y));
  if (ghostHit && level !== 'de') return engine.fire(me.id, ghostHit.x, ghostHit.y).ok;

  // 2. Cấp Dễ: 45% bắn quanh vết trúng, còn lại chọn ngẫu nhiên
  if (level === 'de') {
    if (liveHits.length && Math.random() < 0.45) {
      const [hx, hy] = liveHits[Math.floor(Math.random() * liveHits.length)];
      const adj = [[hx - 1, hy], [hx + 1, hy], [hx, hy - 1], [hx, hy + 1]].filter(([ax, ay]) => valid.some(([vx, vy]) => vx === ax && vy === ay));
      if (adj.length) { const [x, y] = adj[Math.floor(Math.random() * adj.length)]; return engine.fire(me.id, x, y).ok; }
    }
    const [x, y] = valid[Math.floor(Math.random() * valid.length)];
    return engine.fire(me.id, x, y).ok;
  }

  // 3. Cấp Vừa: Truy sát 4 ô kề vết trúng, nếu chưa có vết trúng ưu tiên Đèn Biển hoặc bàn cờ caro
  if (level === 'vua') {
    if (liveHits.length) {
      const candidates = [];
      for (const [hx, hy] of liveHits) {
        for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
          if (valid.some(([vx, vy]) => vx === hx + dx && vy === hy + dy)) candidates.push([hx + dx, hy + dy]);
        }
      }
      if (candidates.length) {
        const [x, y] = candidates[Math.floor(Math.random() * candidates.length)];
        return engine.fire(me.id, x, y).ok;
      }
    }
    const beacon = valid.find(([vx, vy]) => isBeacon(m, vx, vy));
    if (beacon && m.useCaptains) return engine.fire(me.id, beacon[0], beacon[1]).ok;
    const parity = valid.filter(([vx, vy]) => (vx + vy) % 2 === 0);
    const pool = parity.length ? parity : valid;
    const [x, y] = pool[Math.floor(Math.random() * pool.length)];
    return engine.fire(me.id, x, y).ok;
  }

  // 4. Cấp Khó: Heatmap xác suất + ưu tiên Đèn Biển sớm
  const beacon = valid.find(([vx, vy]) => isBeacon(m, vx, vy) && !me.beaconsClaimed.includes(keyOf(vx, vy)));
  if (beacon && m.useCaptains && !liveHits.length && engine.roundNumber <= 6) {
    return engine.fire(me.id, beacon[0], beacon[1]).ok;
  }
  const heat = heatNow();
  let best = -1;
  let picks = [];
  for (const [vx, vy] of valid) {
    const v = heat[vy][vx];
    if (v > best) { best = v; picks = [[vx, vy]]; }
    else if (v === best) picks.push([vx, vy]);
  }
  const [x, y] = picks[Math.floor(Math.random() * picks.length)];
  return engine.fire(me.id, x, y).ok;
}
