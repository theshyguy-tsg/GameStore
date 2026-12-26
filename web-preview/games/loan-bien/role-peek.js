/**
 * Úp vai khi chơi: vai của mình giấu trong mặt dây chuyền ở khay bài, chạm một cái thì nắp bật lên, chạm nữa hoặc bốn giây sau thì đóng sập.
 * Để người ngồi cạnh hay người xem chia sẻ màn hình không liếc được. Tắt ở Cài đặt, mục Hiển thị (`hideRole`).
 * Mọi chỗ có thể lộ vai đều có `data-role-hold` ; CSS ở deck.css chạy theo lớp `is-role-peek` của trang: mặt dây chuyền `.lk`, hoặc lá hai mặt `.rp-down` / `.rp-up` ở màn xem bài.
 */
const root = document.documentElement;
let held = false;
let since = 0;

const show = (on) => {
  if (held === on) return;
  held = on;
  root.classList.toggle('is-role-peek', on);
  (on ? onOpen : onShut)();
};
let onOpen = () => {}; let onShut = () => {};

const STAY_MS = 4000; // mở rồi mà quên đóng thì tự đóng, để người ngồi cạnh khỏi thấy
const HOLD_MS = 350; // nhấn lâu hơn chừng này là kiểu giữ: bỏ tay thì đóng luôn
let timer = null; let pressing = false;

/** Chạm một cái là mở, chạm lần nữa (hay chạm chỗ khác) là đóng. Ai quen giữ tay thì vẫn giữ được. `open()`, `shut()`: tiếng và rung. */
export function bindRolePeek({ open = () => {}, shut = () => {} }) {
  onOpen = open; onShut = shut;
  const spotOf = (e) => e.target.closest?.('[data-role-hold]');
  const close = () => { clearTimeout(timer); pressing = false; show(false); };
  const stay = () => { clearTimeout(timer); timer = setTimeout(close, STAY_MS); };
  document.addEventListener('pointerdown', (e) => {
    if (e.button) return;
    if (held || !spotOf(e)) return close();
    since = e.timeStamp; pressing = true;
    show(true);
  });
  document.addEventListener('pointerup', (e) => { if (!pressing) return; pressing = false; if (e.timeStamp - since < HOLD_MS) stay(); else close(); });
  document.addEventListener('pointercancel', close);
  addEventListener('blur', close);
  document.addEventListener('visibilitychange', close);
  document.addEventListener('contextmenu', (e) => { if (spotOf(e)) e.preventDefault(); });
  document.addEventListener('keydown', (e) => { if (e.repeat || ![' ', 'Enter'].includes(e.key) || !spotOf(e)) return; e.preventDefault(); if (held) close(); else { show(true); stay(); } });
}
