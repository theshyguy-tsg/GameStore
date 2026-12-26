/**
 * Cài đặt trong phòng chờ, một bảng duy nhất: Bàn này, Âm thanh, Thoại.
 *
 * Phần "Bàn này" gửi thẳng lên máy chủ và chỉ chủ phòng đổi được; người khác vẫn xem được bàn đang đặt thế nào.
 * Âm thanh và Thoại là chính các mục của Cài đặt chung (settings.js), nên đổi ở đâu cũng như nhau.
 * Luật và giá trị cho phép nằm ở máy chủ: roomManager.js, updateRoomSettings.
 */
import { button, delegate, esc, sheet } from './page-kit.js?v=20270131w';

export function createRoomSettings({ state, render, wsSend, settings, expansions, openExpansions, openAll }) {
  let open = false;
  const room = () => state.room;
  const isHost = () => Boolean(room()) && room().hostId === room().youId;
  const put = (key) => (v) => {
    room().roomSettings = { ...room().roomSettings, [key]: v }; // hiện ngay, máy chủ sẽ gửi lại bản đúng
    wsSend({ type: 'update_room_settings', settings: { [key]: v } });
  };
  const item = (key, label, note, more = {}) => ({ key: `room_${key}`, type: 'switch', label, note, get: () => room()?.roomSettings?.[key] ?? more.def ?? false, put: put(key), lock: () => !isHost(), ...more });

  settings.addItems([
    item('isPrivate', 'Phòng riêng tư', 'Bàn không hiện ở sảnh. Ai có mã phòng hoặc được mời thì vẫn vào được.'),
    item('blockStrangers', 'Chặn người lạ', 'Chỉ bạn bè của người trong bàn và người được mời mới vào được, kể cả khi có mã.'),
    item('turnTimeoutSec', 'Thời gian mỗi lượt', () => (hasExps() ? 'Hết giờ thì lượt tự kết thúc và bài dư tự bỏ.' : room()?.absent === 'forfeit' ? 'Hết giờ là thua ván.' : 'Hết giờ thì máy rút hộ một lá rồi qua lượt.'), { type: 'pick', options: () => (room()?.turnChoices || []).map((s) => [s, `${s} giây`]) }),
    item('allowSpectators', 'Cho người xem vào', 'Bàn đầy hoặc đang chơi thì người tới sau vào ghế xem.', { def: true }),
    item('spectatorsHearVoice', 'Người xem nghe thoại', '', { def: true, only: () => room()?.roomSettings?.allowSpectators !== false }),
    item('spectatorsSpeak', 'Người xem được nói', '', { only: () => room()?.roomSettings?.allowSpectators !== false && room()?.roomSettings?.spectatorsHearVoice !== false }),
  ]);
  const hasExps = () => room()?.hasExpansions !== false;
  /** Lựa chọn riêng của trò (luật, sức máy): hiện ngay trong phòng chờ, chủ phòng bấm là đổi. Danh sách do máy chủ gửi, games/<trò>. */
  function renderOptions() {
    const r = room();
    const bots = r.players.some((p) => p.isBot);
    const list = (r.gameOptions || []).filter((o) => !o.bot || bots);
    if (!list.length) return '';
    const now = r.roomSettings?.game || {};
    return `<section class="wr-opts" aria-label="Cách chơi">${list.map((o) => `<div class="wr-opt"><b>${esc(o.nameVi)}</b><div role="radiogroup" aria-label="${esc(o.nameVi)}">${o.items.map(([id, name]) => button(name, { kind: now[o.id] === id ? 'main' : '', on: { 'data-rs': 'opt', 'data-key-id': o.id, 'data-id': id, role: 'radio', 'aria-checked': String(now[o.id] === id), disabled: !isHost() } })).join('')}</div><small>${esc(o.note || '')}</small></div>`).join('')}</section>`;
  }

  const ROOM = ['isPrivate', 'blockStrangers', '-', 'turnTimeoutSec', '+exp', '-', 'allowSpectators', 'spectatorsHearVoice', 'spectatorsSpeak'];

  const show = (on) => { open = on; settings.closeSelect(); render(); if (on) settings.open(); };
  delegate('rs', {
    open: () => show(!open),
    close: () => show(false),
    exp: () => { open = false; openExpansions(); },
    all: () => { open = false; openAll(); },
    opt: (el) => { put('game')({ ...room().roomSettings?.game, [el.dataset.keyId]: el.dataset.id }); render(); },
  });

  function renderSheet() {
    if (!open) return '';
    if (!room() || room().game) { open = false; return ''; }
    const { on, total } = expansions();
    const own = ROOM.filter((k) => k !== '+exp' || hasExps()).map((k) => {
      if (k === '-') return '<hr />';
      if (k === '+exp') return `<div class="st-row"><label><b>Bản mở rộng</b></label><div class="st-ctrl">${button(`${on}/${total} đang bật`, { on: { 'data-rs': 'exp' } })}</div></div>`;
      return settings.renderItem(`room_${k}`);
    }).join('');
    return sheet({
      title: 'Cài đặt',
      close: { 'data-rs': 'close' },
      cls: 'rs',
      body: `<div class="st-wrap st-plain">
        <section><h4>Bàn này${isHost() ? '' : '<small>Chỉ chủ phòng đổi được</small>'}</h4>${own}</section>
        <section><h4>Âm thanh</h4>${['masterVolume', 'sfxEnabled', 'bgmEnabled', 'bgmVolume', 'hapticsEnabled'].map(settings.renderItem).join('')}</section>
        <section><h4>Thoại</h4>${['micDeviceId', 'speakerDeviceId', 'noiseLevel', 'micTest', 'voiceVolume'].map(settings.renderItem).join('')}</section>
        <button type="button" class="st-more" data-rs="all">Hiển thị, nền sảnh, tài khoản</button>
      </div>`,
    });
  }
  return { renderSheet, renderOptions, isOpen: () => open };
}
