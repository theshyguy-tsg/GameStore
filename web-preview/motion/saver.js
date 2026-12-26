/**
 * Tiết kiệm pin. Hai việc:
 *  1. Mọi điện thoại (`<html data-device="mobile">`): hình nhấp nháy mãi chỉ chạy vài nhịp rồi đứng yên (cuối eco-perf.css). Lúc ngồi chờ lượt màn hình
 *     không phải vẽ lại hình nào, chip và màn hình được nghỉ. Đây là phần tiết kiệm lớn nhất, không ai thấy khác.
 *  2. Chế độ Tiết kiệm pin (`data-saver="on"`): thêm nền bàn tối, tắt nhạc và cảnh nền, đòn đánh 30 hình một giây.
 *     Cài đặt có ba mức: tự động (pin còn 30% trở xuống và không cắm sạc), luôn bật, tắt. iPhone không cho trang biết mức pin nên tự động không chạy.
 * Ngoài ra ghi lại pin đã dùng trong mỗi trận trên máy này, để biết con số thật thay vì đoán.
 */
const root = document.documentElement;
const LOG = 'tb_pin_log';
const LOW = 0.3;
let choice = 'auto';
let cell = null; // BatteryManager
let onChange = () => {};
let from = null; // { at, level }: lúc vào trận

export const isSaving = () => root.dataset.saver === 'on';
/** Khoảng cách ngắn nhất giữa hai hình của lớp hiệu ứng, tính bằng mili giây. Máy 120Hz cũng chỉ cần 60. */
export const frameGap = () => (isSaving() ? 31 : root.dataset.device === 'mobile' ? 15 : 0);

function settle() {
  const on = choice === 'on' || (choice === 'auto' && Boolean(cell) && !cell.charging && cell.level <= LOW);
  if (on === isSaving()) return;
  root.dataset.saver = on ? 'on' : 'off';
  onChange(on);
}
export function startSaver(changed) {
  onChange = changed;
  navigator.getBattery?.().then((b) => {
    cell = b;
    for (const e of ['levelchange', 'chargingchange']) b.addEventListener(e, () => { if (b.charging) from = null; settle(); }); // cắm sạc giữa trận thì số đo không còn đúng
    settle();
  }, () => {});
}
export function setSaver(v) { choice = v; settle(); }

/** Gọi sau mỗi lần vẽ. Vào trận thì ghi mức pin, hết trận thì tính đã dùng bao nhiêu. Trận dưới 5 phút không tính vì pin chỉ báo theo từng 1%. */
export function followMatch(inMatch) {
  if (!cell || inMatch === Boolean(from)) { if (inMatch || !from) return; }
  if (inMatch) { if (!cell.charging) from = { at: Date.now(), level: cell.level }; return; }
  if (!from) return;
  const minutes = Math.round((Date.now() - from.at) / 60_000);
  const used = Math.round((from.level - cell.level) * 100);
  from = null;
  if (minutes < 5 || used < 0) return;
  localStorage.setItem(LOG, JSON.stringify([{ at: Date.now(), minutes, used, saver: isSaving() }, ...readLog()].slice(0, 10)));
}
export function readLog() { try { return JSON.parse(localStorage.getItem(LOG)) || []; } catch { return []; } }
/** Một câu cho Cài đặt, rỗng nếu chưa đo được. */
export function logLine() {
  const list = readLog();
  if (!list.length) return cell ? 'Chơi xong một trận trên 5 phút mà không cắm sạc, ở đây sẽ ghi trận đó hết bao nhiêu pin.' : '';
  const minutes = list.reduce((n, x) => n + x.minutes, 0);
  const used = list.reduce((n, x) => n + x.used, 0);
  const last = list[0];
  return `Trận gần nhất: ${last.minutes} phút, hết ${last.used}% pin.${list.length > 1 ? ` Trung bình ${list.length} trận: khoảng ${((used / minutes) * 30).toFixed(1)}% cho 30 phút.` : ''}`;
}
