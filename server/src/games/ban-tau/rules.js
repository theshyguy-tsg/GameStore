/**
 * Luật và dữ liệu gốc của Bắn Tàu — Hải Đồ Sương Mù (Tụ Bàn).
 * Hai chế độ: 'thuyen_truong' (lưới 9x9, Đá Ngầm, Đèn Biển, 6 Thuyền Trưởng, Khí Gió, thuyền hình khối)
 * và 'co_dien' (lưới 10x10 trống, 5 thuyền thẳng, không kỹ năng).
 */

export const MAX_ENERGY = 6;
export const BONUS_SHOT_CAP = 1; // Bắn trúng được bắn bồi tối đa +1 phát (tổng 2 phát/lượt)

export const MODES = {
  thuyen_truong: {
    id: 'thuyen_truong',
    nameVi: 'Hải Đồ Thuyền Trưởng',
    size: 9,
    useCaptains: true,
    /** 4 ô Đá Ngầm đối xứng (không đặt tàu) */
    reefs: [[2, 2], [6, 2], [2, 6], [6, 6]],
    /** 2 ô Đèn Biển (bắn trúng cộng +2 Khí Gió một lần) */
    beacons: [[4, 1], [4, 7]],
    fleet: [
      { id: 'soai_ham', nameVi: 'Soái Hạm Lầu Thuyền', shape: [[0, 0], [1, 0], [2, 0], [2, 1]], color: '#e6b85c' },
      { id: 'thuyen_rong', nameVi: 'Thuyền Rồng', shape: [[0, 0], [1, 0], [2, 0]], color: '#e06d53' },
      { id: 'phao_thuyen', nameVi: 'Pháo Thuyền Bạch Đằng', shape: [[0, 0], [1, 0], [2, 0]], color: '#58b4d1' },
      { id: 'thuyen_buom', nameVi: 'Thuyền Buồm Đôi', shape: [[0, 0], [1, 0], [1, 1]], color: '#78c996' },
      { id: 'thuyen_thung', nameVi: 'Thuyền Thúng Trinh Sát', shape: [[0, 0], [1, 0]], color: '#b894f6' },
    ],
  },
  co_dien: {
    id: 'co_dien',
    nameVi: 'Cổ Điển Thuần Túy',
    size: 10,
    useCaptains: false,
    reefs: [],
    beacons: [],
    fleet: [
      { id: 'chien_ham', nameVi: 'Chiến Hạm Lớn', shape: [[0, 0], [1, 0], [2, 0], [3, 0], [4, 0]], color: '#e6b85c' },
      { id: 'khu_truc', nameVi: 'Tàu Hộ Tống', shape: [[0, 0], [1, 0], [2, 0], [3, 0]], color: '#e06d53' },
      { id: 'tuan_duong', nameVi: 'Thuyền Tuần Tra', shape: [[0, 0], [1, 0], [2, 0]], color: '#58b4d1' },
      { id: 'thuyen_ngam', nameVi: 'Thuyền Ngầm', shape: [[0, 0], [1, 0], [2, 0]], color: '#78c996' },
      { id: 'thuyen_nho', nameVi: 'Thuyền Trinh Sát', shape: [[0, 0], [1, 0]], color: '#b894f6' },
    ],
  },
};

export const CAPTAINS = [
  {
    id: 'linh_dang',
    nameVi: 'Linh Đăng',
    titleVi: 'Bà Chúa Hải Đăng',
    roleVi: 'Trinh sát',
    accent: '#ffd36b',
    cost: 6,
    target: 'enemy_cell',
    passiveVi: 'Bắn trúng ô Đèn Biển tự động đếm số ô tàu địch ở 4 ô kề bên.',
    skillNameVi: 'Rọi Đèn Hải Đăng',
    skillVi: 'Soi sáng hình chữ thập 5 ô (không tốn phát bắn lượt này), lộ bóng tàu địch trong 1 lượt.',
  },
  {
    id: 'hung_loi',
    nameVi: 'Hùng Lôi',
    titleVi: 'Đô Đốc Pháo Đồng',
    roleVi: 'Hỏa lực',
    accent: '#ff6e54',
    cost: 6,
    target: 'enemy_wedge',
    passiveVi: 'Bắn trúng phát bồi thứ 2 trong lượt nhận thêm +1 Khí Gió.',
    skillNameVi: 'Loạt Pháo Rồng',
    skillVi: 'Khai hỏa đồng thời 3 ô hình chữ V nhỏ (có thể xoay hướng) lên biển đối thủ.',
  },
  {
    id: 'lao_kinh',
    nameVi: 'Lão Kình',
    titleVi: 'Ngư Ông Bẫy Ngầm',
    roleVi: 'Phục kích',
    accent: '#5ce0b8',
    cost: 5,
    target: 'enemy_cell',
    passiveVi: 'Đầu trận tự đặt 2 Chum Thuốc ẩn trên biển mình; địch bắn trúng bị trừ 1 Khí và lộ 1 ô tàu.',
    skillNameVi: 'Lưới Ngầm Siết Gió',
    skillVi: 'Bắn 1 ô: trúng tàu thì khóa Tuyệt kỹ địch 1 lượt, hụt vẫn đếm số ô tàu trong vùng 3×3.',
  },
  {
    id: 'moc_su',
    nameVi: 'Mộc Sư',
    titleVi: 'Thợ Đóng Thuyền Bạch Đằng',
    roleVi: 'Phòng thủ',
    accent: '#d9a45b',
    cost: 4,
    target: 'self_repair',
    passiveVi: 'Soái Hạm có 1 lớp Giáp Gỗ Lim — phát đạn đầu tiên trúng vào chỉ làm vỡ giáp.',
    skillNameVi: 'Vá Thuyền Cấp Tốc',
    skillVi: 'Hồi phục 1 ô hỏng của tàu chưa chìm (hoặc gia cố lại Giáp Gỗ Lim nếu tàu chưa hư).',
  },
  {
    id: 'van_trieu',
    nameVi: 'Vân Triều',
    titleVi: 'Nữ Tướng Cưỡi Sóng',
    roleVi: 'Cơ động',
    accent: '#63d2ff',
    cost: 5,
    target: 'self_shift',
    passiveVi: 'Thuận Chiều Gió: khởi đầu trận đấu có sẵn +2 Khí Gió.',
    skillNameVi: 'Rẽ Sóng Dời Thuyền',
    skillVi: 'Dịch 1 tàu chưa trúng đạn sang 1 ô trống liền kề (không tốn phát bắn lượt này).',
  },
  {
    id: 'hai_an',
    nameVi: 'Hải Ấn',
    titleVi: 'Pháp Sư Triều Cường',
    roleVi: 'Khống chế',
    accent: '#9c8cff',
    cost: 4,
    target: 'self_zone',
    passiveVi: 'Bắn trúng Đá Ngầm làm đạn dội sóng sang 1 ô chưa bắn kề bên thay vì mất lượt.',
    skillNameVi: 'Triều Xoáy Hút Đạn',
    skillVi: 'Tạo vùng Xoáy Nước 2×2 ẩn trên biển mình (2 lượt), hút chệch phát đạn thường đầu tiên.',
  },
];

export const CAPTAIN_BY_ID = Object.fromEntries(CAPTAINS.map((c) => [c.id, c]));
export const modeOf = (id) => MODES[id] || MODES.thuyen_truong;
export const keyOf = (x, y) => `${x},${y}`;
export const inside = (size, x, y) => Number.isInteger(x) && Number.isInteger(y) && x >= 0 && y >= 0 && x < size && y < size;
export const cellLabel = (x, y) => `${String.fromCharCode(65 + x)}${y + 1}`;

/** Xoay hình khối theo góc 0..3 (mỗi bước 90 độ theo chiều kim đồng hồ) rồi chuẩn hóa về gốc (0, 0). */
export function rotateShape(shape, rot = 0) {
  const r = ((rot % 4) + 4) % 4;
  const pts = shape.map(([x, y]) => {
    if (r === 1) return [-y, x];
    if (r === 2) return [-x, -y];
    if (r === 3) return [y, -x];
    return [x, y];
  });
  const minX = Math.min(...pts.map((p) => p[0]));
  const minY = Math.min(...pts.map((p) => p[1]));
  return pts.map(([x, y]) => [x - minX, y - minY]);
}

export function shipCells(spec, x, y, rot = 0) {
  return rotateShape(spec.shape, rot).map(([dx, dy]) => [x + dx, y + dy]);
}

export function wedgeCells(size, x, y, rot = 0) {
  return rotateShape([[0, 0], [1, 0], [0, 1]], rot)
    .map(([dx, dy]) => [x + dx, y + dy])
    .filter(([cx, cy]) => inside(size, cx, cy));
}

export function crossCells(size, x, y) {
  return [[x, y], [x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]].filter(([cx, cy]) => inside(size, cx, cy));
}

export function isReef(mode, x, y) {
  return mode.reefs.some(([rx, ry]) => rx === x && ry === y);
}

export function isBeacon(mode, x, y) {
  return mode.beacons.some(([bx, by]) => bx === x && by === y);
}

/** Kiểm tra một danh sách đặt tàu [{ id, x, y, rot }] có hợp lệ hoàn toàn không. */
export function validateFleet(mode, placements) {
  if (!Array.isArray(placements) || placements.length !== mode.fleet.length) return { ok: false, error: 'Chưa đủ số lượng tàu.' };
  const byId = new Map(mode.fleet.map((s) => [s.id, s]));
  const usedShips = new Set();
  const occupied = new Set();
  const ships = [];
  for (const p of placements) {
    const spec = byId.get(p?.id);
    if (!spec || usedShips.has(spec.id)) return { ok: false, error: 'Danh sách tàu không hợp lệ.' };
    if (!Number.isInteger(p.x) || !Number.isInteger(p.y)) return { ok: false, error: 'Tọa độ tàu không hợp lệ.' };
    const rot = ((Number(p.rot) || 0) % 4 + 4) % 4;
    const cells = shipCells(spec, p.x, p.y, rot);
    for (const [cx, cy] of cells) {
      if (!inside(mode.size, cx, cy)) return { ok: false, error: `${spec.nameVi} bị tràn khỏi hải đồ.` };
      if (isReef(mode, cx, cy)) return { ok: false, error: `${spec.nameVi} không thể đặt lên Đá Ngầm.` };
      const k = keyOf(cx, cy);
      if (occupied.has(k)) return { ok: false, error: 'Các tàu không được chồng lên nhau.' };
      occupied.add(k);
    }
    usedShips.add(spec.id);
    ships.push({ id: spec.id, nameVi: spec.nameVi, color: spec.color, x: p.x, y: p.y, rot, cells, hits: [], armor: 0, sunk: false });
  }
  return { ok: true, ships };
}

/** Tự xếp đội hình ngẫu nhiên hợp lệ (ưu tiên thoáng, ít dính sát nhau để khó bị quét chùm). */
export function randomFleet(mode, rng = Math.random) {
  for (let attempt = 0; attempt < 120; attempt += 1) {
    const occupied = new Set();
    const placed = [];
    let ok = true;
    const preferGap = attempt < 60;
    for (const spec of mode.fleet) {
      const candidates = [];
      for (let rot = 0; rot < 4; rot += 1) {
        for (let y = 0; y < mode.size; y += 1) {
          for (let x = 0; x < mode.size; x += 1) {
            const cells = shipCells(spec, x, y, rot);
            if (!cells.every(([cx, cy]) => inside(mode.size, cx, cy) && !isReef(mode, cx, cy) && !occupied.has(keyOf(cx, cy)))) continue;
            if (preferGap) {
              const touches = cells.some(([cx, cy]) => [[-1, 0], [1, 0], [0, -1], [0, 1]].some(([dx, dy]) => occupied.has(keyOf(cx + dx, cy + dy))));
              if (touches) continue;
            }
            candidates.push({ id: spec.id, x, y, rot, cells });
          }
        }
      }
      if (!candidates.length) { ok = false; break; }
      const pick = candidates[Math.floor(rng() * candidates.length)];
      for (const [cx, cy] of pick.cells) occupied.add(keyOf(cx, cy));
      placed.push({ id: pick.id, x: pick.x, y: pick.y, rot: pick.rot });
    }
    if (ok) {
      const res = validateFleet(mode, placed);
      if (res.ok) return res.ships;
    }
  }
  throw new Error('Không thể xếp đội hình hợp lệ.');
}
