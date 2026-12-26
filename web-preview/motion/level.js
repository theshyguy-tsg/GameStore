/**
 * Mức hiệu ứng, một chỗ quyết định cho cả game. Người chơi chọn ở Cài đặt, mục Hiệu ứng (`<html data-fx>`):
 *   auto (theo máy)  |  full (luôn đầy đủ, kể cả khi máy bật "Giảm chuyển động")  |  lite (luôn nhẹ)
 * Chọn "full" thì các luật CSS dành riêng cho máy giảm chuyển động cũng được gỡ, nên mọi màn đều chuyển động như máy thường.
 */
const chosen = () => document.documentElement.dataset.fx || 'auto';
export const systemCalm = () => Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
/** Bỏ hẳn các màn diễn, chỉ còn chữ và màu. */
export const isCalm = () => chosen() !== 'full' && systemCalm();
/** Vẫn diễn nhưng ít hạt hơn: máy yếu, màn điện thoại. */
export const isEco = () => (chosen() === 'lite' || document.documentElement.dataset.saver === 'on' ? true : chosen() === 'full' ? false : document.documentElement.dataset.perf === 'eco' || window.innerWidth <= 760);

const kept = new Map(); // luật @media -> điều kiện gốc
function applyCss() {
  const off = chosen() === 'full';
  for (const sheet of document.styleSheets) {
    let rules;
    try { rules = sheet.cssRules; } catch { continue; }
    for (const r of rules) {
      if (!(r instanceof CSSMediaRule)) continue;
      const was = kept.get(r) || r.media.mediaText;
      if (!was.includes('prefers-reduced-motion')) continue;
      kept.set(r, was);
      r.media.mediaText = off ? 'not all' : was;
    }
  }
}
export function setLevel(level) {
  document.documentElement.dataset.fx = level;
  applyCss();
  if (document.readyState !== 'complete') addEventListener('load', applyCss, { once: true }); // file kiểu tải xong sau
}
/** Đọc lựa chọn đã lưu trước khi vẽ lần đầu, để không có màn nào lỡ chạy ở mức thấp. */
export function loadLevel() {
  let saved = 'auto';
  try { saved = JSON.parse(localStorage.getItem('tb_settings'))?.fxLevel || 'auto'; } catch { /* chưa lưu gì */ }
  setLevel(saved);
}
