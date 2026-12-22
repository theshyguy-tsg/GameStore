/**
 * Tụ Bàn — Data-Driven Player Nameplate & Room Interaction Catalog (Single Source of Truth)
 * Adding a new seasonal/VIP nameplate only requires adding an entry here (+ optional shop catalog entry).
 */

export const NAMEPLATE_CATALOG = [
  {
    id: 'np_default',
    nameVi: 'Hải Quân Cổ Điển',
    rarity: 'common',
    cls: 'np-default',
    accent: '#8ea8c6',
    descVi: 'Viền thép xanh biển trầm chuẩn Tụ Bàn.',
  },
  {
    id: 'np_captain_wood',
    nameVi: 'Gỗ Sồi Khảm Đồng',
    rarity: 'rare',
    cls: 'np-captain-wood',
    accent: '#e2b563',
    descVi: 'Khung gỗ sồi đóng đinh đồng cổ phong cách thuyền trưởng.',
  },
  {
    id: 'np_admiral_gold',
    nameVi: 'Đô Đốc Hoàng Kim',
    rarity: 'legendary',
    cls: 'np-admiral-gold',
    accent: '#ffd873',
    descVi: 'Biển tên viền vàng hoàng kim cao quý của Đô Đốc hạm đội.',
  },
  {
    id: 'np_pirate_crimson',
    nameVi: 'Hải Tặc Hắc Ám',
    rarity: 'epic',
    cls: 'np-pirate-crimson',
    accent: '#f06868',
    descVi: 'Thép đen rèn lửa viền đỏ thẫm của băng Hải Tặc khét tiếng.',
  },
  {
    id: 'np_kraken_abyss',
    nameVi: 'Đáy Biển Kraken',
    rarity: 'epic',
    cls: 'np-kraken-abyss',
    accent: '#54e2c2',
    descVi: 'Ánh lân tinh xanh ngọc sâu thẳm vùng biển Kraken.',
  },
];

export const ROOM_POKE_ACTIONS = [
  { id: 'tomato', emoji: '🍅', label: 'Ném cà chua', sfx: 'cannon' },
  { id: 'rum',    emoji: '🍺', label: 'Cụng ly Rum', sfx: 'chime' },
  { id: 'rose',   emoji: '🌹', label: 'Tặng hoa',    sfx: 'chime' },
  { id: 'cannon', emoji: '💣', label: 'Pháo trêu',   sfx: 'cannon' },
  { id: 'egg',    emoji: '🥚', label: 'Ném trứng',   sfx: 'card' },
  { id: 'cheer',  emoji: '👏', label: 'Cổ vũ',       sfx: 'chime' },
];

export function resolveNameplate(nameplateId, isHost = false) {
  const found = NAMEPLATE_CATALOG.find((x) => x.id === nameplateId);
  if (found) return found;
  return isHost ? NAMEPLATE_CATALOG[1] : NAMEPLATE_CATALOG[0];
}
