/** Chuông cuộc gọi: có người gọi tới, chờ bên kia bắt máy, vừa nối, vừa gác. Âm thanh do tools/audio/call_tones.py tạo. */
const V = new URL(import.meta.url).searchParams.get('v') || '';
const url = (name) => `/assets/platform/audio/${name}.m4a?v=${V}`;
const BUZZ = [420, 180, 420, 1400]; // rung theo nhịp chuông

export function createRinger({ volume = () => 1, vibrate = () => true }) {
  const box = {}; let now = ''; let buzz = null;
  const get = (name) => (box[name] ??= Object.assign(new Audio(url(name)), { preload: 'auto' }));
  const loud = (k) => Math.max(0, Math.min(1, volume() * k));
  function stop() { if (!now) return; const a = box[now]; now = ''; clearInterval(buzz); buzz = null; navigator.vibrate?.(0); if (a) { a.pause(); a.currentTime = 0; } }
  function start(name, k) {
    if (now === name) return; stop(); now = name;
    const a = get(name); a.loop = true; a.volume = loud(k);
    // Trình duyệt chưa cho phát khi người dùng chưa chạm vào trang: chạm một cái là chuông vang tiếp
    a.play().catch(() => { document.addEventListener('pointerdown', () => { if (now === name) a.play().catch(() => {}); }, { once: true, capture: true }); });
    if (name === 'call_ring' && vibrate()) { const go = () => navigator.vibrate?.(BUZZ); go(); buzz = setInterval(go, 2420); }
  }
  const once = (name, k) => { const a = get(name); a.volume = loud(k); a.currentTime = 0; a.play().catch(() => {}); };
  return {
    /** Trạng thái lúc này: 'in' có người gọi tới, 'out' đang chờ bắt máy, '' là im. Gọi bao nhiêu lần cũng được. */
    set(state) { if (state === 'in') start('call_ring', 1); else if (state === 'out') start('call_wait', 0.8); else stop(); },
    joined: () => once('call_on', 0.8), ended: () => once('call_off', 0.7),
  };
}
