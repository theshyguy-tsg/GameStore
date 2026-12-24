/**
 * Cài đặt Tụ Bàn — Quy hoạch thành 4 khu vực rõ ràng, đồng bộ chất liệu gỗ óc chó & đồng cổ.
 * Thêm một mục chỉ cần thêm một dòng vào GROUPS (và `apply` nếu nó đổi gì đó ngay trên máy).
 * Giá trị nằm trong tài khoản; khách chưa đăng nhập thì lưu trên máy này.
 * Kiểu dáng: themes/settings.css
 */
import { HALL_SCENES, seasonScene } from './hall-fx.js?v=20270128a';
import { attrs, button, delegate, esc, icon, sheet, tabs } from './page-kit.js?v=20270128a';

const LOCAL = 'tb_settings';
export const GROUPS = [
  {
    id: 'sound',
    title: 'Âm thanh',
    sub: 'Nhạc nền, tiếng trong trận & rung phản hồi',
    icon: 'bell',
    items: [
      { key: 'bgmEnabled', type: 'switch', label: 'Nhạc nền', note: 'Êm ở sảnh, rộn hơn một chút khi vào trận. Tự nhỏ lại khi bạn mở mic.', def: true },
      { key: 'bgmVolume', type: 'range', label: 'Âm lượng nhạc', local: true, def: 50, min: 0, max: 100, step: 5, unit: '%', off: (v) => !v('bgmEnabled') },
      { key: 'sfxEnabled', type: 'switch', label: 'Tiếng trong trận', note: 'Phát tiếng bài, pháo, chiêu thức.', def: true },
      { key: 'masterVolume', type: 'range', label: 'Âm lượng tiếng', def: 80, min: 0, max: 100, step: 5, unit: '%', off: (v) => !v('sfxEnabled') },
      { key: 'hapticsEnabled', type: 'switch', label: 'Rung khi bị bắn', note: 'Chỉ hoạt động trên thiết bị hỗ trợ rung.', def: true, only: () => 'vibrate' in navigator },
    ],
  },
  {
    id: 'voice',
    title: 'Thoại & Micro',
    sub: 'Thiết bị nói, lọc ồn & kiểm tra loa',
    icon: 'mic_on',
    items: [
      { key: 'voiceVolume', type: 'range', label: 'Tiếng người khác', def: 100, min: 0, max: 100, step: 5, unit: '%', only: () => canSetVolume },
      { key: 'noiseSuppression', type: 'switch', label: 'Khử tiếng ồn', note: 'Lọc quạt, xe cộ và tiếng gõ phím.', def: 'strong', values: ['off', 'strong'], read: (v) => (v === 'off' ? 'off' : 'strong') },
      { key: 'micDeviceId', type: 'device', kind: 'audioinput', label: 'Micro', def: 'default', only: () => Boolean(navigator.mediaDevices) },
      { key: 'speakerDeviceId', type: 'device', kind: 'audiooutput', label: 'Loa hoặc tai nghe', def: 'default', only: () => 'setSinkId' in HTMLMediaElement.prototype },
      { key: 'voiceCheck', type: 'check' },
    ],
  },
  {
    id: 'display',
    title: 'Hiển thị & Hiệu năng',
    sub: 'FPS, hiệu ứng bàn chơi & ngôn ngữ',
    icon: 'eye',
    items: [
      { key: 'targetFps', type: 'choice', label: 'Độ mượt', note: '60 nhẹ máy nhất. 90 và 120 cần màn hình hỗ trợ.', def: 60, options: [[60, '60'], [90, '90'], [120, '120']] },
      { key: 'fxLevel', type: 'pick', label: 'Hiệu ứng', note: 'Chọn Đầy đủ nếu thấy ít hiệu ứng.', def: 'auto', options: [['auto', 'Theo máy'], ['full', 'Đầy đủ'], ['lite', 'Nhẹ']] },
      { key: 'sidebarExpanded', type: 'switch', label: 'Thanh bên rộng', note: 'Hiện cả chữ cạnh biểu tượng.', def: false, only: () => innerWidth > 760 },
      { key: 'locale', type: 'pick', label: 'Ngôn ngữ', def: 'vi', options: [['vi', 'Tiếng Việt'], ['en', 'English (thử)']] },
      { key: 'deviceCheck', type: 'report' },
    ],
  },
  {
    id: 'hall',
    title: 'Nền sảnh',
    sub: 'Tự nghỉ khi vào trận',
    icon: 'moon',
    items: [
      { key: 'hallFx', type: 'scene', label: 'Cảnh nền', local: true, def: seasonScene() },
      { key: 'hallAmount', type: 'choice', label: 'Số lượng', def: 'mid', local: true, options: [['low', 'Ít'], ['mid', 'Vừa'], ['high', 'Nhiều']], when: (v) => v('hallFx') !== 'off' },
      { key: 'hallSpeed', type: 'choice', label: 'Tốc độ', def: 'mid', local: true, options: [['slow', 'Chậm'], ['mid', 'Vừa'], ['fast', 'Nhanh']], when: (v) => v('hallFx') !== 'off' },
    ],
  },
  {
    id: 'account',
    title: 'Tài khoản & Thông báo',
    sub: 'Lời mời vào bàn & phiên đăng nhập',
    icon: 'profile',
    items: [
      { key: 'invitePref', type: 'pick', label: 'Ai được mời bạn', note: 'Chặn người lạ mời vào bàn chơi.', def: 'everyone', options: [['everyone', 'Mọi người'], ['friends', 'Bạn bè'], ['none', 'Không ai']] },
      { key: 'browserNotif', type: 'permission', label: 'Báo khi có lời mời', note: 'Hiện thông báo kể cả khi ở tab khác.', only: () => 'Notification' in globalThis },
      { key: 'session', type: 'session' },
    ],
  },
];

const CAT_TABS = [
  ['all', 'Tất cả'],
  ['sound', 'Âm thanh'],
  ['voice', 'Thoại'],
  ['display', 'Hiển thị'],
  ['hall', 'Nền sảnh'],
  ['account', 'Tài khoản'],
];

/** iPhone chỉ cho chỉnh âm lượng bằng nút trên máy. */
const canSetVolume = (() => { const a = new Audio(); a.volume = 0.5; return a.volume === 0.5; })();
const ITEMS = new Map(GROUPS.flatMap((g) => g.items).map((i) => [i.key, i]));
const readLocal = () => { try { return JSON.parse(localStorage.getItem(LOCAL)) || {}; } catch { return {}; } };

export function createSettings({ state, api, render, notify, isGuest, account, apply = {}, seed = {}, devices = async () => [], check = () => null, device = () => null, hall = () => null }) {
  const local = { ...seed, ...readLocal() };
  let activeCat = 'all';
  let openSelectKey = null;
  let openSelectUp = false;

  const closeSelect = (shouldRender = false) => {
    if (!openSelectKey) return;
    openSelectKey = null;
    openSelectUp = false;
    if (shouldRender) render();
  };

  const optionsFor = (item) => {
    if (item.type === 'device') return [['default', 'Theo máy'], ...(found[item.key] || [])];
    return item.options || [];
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
    if (key === 'hallFx' && local[key] === undefined && state.account?.settings?.snowEnabled === false) return 'off'; // đã tắt hạt bay từ bản trước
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
    cat: (el) => { closeSelect(false); activeCat = el.dataset.id || 'all'; render(); },
    scene: (el) => { closeSelect(false); set('hallFx', el.dataset.id); render(); },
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
    if (item.type === 'device' || item.type === 'pick') {
      const list = optionsFor(item);
      const isDisabled = item.type === 'device' && !(found[item.key] || []).length;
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
    if (item.type === 'permission') return Notification.permission === 'granted' ? '<span class="st-status is-on">Đang bật</span>' : button('Bật', { kind: 'chip', on: { 'data-set': 'permission' } });
    return tabs(item.options, v, (id) => ({ ...at, 'data-set': 'choice', 'data-id': id }), { label: item.label });
  }

  function line(i) {
    if (i.type === 'scene') {
      hall()?.preview();
      const v = value(i.key);
      return `<div class="st-scenes" role="group" aria-label="${esc(i.label)}">${HALL_SCENES.map(([id, name]) => `
        <button type="button" ${attrs({ 'data-set': 'scene', 'data-id': id, 'aria-pressed': String(id === v) })}>${id === 'off' ? '<i class="st-scene-off" aria-hidden="true"></i>' : `<canvas data-hall="${id}" aria-hidden="true"></canvas>`}<span>${esc(name)}</span></button>`).join('')}</div>`;
    }
    if (i.type === 'report') {
      const html = device()?.renderRow() || '';
      return html ? `<div class="st-well">${html}</div>` : '';
    }
    if (i.type === 'check') {
      const html = check()?.render() || '';
      return html ? `<div class="st-well is-voice"><h4 class="st-well-title">Kiểm tra loa và mic</h4>${html}</div>` : '';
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
    return `<div class="st-row is-${i.type} ${hasOpen ? 'has-open-select' : ''}"><label ${['switch', 'range', 'device', 'pick'].includes(i.type) ? `for="set-${i.key}"` : ''}><b>${esc(i.label)}</b>${i.note ? `<small>${esc(i.note)}</small>` : ''}</label><div class="st-ctrl">${control(i)}</div></div>`;
  }

  function card(g) {
    const body = g.items.filter((i) => (!i.only || i.only()) && (!i.when || i.when(value))).map(line).join('');
    return `
      <section class="st-card is-${g.id}">
        <header class="st-card-head">
          <span class="st-card-ico" aria-hidden="true">${icon(g.icon || 'gear', 22)}</span>
          <div class="st-card-title">
            <h3>${esc(g.title)}</h3>
            ${g.sub ? `<small>${esc(g.sub)}</small>` : ''}
          </div>
        </header>
        <div class="st-card-body">${body}</div>
      </section>`;
  }

  const renderGroups = (list, single = false) => `<div class="st-groups ${single ? 'is-single' : ''}">${list.map(card).join('')}</div>`;

  const renderBody = () => {
    const shown = activeCat === 'all' ? GROUPS : GROUPS.filter((g) => g.id === activeCat);
    return `
      <div class="st-wrap">
        <div class="st-bar">
          ${tabs(CAT_TABS, activeCat, (id) => ({ 'data-set': 'cat', 'data-id': id }), { cls: 'st-tabs', label: 'Nhóm cài đặt' })}
          <span class="st-sync">${isGuest() ? 'Lưu trên thiết bị này' : 'Đồng bộ với tài khoản'}</span>
        </div>
        ${renderGroups(shown, activeCat !== 'all')}
      </div>`;
  };

  /** Trong trận: chỉ phần thoại, mở từ bảng kéo, mục Trong phòng. */
  const renderVoiceSheet = () => (state.voiceSheet
    ? sheet({
      title: 'Loa và mic',
      close: { 'data-vs': 'close' },
      cls: 'vs-sheet',
      body: `<div class="st-wrap">${renderGroups(GROUPS.filter((g) => g.id === 'voice'), true)}</div>`,
    })
    : '');
  delegate('vs', { open: () => { closeSelect(false); state.voiceSheet = true; render(); open(); }, close: () => { closeSelect(false); state.voiceSheet = false; render(); } });

  return { value, set, isSet: (key) => local[key] !== undefined, applyAll, loadDevices, open, renderBody, renderVoiceSheet };
}
