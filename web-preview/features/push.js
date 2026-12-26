/**
 * Thông báo của Tụ Bàn trên máy này: tin nhắn, cuộc gọi, lời mời vẫn tới khi đã đóng app.
 * Xin quyền chỉ khi người chơi bấm Bật. Gửi địa chỉ nhận lên máy chủ (server/src/social/webPush.js), phần hiện thông báo ở sw.js.
 * Đăng xuất thì gọi `forget()`: máy này thôi nhận tin của tài khoản cũ.
 */
import { button, delegate, icon } from './page-kit.js?v=20270131w';

const MARK = 'tb_push'; // 'off': tự tắt · '<mã người>|<ngày>': đã đăng ký cho ai, hôm nào
const HIDE = 'tb_push_hide';
const IOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const can = 'serviceWorker' in navigator && 'PushManager' in globalThis && 'Notification' in globalThis;
const bytes = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
const worker = () => Promise.race([navigator.serviceWorker.ready, new Promise((_, no) => { setTimeout(() => no(new Error('chưa có phần chạy nền')), 9000); })]);

export function createPush({ api, render, notify, isGuest, meId }) {
  let busy = false;
  const isOn = () => can && Notification.permission === 'granted' && (localStorage.getItem(MARK) || 'off') !== 'off';

  async function register() {
    const reg = await worker();
    const { key } = await api('/api/push/key');
    if (!key) throw new Error('máy chủ chưa sẵn sàng');
    let sub = await reg.pushManager.getSubscription();
    const same = sub?.options?.applicationServerKey && btoa(String.fromCharCode(...new Uint8Array(sub.options.applicationServerKey))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '') === key;
    if (sub && !same) { await sub.unsubscribe(); sub = null; }
    sub ||= await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes(key) });
    const res = await api('/api/push/on', { method: 'POST', body: JSON.stringify({ sub: sub.toJSON() }) });
    if (!res.ok) throw new Error(res.error || 'máy chủ chưa nhận');
    localStorage.setItem(MARK, `${meId()}|${new Date().toDateString()}`);
  }

  async function turnOn() {
    if (busy) return;
    if (!can) return void notify(IOS ? 'Trên iPhone, hãy cài Tụ Bàn lên màn hình chính rồi bật ở đó.' : 'Trình duyệt này chưa nhận được thông báo.');
    busy = true; render();
    try {
      const got = await Notification.requestPermission();
      if (got === 'denied') notify('Trình duyệt đang chặn thông báo của Tụ Bàn. Hãy mở lại trong cài đặt trình duyệt.');
      if (got === 'granted') { await register(); notify('Đã bật thông báo trên máy này.'); }
    } catch (err) { console.warn('Chưa bật được thông báo:', err.message); notify('Chưa bật được thông báo, bạn thử lại nhé.'); }
    busy = false; render();
  }
  /** Gỡ máy này khỏi danh sách nhận. `forever`: người chơi tự tắt, đừng tự bật lại. */
  async function drop(mark) {
    localStorage.setItem(MARK, mark);
    if (!can) return;
    await clear();
    const sub = await navigator.serviceWorker.getRegistration().then((r) => r?.pushManager.getSubscription()).catch(() => null);
    if (!sub) return;
    await api('/api/push/off', { method: 'POST', body: JSON.stringify({ endpoint: sub.endpoint }) }).catch(() => {});
    await sub.unsubscribe().catch(() => {});
  }
  delegate('push', {
    on: turnOn,
    off: async () => { await drop('off'); notify('Đã tắt thông báo trên máy này.'); render(); },
    hide: () => { localStorage.setItem(HIDE, String(Date.now() + 7 * 86_400_000)); render(); },
  });

  /** Cất thông báo đã xem: của một cuộc trò chuyện, hoặc tất cả khi đăng xuất. */
  async function clear(tag) {
    const reg = await navigator.serviceWorker?.getRegistration().catch(() => null);
    for (const n of await reg?.getNotifications(tag ? { tag } : {}) || []) n.close();
  }

  return {
    clear, turnOn, isOn,
    /** Đăng nhập xong hoặc mở lại app: máy đã cho phép thì đăng ký lại mỗi ngày một lần, hoặc khi đổi tài khoản. */
    sync() {
      if (!can || isGuest() || Notification.permission !== 'granted') return;
      const mark = localStorage.getItem(MARK);
      if (mark === 'off' || !mark || mark === `${meId()}|${new Date().toDateString()}`) return;
      void register().catch((err) => console.warn('Chưa làm mới được thông báo:', err.message));
    },
    /** Gọi TRƯỚC khi bỏ phiên đăng nhập. Người sau đăng nhập trên máy này sẽ tự đăng ký lại. */
    forget: () => (isOn() ? drop('|') : Promise.resolve()),
    /** Dòng mời bật, đặt đầu danh sách tin nhắn. */
    renderCard() {
      if (isGuest() || isOn() || (can && Notification.permission === 'denied') || (!can && !IOS) || Number(localStorage.getItem(HIDE) || 0) > Date.now()) return '';
      return `<section class="ps-card">${icon('bell', 30)}<p><b>Bật thông báo</b><small>Có tin nhắn hay cuộc gọi là điện thoại báo, kể cả khi đã đóng Tụ Bàn.</small></p>${button(busy ? 'Đang bật' : 'Bật', { kind: 'main', on: { 'data-push': 'on', disabled: busy } })}<button type="button" class="ps-x" data-push="hide" aria-label="Để sau">×</button></section>`;
    },
    renderSetting: () => (!can ? button('Xem cách bật', { kind: 'chip', on: { 'data-push': 'on' } }) : isOn() ? button('Đang bật, bấm để tắt', { kind: 'chip', on: { 'data-push': 'off' } }) : button(busy ? 'Đang bật' : 'Bật', { kind: 'chip', on: { 'data-push': 'on', disabled: busy } })),
  };
}
