/**
 * Bàn chơi Bắn Tàu. Lúc dàn trận: kéo tàu trên biển mình, chạm để xoay, chọn thuyền trưởng. Lúc đánh: biển đối thủ phủ sương ở giữa, biển mình nhỏ hơn nằm cạnh,
 * hai biển luôn cùng thấy nên không phải lật qua lật lại. Máy chủ giữ hết vị trí tàu (server/src/games/ban-tau), file này chỉ vẽ và gửi thao tác.
 *
 * Bắn: chuột thì bấm một lần. Ngón tay thì chạm để ngắm, chạm lại hoặc bấm nút Bắn. Bàn phím: mũi tên và Enter.
 */
import { vipTag } from '../../features/vip-tag.js?v=20270131w';
import { attrs, delegate, esc, icon } from '../../features/page-kit.js?v=20270131w';
import { capUrl } from './art.js?v=20270131w';
import { board } from './board.js?v=20270131w';
import { createFx } from './fx.js?v=20270131w';
import { CAPS, SHAPES, cellName, cellsOf, inside, keyOf, reach } from './geo.js?v=20270131w';
import { createBanTauRoom } from './room.js?v=20270131w';
import { t } from './text/index.js?v=20270131w';

const SVG = {
  back: '<path d="M14 5 7 12l7 7" />', help: '<path d="M8.5 9a3.5 3.5 0 1 1 5.2 3c-1.2.7-1.7 1.3-1.7 2.6M12 18.2v.1" />', turn: '<path d="M19 12a7 7 0 1 1-2.2-5.1M19 4v4h-4" />', log: '<path d="M6 4h12v16H6zM9 9h6M9 13h6M9 17h3" />', flag: '<path d="M6 21V4M6 5h11l-2.500 4L17 13H6" />',
  lock: '<path d="M6 11h12v8.500H6zM8.500 11V8a3.5 3.500 0 0 1 7 0v3" />', swap: '<path d="M8 4H4v4M16 20h4v-4M4 4l6 6M20 20l-6-6" />', up: '<path d="M12 19V6M6 11l6-6 6 6" />', mix: '<path d="M4 7h4l8 10h4M4 17h4l2.500-3M13.500 9.500 16 7h4M17.500 4.500 20 7l-2.500 2.500M17.500 14.500 20 17l-2.500 2.500" />',
};
export const glyph = (n, cls = '') => `<svg viewBox="0 0 24 24" class="bt-gl ${cls}" aria-hidden="true">${SVG[n]}</svg>`;
const DIRS = [['up', 0, -1], ['right', 1, 0], ['down', 0, 1], ['left', -1, 0]];

export function createBanTauTable({ state, send, render, sfx, seatFace, plate = () => '', leave, openGuide, waitBox, dock, sheets, fxUrl, room = {} }) {
  const renderRoom = createBanTauRoom({ state, seatFace, plate, ...room });
  const fresh = () => ({ aim: null, skill: false, rot: 0, ship: null, big: 'foe', sure: false, log: false, sent: false, look: false, local: null });
  /** aim: ô đang ngắm. skill: đang nhắm tuyệt kỹ. ship: tàu đang chọn. big: biển nào đang to. local: đội hình vừa kéo, chờ máy chủ xác nhận. */
  let ui = { ...fresh(), note: '' };
  const game = () => state.room?.game;
  const me = (g = game()) => g?.players.find((p) => p.id === state.room.youId) || null;
  const foe = (g = game()) => { const m = me(g); return g?.players.find((p) => p !== m && (m || p !== g.players[0])) || null; };
  const live = () => Boolean(game()?.phase === 'play' && me() && !ui.sent && !(state.room.wait && state.room.wait.id !== state.room.youId) && !state.room.held && !state.room.paused);
  const myTurn = (g = game()) => live() && g.stage === 'battle' && g.turnPlayerId === state.room.youId;
  const placing = (g = game()) => live() && g.stage === 'setup' && !me(g).ready;

  let timer = null;
  function say(text, ms = 2200) { ui.note = text; clearTimeout(timer); timer = setTimeout(() => { ui.note = ''; if (game()?.kind === 'ban_tau') render(); }, ms); render(); }
  const fx = createFx({ state, sfx, say, fxUrl, redraw: () => game()?.kind === 'ban_tau' && render() });

  /* ---------- Dàn trận ---------- */
  const fleet = () => ui.local || me()?.ships || [];
  function fits(g, ships, s) {
    const other = new Set(ships.filter((o) => o.id !== s.id).flatMap((o) => cellsOf(SHAPES[g.modeId][o.id], o.x, o.y, o.rot).map(([x, y]) => keyOf(x, y))));
    return cellsOf(SHAPES[g.modeId][s.id], s.x, s.y, s.rot).every(([x, y]) => inside(g.size, x, y) && !g.reefs.some(([a, b]) => a === x && b === y) && !other.has(keyOf(x, y)));
  }
  /** Đặt vào đúng chỗ, không vừa thì tìm quanh đó gần nhất trong hai ô. */
  function settle(g, ships, s) {
    const near = []; for (let dy = -2; dy <= 2; dy += 1) for (let dx = -2; dx <= 2; dx += 1) near.push([dx, dy]);
    near.sort((a, b) => Math.hypot(...a) - Math.hypot(...b));
    for (const [dx, dy] of near) { const p = { ...s, x: s.x + dx, y: s.y + dy }; if (fits(g, ships, p)) return p; }
    return null;
  }
  function put(s) {
    const g = game(); const ships = fleet(); const p = settle(g, ships, s);
    if (!p) { sfx('ui_deny', 'ui_tap'); say(t('set.no'), 1400); return; }
    ui.local = ships.map((o) => (o.id === p.id ? { ...o, ...p, cells: cellsOf(SHAPES[g.modeId][p.id], p.x, p.y, p.rot) } : o)); ui.ship = p.id; sfx('bt_place', 'card_play');
    send({ type: 'bt_place', ships: ui.local.map(({ id, x, y, rot }) => ({ id, x, y, rot })) }); render();
  }
  const spin = (id) => { const s = fleet().find((o) => o.id === id); if (s) put({ ...s, rot: (s.rot + 1) % 4 }); };

  /* ---------- Bắn và tuyệt kỹ ---------- */
  const cap = () => me()?.captainId; const skill = () => CAPS[cap()];
  const seaFor = () => (ui.skill && skill()?.at === 'own' ? 'own' : 'foe');
  function hittable(g, x, y) {
    if (!inside(g.size, x, y)) return false;
    const reef = g.reefs.some(([a, b]) => a === x && b === y); const old = me(g).shots[keyOf(x, y)];
    if (ui.skill) return cap() === 'linh_dang' || cap() === 'hai_an' || !reef;
    return reef ? cap() === 'hai_an' : !old || old.result === 'armor';
  }
  function commit([x, y]) {
    const g = game(); if (!myTurn(g) || !hittable(g, x, y)) return;
    const use = ui.skill; Object.assign(ui, { sent: true, aim: null, skill: false, big: 'foe' });
    send(use ? { type: 'bt_skill', x, y, rot: ui.rot } : { type: 'bt_fire', x, y }); render();
  }
  function tapSea(x, y, touch) {
    const g = game(); if (!myTurn(g)) return;
    if (ui.skill && cap() === 'van_trieu') { const s = me(g).ships.find((o) => !o.sunk && !o.hits.length && o.cells.some(([a, b]) => a === x && b === y)); if (s) { ui.ship = s.id; sfx('ui_tap'); render(); } return; }
    if (!hittable(g, x, y)) { sfx('ui_deny', 'ui_tap'); return; }
    if (!touch || (ui.aim && ui.aim[0] === x && ui.aim[1] === y)) return commit([x, y]);
    ui.aim = [x, y]; sfx('ui_tap'); render();
  }

  /* ---------- Ngón tay, chuột, bàn phím trên mặt biển ---------- */
  const cellAt = (e, el) => { const r = el.getBoundingClientRect(); const n = game().size; return [Math.floor(((e.clientX - r.left) / r.width) * n), Math.floor(((e.clientY - r.top) / r.height) * n)]; };
  let drag = null; let hover = '';
  document.addEventListener('pointerdown', (e) => {
    const el = e.target.closest?.('.bt-pad'); if (!el || e.button) return;
    const g = game(); const [x, y] = cellAt(e, el); drag = { el, id: e.pointerId, x, y, px: e.clientX, py: e.clientY, touch: e.pointerType !== 'mouse', moved: false };
    if (placing(g)) { const s = fleet().find((o) => (o.cells || []).some(([a, b]) => a === x && b === y)); if (s) { drag.ship = s; drag.grab = [x - s.x, y - s.y]; ui.ship = s.id; try { el.setPointerCapture(e.pointerId); } catch { /* đã nhấc tay */ } render(); } }
  });
  document.addEventListener('pointermove', (e) => {
    const g = game(); if (g?.kind !== 'ban_tau') return;
    if (drag?.id === e.pointerId) {
      if (!drag.moved && Math.hypot(e.clientX - drag.px, e.clientY - drag.py) < 7) return;
      drag.moved = true;
      if (drag.ship) { const u = drag.el.getBoundingClientRect().width / g.size; const img = document.querySelector(`.bt-sea.is-own [data-key="ship-${drag.ship.id}"]`); if (img) { img.classList.add('is-drag'); img.style.translate = `${e.clientX - drag.px}px ${e.clientY - drag.py}px`; } const [cx, cy] = [Math.round((e.clientX - drag.px) / u), Math.round((e.clientY - drag.py) / u)]; const s = { ...drag.ship, x: drag.ship.x + cx, y: drag.ship.y + cy }; img?.classList.toggle('is-bad', !fits(g, fleet(), s)); drag.to = s; } else if (drag.touch && myTurn(g)) { const [x, y] = cellAt(e, drag.el); if (hittable(g, x, y) && drag.el.dataset.side === seaFor()) { ui.aim = [x, y]; paint(); } }
      return;
    }
    if (e.pointerType !== 'mouse') return; const el = e.target.closest?.('.bt-pad'); const key = el && myTurn(g) ? cellAt(e, el).join() : '';
    if (key === hover) return; hover = key;
    if (!key) { if (ui.aim) { ui.aim = null; paint(); } return; }
    const [x, y] = key.split(',').map(Number); if (el.dataset.side !== seaFor() || (ui.skill && cap() === 'van_trieu')) return; ui.aim = hittable(g, x, y) ? [x, y] : null; paint();
  }, { passive: true });
  document.addEventListener('pointerup', (e) => {
    if (!drag || drag.id !== e.pointerId) return; const d = drag; drag = null; const g = game(); if (g?.kind !== 'ban_tau') return;
    if (d.ship) { const img = document.querySelector(`.bt-sea.is-own [data-key="ship-${d.ship.id}"]`); img?.classList.remove('is-drag', 'is-bad'); if (img) img.style.translate = ''; if (!placing(g)) return; if (d.moved) { if (d.to) put(d.to); } else spin(d.ship.id); return; }
    if (placing(g)) { const s = fleet().find((o) => o.id === ui.ship); if (s && !d.moved) put({ ...s, x: d.x, y: d.y }); return; }
    const [x, y] = cellAt(e, d.el); if (d.el.dataset.side !== seaFor()) { if (!d.moved) { ui.big = d.el.dataset.side; render(); } return; }
    if (d.moved && d.touch) return render(); tapSea(x, y, d.touch);
  });
  document.addEventListener('pointercancel', () => { drag = null; });
  document.addEventListener('keydown', (e) => {
    const el = e.target.closest?.('.bt-pad'); const g = game(); if (!el || g?.kind !== 'ban_tau') return;
    const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (placing(g)) { const s = fleet().find((o) => o.id === ui.ship) || fleet()[0]; if (step && s) { e.preventDefault(); put({ ...s, x: s.x + step[0], y: s.y + step[1] }); } else if (e.key === 'Enter' && s) { e.preventDefault(); spin(s.id); } return; }
    if (!myTurn(g)) return;
    if (step) { e.preventDefault(); const from = ui.aim || [g.size >> 1, g.size >> 1]; ui.aim = [0, 1].map((i) => Math.max(0, Math.min(g.size - 1, from[i] + step[i]))); render(); } else if ((e.key === 'Enter' || e.key === ' ') && ui.aim) { e.preventDefault(); commit(ui.aim); }
  });
  /** Rê chuột chỉ dời các ô ngắm, không vẽ lại cả bàn. */
  let asked = 0; const paint = () => { if (!asked) asked = requestAnimationFrame(() => { asked = 0; if (game()?.kind === 'ban_tau') render(); }); };

  delegate('bt', {
    leave, guide: openGuide,
    captain: (el) => { if (!placing()) return; sfx('ui_tap'); send({ type: 'bt_captain', captainId: el.dataset.id }); },
    auto: () => { if (!placing()) return; ui.local = null; sfx('bt_place', 'card_draw'); send({ type: 'bt_auto' }); },
    spin: () => placing() && spin(ui.ship || fleet()[0]?.id),
    ready: () => { if (!placing()) return; sfx('ui_tap'); send({ type: 'bt_ready' }); },
    fire: () => ui.aim && commit(ui.aim),
    skill: () => {
      const g = game(); const s = skill(); if (!myTurn(g) || !s || me(g).energy < s.cost) return; sfx('ui_tap');
      if (s.at === 'now') { ui.sent = true; send({ type: 'bt_skill' }); return render(); }
      Object.assign(ui, { skill: !ui.skill, aim: null }); ui.big = ui.skill && s.at === 'own' ? 'own' : 'foe';
      if (ui.skill && cap() === 'van_trieu') ui.ship = me(g).ships.find((o) => !o.sunk && !o.hits.length)?.id || null;
      render();
    },
    rot: () => { ui.rot = (ui.rot + 1) % 4; sfx('ui_tap'); render(); },
    move: (el) => { const d = DIRS.find(([k]) => k === el.dataset.id); if (!d || !ui.ship || !myTurn()) return; send({ type: 'bt_skill', shipId: ui.ship, dx: d[1], dy: d[2] }); Object.assign(ui, { sent: true, skill: false, big: 'foe' }); render(); },
    swap: () => { ui.big = ui.big === 'foe' ? 'own' : 'foe'; sfx('ui_tap'); render(); },
    log: () => { ui.log = !ui.log; render(); },
    resign: () => { ui.sure = true; render(); }, keep: () => { ui.sure = false; render(); }, give: () => { ui.sure = false; send({ type: 'bt_resign' }); },
    look: () => { ui.look = !ui.look; render(); },
    again: () => { sfx('ui_tap'); send({ type: 'rematch' }); }, back: () => send({ type: 'back_to_room' }),
  });

  setInterval(() => {
    const r = state.room; if (document.hidden || r?.game?.kind !== 'ban_tau') return; const el = document.querySelector('.bt-clock'); if (!el) return;
    const ms = r.turnDeadlineAt ? Math.max(0, r.turnDeadlineAt - Date.now()) : 0; const s = String(Math.ceil(ms / 1000)); if (el.textContent !== s) el.textContent = s; el.hidden = !r.turnDeadlineAt; el.classList.toggle('is-low', ms <= 8000);
  }, 250);

  /* ---------- Vẽ ---------- */
  const btn = (name, label, { id = '', kind = 'go', off = false, cls = '', title = '' } = {}) => `<button type="button" class="bt-btn is-${kind} ${cls}" data-key="b-${name}${id}" ${attrs({ 'data-bt': name, 'data-id': id || false, disabled: off, title: title || false, 'aria-label': title || false })}><span>${label}</span></button>`;
  /** Bỏ những phát đạn còn đang bay ra khỏi hình, để không lộ kết quả trước khi đạn rơi. */
  const landed = (side, shots) => Object.fromEntries(Object.entries(shots || {}).filter(([k]) => !fx.waiting(side, k)));
  const calmShips = (side, ships) => ships.filter((s) => !(side === 'foe' && s.sunk && s.cells.some(([x, y]) => fx.waiting(side, keyOf(x, y))))).map((s) => (s.sunk && s.cells.some(([x, y]) => fx.waiting(side, keyOf(x, y))) ? { ...s, sunk: false } : s));

  function person(p, r, g, side) {
    const rp = r.players.find((x) => x.id === p.id); const turn = g.phase === 'play' && (g.stage === 'setup' ? !p.ready : g.turnPlayerId === p.id); const off = rp && !rp.isBot && rp.link !== 'here' ? t(rp.link === 'lost' ? 'seat.lost' : 'seat.away') : '';
    const sub = off || (g.stage === 'setup' ? t(p.ready ? 'seat.ready' : 'seat.placing') : g.useCaptains ? t(`cap.${p.captainId}`) : p.isBot ? t(`level.${g.level || 'vua'}`) : '');
    const afloat = p.ships.map((s) => `<i class="${s.sunk && !(s.cells || []).some(([x, y]) => fx.waiting(side, keyOf(x, y))) ? 'is-gone' : ''}" style="--l:${SHAPES[g.modeId][s.id].length}" title="${esc(t(`ship.${s.id}`))}"></i>`).join('');
    return `
      <section class="bt-seat is-${side} ${turn ? 'is-turn' : ''}" data-key="seat-${esc(p.id)}" data-voice-id="${esc(p.id)}" ${attrs({ style: (rp && plate(rp)) || false })}>
        <button type="button" class="bt-face" ${attrs(rp && !p.isBot ? { 'data-inspect-room-player': p.id } : { disabled: true })} aria-label="${esc(t('seat.profile', { name: p.name }))}">${g.useCaptains && p.captainId && g.stage !== 'setup' ? `<img class="bt-cap" src="${capUrl(p.captainId)}" alt="" />` : seatFace(rp || p)}</button>
        <p><b>${esc(p.name)}${vipTag(p.userId || p.id, { small: true })}</b><small class="${off ? 'is-off' : ''}">${esc(sub)}</small></p><span class="bt-fleet">${afloat}</span>
      </section>`;
  }

  function middle(r, g) {
    const w = r.series || {}; const [a, b] = [me(g) || g.players[0], foe(g) || g.players[1]]; const secs = r.turnDeadlineAt ? Math.max(0, Math.ceil((r.turnDeadlineAt - Date.now()) / 1000)) : 0;
    return `<div class="bt-mid" data-key="mid"><strong>${w[a.id] || 0}<i>:</i>${w[b.id] || 0}</strong><span class="bt-clock" ${secs ? '' : 'hidden'}>${secs || ''}</span></div>`;
  }
  function word(g) {
    if (ui.note) return ui.note; const f = foe(g);
    if (!me(g)) return t('turn.watch'); if (g.stage === 'setup') return me(g).ready ? t('set.wait', { name: f.name }) : t('set.how');
    if (g.turnPlayerId !== state.room.youId) return t('turn.foe', { name: f.name });
    if (ui.skill) return cap() === 'van_trieu' ? t(ui.ship ? 'act.pick_ship' : 'act.none') : t(`cap.${cap()}.does`);
    return t(g.extraShot ? 'turn.extra' : g.bonusActive ? 'turn.bonus' : 'turn.mine');
  }

  /* Dàn trận */
  function setup(r, g) {
    const m = me(g); const ships = fleet(); const lock = !placing(g);
    const pickers = g.useCaptains && m ? `
      <section class="bt-caps" data-key="caps"><h2>${esc(t('set.pick'))}</h2>
        <div class="bt-row" role="radiogroup" aria-label="${esc(t('set.pick'))}">${Object.keys(CAPS).map((id) => `<button type="button" role="radio" aria-checked="${id === m.captainId}" data-bt="captain" data-id="${id}" ${lock ? 'disabled' : ''}><img src="${capUrl(id)}" alt="" /><b>${esc(t(`cap.${id}`))}</b><small>${esc(t(`cap.${id}.role`))}</small></button>`).join('')}</div>
        <dl class="bt-does" data-key="does-${m.captainId}"><dt>${esc(t('set.passive'))}</dt><dd>${esc(t(`cap.${m.captainId}.own`))}</dd><dt>${esc(t(`cap.${m.captainId}.skill`))}<em>${esc(t('set.cost', { n: CAPS[m.captainId].cost }))}</em></dt><dd>${esc(t(`cap.${m.captainId}.does`))}</dd></dl>
      </section>` : '';
    return `<div class="bt-stage is-setup ${pickers ? '' : 'is-plain'}" data-key="setup">${pickers}<div class="bt-main" data-key="main">${board(g, { side: 'own', ships, picked: lock ? null : ui.ship, pad: Boolean(m), title: t('sea.own') })}</div>
      <div class="bt-panel" data-key="panel"><p class="bt-word" aria-live="polite">${esc(word(g))}</p>${m ? `<div class="bt-acts">${btn('auto', `${glyph('mix')}${esc(t('set.auto'))}`, { off: lock })}${btn('spin', `${glyph('turn')}${esc(t('set.turn'))}`, { off: lock })}${btn('ready', esc(t('set.go')), { kind: 'son', off: lock, cls: 'is-wide' })}</div>` : ''}</div></div>`;
  }

  /* Giao chiến */
  function battle(r, g) {
    const m = me(g) || g.players[0]; const f = g.players.find((p) => p !== m); const turn = myTurn(g); const own = seaFor() === 'own'; const over = g.phase === 'finished'; const big = over && !ui.look ? 'foe' : ui.big;
    const spot = ui.aim; const cells = spot ? (ui.skill ? reach(cap(), g.size, spot[0], spot[1], ui.rot) : [spot]) : [];
    const picked = ui.skill && cap() === 'van_trieu' ? m.ships.find((s) => s.id === ui.ship) : null; let arrows = '';
    if (picked) { const xs = picked.cells.map((c) => c[0]); const ys = picked.cells.map((c) => c[1]); const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]; const mid = [(x0 + x1) / 2, (y0 + y1) / 2]; const place = { up: [mid[0], y0 - 1], down: [mid[0], y1 + 1], left: [x0 - 1, mid[1]], right: [x1 + 1, mid[1]] }; arrows = DIRS.map(([k]) => (inside(g.size, Math.round(place[k][0]), Math.round(place[k][1])) ? `<button type="button" class="bt-arrow is-${k}" data-key="ar-${k}" data-bt="move" data-id="${k}" style="--x:${place[k][0]};--y:${place[k][1]}" aria-label="${esc(t(`dir.${k}`))}">${glyph('up')}</button>` : '')).join(''); }
    const seaFoe = board(g, { side: 'foe', ships: calmShips('foe', f.ships), shots: landed('foe', m.shots), jars: over ? f.mines : f.mines.filter((x) => x.triggered && !fx.waiting('foe', keyOf(x.x, x.y))), ghosts: m.ghosts, claimed: m.beaconsClaimed, aim: own ? [] : cells, focus: own ? null : spot, fog: !over, pad: Boolean(me(g)), title: t('sea.foe', { name: f.name }), cls: `${turn && !own ? 'is-hot' : ''} ${big === 'foe' ? 'is-big' : 'is-small'}` });
    const seaOwn = board(g, { side: 'own', ships: calmShips('own', m.ships), shots: landed('own', f.shots), jars: m.mines, swirl: m.whirlpool, claimed: f.beaconsClaimed, aim: own ? cells : [], focus: own ? spot : null, picked: picked?.id, pad: Boolean(me(g)), title: t('sea.own'), extra: arrows, cls: `${turn && own ? 'is-hot' : ''} ${big === 'own' ? 'is-big' : 'is-small'}` });
    return `<div class="bt-stage is-battle is-${big}" data-key="battle"><div class="bt-main" data-key="main">${big === 'foe' ? seaFoe : seaOwn}</div>
      <div class="bt-side" data-key="side">${big === 'foe' ? seaOwn : seaFoe}<button type="button" class="bt-swap" data-bt="swap" aria-label="${esc(t('sea.swap'))}" title="${esc(t('sea.swap'))}">${glyph('swap')}</button></div>
      ${panel(r, g, turn)}${ui.log ? `<ol class="bt-log" data-key="log" aria-label="${esc(t('act.log'))}">${[...g.log].reverse().map((x) => `<li>${esc(x)}</li>`).join('')}</ol>` : ''}</div>`;
  }
  function panel(r, g, turn) {
    if (g.phase === 'finished') return result(r, g); const m = me(g);
    if (!m) return `<div class="bt-panel" data-key="panel"><p class="bt-word">${esc(word(g))}</p><div class="bt-acts">${btn('log', glyph('log'), { title: t('act.log'), cls: 'is-ico' })}</div></div>`;
    if (ui.sure) return `<div class="bt-panel" data-key="panel"><p class="bt-word">${esc(t('act.sure'))}</p><div class="bt-acts">${btn('keep', esc(t('act.keep')))}${btn('give', esc(t('act.resign')), { kind: 'son' })}</div></div>`;
    const s = skill(); const can = turn && s && m.energy >= s.cost && !m.skillLocked && !(s.free && g.freeSkillUsed); const last = m.scanHint && !ui.note ? t('say.near', { cell: cellName(m.scanHint.x, m.scanHint.y), n: m.scanHint.count }) : '';
    const wind = s ? `<div class="bt-wind" role="img" aria-label="${esc(t('energy.of', { n: m.energy, max: m.maxEnergy }))}"><b>${esc(t('energy'))}</b>${Array.from({ length: m.maxEnergy }, (_, i) => `<i class="${i < m.energy ? 'is-on' : ''} ${i === s.cost - 1 ? 'is-mark' : ''}"></i>`).join('')}</div>` : '';
    const use = s ? `<button type="button" class="bt-skill ${ui.skill ? 'is-on' : ''} ${can ? 'is-ready' : ''}" data-key="skill" data-bt="skill" ${can || ui.skill ? '' : 'disabled'} title="${esc(t(`cap.${m.captainId}.does`))}"><img src="${capUrl(m.captainId)}" alt="" /><span><b>${esc(ui.skill ? t('act.cancel') : m.skillLocked ? t('act.locked') : t(`cap.${m.captainId}.skill`))}</b><small>${esc(t('set.cost', { n: s.cost }))}</small></span></button>` : '';
    const main = ui.skill && cap() === 'van_trieu' ? '' : btn('fire', esc(ui.aim ? t(ui.skill ? 'act.use' : 'act.fire', { cell: cellName(...ui.aim) }) : t('act.aim')), { kind: 'son', off: !turn || !ui.aim, cls: 'is-fire' });
    return `<div class="bt-panel ${turn ? 'is-mine' : ''}" data-key="panel"><p class="bt-word" aria-live="polite">${esc(word(g))}${last ? `<small>${esc(last)}</small>` : ''}</p>${wind}${use}
      <div class="bt-acts">${main}${ui.skill && cap() === 'hung_loi' ? btn('rot', glyph('turn'), { title: t('act.rot'), cls: 'is-ico' }) : ''}${btn('log', glyph('log'), { title: t('act.log'), cls: 'is-ico' })}${btn('resign', glyph('flag'), { title: t('act.resign'), cls: 'is-ico' })}</div></div>`;
  }
  function result(r, g) {
    const m = me(g); const f = foe(g); const w = g.winner; const won = m && w.playerId === m.id; const draw = !w.playerId; const st = m?.stats || { shots: 0, hits: 0, sunk: 0 }; const got = r.reward;
    const chips = got ? [got.elo !== null && got.elo !== undefined ? `<li class="${got.elo < 0 ? 'is-down' : ''}">${icon('rank', 22)}${esc(t('end.elo', { n: `${got.elo >= 0 ? '+' : ''}${got.elo}` }))}</li>` : '', got.coins ? `<li>${icon('coin', 22)}${esc(t('end.coins', { n: got.coins }))}</li>` : '', got.xp ? `<li>${icon('play', 22)}${esc(t('end.xp', { n: got.xp }))}</li>` : ''].join('') : '';
    const again = r.again || []; const here = f && (f.isBot || r.players.some((p) => p.id === f.id && p.online && !p.isBot)); const note = !m ? '' : again.includes(r.youId) ? t('end.wait', { name: f.name }) : again.includes(f.id) ? t('end.asks', { name: f.name }) : !here ? t('end.gone') : '';
    return `<div class="bt-panel is-end ${won ? 'is-won' : ''}" data-key="end" role="status"><h2>${esc(draw ? t('end.draw') : m ? t(won ? 'end.won' : 'end.lost') : t('end.other', { name: g.players.find((p) => p.id === w.playerId)?.name || '' }))}</h2>${m && !draw ? `<p>${esc(t(`why.${w.reason}.${won ? 'won' : 'lost'}`))}</p>` : ''}
      ${m ? `<ul class="bt-stat"><li><b>${st.shots}</b>${esc(t('end.shots'))}</li><li><b>${st.shots ? Math.round((st.hits / st.shots) * 100) : 0}%</b>${esc(t('end.acc'))}</li><li><b>${st.sunk}</b>${esc(t('end.sunk'))}</li></ul>` : ''}${chips ? `<ul class="bt-got">${chips}</ul>` : m && got ? `<p>${esc(t('end.short'))}</p>` : ''}
      ${m ? `<div class="bt-acts">${btn('back', esc(t('end.back')))}${btn('again', esc(t('end.again')), { kind: 'son', off: again.includes(r.youId) || !here })}</div>${note ? `<small aria-live="polite">${esc(note)}</small>` : ''}` : ''}</div>`;
  }

  function renderTable() {
    const r = state.room; const g = r.game; const [a, b] = [me(g) || g.players[0], foe(g) || g.players[1]];
    return `
      <div class="bt-table is-${g.stage} ${g.phase === 'finished' ? 'is-over' : ''}" data-key="bantau">
        <header class="bt-bar"><button type="button" class="bt-ico" data-bt="leave" aria-label="${esc(t('bar.back'))}" title="${esc(t('bar.back'))}">${glyph('back')}</button><h1>${esc(t('name'))}<small>${esc(g.stage === 'setup' ? t('set.title') : t('turn.round', { n: g.roundNumber }))}</small></h1><div class="bt-dock" data-key="dock">${dock()}</div><button type="button" class="bt-ico" data-bt="guide" aria-label="${esc(t('bar.guide'))}" title="${esc(t('bar.guide'))}">${glyph('help')}</button></header>
        <div class="bt-vs" data-key="vs">${person(a, r, g, 'own')}${middle(r, g)}${person(b, r, g, 'foe')}</div>
        ${g.stage === 'setup' && g.phase === 'play' ? setup(r, g) : battle(r, g)}
        ${waitBox(r)}${sheets()}
      </div>`;
  }

  function receive(prev, next) {
    const g = next.game; const was = prev?.kind === 'ban_tau' ? prev : null;
    if (!was) { ui = { ...fresh(), note: '' }; fx.reset(); }
    ui.sent = false; ui.local = null;
    if (was && was.stage !== g.stage) { Object.assign(ui, { ...fresh(), note: ui.note }); if (g.stage === 'battle') say(t('say.start', { name: g.players.find((p) => p.id === g.first)?.name || '' })); }
    if (was && was.turnPlayerId !== g.turnPlayerId) { Object.assign(ui, { aim: null, skill: false, big: 'foe' }); if (g.turnPlayerId === next.youId && g.stage === 'battle') { sfx('turn_start'); navigator.vibrate?.(25); } }
    if (ui.aim && me(g)?.shots[keyOf(...ui.aim)] && !ui.skill) ui.aim = null;
    const ev = g.lastEvent; fx.run(ev, (ev?.by || '') === (me(g)?.id || g.players[0].id), (id) => t(`ship.${id}`));
    if (was && was.phase === 'play' && g.phase === 'finished') { ui.sure = false; const m = me(g); setTimeout(() => sfx(!m || g.winner.playerId === m.id ? 'win' : 'lose'), 1400); }
  }
  const reject = () => { ui.sent = false; ui.local = null; render(); };
  return { renderTable, renderRoom, receive, reject, settle() {} };
}
