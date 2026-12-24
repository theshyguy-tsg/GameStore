/**
 * Khung trò chuyện dùng chung: kênh thế giới, phòng chờ và bàn chơi.
 * Tin liền nhau của cùng một người gộp làm một khối: tên ở bong bóng đầu, ảnh đại diện ở bong bóng cuối. Tin của mình nằm bên phải.
 * Màu sắc do biến --tk-* quyết định, mỗi nơi đặt một bộ (themes/talk.css).
 */
import { attrs, esc } from './page-kit.js?v=20270119m';

const GAP = 5 * 60_000;
const hour = (at) => (at ? new Date(at).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }) : '');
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

/** Đầu khung: ảnh những người trong nhóm xếp chồng, tên, số người. `actions` là các nút bên phải. */
export function renderTalkHead({ faces = [], title, count, actions = '' }) {
  return `<div class="tk-top">
    <span class="tk-stack" data-n="${Math.min(3, faces.length)}">${faces.slice(0, 3).map((src) => `<img src="${esc(src)}" alt="" />`).join('')}</span>
    <p><b>${esc(title)}</b>${count ? `<small>${esc(count)}</small>` : ''}</p>${actions}
  </div>`;
}

/**
 * `id`: tên khung. `face(m)`: ảnh người gửi. `form`: thuộc tính của ô gửi. `quick`: { on, list } câu gửi nhanh. `icon`: ảnh nút biểu cảm.
 */
export function renderTalk({ id, messages, meId, face, form, placeholder, quick = null, hello = '', icon = '' }) {
  const list = messages.map((m) => {
    const name = m.displayName || m.name || 'Khách';
    return { m, name, note: name === 'Hệ thống', who: m.userId || name, at: Date.parse(m.createdAt) || 0, mine: Boolean(m.userId) && m.userId === meId };
  });
  const joins = (a, b) => Boolean(a && b) && !a.note && !b.note && a.who === b.who && b.at - a.at < GAP;
  const rows = list.map((it, i) => {
    const { m, name, mine } = it;
    if (it.note) return `<li class="tk-note" data-key="${esc(m.id)}">${esc(m.text)}</li>`;
    const first = !joins(list[i - 1], it);
    const last = !joins(it, list[i + 1]);
    return `<li class="${mine ? 'is-me' : ''} ${first ? 'is-first' : ''} ${last ? 'is-last' : ''}" data-key="${esc(m.id)}">
      ${last ? `<img src="${esc(face(m))}" alt="${esc(name)}" />` : '<i></i>'}
      <p title="${hour(m.createdAt)}">${first && !mine ? `<b>${esc(name)}</b>` : ''}<span>${esc(m.text)}</span>${last ? `<time>${hour(m.createdAt)}</time>` : ''}</p>
    </li>`;
  });
  const open = trays.has(id);
  return `
    <div class="tk ${open ? 'has-more' : ''}" data-id="${esc(id)}">
      <ol class="tk-list" data-talk="${esc(id)}" role="log" aria-label="Tin nhắn">${rows.join('') || `<li class="tk-hello">${esc(hello)}</li>`}</ol>
      <div class="tk-more">
        ${quick ? `<div class="tk-quick">${quick.list.map((text) => `<button type="button" ${attrs({ ...quick.on, 'data-text': text })}>${esc(text)}</button>`).join('')}</div>` : ''}
        <div class="tk-faces">${FACES.map((f) => `<button type="button" data-tk="face">${f}</button>`).join('')}</div>
      </div>
      <form class="tk-form" ${attrs(form)}>
        <input id="tk-${esc(id)}" placeholder="${esc(placeholder)}" maxlength="180" autocomplete="off" enterkeyhint="send" aria-label="${esc(placeholder)}" />
        <button type="button" class="tk-smile" data-tk="more" aria-expanded="${open}" aria-label="Biểu cảm và câu gửi nhanh"><img src="${esc(icon || '/assets/platform/icons/smile.png')}" alt="" /></button>
        <button type="submit" class="tk-send">Gửi</button>
      </form>
    </div>`;
}
