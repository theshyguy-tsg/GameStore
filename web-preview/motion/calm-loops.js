/**
 * Hình lặp mãi trên điện thoại chỉ được chạy vài giây rồi đứng yên. Còn một hình `infinite` nào chạy là máy phải vẽ lại màn hình 60 lần mỗi giây,
 * dù người chơi chỉ đang ngồi chờ lượt; iPhone đời cũ nóng lên chủ yếu vì vậy. File này lo cho mọi hình, kể cả hình của trò mới thêm sau.
 * Hình được đi nốt vòng đang chạy rồi trở về dáng gốc nên không bị khựng. Báo hiệu cần chạy lâu (đang tải, đang gọi) thì khai tên ở KEEP.
 */
const EVERY = 3000;
const LONG = 8000; // chạy tối đa chừng này, kể từ lúc hình hiện ra
const KEEP = /spin|load|wait|ring|call|rec|dots|typing/i;

const phone = () => document.documentElement.dataset.device === 'mobile' && document.documentElement.dataset.fx !== 'full';

export function settleLoops(now = document.getAnimations()) {
  let left = 0;
  for (const a of now) {
    const fx = a.effect; const time = fx?.getTiming?.();
    if (time?.iterations !== Infinity || a.playState !== 'running' || !(time.duration > 0) || KEEP.test(a.animationName || a.id || '')) continue;
    if (a.currentTime < LONG) { left += 1; continue; }
    const round = time.direction.startsWith('alternate') ? 2 : 1; // chạy đi chạy về thì dừng ở lúc đã về
    fx.updateTiming({ iterations: Math.max(round, Math.ceil((a.currentTime - time.delay) / time.duration / round) * round) });
  }
  return left;
}
export function startCalmLoops() {
  setInterval(() => { if (!document.hidden && phone()) settleLoops(); }, EVERY);
}
