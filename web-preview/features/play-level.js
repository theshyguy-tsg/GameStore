/** Cấp theo giờ chơi của từng trò. Máy chủ tính (server/src/progression.js), ở đây chỉ đọc và viết ra chữ. */
export const levelIn = (account, gameId) => account?.user?.games?.find((g) => g.gameId === gameId) || { gameId, seconds: 0, level: 0, into: 0, need: 3600 };
/** Cấp cao nhất trong các trò, dùng cho huy hiệu nhỏ cạnh ảnh đại diện. */
export const topLevel = (account) => Math.max(0, ...(account?.user?.games || []).map((g) => g.level));

/** 45 -> "45 phút", 5000 giây -> "1 giờ 23 phút". */
export function playTime(seconds = 0) {
  const min = Math.floor(seconds / 60);
  const h = Math.floor(min / 60);
  if (!h) return `${min} phút`;
  return min % 60 && h < 100 ? `${h} giờ ${min % 60} phút` : `${h.toLocaleString('vi-VN')} giờ`;
}
export const toNext = (g) => `Còn ${playTime(Math.max(60, g.need - g.into))} nữa lên cấp ${g.level + 1}`;
