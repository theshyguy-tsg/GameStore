/**
 * Hình của một khung trò chuyện. Kênh nào, tin ở đâu, gửi thế nào là việc của talk-hub.js.
 * Tin liền nhau của cùng một người gộp làm một khối: tên ở bong bóng đầu, ảnh đại diện ở bong bóng cuối. Tin của mình nằm bên phải.
 * Sang ngày khác thì có dải ghi thứ, ngày, tháng, năm. Ảnh và tên người gửi bấm vào là mở hồ sơ mini (`data-peek`, xem player-card.js).
 * Màu sắc do biến --tk-* quyết định, mỗi nơi đặt một bộ (themes/talk.css).
 */
import { frameArt, plateVars } from './skin-tag.js?v=20270131w';
import { vipTag } from './vip-tag.js?v=20270131w';
import { attrs, esc } from './page-kit.js?v=20270131w';

const GAP = 5 * 60_000;
const hour = (at) => (at ? new Date(at).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }) : '');
const DAY = 86_400_000;
const date = (at) => new Date(at).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });
const midnight = (at) => new Date(at).setHours(0, 0, 0, 0);
/** Tên ngày: "Hôm nay, 24/12/2026", xa hơn thì "Thứ Hai, 21/12/2026". */
function dayName(at) {
  const ago = Math.round((midnight(Date.now()) - midnight(at)) / DAY);
  const head = ago === 0 ? 'Hôm nay' : ago === 1 ? 'Hôm qua' : new Date(at).toLocaleDateString('vi-VN', { weekday: 'long' });
  return `${head}, ${date(at)}`;
}
/** Mốc ngắn cho danh sách: hôm nay thì giờ, ngày khác thì ngày tháng năm. */
export const stamp = (iso) => { const at = Date.parse(iso || ''); return !at ? '' : midnight(at) === midnight(Date.now()) ? hour(at) : date(at); };
/** Thuộc tính cho mọi ảnh hay tên người chơi: bấm vào là mở hồ sơ mini. */
export const peekOf = (m) => (m.userId ? { 'data-peek': m.userId, 'data-name': m.displayName || '', 'data-avatar': m.avatarId || '', 'data-scope': m.scope || 'world' } : {});
const reading = new Set(); // khung nào đang được kéo lên đọc tin cũ thì không tự nhảy xuống

document.addEventListener('scroll', (e) => {
  const el = e.target;
  if (!el.dataset?.talk) return;
  if (el.scrollHeight - el.scrollTop - el.clientHeight > 40) reading.add(el.dataset.talk);
  else reading.delete(el.dataset.talk);
}, true);

/** Gọi sau mỗi lần vẽ: khung nào đang ở cuối thì bám theo tin mới. */
export function followTalk(root = document) {
  root.querySelectorAll('[data-talk]').forEach((el) => { if (!reading.has(el.dataset.talk)) el.scrollTop = el.scrollHeight; });
}
export const toEnd = (id) => reading.delete(id);
/** Gọi trước khi chèn tin cũ lên đầu; hàm trả về đặt lại đúng chỗ đang đọc. */
export function holdTalk(id) {
  const list = () => document.querySelector(`[data-talk="${CSS.escape(id)}"]`);
  const below = list().scrollHeight - list().scrollTop;
  reading.add(id);
  return () => { const el = list(); if (el) el.scrollTop = el.scrollHeight - below; };
}

const FACES = ['😀', '😂', '😍', '😎', '🤔', '😴', '😭', '😡', '😱', '🤝', '👍', '👏', '🙏', '❤️', '🔥', '🎉', '💣', '⚓', '🏴‍☠️', '🍺'];
const trays = new Set(); // khung nào đang mở bảng biểu cảm

document.addEventListener('click', (e) => {
  const el = e.target.closest?.('[data-tk]');
  if (!el) return void (trays.size && !e.target.closest?.('.tk-more') && shutTrays());
  const box = el.closest('.tk');
  const { id } = box.dataset;
  if (el.dataset.tk === 'more') {
    if (trays.has(id)) trays.delete(id); else trays.add(id);
    box.classList.toggle('has-more', trays.has(id));
    followTalk(box);
    return void el.setAttribute('aria-expanded', trays.has(id));
  }
  const input = box.querySelector('input');
  const at = input.selectionStart ?? input.value.length;
  input.setRangeText(el.textContent, at, input.selectionEnd ?? at, 'end');
  input.focus();
});
function shutTrays() {
  trays.clear();
  document.querySelectorAll('.tk.has-more').forEach((el) => { el.classList.remove('has-more'); el.querySelector('[data-tk="more"]').setAttribute('aria-expanded', false); });
}

/** Đầu khung: ảnh những người trong nhóm xếp chồng, tên, số người. Mỗi mặt là { userId, displayName, avatarId, src }. `actions` là các nút bên phải.
 * `key`: đổi thì chữ cũ nhường chữ mới bằng cách hiện dần. `blank`: hình thế chỗ khi chưa có ai, để tiêu đề không nhảy sang trái. */
export function renderTalkHead({ faces = [], title, count, actions = '', key = '', blank = '' }) {
  return `<div class="tk-top">
    ${!faces.length && blank ? `<span class="tk-stack" data-n="1" data-key="tk-blank"><img class="tk-blank" src="${esc(blank)}" alt="" /></span>` : ''}
    <span class="tk-stack" data-n="${Math.min(3, faces.length)}">${faces.slice(0, 3).map((f) => `<button type="button" class="tk-who" ${attrs(peekOf(f))} aria-label="Xem hồ sơ của ${esc(f.displayName)}"><img src="${esc(f.src)}" alt="" />${faces.length === 1 ? frameArt(f.userId) : ''}</button>`).join('')}</span>
    <p ${key ? `data-key="head-${esc(key)}"` : ''}><b>${esc(title)}</b>${count ? `<small>${esc(count)}</small>` : ''}</p>${actions}
  </div>`;
}

/**
 * `id`: tên khung, mỗi nơi vẽ một tên. `channel`: kênh. `scope`: 'game' thì hồ sơ mini hiện số liệu của trò đang chơi. `face(m)`: ảnh người gửi. `quick`: các câu gửi nhanh. `more`: còn tin cũ hơn. `icon`: ảnh nút biểu cảm.
 * `tail`: dòng nằm dưới tin cuối, ví dụ đang gõ hay đã xem.
 * `voice(tin)`: hình của đoạn ghi âm, `mic`: nút ghi âm, `panel`: khay thay chỗ ô gõ khi đang ghi (voice-note.js).
 */
export function renderTalk({ id, channel, scope = 'world', messages, isMine, face, placeholder, more = false, busy = false, quick = null, hello = '', icon = '', voice = null, mic = '', panel = '', tail = '' }) {
  const list = messages.map((m) => {
    const name = m.displayName || m.name || 'Khách';
    return { m, name, note: !m.userId, who: m.userId, at: Date.parse(m.createdAt) || 0, mine: isMine(m) };
  });
  const joins = (a, b) => Boolean(a && b) && !a.note && !b.note && a.who === b.who && b.at - a.at < GAP && midnight(a.at) === midnight(b.at);
  const rows = list.map((it, i) => {
    const { m, name, mine } = it;
    const prev = list[i - 1];
    const day = it.at && (!prev || midnight(prev.at) !== midnight(it.at)) ? `<li class="tk-day" data-key="day-${midnight(it.at)}"><span>${esc(dayName(it.at))}</span></li>` : '';
    if (it.note) return `${day}<li class="tk-note" data-key="${esc(m.id)}" title="${hour(m.createdAt)}">${esc(m.text)}</li>`;
    const first = !joins(prev, it);
    const last = !joins(it, list[i + 1]);
    const who = attrs(peekOf({ ...m, displayName: name, scope })); const frame = frameArt(m.userId); const skin = plateVars(m.userId);
    return `${day}<li ${skin ? `style="${esc(skin)}"` : ''} class="${skin ? 'has-skin' : ''} ${mine ? 'is-me' : ''} ${first ? 'is-first' : ''} ${last ? 'is-last' : ''}" data-key="${esc(m.id)}">
      ${last ? `<button type="button" class="tk-who ${frame ? 'has-frame' : ''}" ${who} aria-label="Xem hồ sơ của ${esc(name)}"><img src="${esc(face(m))}" alt="" />${frame}</button>` : '<i></i>'}
      <p title="${it.at ? `${hour(it.at)}, ${esc(dayName(it.at))}` : ''}">${first && !mine ? `<span class="tk-name"><b ${who}>${esc(name)}</b>${vipTag(m.userId)}</span>` : ''}${m.voice && voice ? voice(m.voice) : `<span>${esc(m.text)}</span>`}${last ? `<time>${hour(m.createdAt)}</time>` : ''}</p>
    </li>`;
  });
  const open = trays.has(id);
  return `
    <div class="tk ${open ? 'has-more' : ''}" data-id="${esc(id)}" data-ch="${esc(channel)}">
      <ol class="tk-list" data-talk="${esc(id)}" role="log" aria-label="Tin nhắn">${more ? `<li class="tk-old" data-key="old"><button type="button" data-th="older" ${busy ? 'disabled' : ''}>Xem tin cũ hơn</button></li>` : ''}${rows.join('') || `<li class="tk-hello">${esc(hello)}</li>`}${tail}</ol>
      <div class="tk-more">
        ${quick ? `<div class="tk-quick">${quick.map((text) => `<button type="button" ${attrs({ 'data-th': 'quick', 'data-text': text })}>${esc(text)}</button>`).join('')}</div>` : ''}
        <div class="tk-faces">${FACES.map((f) => `<button type="button" data-tk="face">${f}</button>`).join('')}</div>
      </div>
      ${panel || `<form class="tk-form ${mic ? 'has-mic' : ''}" data-th="send">
        <input id="tk-${esc(id)}" placeholder="${esc(placeholder)}" maxlength="180" autocomplete="off" enterkeyhint="send" aria-label="${esc(placeholder)}" />
        <button type="button" class="tk-smile" data-tk="more" aria-expanded="${open}" aria-label="Biểu cảm và câu gửi nhanh"><img src="${esc(icon || '/assets/platform/icons/smile.png')}" alt="" /></button>
        ${mic}<button type="submit" class="tk-send">Gửi</button>
      </form>`}
    </div>`;
}
