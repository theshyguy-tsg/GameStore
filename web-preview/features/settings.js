/**
 * Cài đặt Tụ Bàn: năm trang nhỏ, mỗi lần chỉ hiện một trang. Tên trang nằm ở cột bên trái (máy tính) hoặc hàng dưới bốn nút (điện thoại).
 * Việc chọn làm bằng một lần chạm: công tắc, vạch âm lượng, dãy nút. Chỉ danh sách micro và loa mới cần mở ra.
 * Thêm một mục chỉ cần thêm một dòng vào GROUPS (và `apply` nếu nó đổi gì đó ngay trên máy).
 * Giá trị nằm trong tài khoản; khách chưa đăng nhập thì lưu trên máy này.
 * Kiểu dáng: themes/settings.css
 */

/** Mã cảnh ghi trên máy từ trước khi cảnh sảnh thành món trong cửa hàng. */
const OLD_SCENE = { noel: 'tb_scene_noel', bubble: 'tb_scene_bubble', firefly: 'tb_scene_firefly' };
import { logLine as pinLine } from '../motion/saver.js?v=20270131w';
import { attrs, button, delegate, esc, icon, sheet, tabs } from './page-kit.js?v=20270131w';

const LOCAL = 'tb_settings';
/** Mỗi nhóm là một trang. `tab`: chữ ngắn ở cột bên trái. `block`: các dòng cùng tên nằm chung một khung. */
export const GROUPS = [
  {
    id: 'hall', tab: 'Giao diện', title: 'Giao diện sảnh', sub: 'Bàn chơi vẫn giữ dáng riêng của từng trò.', icon: 'moon',
    items: [
      { key: 'hubLook', type: 'look', label: 'Theme', block: 'Theme' },
      { key: 'hallFx', type: 'scene', label: 'Cảnh nền', block: 'Cảnh nền', local: true, def: 'tb_scene_season', read: (v) => OLD_SCENE[v] || v },
      { key: 'hallAmount', type: 'choice', label: 'Số lượng', block: 'Cảnh nền', def: 'mid', local: true, options: [['low', 'Ít'], ['mid', 'Vừa'], ['high', 'Nhiều']], when: (v) => v('hallFx') !== 'off' },
      { key: 'hallSpeed', type: 'choice', label: 'Tốc độ', block: 'Cảnh nền', def: 'mid', local: true, options: [['slow', 'Chậm'], ['mid', 'Vừa'], ['fast', 'Nhanh']], when: (v) => v('hallFx') !== 'off' },
      { key: 'sidebarExpanded', type: 'switch', label: 'Thanh bên rộng', note: 'Hiện cả chữ cạnh biểu tượng.', block: 'Thanh bên', def: false, only: () => innerWidth > 760 },
    ],
  },
  {
    id: 'sound', tab: 'Âm thanh', title: 'Âm thanh', sub: 'Chạm vào vạch để chọn mức.', icon: 'bell', reset: true,
    items: [
      { key: 'bgmEnabled', type: 'switch', label: 'Nhạc nền', note: 'Tự nhỏ lại khi bạn mở mic.', block: 'Nhạc', def: true },
      { key: 'bgmVolume', type: 'range', label: 'Âm lượng nhạc', block: 'Nhạc', local: true, def: 50, min: 0, max: 100, step: 10, unit: '%', off: (v) => !v('bgmEnabled') },
      { key: 'sfxEnabled', type: 'switch', label: 'Tiếng trong trận', note: 'Tiếng bài, pháo, chiêu thức.', block: 'Trong trận', def: true },
      { key: 'masterVolume', type: 'range', label: 'Âm lượng tiếng', block: 'Trong trận', def: 80, min: 0, max: 100, step: 10, unit: '%', off: (v) => !v('sfxEnabled') },
      { key: 'hapticsEnabled', type: 'switch', label: 'Rung khi bị bắn', block: 'Trong trận', def: true, only: () => 'vibrate' in navigator && matchMedia('(pointer: coarse)').matches },
    ],
  },
  {
    id: 'voice', tab: 'Thoại', title: 'Thoại và mic', sub: 'Dùng cho thoại trong bàn và cuộc gọi.', icon: 'mic_on', reset: true,
    items: [
      { key: 'voicePeople', type: 'people', block: 'Từng người trong bàn' },
      { key: 'voiceVolume', type: 'range', label: 'Tiếng chung của mọi người', block: 'Nghe', def: 100, min: 0, max: 100, step: 10, unit: '%', only: () => canSetVolume },
      { key: 'noiseLevel', type: 'range', label: 'Lọc ồn', note: 'Lọc quạt, xe cộ, tiếng gõ phím. Nơi ồn thì tăng lên, nghe giọng bị mỏng thì giảm xuống. Về 0 là tắt.', block: 'Mic của bạn', local: true, def: 70, min: 0, max: 100, step: 10, unit: '%' },
      { key: 'micPolish', type: 'switch', values: ['off', 'on'], label: 'Làm to và rõ giọng', note: 'Tắt nếu mic của bạn đã có phần mềm chỉnh riêng.', block: 'Mic của bạn', local: true, def: 'on' },
      { key: 'micDeviceId', type: 'device', kind: 'audioinput', label: 'Micro', block: 'Thiết bị', def: 'default', only: () => Boolean(navigator.mediaDevices) },
      { key: 'speakerDeviceId', type: 'device', kind: 'audiooutput', label: 'Loa hoặc tai nghe', block: 'Thiết bị', def: 'default', only: () => 'setSinkId' in HTMLMediaElement.prototype },
      { key: 'voiceCheck', type: 'check', block: 'Thử mic và loa' },
    ],
  },
  {
    id: 'display', tab: 'Bàn chơi', title: 'Bàn chơi và máy', sub: 'Máy yếu hay nóng thì chọn mức nhẹ hơn.', icon: 'eye', reset: true,
    items: [
      { key: 'tablePreview', type: 'table', block: 'Bàn Loạn Biển' },
      { key: 'tableSize', type: 'range', label: 'Cỡ bàn chơi', note: 'Ghế, chồng bài và trang bị. Bàn tự dừng ở cỡ lớn nhất còn vừa màn hình.', block: 'Bàn Loạn Biển', local: true, def: 100, min: 70, max: 150, step: 10, unit: '%' },
      { key: 'handSize', type: 'range', label: 'Cỡ bài trên tay', block: 'Bàn Loạn Biển', local: true, def: 100, min: 70, max: 130, step: 10, unit: '%' },
      { key: 'handAlign', type: 'choice', label: 'Bài trên tay nằm ở', block: 'Bàn Loạn Biển', local: true, def: 'center', options: [['left', 'Trái'], ['center', 'Giữa'], ['right', 'Phải']], only: () => innerWidth > 680 }, // màn dọc bài đã trải hết bề ngang
      { key: 'sizeLive', type: 'live', label: 'Chỉnh ngay trên bàn', note: 'Đóng bảng này và chỉnh trong lúc nhìn thấy bàn.', block: 'Bàn Loạn Biển' },
      { key: 'hideRole', type: 'switch', label: 'Úp vai khi chơi', note: 'Vai giấu trong mặt dây chuyền, chạm mới mở và tự đóng sau bốn giây.', block: 'Khi vào trận', local: true, def: true },
      { key: 'pokeShow', type: 'switch', label: 'Hiện trò ném đồ trong trận', note: 'Tắt thì bạn không thấy ai ném gì nữa.', block: 'Khi vào trận', local: true, def: true },
      { key: 'matchFull', type: 'switch', label: 'Toàn màn hình khi vào trận', note: 'Vuốt từ mép trên để thoát.', block: 'Khi vào trận', local: true, def: true, only: () => document.fullscreenEnabled && matchMedia('(pointer: coarse)').matches && !matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches },
      { key: 'targetFps', type: 'choice', label: 'Độ mượt', note: '90 và 120 cần màn hình hỗ trợ.', block: 'Độ mượt và pin', def: 60, options: [[60, '60'], [90, '90'], [120, '120']] },
      { key: 'fxLevel', type: 'pick', label: 'Hiệu ứng', block: 'Độ mượt và pin', def: 'auto', options: [['auto', 'Theo máy'], ['full', 'Đầy đủ'], ['lite', 'Nhẹ']] },
      { key: 'saver', type: 'pick', label: 'Tiết kiệm pin', note: () => `Tự động là bật khi pin còn 30%. ${pinLine()}`, block: 'Độ mượt và pin', local: true, def: 'auto', options: [['auto', 'Tự động'], ['on', 'Luôn bật'], ['off', 'Tắt']] },
      { key: 'locale', type: 'pick', label: 'Ngôn ngữ', block: 'Khác', def: 'vi', options: [['vi', 'Tiếng Việt'], ['en', 'English (thử)']] },
      { key: 'deviceCheck', type: 'report', block: 'Khác' },
    ],
  },
  {
    id: 'account', tab: 'Tài khoản', title: 'Tài khoản', sub: '', icon: 'profile',
    items: [
      { key: 'session', type: 'session', block: 'Đang dùng' },
      { key: 'invitePref', type: 'pick', label: 'Ai được mời bạn', block: 'Lời mời và thông báo', def: 'everyone', options: [['everyone', 'Mọi người'], ['friends', 'Bạn bè'], ['none', 'Không ai']] },
      { key: 'browserNotif', type: 'permission', label: 'Thông báo trên máy này', note: 'Tin nhắn và cuộc gọi vẫn tới khi đã đóng Tụ Bàn.', block: 'Lời mời và thông báo', only: () => 'Notification' in globalThis || matchMedia('(pointer: coarse)').matches },
      { key: 'install', type: 'install', label: 'Cài Tụ Bàn lên máy', note: 'Có biểu tượng riêng, mở toàn màn hình.', block: 'Lời mời và thông báo' },
    ],
  },
];

/** iPhone chỉ cho chỉnh âm lượng bằng nút trên máy. */
const canSetVolume = (() => { const a = new Audio(); a.volume = 0.5; return a.volume === 0.5; })();
const ITEMS = new Map(GROUPS.flatMap((g) => g.items).map((i) => [i.key, i]));
ITEMS.set('micTest', { key: 'micTest', type: 'mic', label: 'Thử micro' }); // dòng thử mic gọn, chỉ dùng ở bảng trong phòng
const readLocal = () => { try { return JSON.parse(localStorage.getItem(LOCAL)) || {}; } catch { return {}; } };

export function createSettings({ state, api, render, notify, isGuest, account, apply = {}, seed = {}, devices = async () => [], check = () => null, device = () => null, hall = () => null, scenes = () => [], looks = { list: [], now: () => '', pick: () => {} }, onScene = () => {}, canInstall = () => false, people = () => '', table = () => '', inMatch = () => false, onLive = () => {}, push = () => null }) {
  const local = { ...seed, ...readLocal() };
  let activeCat = 'hall';
  let openSelectKey = null;
  let openSelectUp = false;
  let helpKey = null; // dòng đang mở lời giải thích bằng nút dấu hỏi

  const closeSelect = (shouldRender = false) => {
    if (!openSelectKey) return;
    openSelectKey = null;
    openSelectUp = false;
    if (shouldRender) render();
  };

  const optionsFor = (item) => {
    if (item.type === 'device') return [['default', 'Theo máy'], ...(found[item.key] || [])];
    return typeof item.options === 'function' ? item.options() : item.options || [];
  };

  const shouldOpenUp = (btn) => {
    const rect = btn.getBoundingClientRect();
    const host = btn.closest('.pg-sheet-body') || document.documentElement;
    const hostRect = host === document.documentElement
      ? { top: 0, bottom: window.innerHeight }
      : host.getBoundingClientRect();
    const spaceBelow = Math.min(window.innerHeight, hostRect.bottom) - rect.bottom;
    const spaceAbove = rect.top - Math.max(0, hostRect.top);
    return spaceBelow < 220 && spaceAbove > spaceBelow;
  };

  // Đóng dropdown khi bấm ra ngoài hoặc nhấn phím điều hướng / Escape (không đóng cả modal)
  document.addEventListener('click', (e) => {
    if (openSelectKey && !e.target.closest?.('.st-select')) closeSelect(true);
  });
  document.addEventListener('keydown', (e) => {
    if (!openSelectKey) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      const key = openSelectKey;
      closeSelect(true);
      requestAnimationFrame(() => document.getElementById(`set-${key}`)?.focus());
      return;
    }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      const wrap = document.querySelector(`.st-select[data-key="${openSelectKey}"]`);
      if (!wrap) return;
      const opts = [...wrap.querySelectorAll('.st-sel-opt')];
      if (!opts.length) return;
      e.preventDefault();
      const idx = opts.indexOf(document.activeElement);
      const next = e.key === 'ArrowDown'
        ? (idx < 0 ? 0 : (idx + 1) % opts.length)
        : (idx <= 0 ? opts.length - 1 : idx - 1);
      opts[next].focus();
    }
  }, true);

  const value = (key) => {
    const item = ITEMS.get(key);
    if (item.get) return item.get(); // giá trị nằm nơi khác, ví dụ cài đặt của bàn
    if (key === 'noiseLevel' && local[key] === undefined) { const old = local.noiseSuppression ?? state.account?.settings?.noiseSuppression; if (old === 'off') return 0; } // đã tắt lọc ồn từ bản trước thì giữ nguyên ý họ
    if (key === 'hallFx' && local[key] === undefined && state.account?.settings?.snowEnabled === false) return 'off'; // đã tắt hạt bay từ bản trước
    if (key === 'hallFx' && local[key] === undefined && state.shopLoadout?.equipped?.['tu-ban']?.hall_scene) return state.shopLoadout.equipped['tu-ban'].hall_scene; // máy mới thì theo cảnh đã chọn ở máy khác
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
  const unsaved = new Map(); // đổi nhiều mục liền tay thì gửi chung một lần, không để mục sau đè mất mục trước
  function set(key, next) {
    if (ITEMS.get(key).put) return ITEMS.get(key).put(next);
    local[key] = next;
    localStorage.setItem(LOCAL, JSON.stringify(local));
    if (!ITEMS.get(key).local && !isGuest()) {
      state.account.settings = { ...state.account.settings, [key]: next };
      unsaved.set(key, next);
      clearTimeout(timer);
      timer = setTimeout(async () => {
        const patch = Object.fromEntries(unsaved); unsaved.clear();
        const res = await api('/api/settings', { method: 'PUT', body: JSON.stringify(patch) }).catch(() => ({}));
        if (!res.ok) notify('Chưa lưu được cài đặt, thử lại nhé.');
      }, ITEMS.get(key).type === 'range' ? 250 : 0);
    }
    apply[key]?.(next, true);
    return undefined;
  }

  delegate('set', {
    look: (el) => { closeSelect(false); looks.pick(el.dataset.id); render(); },
    cat: (el) => { closeSelect(false); activeCat = el.dataset.id; render(); document.querySelector('.dk-sheet .pg-sheet-body')?.scrollTo(0, 0); },
    meter: (el, e) => { if (!e.detail) return; const item = ITEMS.get(el.dataset.key); const box = el.getBoundingClientRect(); const cells = (item.max - item.min) / item.step; set(item.key, item.min + item.step * Math.min(cells, Math.max(1, Math.ceil(((e.clientX - box.left) / box.width) * cells)))); render(); },
    reset: (el) => { for (const i of GROUPS.find((g) => g.id === el.dataset.id).items) if (i.def !== undefined && (!i.only || i.only())) set(i.key, i.def); render(); notify('Đã về như lúc đầu.'); },
    scene: (el) => { closeSelect(false); set('hallFx', el.dataset.id); onScene(el.dataset.id); render(); },
    choice: (el) => {
      closeSelect(false);
      const item = ITEMS.get(el.dataset.key);
      set(item.key, item.options.find(([v]) => String(v) === el.dataset.id)[0]);
      render();
    },
    'sel-toggle': (el) => {
      const key = el.dataset.key;
      if (el.disabled) return;
      if (openSelectKey === key) {
        closeSelect(true);
        return;
      }
      openSelectKey = key;
      openSelectUp = shouldOpenUp(el);
      render();
      requestAnimationFrame(() => {
        const menu = document.getElementById(`st-menu-${key}`);
        menu?.querySelector('.st-sel-opt[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' });
      });
    },
    'sel-pick': (el) => {
      const item = ITEMS.get(el.dataset.key);
      if (!item) return;
      const list = optionsFor(item);
      const hit = list.find(([v]) => String(v) === el.dataset.id);
      if (hit) set(item.key, hit[0]);
      const key = item.key;
      closeSelect(false);
      render();
      requestAnimationFrame(() => document.getElementById(`set-${key}`)?.focus());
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
    step: (el) => {
      const item = ITEMS.get(el.dataset.key);
      set(item.key, Math.max(item.min, Math.min(item.max, value(item.key) + Number(el.dataset.by))));
      render();
    },
    live: () => onLive(),
    help: (el) => { helpKey = helpKey === el.dataset.key ? null : el.dataset.key; render(); },
  });

  // Vạch âm lượng: mũi tên trên bàn phím cũng chỉnh được
  document.addEventListener('keydown', (e) => {
    const el = e.target.closest?.('[data-set="meter"]'); const by = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key]; if (!el || !by) return;
    e.preventDefault(); const item = ITEMS.get(el.dataset.key); set(item.key, Math.max(item.min, Math.min(item.max, value(item.key) + by * item.step))); render();
  });

  /** `wide`: đang ở màn Cài đặt, đủ chỗ cho vạch âm lượng và dãy nút. Bảng nhỏ trong phòng thì dùng dạng gọn. */
  function control(item, wide = false) {
    const v = value(item.key);
    const at = { 'data-key': item.key };
    if (item.type === 'switch') return `<input type="checkbox" role="switch" class="pg-switch" id="set-${item.key}" ${attrs({ ...at, 'data-set': 'switch', checked: v === (item.values?.[1] ?? true), disabled: Boolean(item.lock?.()) })} />`;
    if (item.type === 'range') {
      const off = Boolean(item.off?.(value) || item.lock?.());
      const by = (n, mark, label) => `<button type="button" ${attrs({ ...at, 'data-set': 'step', 'data-by': n, 'aria-label': `${label} ${item.label.toLowerCase()}`, disabled: off || (n < 0 ? v <= item.min : v >= item.max) })}>${mark}</button>`;
      if (wide) { const cells = (item.max - item.min) / item.step; const on = (v - item.min) / item.step; return `<span class="st-vol" role="group" aria-label="${esc(item.label)}">${by(-item.step, '−', 'Giảm')}<button type="button" class="st-meter" role="slider" ${attrs({ ...at, id: `set-${item.key}`, 'data-set': 'meter', 'aria-label': item.label, 'aria-valuemin': item.min, 'aria-valuemax': item.max, 'aria-valuenow': v })}>${Array.from({ length: cells }, (_, i) => `<i class="${i < on ? 'is-on' : ''}"></i>`).join('')}</button>${by(item.step, '+', 'Tăng')}<output>${v}${item.unit}</output></span>`; }
      return `<span class="st-step" role="group" aria-label="${esc(item.label)}">${by(-item.step, '−', 'Giảm')}<output id="set-${item.key}" class="${off ? 'is-off' : ''}">${v}${item.unit}</output>${by(item.step, '+', 'Tăng')}</span>`;
    }
    if (item.type === 'device' || (item.type === 'pick' && !(wide && item.options.length <= 3))) {
      const list = optionsFor(item);
      const isDisabled = Boolean(item.lock?.()) || (item.type === 'device' && !(found[item.key] || []).length);
      const current = list.find(([id]) => String(id) === String(v)) || list[0];
      const isOpen = !isDisabled && openSelectKey === item.key;
      const menuId = `st-menu-${item.key}`;
      const optionsHtml = isOpen
        ? `<ul class="st-sel-menu ${openSelectUp ? 'is-up' : ''}" id="${menuId}" role="listbox" aria-label="${esc(item.label)}">
            ${list.map(([id, name]) => {
              const selected = String(id) === String(v);
              return `<li role="presentation"><button type="button" class="st-sel-opt ${selected ? 'is-selected' : ''}" role="option" aria-selected="${selected}" ${attrs({ 'data-set': 'sel-pick', 'data-key': item.key, 'data-id': id })}><span class="st-sel-opt-label">${esc(name)}</span>${selected ? '<span class="st-sel-tick" aria-hidden="true">✓</span>' : ''}</button></li>`;
            }).join('')}
          </ul>`
        : '';
      return `<div class="st-select ${isOpen ? 'is-open' : ''} ${openSelectUp && isOpen ? 'is-up' : ''}" data-key="${esc(item.key)}">
        <button type="button" class="st-sel-btn" role="combobox" aria-haspopup="listbox" aria-expanded="${isOpen}" ${attrs({ id: `set-${item.key}`, 'aria-controls': isOpen ? menuId : false, 'data-set': 'sel-toggle', 'data-key': item.key, disabled: isDisabled })}>
          <span class="st-sel-val">${esc(current?.[1] || '')}</span>
          <span class="st-sel-chev" aria-hidden="true"></span>
        </button>
        ${optionsHtml}
      </div>`;
    }
    if (item.type === 'live') return button('Chỉnh', { kind: 'chip', on: { 'data-set': 'live' } });
    if (item.type === 'install') return button('Cài đặt', { kind: 'chip', on: { 'data-ins': 'go' } });
    if (item.type === 'permission') return push()?.renderSetting() || '';
    return tabs(item.options, v, (id) => ({ ...at, 'data-set': 'choice', 'data-id': id }), { label: item.label });
  }

  function line(i, wide = false) {
    if (i.type === 'look') {
      const now = looks.now();
      return `<div class="st-looks" role="group" aria-label="Theme của sảnh">${looks.list.map((l) => `
        <button type="button" ${attrs({ 'data-set': 'look', 'data-id': l.id, 'aria-pressed': String(l.id === now) })}><img src="${esc(l.preview)}" alt="" loading="lazy" decoding="async" /><b>${esc(l.nameVi)}</b><small>${esc(l.noteVi)}</small></button>`).join('')}</div>`;
    }
    if (i.type === 'scene') {
      hall()?.preview();
      const v = value(i.key);
      return `<div class="st-scenes" role="group" aria-label="${esc(i.label)}">${[['off', 'Tắt'], ...scenes()].map(([id, name]) => `
        <button type="button" ${attrs({ 'data-set': 'scene', 'data-id': id, 'aria-pressed': String(id === v) })}>${id === 'off' ? '<i class="st-scene-off" aria-hidden="true"></i>' : `<canvas data-hall="${id}" aria-hidden="true"></canvas>`}<span>${esc(name)}</span></button>`).join('')}</div>${isGuest() ? '' : `<p class="st-more-row">${button('Thêm cảnh ở cửa hàng', { kind: 'chip', on: { 'data-sp': 'game', 'data-id': 'tu-ban', 'data-cat': 'hall' } })}</p>`}`;
    }
    if (i.type === 'report') {
      const html = device()?.renderRow() || '';
      return html ? `<div class="st-well">${html}</div>` : '';
    }
    if (i.type === 'table') return `<div class="st-preview">${table()}</div>`;
    if (i.type === 'people') { const html = people(); return html ? `<div class="st-people">${html}</div>` : ''; }
    if (i.type === 'check') {
      const html = check()?.render() || '';
      return html ? `<div class="st-well is-voice">${html}</div>` : '';
    }
    if (i.type === 'session') {
      const { name, sub } = account.who();
      const guest = isGuest();
      return `
        <div class="st-session-card ${guest ? 'is-guest' : 'is-auth'}">
          <div class="st-session-meta">
            <span class="st-session-tag">${guest ? 'Khách' : 'Đã đăng nhập'}</span>
            <b>${esc(name)}</b>
            <small>${esc(sub)}</small>
          </div>
          ${guest ? button('Đăng nhập', { kind: 'main', on: { 'data-set': 'login' } }) : button('Đăng xuất', { kind: 'danger', on: { 'data-set': 'logout' } })}
        </div>`;
    }
    const hasOpen = openSelectKey === i.key && ['device', 'pick'].includes(i.type);
    if (typeof i.note === 'function') i = { ...i, note: i.note() };
    return `<div class="st-row is-${i.type} ${hasOpen ? 'has-open-select' : ''}"><label ${['switch', 'range', 'device', 'pick'].includes(i.type) ? `for="set-${i.key}"` : ''}><b>${esc(i.label)}</b>${i.note ? `<small>${esc(i.note)}</small>` : ''}</label><div class="st-ctrl">${control(i, wide)}</div></div>`;
  }

  /** Một trang cài đặt. Các dòng cùng `block` nằm chung khung; âm lượng của thứ đang tắt thì ẩn hẳn cho gọn. */
  function page(g, { head = true } = {}) {
    const items = g.items.filter((i) => (i.type !== 'install' || canInstall()) && (i.type !== 'live' || inMatch()) && (!i.only || i.only()) && (!i.when || i.when(value)) && !(i.type === 'range' && i.off?.(value)));
    const blocks = Map.groupBy ? Map.groupBy(items, (i) => i.block) : items.reduce((m, i) => m.set(i.block, [...(m.get(i.block) || []), i]), new Map());
    return `
      <div class="st-page is-${g.id}" data-key="st-${g.id}">
        ${head ? `<header class="st-head">${icon(g.icon, 34)}<div><h3>${esc(g.title)}</h3>${g.sub ? `<p>${esc(g.sub)}</p>` : ''}</div>${g.reset ? button('Đặt lại', { kind: 'chip', on: { 'data-set': 'reset', 'data-id': g.id, title: 'Đưa trang này về như lúc đầu' } }) : ''}</header>` : ''}
        ${[...blocks].map(([name, list]) => { const body = list.map((i) => line(i, true)).join(''); return body ? `<section class="st-block" data-key="st-${esc(name)}"><h4>${esc(name)}</h4>${body}</section>` : ''; }).join('')}
      </div>`;
  }

  /** Một dòng gọn cho bảng trong phòng: lời giải thích giấu sau dấu hỏi, bấm mới hiện. */
  function renderItem(key) {
    let i = ITEMS.get(key);
    if (!i || (i.only && !i.only()) || (i.when && !i.when(value))) return '';
    if (i.type === 'mic') return check()?.renderRow() || '';
    if (typeof i.note === 'function') i = { ...i, note: i.note() };
    const help = i.note && helpKey === key;
    return line({ ...i, note: help ? i.note : '' }).replace('</label>', i.note ? `</label><button type="button" class="st-help" ${attrs({ 'data-set': 'help', 'data-key': key, 'aria-expanded': String(Boolean(help)), 'aria-label': `Giải thích: ${i.label}` })}>?</button>` : '</label>');
  }
  /** Một dòng dạng rộng, không lời giải thích, cho thanh chỉnh cỡ ngay trên bàn chơi. */
  const renderWide = (key) => line({ ...ITEMS.get(key), note: '' }, true);
  /** Mở sẵn một trang, ví dụ bấm bánh răng trong trận thì vào thẳng trang Bàn chơi. */
  const show = (id) => { activeCat = id; };
  /** Mục do nơi khác giữ giá trị: có `get`, `put`, và `lock` nếu người này không được đổi. */
  const addItems = (list) => { for (const i of list) ITEMS.set(i.key, i); };

  const renderBody = () => `
    <div class="st-wrap">
      ${page(GROUPS.find((g) => g.id === activeCat) || GROUPS[0])}
      <p class="st-sync">${isGuest() ? 'Cài đặt lưu trên máy này. Đăng nhập để mang theo sang máy khác.' : 'Cài đặt đi theo tài khoản của bạn, tự lưu mỗi khi đổi.'}</p>
    </div>`;
  /** Tên các trang, cho cột trái của Bảng cá nhân (features/desk.js). */
  const subs = () => GROUPS.map((g) => ({ label: g.tab, icon: g.icon, now: g.id === activeCat, on: { 'data-set': 'cat', 'data-id': g.id } }));

  /** Trong trận: chỉ phần thoại, mở từ bảng kéo, mục Trong phòng. */
  const renderVoiceSheet = () => (state.voiceSheet
    ? sheet({
      title: 'Loa và mic',
      close: { 'data-vs': 'close' },
      cls: 'vs-sheet',
      body: `<div class="st-wrap">${page(GROUPS.find((g) => g.id === 'voice'), { head: false })}</div>`,
    })
    : '');
  delegate('vs', { open: () => { closeSelect(false); state.voiceSheet = true; render(); open(); }, close: () => { closeSelect(false); state.voiceSheet = false; render(); } });

  return { addItems, renderItem, renderWide, show, closeSelect: () => closeSelect(false), value, set, isSet: (key) => local[key] !== undefined, applyAll, loadDevices, open, subs, renderBody, renderVoiceSheet };
}
