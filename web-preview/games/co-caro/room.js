/**
 * Phòng chờ Cờ Caro: vẫn là cuốn vở của bàn chơi, mở ở trang cách chơi. Hai nhãn tên, tỉ số và hàng nút nằm đúng chỗ của chúng trong ván,
 * nên khi vào ván chỉ có trang phải lật sang bàn cờ. Nút dùng lại id và data-* của phòng chờ chung, xử lý ở app.js.
 * Kiểu dáng: phần cw- trong themes/games/co-caro/theme.css.
 */
import { vipTag } from '../../features/vip-tag.js?v=20270131w';
import { attrs, esc } from '../../features/page-kit.js?v=20270131w';
import { DOODLE, boardArt, pen, penned } from './pen.js?v=20270131w';

/** Hình minh họa từng luật: cùng một thế năm quân bị chặn hai đầu, luật này thì chưa thắng, luật kia thì thắng. */
const RULE = {
  chan: { say: 'Bị chặn cả hai đầu thì chưa thắng', art: 'chan_hai_dau' },
  tu_do: { say: 'Cứ năm quân liền là thắng', art: 'tu_do' },
};
/** Dòng ngày tháng đầu trang, như bài làm trên lớp. */
const today = () => { const d = new Date(); return `${['Chủ Nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'][d.getDay()]}, ngày ${d.getDate()} tháng ${d.getMonth() + 1}`; };

export function createCaroRoom({ state, seatFace, plate = () => '', chat, chatBadge, voice, icons, friends, pop, canReopen }) {
  const settings = () => state.room.roomSettings || {};
  const isHost = () => state.room.hostId === state.room.youId;

  /** Nhãn vở của một ghế. Chưa sẵn sàng thì còn viền chì, sẵn sàng thì viền mực và dấu tích đỏ. */
  function label(p, cls) {
    const r = state.room;
    if (!p) return `<section class="cr-label ${cls} is-empty" data-key="seat-empty"><p><b>Ghế trống</b><small>Chờ đối thủ</small></p></section>`;
    const host = p.id === r.hostId;
    const ready = host || p.isBot || p.ready;
    const off = !p.isBot && p.link !== 'here';
    const sub = off ? (p.link === 'lost' ? 'Mất mạng' : 'Tạm rời') : host ? 'Chủ phòng' : p.isBot ? 'Máy' : p.ready ? 'Sẵn sàng' : p.viewing ? 'Xem kết quả' : 'Chưa sẵn sàng';
    return `
      <section class="cr-label ${cls} ${ready && !off ? 'is-ready' : ''}" data-key="label-${esc(p.id)}" data-voice-id="${esc(p.id)}" ${attrs({ style: plate(p) || false })}>
        <button type="button" class="cr-face" ${attrs(p.isBot ? { disabled: true } : { 'data-inspect-room-player': p.id })} aria-label="Hồ sơ của ${esc(p.name)}">${seatFace(p)}</button>
        <p><b>${esc(p.name)}${vipTag(p.userId || p.id, { small: true })}</b><small class="${off ? 'is-off' : ''}">${sub}${p.rank && !off ? `<span class="cw-elo">, ${p.rank.elo.toLocaleString('vi-VN')} điểm</span>` : ''}</small></p>
        ${host ? `<span class="cr-side cw-key" title="Chủ phòng">${pen('key')}</span>` : ready && !off ? `<span class="cr-side cw-tick" data-key="tick" title="Sẵn sàng">${pen('tick')}</span>` : ''}
      </section>`;
  }

  const btn = (text, on, kind = '') => `<button type="button" class="cr-do ${kind ? `is-${kind}` : ''}" ${attrs(on)}>${text}</button>`;
  const ask = (text, no, yes) => `<div class="cr-acts is-ask" data-key="ask"><p class="cr-note">${text}</p><div class="cr-row">${no}${yes}</div></div>`;

  /** Mã phòng viết mỗi chữ một ô. */
  const code = () => {
    const r = state.room;
    const shut = settings().isPrivate;
    const word = `${pen(shut ? 'lock' : 'open')}<span>${shut ? 'Riêng tư' : 'Công khai'}</span>`;
    return `
      <div class="cw-code" data-key="code">
        <button type="button" id="btn-copy-code" aria-label="Sao chép mã phòng ${esc(r.roomCode)}" title="Sao chép mã phòng"><b hidden>${esc(r.roomCode)}</b>${[...r.roomCode].map((c) => `<i aria-hidden="true">${esc(c)}</i>`).join('')}${pen('copy')}</button>
        ${isHost() ? `<button type="button" class="cw-lock" id="btn-toggle-privacy" title="Đổi công khai hoặc riêng tư">${word}</button>` : `<span class="cw-lock">${word}</span>`}
      </div>`;
  };

  function panel(me, foe) {
    const r = state.room;
    const seat = (id) => r.players.find((p) => p.id === id);
    if (isHost() && seat(state.keyAsk)) return ask(`Trao chìa khóa chủ phòng cho <b>${esc(seat(state.keyAsk).name)}</b>?`, btn('Thôi', { 'data-key-ask': '' }), btn('Trao', { 'data-key-give': state.keyAsk }, 'main'));
    if (isHost() && seat(state.kickAsk)) return ask(`Mời <b>${esc(seat(state.kickAsk).name)}</b> ra khỏi phòng?`, btn('Thôi', { 'data-kick-no': '' }), btn('Mời ra', { 'data-kick-yes': state.kickAsk }, 'danger'));
    const last = canReopen() ? btn('Kết quả ván trước', { id: 'btn-last-summary' }) : '';
    const row = !foe
      ? `${btn('Mời bạn', { 'data-open-invite-friends': '1' })}${isHost() ? btn('Đánh với máy', { 'data-add-bot': '' }) : ''}`
      : isHost() ? (foe.isBot ? `${btn('Bớt máy', { 'data-remove-bot': foe.id })}${last}` : `${foe.link !== 'lost' ? btn('Trao chìa khóa', { 'data-key-ask': foe.id }) : ''}${btn('Mời ra', { 'data-remove-bot': foe.id })}`) : '';
    const seated = r.players.some((p) => p.id === r.youId);
    const wait = !foe ? 'Còn thiếu một người' : !foe.isBot && !foe.ready ? `Chờ ${esc(foe.name)} sẵn sàng` : '';
    const main = !seated ? '' : isHost()
      ? `<button type="button" class="cr-do is-main cw-start" id="btn-start-game" ${wait ? 'disabled' : ''}>Bắt đầu</button>`
      : `<button type="button" class="cr-do ${me.ready ? '' : 'is-main'} cw-start" id="btn-toggle-ready">${me.ready ? 'Hủy sẵn sàng' : 'Sẵn sàng'}</button>`;
    const say = !seated ? 'Bạn đang xem' : isHost() ? wait || 'Đủ hai bạn, vào ván thôi' : me.ready ? 'Chờ chủ phòng bắt đầu' : 'Bấm Sẵn sàng khi xong';
    return `<div class="cr-acts" data-key="acts">${code()}<p class="cw-say" aria-live="polite"><span>Lời phê</span>${say}</p>${row ? `<div class="cr-row">${row}</div>` : ''}${main}${last && !(isHost() && foe?.isBot) ? `<div class="cr-row">${last}</div>` : ''}</div>`;
  }

  /** Trang cách chơi: luật thắng có hình, các lựa chọn khác là hàng ô bấm. */
  function rules() {
    const r = state.room;
    const now = settings().game || {};
    const bots = r.players.some((p) => p.isBot);
    const opt = (o, id, inner, cls) => `<button type="button" class="${cls}" ${attrs({ 'data-rs': 'opt', 'data-key-id': o.id, 'data-id': id, role: 'radio', 'aria-checked': String(now[o.id] === id), disabled: !isHost() })}>${inner}</button>`;
    return (r.gameOptions || []).filter((o) => !o.bot || bots).map((o) => (o.id === 'rule'
      ? `<section class="cw-rule" data-key="opt-rule"><p class="cw-date">${today()}</p><h2>Thế nào là thắng</h2><div class="cw-picks" role="radiogroup" aria-label="${esc(o.nameVi)}">${o.items.map(([id, name]) => opt(o, id, `${boardArt(RULE[id]?.art)}<i class="cw-chosen">${pen('tick')}</i><b>${esc(name)}</b><small>${esc(RULE[id]?.say || '')}</small>`, 'cw-pick')).join('')}</div></section>`
      : `<section class="cw-level" data-key="opt-${esc(o.id)}"><h2>${esc(o.nameVi)}</h2><div class="cw-seg" role="radiogroup" aria-label="${esc(o.nameVi)}">${o.items.map(([id, name]) => opt(o, id, esc(name), 'cw-chip')).join('')}</div></section>`)).join('');
  }

  /** Mấy dòng ghi ở trang trái, chỉ hiện khi màn đủ rộng. */
  function facts() {
    const s = settings();
    const r = state.room;
    return `<ul class="cr-log cw-facts" data-key="facts"><li><span>Mỗi nước</span>${s.turnTimeoutSec || 30} giây</li><li><span>Người xem</span>${s.allowSpectators === false ? 'Không cho vào' : r.spectators?.length ? `${r.spectators.length} người` : 'Được vào xem'}</li></ul>`;
  }

  function dock() {
    const r = state.room;
    const news = friends();
    const b = (inner, on, name) => `<button type="button" class="lobby-px-btn" ${attrs({ ...on, 'aria-label': name, title: name })}>${inner}</button>`;
    return `${b(`${pen('menu')}${news ? `<em class="mt-badge">${news}</em>` : ''}`, { id: 'btn-lobby-menu' }, 'Mở menu')}${b(`${icons.eye}${r.spectators?.length ? `<em class="mt-badge">${r.spectators.length}</em>` : ''}`, { 'data-lbpop': 'players' }, 'Người chơi và người xem')}${voice()}${b(icons.gear, { 'data-rs': 'open' }, 'Cài đặt')}${b(`${icons.chat}${chatBadge()}`, { id: 'btn-tool-chat', 'aria-pressed': String(state.lobbyChatOpen) }, state.lobbyChatOpen ? 'Ẩn chat' : 'Mở chat')}`;
  }

  return function renderRoom() {
    const r = state.room;
    const me = r.players.find((p) => p.id === r.youId) || r.players[0];
    const foe = r.players.find((p) => p.id !== me.id);
    const w = r.series || {};
    return `
      <div class="cr-table cw-room ${state.lobbyChatOpen ? 'has-chat' : ''}" data-key="caro-room">
        <i class="cr-cover" aria-hidden="true"></i><i class="cr-coil" aria-hidden="true"></i>
        <header class="cr-bar">
          <button type="button" class="cr-btn" id="btn-leave-room" aria-label="Rời phòng" title="Rời phòng">${pen('back')}</button>
          <h1>Cờ Caro<small>Phòng chờ</small></h1>
          <button type="button" class="cr-btn" id="btn-room-guide" aria-label="Luật chơi" title="Luật chơi">${pen('help')}</button>
        </header>
        <div class="cr-names">${label(me, 'is-me')}<div class="cr-score" data-key="score"><strong aria-label="Tỉ số">${w[me.id] || 0}<i>:</i>${(foe && w[foe.id]) || 0}</strong><span class="cr-clock" hidden><b></b></span></div>${label(foe, 'is-foe')}</div>
        <div class="cr-stage"><div class="cr-page cw-page">${rules()}${chat()}</div></div>
        <div class="cr-side-panel">${panel(me, foe)}</div>
        ${facts()}<i class="cw-doodle" aria-hidden="true">${DOODLE}</i>
        <div class="cr-dock" data-key="dock">${penned(dock())}</div>
        ${pop()}
      </div>`;
  };
}
