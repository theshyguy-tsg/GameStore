/**
 * Bàn Cờ Caro là một cuốn vở ô ly: X mực đỏ, O mực xanh, nét bút tự chạy ra, thắng thì gạch một nét qua năm quân.
 * Máy chủ giữ ván (server/src/games/co-caro), file này chỉ vẽ bàn và gửi thao tác. Kiểu dáng: themes/games/co-caro/theme.css.
 *
 * Đánh quân: chuột thì rê thấy quân mờ, bấm là đánh. Ngón tay thì ô trên điện thoại nhỏ hơn đầu ngón, nên chạm hay kéo để ngắm
 * (có đường dóng hai chiều), nhấc tay ra vẫn chỉnh được, bấm Đặt quân hoặc chạm lại đúng ô đó mới đánh. Bàn phím: phím mũi tên và Enter.
 * Quân vừa đánh hiện ngay ở máy mình, máy chủ từ chối thì gỡ ra.
 */
import { vipTag } from '../../features/vip-tag.js?v=20270131w';
import { ink } from './ink.js?v=20270131w';
import { penned } from './pen.js?v=20270131w';
import { attrs, delegate, esc, icon } from '../../features/page-kit.js?v=20270131w';
import { createCaroRoom } from './room.js?v=20270131w';

const N = 15;
/** Trang phòng chờ lật qua gáy khi ván vừa mở (cr-leaf trong theme.css). */
const TURN_MS = 900;
const REASON = {
  five: (won) => (won ? 'Năm quân liền' : 'Đối thủ có năm quân liền'),
  time: (won) => (won ? 'Đối thủ hết giờ' : 'Bạn hết giờ'),
  resign: (won) => (won ? 'Đối thủ xin thua' : 'Bạn đã xin thua'),
  left: (won) => (won ? 'Đối thủ rời bàn' : 'Bạn vắng quá lâu'),
  agreed: () => 'Hai bên đồng ý hòa',
  full: () => 'Hết ô trên bàn',
};
const LEVEL = { de: 'Dễ', vua: 'Vừa', kho: 'Khó' };
const cellName = ([x, y]) => `${String.fromCharCode(65 + x)}${y + 1}`;

export function createCaroTable({ state, send, render, sfx, seatFace, plate = () => '', leave, openGuide, waitBox, dock, sheets, room = {} }) {
  const renderRoom = createCaroRoom({ state, seatFace, plate, ...room });
  const ui = { aim: null, sent: null, sure: false, key: '', tap: false, turnAt: 0 };
  const game = () => state.room?.game;
  const mine = (g = game()) => g?.players.find((p) => p.id === state.room.youId);
  const watching = () => Boolean(state.room?.isSpectator);
  const canPlay = (g = game()) => Boolean(g && !watching() && g.phase === 'play' && g.turnPlayerId === state.room.youId && !ui.sent && !state.room.wait && !state.room.held && !state.room.paused);
  const taken = (g, x, y) => g.moves.some((m) => m[0] === x && m[1] === y);

  function place([x, y]) {
    const g = game();
    if (!canPlay(g) || taken(g, x, y)) return;
    ui.sent = [x, y];
    ui.aim = null;
    sfx('caro_place', 'ui_tap');
    send({ type: 'caro_place', x, y });
    render();
  }

  /* ---------- Ngắm và đánh ---------- */
  const cellAt = (e, el) => {
    const r = el.getBoundingClientRect();
    const [x, y] = [Math.floor(((e.clientX - r.left) / r.width) * N), Math.floor(((e.clientY - r.top) / r.height) * N)];
    return x >= 0 && y >= 0 && x < N && y < N ? [x, y] : null;
  };
  /** Chỉ dời lớp ngắm, không vẽ lại cả màn, nên kéo ngón tay vẫn mượt. */
  function paintAim() {
    const el = document.querySelector('.cr-aim');
    if (!el) return;
    const on = ui.aim && canPlay();
    el.classList.toggle('is-on', Boolean(on));
    if (on) { el.style.setProperty('--x', ui.aim[0]); el.style.setProperty('--y', ui.aim[1]); }
    const btn = document.querySelector('[data-cr=put]');
    if (btn) { btn.disabled = !on; btn.querySelector('span').textContent = on ? `Đặt quân ở ${cellName(ui.aim)}` : 'Chọn một ô'; }
  }
  const same = (a, b) => Boolean(a && b && a[0] === b[0] && a[1] === b[1]);
  let drag = null;
  document.addEventListener('pointerdown', (e) => {
    const el = e.target.closest?.('.cr-grid');
    if (!el || e.button || !canPlay()) return;
    const cell = cellAt(e, el);
    drag = { el, id: e.pointerId, before: ui.aim, mouse: e.pointerType === 'mouse' };
    if (cell && !taken(game(), ...cell)) { ui.aim = cell; paintAim(); }
  });
  document.addEventListener('pointermove', (e) => {
    const el = drag?.id === e.pointerId ? drag.el : e.pointerType === 'mouse' ? e.target.closest?.('.cr-grid') : null;
    if (!el) { if (e.pointerType === 'mouse' && ui.aim && !ui.tap) { ui.aim = null; paintAim(); } return; }
    if (!canPlay()) return;
    const cell = cellAt(e, el);
    if (same(cell, ui.aim)) return;
    ui.tap = false;
    ui.aim = cell && !taken(game(), ...cell) ? cell : e.pointerType === 'mouse' ? null : ui.aim;
    paintAim();
  }, { passive: true });
  document.addEventListener('pointerup', (e) => {
    if (!drag || drag.id !== e.pointerId) return;
    const cell = cellAt(e, drag.el);
    const { mouse, before } = drag;
    drag = null;
    if (!cell || !same(cell, ui.aim)) return;
    if (mouse || same(cell, before)) return place(cell);
    ui.tap = true;
  });
  document.addEventListener('pointercancel', () => { drag = null; });
  document.addEventListener('keydown', (e) => {
    if (!e.target.closest?.('.cr-grid') || !canPlay()) return;
    const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (step) {
      e.preventDefault();
      const from = ui.aim || game().moves.at(-1) || [7, 7];
      ui.aim = [0, 1].map((i) => Math.max(0, Math.min(N - 1, from[i] + step[i])));
      ui.tap = true;
      paintAim();
    } else if ((e.key === 'Enter' || e.key === ' ') && ui.aim) { e.preventDefault(); place(ui.aim); }
  });

  delegate('cr', {
    put: () => ui.aim && place(ui.aim),
    leave, guide: openGuide,
    ask: (el) => { sfx('ui_tap'); send({ type: 'caro_ask', what: el.dataset.id }); },
    answer: (el) => { sfx('ui_tap'); send({ type: 'caro_answer', yes: el.dataset.id === 'yes' }); },
    resign: () => { ui.sure = true; render(); },
    keep: () => { ui.sure = false; render(); },
    give: () => { ui.sure = false; send({ type: 'caro_resign' }); },
    again: () => { sfx('ui_tap'); send({ type: 'rematch' }); },
    back: () => send({ type: 'back_to_room' }),
  });

  /* ---------- Đồng hồ ---------- */
  setInterval(() => {
    const r = state.room;
    if (document.hidden || r?.game?.kind !== 'co_caro' || !state.wsConnected) return;
    const el = document.querySelector('.cr-clock');
    if (!el || !r.turnDeadlineAt) return;
    const ms = Math.max(0, r.turnDeadlineAt - Date.now());
    el.querySelector('b').textContent = Math.ceil(ms / 1000);
    el.style.setProperty('--left', Math.min(1, ms / ((r.roomSettings?.turnTimeoutSec || 30) * 1000)));
    el.classList.toggle('is-low', ms <= 6000);
  }, 200);

  /* ---------- Vẽ ---------- */
  /** Nhãn vở của một người: tên, hạng, quân đang cầm. */
  function label(p, r, g, cls) {
    const rp = r.players.find((x) => x.id === p.id);
    const turn = g.phase === 'play' && g.turnPlayerId === p.id;
    const link = rp && !rp.isBot && rp.link !== 'here' ? (rp.link === 'lost' ? 'Mất mạng' : 'Tạm rời') : '';
    const sub = link || (p.isBot ? `Mức ${LEVEL[g.level] || ''}` : rp?.rank ? `${rp.rank.elo.toLocaleString('vi-VN')} điểm` : 'Khách');
    return `
      <section class="cr-label ${cls} is-${p.side} ${turn ? 'is-turn' : ''} ${g.winner?.playerId === p.id ? 'is-won' : ''}" data-key="label-${esc(p.id)}" data-voice-id="${esc(p.id)}" ${attrs({ style: (rp && plate(rp)) || false })}>
        <button type="button" class="cr-face" ${attrs(rp && !p.isBot ? { 'data-inspect-room-player': p.id } : { disabled: true })} aria-label="Hồ sơ của ${esc(p.name)}">${seatFace(rp || p)}</button>
        <p><b>${esc(p.name)}${vipTag(p.userId || p.id, { small: true })}</b><small class="${link ? 'is-off' : ''}">${esc(sub)}</small></p>
        <span class="cr-side" title="Quân ${p.side.toUpperCase()}">${ink(p.side)}</span>
      </section>`;
  }

  /** Giữa hai nhãn: tỉ số của hai người ở bàn này và giờ còn lại của người đang tới lượt. */
  function score(me, foe, r, g) {
    const w = r.series || {};
    const secs = g.phase === 'play' && r.turnDeadlineAt ? Math.max(0, Math.ceil((r.turnDeadlineAt - Date.now()) / 1000)) : null;
    const way = g.turnPlayerId === me.id ? 'is-left' : 'is-right';
    return `<div class="cr-score" data-key="score"><strong aria-label="Tỉ số">${w[me.id] || 0}<i>:</i>${w[foe.id] || 0}</strong><span class="cr-clock ${way}" ${secs === null ? 'hidden' : ''}><b>${secs ?? ''}</b></span></div>`;
  }

  function board(g) {
    const moves = ui.sent ? [...g.moves, ui.sent] : g.moves;
    const line = g.winner?.line || [];
    const inLine = ([x, y]) => line.some((c) => c[0] === x && c[1] === y);
    const me = mine(g);
    const ticks = Array.from({ length: N }, (_, i) => i);
    const [a, b] = [line[0], line.at(-1)];
    const reach = (from, to) => [0, 1].map((i) => (from[i] + 0.5 + Math.sign(from[i] - to[i]) * 0.42) * 40);
    return `
      <div class="cr-page"><div class="cr-board ${g.phase === 'finished' ? 'is-done' : ''}">
        <div class="cr-abc" aria-hidden="true">${ticks.map((i) => `<i>${String.fromCharCode(65 + i)}</i>`).join('')}</div>
        <div class="cr-123" aria-hidden="true">${ticks.map((i) => `<i>${i + 1}</i>`).join('')}</div>
        <div class="cr-grid ${canPlay(g) ? 'can-play' : ''}" tabindex="0" role="application" aria-label="Bàn cờ 15 nhân 15. Phím mũi tên để chọn ô, Enter để đánh.">
          ${moves.map((m, i) => `<span class="cr-mark ${i === moves.length - 1 && !line.length ? 'is-last' : ''} ${ui.sent && i === moves.length - 1 ? 'is-sent' : ''} ${line.length && !inLine(m) ? 'is-dim' : ''}" data-key="m-${m[0]}-${m[1]}-${i % 2}" style="--x:${m[0]};--y:${m[1]}">${ink(i % 2 ? 'o' : 'x', m[0] * 7 + m[1] * 3)}</span>`).join('')}
          <span class="cr-aim is-${me?.side || 'x'} ${ui.aim && canPlay(g) ? 'is-on' : ''}" data-key="aim" style="--x:${ui.aim?.[0] ?? 7};--y:${ui.aim?.[1] ?? 7}" aria-hidden="true"><i></i><i></i>${ink(me?.side || 'x')}</span>
          ${line.length ? `<svg class="cr-strike is-${g.winner.team}" data-key="strike" viewBox="0 0 600 600" aria-hidden="true"><path pathLength="1" d="M${reach(a, b).join(' ')}L${reach(b, a).join(' ')}" /></svg>` : ''}
        </div>
      </div></div>`;
  }

  /** Các nước vừa đi, chép như ghi bài. Chỉ hiện ở trang trái khi màn đủ rộng. */
  const diary = (g) => `<ol class="cr-log" data-key="log" aria-label="Các nước đã đi">${g.moves.map((m, i) => `<li class="is-${i % 2 ? 'o' : 'x'}"><span>${i + 1}</span>${cellName(m)}</li>`).reverse().slice(0, 60).join('')}</ol>`;

  const act = (name, label, { id = '', kind = '', off = false } = {}) => `<button type="button" class="cr-do ${kind ? `is-${kind}` : ''}" ${attrs({ 'data-cr': name, 'data-id': id || false, disabled: off })}>${label}</button>`;

  function result(r, g) {
    const me = mine(g);
    const w = g.winner;
    const won = me && w.playerId === me.id;
    const draw = w.team === 'draw';
    const foe = g.players.find((p) => p.id !== r.youId);
    const title = draw ? 'Hòa cờ' : me ? (won ? 'Bạn thắng' : 'Bạn thua') : `${g.players.find((p) => p.id === w.playerId)?.name || ''} thắng`;
    const why = me || draw ? REASON[w.reason]?.(won) || '' : '';
    const got = r.reward;
    const chips = got ? [
      got.elo !== null && got.elo !== undefined ? `<li class="${got.elo < 0 ? 'is-down' : ''}">${icon('rank', 22)}${got.elo >= 0 ? '+' : ''}${got.elo} điểm hạng</li>` : '',
      got.coins ? `<li>${icon('coin', 22)}+${got.coins} xu</li>` : '',
      got.xp ? `<li>${icon('play', 22)}+${got.xp} kinh nghiệm</li>` : '',
    ].join('') : '';
    const note = me && got && !chips ? '<small>Ván quá ngắn nên không tính điểm.</small>' : '';
    const again = r.again || [];
    const foeHere = foe && (foe.isBot || r.players.some((p) => p.id === foe.id && p.online && !p.isBot));
    const say = !me ? '' : again.includes(r.youId) ? `Đang chờ ${esc(foe?.name || '')}` : foe && again.includes(foe.id) ? `${esc(foe.name)} muốn đánh lại` : !foeHere ? 'Đối thủ đã rời bàn' : '';
    return `
      <div class="cr-end ${won ? 'is-won' : draw ? 'is-draw' : 'is-lost'}" data-key="end" role="status">
        <h2>${esc(title)}</h2><p>${esc(why)}${why ? `, ${g.moves.length} nước` : ''}</p>
        ${chips ? `<ul>${chips}</ul>` : note}
        ${me ? `<div class="cr-row">${act('back', 'Về phòng')}${act('again', 'Đánh lại', { kind: 'main', off: again.includes(r.youId) || !foeHere })}</div>${say ? `<small aria-live="polite">${say}</small>` : ''}` : ''}
      </div>`;
  }

  function panel(r, g) {
    if (g.phase === 'finished') return result(r, g);
    if (r.wait) return waitBox(r);
    const me = mine(g);
    const foe = g.players.find((p) => p.id !== r.youId);
    const last = g.moves.at(-1);
    if (!me) return `<div class="cr-acts" data-key="acts"><p class="cr-note">Bạn đang xem. ${last ? `Nước vừa đánh: ${cellName(last)}` : 'Ván vừa bắt đầu'}</p></div>`;
    const o = g.offer;
    if (o && o.by !== me.id) return `<div class="cr-acts is-ask" data-key="acts"><p class="cr-note"><b>${esc(foe.name)}</b> ${o.what === 'draw' ? 'xin hòa' : 'xin đi lại nước vừa rồi'}</p><div class="cr-row">${act('answer', 'Không', { id: 'no' })}${act('answer', 'Đồng ý', { id: 'yes', kind: 'main' })}</div></div>`;
    if (ui.sure) return `<div class="cr-acts is-ask" data-key="acts"><p class="cr-note">Xin thua ván này?</p><div class="cr-row">${act('keep', 'Đánh tiếp')}${act('give', 'Xin thua', { kind: 'danger' })}</div></div>`;
    const turn = canPlay(g);
    const note = o ? `Đang chờ ${esc(foe.name)} trả lời` : g.turnPlayerId === me.id ? 'Tới lượt bạn' : `${esc(foe.name)} đang nghĩ`;
    return `
      <div class="cr-acts" data-key="acts">
        <p class="cr-note ${g.turnPlayerId === me.id ? 'is-mine' : ''}" aria-live="polite">${note}</p>
        <button type="button" class="cr-do is-main cr-put" data-cr="put" ${ui.aim && turn ? '' : 'disabled'}><span>${ui.aim && turn ? `Đặt quân ở ${cellName(ui.aim)}` : 'Chọn một ô'}</span></button>
        <div class="cr-row">${act('ask', 'Đi lại', { id: 'undo', off: !g.canUndo || Boolean(o) })}${act('ask', 'Xin hòa', { id: 'draw', off: Boolean(o) || g.moves.length < 2 })}${act('resign', 'Xin thua')}</div>
      </div>`;
  }

  function renderTable() {
    const r = state.room;
    const g = r.game;
    const me = mine(g) || g.players[0];
    const foe = g.players.find((p) => p.id !== me.id);
    return `
      <div class="cr-table ${watching() ? 'is-watch' : ''}" data-key="caro">
        <i class="cr-cover" aria-hidden="true"></i><i class="cr-coil" aria-hidden="true"></i>
        <header class="cr-bar">
          <button type="button" class="cr-btn" data-cr="leave" aria-label="Rời bàn" title="Rời bàn"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 5 7 12l7 7" /></svg></button>
          <h1>Cờ Caro<small>${g.rule === 'chan' ? 'Luật chặn hai đầu' : 'Luật tự do'}</small></h1>
          <button type="button" class="cr-btn" data-cr="guide" aria-label="Luật chơi" title="Luật chơi"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8.5 9a3.5 3.5 0 1 1 5.200 3c-1.200.7-1.700 1.300-1.700 2.600M12 18.200v.1" /></svg></button>
        </header>
        <div class="cr-names">${label(me, r, g, 'is-me')}${score(me, foe, r, g)}${label(foe, r, g, 'is-foe')}</div>
        <div class="cr-stage">${board(g)}${Date.now() - ui.turnAt < TURN_MS ? '<i class="cr-leaf" data-key="leaf" aria-hidden="true"></i>' : ''}</div>
        <div class="cr-side-panel">${panel(r, g)}</div>
        ${diary(g)}
        <div class="cr-dock" data-key="dock">${penned(dock())}</div>
        ${sheets()}
      </div>`;
  }

  /** Trạng thái mới từ máy chủ: gỡ quân tạm, phát tiếng nước của đối thủ và lúc hết ván. */
  function receive(prev, room) {
    const g = room.game;
    const was = prev?.kind === 'co_caro' ? prev : null;
    if (prev === null && !g.moves.length && document.querySelector('.cw-room')) ui.turnAt = Date.now();
    ui.sent = null;
    if (!was || g.moves.length < was.moves.length) { ui.aim = null; ui.sure = false; }
    if (g.phase === 'finished') { ui.aim = null; ui.sure = false; }
    if (ui.aim && taken(g, ...ui.aim)) ui.aim = null;
    if (was && g.moves.length > was.moves.length && g.turnPlayerId === room.youId) sfx('caro_place', 'ui_tap');
    if (was && was.phase === 'play' && g.phase === 'finished') {
      const me = g.players.find((p) => p.id === room.youId);
      setTimeout(() => sfx(!me || g.winner.playerId === me.id ? 'win' : g.winner.team === 'draw' ? 'ui_tap' : 'lose'), 500);
    }
  }
  /** Máy chủ từ chối nước vừa gửi. */
  const reject = () => { if (!ui.sent) return; ui.sent = null; render(); };

  /** Lớp ngắm được dời thẳng trên trang nên sau mỗi lần vẽ phải đặt lại cho khớp. */
  return { renderTable, renderRoom, receive, reject, settle: paintAim };
}
