/**
 * Loạn Biển — Cấu hình hiệu ứng đánh nhau. Đổi hình thì thay tấm ảnh trong assets/games/loan-bien/fx/,
 * thêm lá mới thì thêm một dòng ở SHOTS. Máy vẽ (fx-stage.js) và kịch bản (combatFx.js) không cần sửa.
 */

/** Tấm hình: mỗi tấm là một lưới khung hình đều nhau, đọc từ trái sang phải. */
export const SHEETS = {
  blast: { file: 'fx_blast.webp', cols: 5, count: 20, w: 224, h: 224 },
  smoke: { file: 'fx_smoke.webp', cols: 4, count: 16, w: 176, h: 176 },
  muzzle: { file: 'fx_muzzle.webp', cols: 2, count: 8, w: 288, h: 144 },
  splash: { file: 'fx_splash.webp', cols: 5, count: 20, w: 240, h: 240 },
  blood: { file: 'fx_blood.webp', cols: 4, count: 16, w: 240, h: 240 },
  stain: { file: 'fx_stain.webp', cols: 3, count: 6, w: 200, h: 200 },
  splinter: { file: 'fx_splinter.webp', cols: 4, count: 8, w: 96, h: 96 },
  bullet: { file: 'fx_bullet.webp', cols: 1, count: 1, w: 256, h: 64 },
  ball: { file: 'fx_cannonball.webp', cols: 1, count: 1, w: 128, h: 128 },
  blastTide: { file: 'fx_blast_tide.webp', cols: 5, count: 20, w: 224, h: 224 },
  mist: { file: 'fx_mist.webp', cols: 4, count: 16, w: 176, h: 176 },
  slash: { file: 'fx_slash.webp', cols: 4, count: 8, w: 256, h: 256 },
  cut: { file: 'fx_cut.webp', cols: 2, count: 10, w: 384, h: 192 },
  aura: { file: 'fx_aura.webp', cols: 5, count: 20, w: 224, h: 224 },
  hook: { file: 'fx_hook.webp', cols: 1, count: 1, w: 256, h: 256 },
  cage: { file: 'fx_cage.webp', cols: 1, count: 1, w: 384, h: 384 },
  kraken: { file: 'fx_kraken.webp', cols: 1, count: 1, w: 640, h: 560 },
  tentacle: { file: 'fx_tentacle.webp', cols: 1, count: 1, w: 1024, h: 208 },
  mine: { file: 'fx_mine.webp', cols: 1, count: 1, w: 320, h: 320 },
  wreck: { file: 'fx_wreck.webp', cols: 1, count: 1, w: 512, h: 448 },
  helm: { file: 'fx_helm.webp', cols: 1, count: 1, w: 448, h: 448 },
  axe: { file: 'fx_axe.webp', cols: 1, count: 1, w: 320, h: 320 },
  crate: { file: 'fx_crate.webp', cols: 1, count: 1, w: 352, h: 320 },
  plank: { file: 'fx_plank.webp', cols: 1, count: 1, w: 96, h: 64 },
};

/** Lá tấn công bay ra kiểu gì. Không có trong bảng thì là một viên đạn súng. */
export const SHOTS = {
  volley_fire: 'ball',
  dc_howitzer: 'ball',
  dc_buffalo_bill: 'ball',
  sm_harpoon: 'heavy',
  dc_knife: 'heavy',
  stampede: 'whip',
};

/** Cầm vũ khí này thì lá Khai Hỏa! đổi tranh và đánh ra kiểu khác. Thêm vũ khí thì thêm một dòng. */
export const WEAPON_SHOTS = { twin_iron: { kind: 'slash', art: { quickdraw: 'quickdraw_katana' } } };

/** Mọi hiệu ứng kéo dài gấp bấy nhiêu lần bản gốc. Để gần 1 cho đòn đánh dứt khoát: cảm giác chậm rãi đến từ
 * khoảng lấy đà, khựng lúc trúng và khói tàn, không phải từ việc quay chậm vụ nổ. Nhịp trận: server/src/rules/pace.js. */
export const SLOW = 1.3;
/** Lấy đà ở mạn tàu trước khi đạn bay, và khựng hình lúc trúng đòn (mili giây). */
export const WINDUP_MS = 240;
export const FREEZE_MS = 70;
/** Hai tông năng lượng dùng chung cho mọi đòn: `hot` lửa đạn, `tide` nước và khí kiếm. */
export const TONES = {
  hot: { blast: 'blast', smoke: 'smoke', glow: '255,176,80', edge: '255,226,168', hot: '255,240,190', cold: '255,112,26' },
  verdant: { blast: 'blast', smoke: 'smoke', glow: '52,211,153', edge: '176,255,218', hot: '232,255,244', cold: '40,214,142' },
  tide: { blast: 'blastTide', smoke: 'mist', glow: '86,196,255', edge: '190,240,255', hot: '240,253,255', cold: '60,166,240' },
};

/** Tầm vũ khí từ đây trở lên thì đạn to hơn và giật mạnh hơn. */
export const HEAVY_RANGE = 3;

export const FLIGHT_MS = { bullet: 320, heavy: 360, ball: 760, slash: 430, whip: 760 };
