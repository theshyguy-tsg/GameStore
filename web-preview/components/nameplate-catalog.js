/**
 * Tụ Bàn — Data-Driven Player Nameplate & Room Interaction Catalog (Single Source of Truth)
 * Năm mẫu dưới đây có kiểu riêng trong CSS. Mẫu thêm từ Studio (món `nameplate` của cửa hàng sảnh) nạp bằng addNameplates, dùng màu --np và hình --np-img.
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

export function addNameplates(items) {
  for (const x of items) {
    if (NAMEPLATE_CATALOG.some((n) => n.id === x.id)) continue;
    NAMEPLATE_CATALOG.push({ id: x.id, nameVi: x.nameVi, rarity: x.rarity, cls: x.cssVars['--np-img'] ? 'np-shop has-art' : 'np-shop', accent: x.cssVars['--np'] || '#8ea8c6', image: x.cssVars['--np-img'] || '', descVi: x.descriptionVi });
  }
}
/** Biến giao diện của một biển tên, dùng trong style="…". */
export const plateStyle = (np) => `--np:${np.accent}${np.image ? `;--np-img:${np.image}` : ''}`;

export function resolveNameplate(nameplateId, isHost = false) {
  const found = NAMEPLATE_CATALOG.find((x) => x.id === nameplateId);
  if (found) return found;
  return isHost ? NAMEPLATE_CATALOG[1] : NAMEPLATE_CATALOG[0];
}
