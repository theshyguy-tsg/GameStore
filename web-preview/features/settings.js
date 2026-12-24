/**
 * Cài đặt. Thêm một mục chỉ cần thêm một dòng vào GROUPS (và `apply` nếu nó đổi gì đó ngay trên máy).
 * Mỗi nhóm tối đa bốn dòng. Phần này là một mục của Bảng cá nhân (features/desk.js).
 * Giá trị nằm trong tài khoản; khách chưa đăng nhập thì lưu trên máy này.
 */
import { attrs, button, delegate, esc, panel, sheet, tabs } from './page-kit.js?v=20270119m';

const LOCAL = 'tb_settings';
export const GROUPS = [
  { title: 'Âm thanh', items: [
    { key: 'sfxEnabled', type: 'switch', label: 'Tiếng trong trận', def: true },
    { key: 'masterVolume', type: 'range', label: 'Âm lượng', def: 80, min: 0, max: 100, step: 5, unit: '%', off: (v) => !v('sfxEnabled') },
    { key: 'hapticsEnabled', type: 'switch', label: 'Rung khi bị bắn', def: true, only: () => 'vibrate' in navigator },
  ] },
  { title: 'Thoại', items: [
    { key: 'voiceVolume', type: 'range', label: 'Tiếng người khác', def: 100, min: 0, max: 100, step: 5, unit: '%', only: () => canSetVolume },
    { key: 'noiseSuppression', type: 'switch', label: 'Khử tiếng ồn', note: 'Lọc quạt, xe cộ và tiếng gõ phím.', def: 'strong', values: ['off', 'strong'], read: (v) => (v === 'off' ? 'off' : 'strong') },
    { key: 'micDeviceId', type: 'device', kind: 'audioinput', label: 'Micro', def: 'default', local: true, only: () => Boolean(navigator.mediaDevices) },
    { key: 'speakerDeviceId', type: 'device', kind: 'audiooutput', label: 'Loa hoặc tai nghe', def: 'default', local: true, only: () => 'setSinkId' in HTMLMediaElement.prototype },
  ] },
  { title: 'Kiểm tra loa và mic', items: [{ key: 'voiceCheck', type: 'check' }] },
  { title: 'Hiển thị', items: [
    { key: 'targetFps', type: 'choice', label: 'Độ mượt', note: '60 nhẹ máy nhất. 90 và 120 cần màn hình hỗ trợ.', def: 60, options: [[60, '60'], [90, '90'], [120, '120']] },
    { key: 'fxLevel', type: 'pick', label: 'Hiệu ứng', note: 'Chọn Đầy đủ nếu thấy ít hiệu ứng.', def: 'auto', local: true, options: [['auto', 'Theo máy'], ['full', 'Đầy đủ'], ['lite', 'Nhẹ']] },
    { key: 'snowEnabled', type: 'switch', label: 'Hạt sáng ở sảnh', note: 'Tự tắt khi vào bàn chơi.', def: true },
    { key: 'sidebarExpanded', type: 'switch', label: 'Thanh bên rộng', note: 'Hiện cả chữ cạnh biểu tượng.', def: false, only: () => innerWidth > 760 },
    { key: 'locale', type: 'pick', label: 'Ngôn ngữ', def: 'vi', local: true, options: [['vi', 'Tiếng Việt'], ['en', 'English (thử)']] },
    { key: 'deviceCheck', type: 'report' },
  ] },
  { title: 'Tài khoản', items: [
    { key: 'invitePref', type: 'pick', label: 'Ai được mời bạn vào bàn', def: 'everyone', options: [['everyone', 'Mọi người'], ['friends', 'Bạn bè'], ['none', 'Không ai']] },
    { key: 'browserNotif', type: 'permission', label: 'Báo khi có lời mời', note: 'Hiện thông báo kể cả khi bạn đang ở trang khác.', only: () => 'Notification' in globalThis },
    { key: 'session', type: 'session' },
  ] },
];
/** iPhone chỉ cho chỉnh âm lượng bằng nút trên máy. */
const canSetVolume = (() => { const a = new Audio(); a.volume = 0.5; return a.volume === 0.5; })();
const ITEMS = new Map(GROUPS.flatMap((g) => g.items).map((i) => [i.key, i]));
const readLocal = () => { try { return JSON.parse(localStorage.getItem(LOCAL)) || {}; } catch { return {}; } };

export function createSettings({ state, api, render, notify, isGuest, account, apply = {}, seed = {}, devices = async () => [], check = () => null, device = () => null }) {
  const local = { ...seed, ...readLocal() };
  const value = (key) => {
    const item = ITEMS.get(key);
    const v = (item.local || isGuest() ? undefined : state.account?.settings?.[key]) ?? local[key] ?? item.def;
    return item.read ? item.read(v) : v;
  };
  const found = {}; // micro và loa của máy này, theo từng loại
  async function loadDevices() {
    for (const { key, kind } of ITEMS.values()) if (kind) found[key] = await devices(kind);
    if (state.dockPanel === 'settings' || state.voiceSheet) render();
  }
  function open() { loadDevices(); check()?.open(); }
  const applyAll = () => { for (const [key, fn] of Object.entries(apply)) fn(value(key)); };

  let timer = null;
  function set(key, next) {
    local[key] = next;
    localStorage.setItem(LOCAL, JSON.stringify(local));
    if (!ITEMS.get(key).local && !isGuest()) {
      state.account.settings = { ...state.account.settings, [key]: next };
      clearTimeout(timer);
      timer = setTimeout(async () => {
        const res = await api('/api/settings', { method: 'PUT', body: JSON.stringify({ [key]: value(key) }) }).catch(() => ({}));
        if (!res.ok) notify('Chưa lưu được cài đặt, thử lại nhé.');
      }, ITEMS.get(key).type === 'range' ? 250 : 0);
    }
    apply[key]?.(next, true);
  }

  delegate('set', {
    choice: (el) => {
      const item = ITEMS.get(el.dataset.key);
      set(item.key, item.options.find(([v]) => String(v) === el.dataset.id)[0]);
      render();
    },
    device: (el) => { set(el.dataset.key, el.value); render(); },
    pick: (el) => {
      const item = ITEMS.get(el.dataset.key);
      set(item.key, item.options.find(([v]) => String(v) === el.value)[0]);
      render();
    },
    login: () => { state.dockPanel = null; account.login(); },
    logout: () => { state.dockPanel = null; account.logout(); },
    switch: (el) => { set(el.dataset.key, (ITEMS.get(el.dataset.key).values || [false, true])[Number(el.checked)]); render(); },
    range: (el) => {
      set(el.dataset.key, Number(el.value));
      el.style.setProperty('--at', `${el.value}%`);
      el.nextElementSibling.textContent = `${el.value}${ITEMS.get(el.dataset.key).unit}`;
    },
    permission: async () => {
      const got = await Notification.requestPermission();
      if (got === 'denied') notify('Trình duyệt đang chặn thông báo của trang này. Hãy mở lại trong cài đặt trình duyệt.');
      render();
    },
  });

  function control(item) {
    const v = value(item.key);
    const at = { 'data-key': item.key };
    if (item.type === 'switch') return `<input type="checkbox" role="switch" class="pg-switch" id="set-${item.key}" ${attrs({ ...at, 'data-set': 'switch', checked: v === (item.values?.[1] ?? true) })} />`;
    if (item.type === 'range') return `<span class="pg-range"><input type="range" id="set-${item.key}" style="--at:${v}%" ${attrs({ ...at, 'data-set': 'range', min: item.min, max: item.max, step: item.step, value: v, disabled: Boolean(item.off?.(value)) })} /><output>${v}${item.unit}</output></span>`;
    if (item.type === 'device') {
      const list = found[item.key] || [];
      return `<select class="pg-input" ${attrs({ ...at, id: `set-${item.key}`, 'data-set': 'device', disabled: !list.length })}><option value="default">Theo máy</option>${list.map(([id, name]) => `<option ${attrs({ value: id, selected: id === v })}>${esc(name)}</option>`).join('')}</select>`;
    }
    if (item.type === 'pick') return `<select class="pg-input" ${attrs({ ...at, id: `set-${item.key}`, 'data-set': 'pick' })}>${item.options.map(([id, name]) => `<option ${attrs({ value: id, selected: id === v })}>${esc(name)}</option>`).join('')}</select>`;
    if (item.type === 'permission') return Notification.permission === 'granted' ? '<span class="pg-note is-good">Đang bật</span>' : button('Bật', { on: { 'data-set': 'permission' } });
    return tabs(item.options, v, (id) => ({ ...at, 'data-set': 'choice', 'data-id': id }), { label: item.label });
  }

  function line(i) {
    if (i.type === 'report') return device()?.renderRow() || '';
    if (i.type === 'check') return check()?.render() || '';
    if (i.type === 'session') {
      const { name, sub } = account.who();
      return `<div class="st-row"><label><b>${esc(name)}</b><small>${esc(sub)}</small></label>${isGuest() ? button('Đăng nhập', { kind: 'main', on: { 'data-set': 'login' } }) : button('Đăng xuất', { kind: 'danger', on: { 'data-set': 'logout' } })}</div>`;
    }
    return `<div class="st-row is-${i.type}"><label ${['switch', 'range', 'device', 'pick'].includes(i.type) ? `for="set-${i.key}"` : ''}><b>${esc(i.label)}</b>${i.note ? `<small>${esc(i.note)}</small>` : ''}</label>${control(i)}</div>`;
  }

  const groups = (list) => `<div class="st-groups">${list.map((g) => panel({ title: g.title, body: g.items.filter((i) => !i.only || i.only()).map(line).join('') })).join('')}</div>`;

  const renderBody = () => groups(GROUPS);
  /** Trong trận: chỉ phần thoại, mở từ bảng kéo, mục Trong phòng. */
  const renderVoiceSheet = () => (state.voiceSheet ? sheet({ title: 'Loa và mic', close: { 'data-vs': 'close' }, cls: 'vs-sheet', body: groups(GROUPS.filter((g) => g.items.some((i) => i.key === 'micDeviceId' || i.type === 'check'))) }) : '');
  delegate('vs', { open: () => { state.voiceSheet = true; render(); open(); }, close: () => { state.voiceSheet = false; render(); } });

  return { value, set, applyAll, loadDevices, open, renderBody, renderVoiceSheet };
}
