/**
 * Mũi tên ở đầu bàn: kéo xuống (hoặc chạm) để mở bảng thông tin trận, kéo lên để cất.
 * Mọi nút ít dùng nằm trong bảng, mặt bàn chỉ còn mũi tên, bánh răng Cài đặt và nút hướng dẫn.
 * Hai lối ra nằm riêng một hàng, mỗi nút nói rõ ghế của mình ra sao: `data-leave="minimize"` về sảnh, `data-leave="quit"` thoát hẳn (app.js).
 */
import { esc } from '../../features/page-kit.js?v=20270131w';
import { linkLabel } from './arena.js?v=20270131w';
import { markIcon, renderLogTurns } from './battle-log.js?v=20270131w';
import { roleName } from './card/card-content.js?v=20270131w';

const SLOP = 7; // xê dịch dưới chừng này vẫn là chạm
const tool = (id, mark, label, { cls = '', title = label, extra = '', src = markIcon(mark) } = {}) => `<button type="button" class="tb-tool ${cls}" id="${id}" title="${esc(title)}" ${extra}><img src="${esc(src)}" alt="" /><span>${esc(label)}</span></button>`;
const TABS = [['log', 'Nhật ký'], ['score', 'Tình hình'], ['rules', 'Luật'], ['crew', 'Trong phòng']];
const COLS = [['dealt', 'Gây'], ['taken', 'Mất'], ['dodged', 'Né'], ['healed', 'Hồi'], ['played', 'Bài']];
const COL_TIP = { dealt: 'Máu lấy của tàu khác', taken: 'Máu đã mất', dodged: 'Số đòn né hoặc đỡ được', healed: 'Máu đã hồi', played: 'Số lá đã đánh' };

/** Hàng mặt người: chạm một mặt để chỉ xem việc của người đó, chạm lại để xem tất cả. */
const faces = (g, who, youId, portraitOf) => `
  <div class="lt-who" role="group" aria-label="Lọc nhật ký theo người">
    <button type="button" class="lt-all" data-tb-who="" aria-pressed="${!who}">Tất cả</button>
    ${g.players.map((p) => `<button type="button" data-tb-who="${esc(p.id)}" aria-pressed="${who === p.id}" class="${p.alive ? '' : 'is-sunk'}" title="Chỉ xem việc của ${p.id === youId ? 'bạn' : esc(p.name)}"><img src="${esc(portraitOf(p))}" alt="" /><span>${p.id === youId ? 'Bạn' : esc(p.name)}</span></button>`).join('')}
  </div>`;

/** Số liệu cả bàn đều được biết. Người dẫn đầu mỗi cột được tô vàng, trừ cột Mất. */
function score(g, youId, portraitOf) {
  const val = (p, k) => g.tally?.[p.id]?.[k] || 0;
  const top = Object.fromEntries(COLS.map(([k]) => [k, k === 'taken' ? 0 : Math.max(...g.players.map((p) => val(p, k)))]));
  const order = g.players.slice().sort((a, b) => b.alive - a.alive || val(b, 'dealt') - val(a, 'dealt') || b.hp - a.hp);
  return `
    <table class="ts"><thead><tr><th>Tàu</th>${COLS.map(([k, label]) => `<th title="${COL_TIP[k]}">${label}</th>`).join('')}</tr></thead><tbody>
      ${order.map((p) => `
        <tr class="${p.alive ? '' : 'is-sunk'} ${p.id === g.turnPlayerId && p.alive ? 'is-now' : ''}" data-key="ts-${esc(p.id)}">
          <th scope="row"><img src="${esc(portraitOf(p))}" alt="" /><span><b>${p.id === youId ? 'Bạn' : esc(p.name)}</b>${p.alive
    ? `<i class="ts-hp ${p.hp <= 1 ? 'is-low' : ''}" title="${p.hp}/${p.maxHp} máu" style="--hp:${Math.max(0, Math.min(100, Math.round((p.hp / p.maxHp) * 100)))}%"><s>${p.hp}/${p.maxHp}</s></i>`
    : `<small>Đã chìm${p.role && p.role !== 'hidden' ? `, ${esc(roleName(p.role))}` : ''}</small>`}</span></th>
          ${COLS.map(([k]) => `<td class="${top[k] && val(p, k) === top[k] ? 'is-top' : ''}">${val(p, k)}</td>`).join('')}
        </tr>`).join('')}
    </tbody></table>`;
}

const crewRow = (p, { face, note, tone = '', you }) => `<li data-key="cr-${esc(p.id)}"><img src="${esc(face)}" alt="" /><span><b>${esc(p.name)}${you ? ' (bạn)' : ''}</b><small>${esc(note)}</small></span><em class="is-${tone || 'here'}">${{ here: 'Ở bàn', bot: 'Máy', lost: 'Mất mạng', away: 'Tạm rời' }[tone || 'here']}</em></li>`;
function crew({ g, room, youId, avatarOf, portraitOf }) {
  const seat = (id) => g.players.find((p) => p.id === id);
  const face = (p) => (p.isBot && seat(p.id) ? portraitOf(seat(p.id)) : avatarOf(p)); // máy không có ảnh riêng
  return `
    <ul class="tc">
      ${(room.players || []).map((p) => crewRow(p, { face: face(p), you: p.id === youId, tone: p.isBot ? 'bot' : ['lost', 'away'].includes(p.link) ? p.link : 'here', note: [seat(p.id)?.character?.name, p.id === room.hostId ? 'chủ phòng' : '', !p.isBot && p.auto ? linkLabel(p).toLowerCase() : ''].filter(Boolean).join(', ') })).join('')}
      ${(room.spectators || []).map((p) => crewRow(p, { face: face(p), you: p.id === youId, note: 'đang xem' })).join('')}
    </ul>
    <button type="button" class="dt-btn ghost tc-check" data-vs="open">Kiểm tra loa và mic</button>`;
}

export function renderTopBoard({ g, room, open, tab = 'log', who = null, icon, soundOn, offline, portraitOf, avatarOf, rules }) {
  const watching = room.isSpectator;
  const youId = room.youId;
  const people = (room.players?.length || 0) + (room.spectators?.length || 0);
  const on = TABS.some(([id]) => id === tab) ? tab : 'log';
  const body = { log: () => `${faces(g, who, youId, portraitOf)}<div class="tb-scroll" data-key="tb-log">${renderLogTurns(g, { who, portraitOf })}</div>`, score: () => `<div class="tb-scroll" data-key="tb-score">${score(g, youId, portraitOf)}</div>`, rules: () => `<div class="tb-scroll" data-key="tb-rules">${rules?.() || ''}</div>`, crew: () => `<div class="tb-scroll" data-key="tb-crew">${crew({ g, room, youId, avatarOf, portraitOf })}</div>` }[on];
  return `
    <section class="tb-board ${open ? 'is-open' : ''}" id="tb-board" data-key="top-board" aria-label="Thông tin trận" ${open ? '' : 'inert'}>
      <div class="tb-body">
        <div class="tb-facts">
          <button type="button" class="tb-code" id="btn-copy-table-code" title="Sao chép mã phòng"><small>Mã phòng</small><b>${esc(room.roomCode)}</b><img src="${esc(markIcon('link'))}" alt="Sao chép" /></button>
          <p><small>Vòng</small><b>${g.roundNumber}</b></p>
          <p><small>Còn nổi</small><b>${g.players.filter((p) => p.alive).length}/${g.players.length}</b></p>
        </div>
        <div class="tb-tools">
          ${watching ? '' : tool('btn-peek-role', 'cards', 'Vai trò', { title: 'Xem vai trò và thuyền trưởng của tôi' })}
          ${tool('btn-table-crew', 'eye', `${people} người`, { cls: on === 'crew' ? 'is-on' : '', title: `${room.players?.length || 0} người chơi, ${room.spectators?.length || 0} người xem`, extra: 'data-tb-tab="crew"' })}
          ${tool('btn-sound-toggle', 'horn', soundOn ? 'Tắt tiếng' : 'Bật tiếng', { cls: soundOn ? '' : 'is-off' })}
          ${tool('btn-fullscreen-toggle', 'expand', 'Toàn màn', { title: 'Toàn màn hình' })}
          ${tool('btn-table-settings', '', 'Cài đặt', { src: icon('gear'), title: 'Âm thanh, thoại, hiển thị' })}
        </div>
        ${watching ? `<div class="tb-orbit"><button type="button" id="btn-orbit-ccw"><img src="${icon('chevron')}" alt="" />Xoay trái</button><button type="button" id="btn-orbit-reset">Góc nhìn đầu</button><button type="button" id="btn-orbit-cw" class="is-flip">Xoay phải<img src="${icon('chevron')}" alt="" /></button></div>` : ''}
        <div class="tb-tabs" role="group" aria-label="Nội dung bảng">${TABS.map(([id, label]) => `<button type="button" data-tb-tab="${id}" aria-pressed="${id === on}">${label}</button>`).join('')}</div>
        <div class="tb-pane" data-key="pane-${on}">${open ? body() : ''}</div>
        <div class="tb-exits">
          ${watching ? '' : `<button type="button" class="tb-exit" data-leave="minimize"><img src="${icon('play')}" alt="" /><span><b>Về sảnh</b><small>Giữ ghế, quay lại lúc nào cũng được</small></span></button>`}
          <button type="button" class="tb-exit is-danger" data-leave="${watching ? 'go' : 'quit'}"><img src="${esc(markIcon('leave'))}" alt="" /><span><b>${watching ? 'Thôi xem' : 'Thoát trận'}</b><small>${watching ? 'Rời bàn này' : 'Bỏ ghế, máy đánh thay'}</small></span></button>
        </div>
      </div>
      <button type="button" class="tb-shut" data-board-grip aria-label="Cất bảng"><i></i></button>
    </section>
    <button type="button" class="mt-sign ${open ? 'is-open' : ''}" data-board-grip aria-expanded="${open}" aria-controls="tb-board" aria-label="${open ? 'Cất bảng thông tin' : 'Mở bảng thông tin trận'}" title="Kéo xuống để xem thông tin trận">
      <i class="mt-pull" aria-hidden="true"></i>
      ${offline ? '<em class="mt-down">Mất mạng</em>' : ''}
    </button>`;
}

/** Kéo bằng tay hoặc chuột. `isOpen` / `setOpen` do màn chơi giữ, ở đây chỉ lo cử chỉ. */
export function bindTopBoard({ isOpen, setOpen, setTab, setWho }) {
  let drag = null;
  let justDragged = 0;
  const board = () => document.getElementById('tb-board');

  document.addEventListener('pointerdown', (e) => {
    if (e.button || !e.target.closest?.('[data-board-grip]')) return;
    drag = { id: e.pointerId, y: e.clientY, from: isOpen(), moved: false, lastY: e.clientY, lastAt: e.timeStamp, speed: 0 };
  });
  document.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const zoom = board()?.currentCSSZoom || 1; // màn lớn thì bảng được phóng to (--ui-k)
    const dy = (e.clientY - drag.y) / zoom;
    if (!drag.moved) {
      if (Math.abs(dy) < SLOP) return;
      drag.moved = true;
      if (!drag.from) setOpen(true); // dựng nội dung trước rồi mới kéo ra theo tay
    }
    const el = board();
    if (!el) return;
    drag.speed = (e.clientY - drag.lastY) / Math.max(1, e.timeStamp - drag.lastAt);
    drag.lastY = e.clientY;
    drag.lastAt = e.timeStamp;
    const h = el.offsetHeight;
    drag.pos = Math.max(-h, Math.min(0, (drag.from ? 0 : -h) + dy));
    el.style.transition = 'none';
    el.style.transform = `translate(-50%, ${drag.pos}px)`;
  });
  const drop = (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const d = drag;
    drag = null;
    if (!d.moved) return;
    justDragged = Date.now();
    const el = board();
    const open = Math.abs(d.speed) > 0.35 ? d.speed > 0 : d.pos > -(el?.offsetHeight || 0) / 2;
    if (el) { void el.offsetHeight; el.style.transition = ''; el.style.transform = ''; }
    setOpen(open);
  };
  document.addEventListener('pointerup', drop);
  document.addEventListener('pointercancel', drop);
  document.addEventListener('click', (e) => {
    if (Date.now() - justDragged < 350) return; // cú thả tay sau khi kéo cũng sinh ra một click
    if (e.target.closest?.('[data-board-grip]')) return setOpen(!isOpen());
    const pick = e.target.closest?.('#tb-board [data-tb-tab], #tb-board [data-tb-who]');
    if (pick) return pick.dataset.tbTab ? setTab(pick.dataset.tbTab) : setWho(pick.dataset.tbWho || null);
    if (isOpen() && e.target.isConnected && !e.target.closest?.('#tb-board')) setOpen(false);
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && isOpen()) setOpen(false); });
}
