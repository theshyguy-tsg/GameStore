/**
 * Giữ thoại chạy khi người chơi thoát ra màn hình chính, sang ứng dụng khác hoặc tắt màn hình.
 *  - Điện thoại chỉ để trang chạy nền khi trang đang phát tiếng, nên lúc có người để nói chuyện cùng thì phát một đoạn gần như im lặng.
 *    Nhờ vậy máy cũng tự hiện khung phát nhạc trên thanh thông báo và màn khóa: đang ở bàn nào, với ai, bấm dừng là tắt tiếng.
 *  - Đã cho phép thông báo thì có thêm một thông báo với nút Tắt mic và Thoát thoại. Bấm nút không phải mở lại Tụ Bàn (sw.js chuyển lời).
 *  - Vuốt bỏ hẳn ứng dụng khỏi danh sách đang chạy thì trang bị đóng, không gì giữ lại được.
 */
import { Assets } from '../assets-registry.js?v=20270131w';

const TAG = 'tb-voice';
const ASKED = 'tb_voice_note_asked';
const PHONE = /Android|iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

/** Mười giây tiếng nhỏ dưới ngưỡng nghe. Im lặng tuyệt đối thì có máy coi như không phát gì và vẫn tạm dừng trang. */
function hushUrl() {
  const rate = 8000; const n = rate * 10; const b = new DataView(new ArrayBuffer(44 + n * 2));
  const text = (at, s) => [...s].forEach((c, i) => b.setUint8(at + i, c.charCodeAt(0)));
  text(0, 'RIFF'); b.setUint32(4, 36 + n * 2, true); text(8, 'WAVEfmt '); b.setUint32(16, 16, true); b.setUint16(20, 1, true); b.setUint16(22, 1, true);
  b.setUint32(24, rate, true); b.setUint32(28, rate * 2, true); b.setUint16(32, 2, true); b.setUint16(34, 16, true); text(36, 'data'); b.setUint32(40, n * 2, true);
  for (let i = 0; i < n; i += 1) b.setInt16(44 + i * 2, Math.round(Math.random() * 2 - 1), true);
  return URL.createObjectURL(new Blob([b.buffer], { type: 'audio/wav' }));
}

/** `voice()`: phần thoại. `where()`: { title, names } của bàn hay cuộc gọi đang ở. `force`: chạy cả trên máy tính, để thử. */
export function createVoiceKeep({ voice, where, force = false }) {
  const on = PHONE || force;
  let audio = null;
  let held = null; // thả khóa thì trình duyệt mới được đóng băng trang
  let back = false; // quay lại trang thì tự nghe và nói tiếp
  let resting = false; // người chơi bấm dừng ở thanh thông báo
  let shown = '';
  let wanted = false; // đang phải giữ trang chạy nền
  let plugAt = 0; // lần gần nhất tai nghe vừa cắm, rút hay đổi chế độ
  const status = () => voice()?.live() || { live: false, on: false, mic: false };

  function hold(yes) {
    if (yes && !held && navigator.locks) navigator.locks.request('tb-voice', { mode: 'shared' }, () => new Promise((free) => { held = free; })).catch(() => {});
    if (!yes && held) { held(); held = null; }
  }
  function start() {
    if (!audio) {
      audio = new Audio(hushUrl());
      audio.loop = true;
      audio.volume = 0.02;
      audio.addEventListener('pause', () => setTimeout(() => { if (wanted && !resting) start(); }, 500)); // tai nghe rớt thì điện thoại tự dừng mọi tiếng
    }
    if (audio.paused) audio.play().catch(() => {}); // chưa chạm vào trang thì lần chạm sau thử lại
  }
  const act = (name, fn) => { try { navigator.mediaSession.setActionHandler(name, fn); } catch { /* máy không có nút này */ } };
  function card(s) {
    if (!('mediaSession' in navigator)) return;
    const { title, names } = where();
    const icon = (size) => ({ src: new URL(Assets.brand(`icon_app_${size}.png`), location.href).href, sizes: `${size}x${size}`, type: 'image/png' });
    navigator.mediaSession.metadata = new MediaMetadata({ title: resting ? 'Thoại đang tạm dừng' : s.mic ? 'Đang nói chuyện' : 'Đang nghe, mic tắt', artist: names.length ? `${title}: ${names.join(', ')}` : title, album: 'Tụ Bàn', artwork: [icon(192), icon(512)] });
    navigator.mediaSession.playbackState = resting ? 'paused' : 'playing';
    try { navigator.mediaSession.setMicrophoneActive?.(s.mic); } catch { /* chưa hỗ trợ */ }
  }
  /**
   * Lệnh dừng tới từ ba nơi: người chơi bấm ở thanh thông báo, ứng dụng khác phát tiếng, hoặc tai nghe rớt hay đổi chế độ.
   * Đang nhìn vào trang thì không ai bấm ở thanh thông báo cả, nên đó là tai nghe: giữ nguyên cuộc gọi. Trang ở nền thì chờ xem có phải
   * vừa đổi tai nghe không. Còn lại coi như người chơi bấm dừng; quay lại Tụ Bàn là nối lại như cũ.
   */
  function pause() {
    const stay = () => { start(); voice().wake(); sync(); };
    if (!document.hidden) return void setTimeout(stay, 300);
    setTimeout(() => (Date.now() - plugAt < 3000 || !document.hidden ? stay() : rest()), 1200);
  }
  function rest() { resting = true; back = true; audio?.pause(); voice().hold(); voice().setOn(false); sync(); }
  function resume() { resting = false; voice().setOn(true); start(); sync(); }
  act('pause', pause); act('stop', rest); act('play', resume);
  act('togglemicrophone', () => voice().softMic(!status().mic)); act('hangup', rest);

  const worker = () => navigator.serviceWorker?.getRegistration().catch(() => null);
  async function note(s) {
    if (!('Notification' in globalThis) || Notification.permission !== 'granted') return;
    const reg = await worker();
    if (!reg) return;
    if (!document.hidden || (!s.live && !resting)) {
      if (shown) { shown = ''; for (const n of await reg.getNotifications({ tag: TAG })) n.close(); }
      return;
    }
    const { title, names } = where();
    const who = names.length ? `với ${names.join(', ')}` : 'Chưa có ai khác trong thoại';
    const head = resting ? 'Thoại đang tạm dừng' : s.mic ? (s.stuck ? 'Máy đang tạm giữ mic, bạn vẫn nghe được' : 'Bạn vẫn đang nói chuyện') : 'Bạn vẫn đang nghe, mic tắt';
    const actions = resting ? [{ action: 'on', title: 'Nghe lại' }] : [...(s.canMic ? [{ action: 'mic', title: s.mic ? 'Tắt mic' : 'Bật mic' }] : []), { action: 'off', title: 'Thoát thoại' }];
    const key = JSON.stringify([head, title, who, actions]);
    if (key === shown) return;
    shown = key;
    await reg.showNotification(head, { body: `${title}, ${who}. Chạm để quay lại.`, tag: TAG, silent: true, requireInteraction: true, icon: Assets.brand('icon_app_192.png'), badge: Assets.brand('icon_app_192.png'), actions, data: { voice: true } }).catch(() => { shown = ''; });
  }

  /** Gọi mỗi khi thoại đổi: vào ra bàn, bật tắt mic, có người tới. */
  function sync() {
    if (!on) return;
    const s = status();
    if (s.on) resting = false;
    const run = s.live && !resting;
    wanted = run;
    hold(run);
    if (run) start(); else if (audio && !audio.paused) audio.pause();
    if (run || resting) card(s);
    else if ('mediaSession' in navigator && navigator.mediaSession.metadata) { navigator.mediaSession.metadata = null; navigator.mediaSession.playbackState = 'none'; }
    void note(s);
  }

  /** Vừa bật mic lần đầu trên điện thoại: xin phép thông báo một lần, để thoát ra ngoài vẫn thấy mình đang nói. */
  function askNote() {
    if (!on || !('Notification' in globalThis) || Notification.permission !== 'default' || localStorage.getItem(ASKED)) return;
    localStorage.setItem(ASKED, '1');
    try { Promise.resolve(Notification.requestPermission()).then(sync, () => {}); } catch { /* máy đòi phải chạm: còn mục Báo khi có lời mời ở Cài đặt */ }
  }

  if (on) {
    navigator.mediaDevices?.addEventListener?.('devicechange', () => { plugAt = Date.now(); });
    document.addEventListener('visibilitychange', () => { if (!document.hidden) { voice().settleMic(); if (back) { back = false; resume(); voice().restore(); } } sync(); });
    document.addEventListener('pointerdown', () => { if (audio?.paused && status().live && !resting) start(); });
    navigator.serviceWorker?.addEventListener('message', ({ data }) => {
      if (data?.type !== 'voice') return;
      if (data.action === 'mic') voice().softMic(!status().mic);
      else if (data.action === 'on') resume();
      else if (data.action === 'off') { resting = back = false; voice().setOn(false); sync(); }
    });
  }
  return { sync, askNote, busy: () => status().live, state: () => ({ on, resting, playing: Boolean(audio && !audio.paused), held: Boolean(held), title: navigator.mediaSession?.metadata?.title || '', artist: navigator.mediaSession?.metadata?.artist || '' }) };
}
