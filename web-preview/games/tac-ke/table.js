/**
 * Bàn chơi Tắc Kè: mẹt tre giữa vườn lá chuối, con tắc kè mang màu đang đánh, bài trên tay tự xếp. Máy chủ giữ ván (server/src/games/tac-ke), file này chỉ vẽ và gửi thao tác.
 * Chữ nằm ở text/, hình ở art.js, chuyển động ở fx.js, cách xếp bài ở hand.js, kiểu dáng ở themes/games/tac-ke/theme.css.
 *
 * Đánh bài: kéo lá lên mẹt, hoặc chuột bấm một lần, ngón tay chạm hai lần. Giữ một lá để biết nó làm gì. Bàn phím: Tab tới lá, Enter để đánh. Cách cầm bài nằm ở grab.js.
 * Chỗ ngồi: mọi người ngồi quanh mẹt, mình luôn ở dưới cùng, thứ tự đánh đi theo chiều kim đồng hồ. Mũi tên giữa hai ghế chỉ chiều đang đi, lá Quay Đầu thì cả vòng mũi tên quay ngược.
 */
import { vipTag } from '../../features/vip-tag.js?v=20270131w';
import { attrs, delegate, esc, icon } from '../../features/page-kit.js?v=20270131w';
import { BACK, COLORS, cardUrl, lizardUrl, suitUrl } from './art.js?v=20270131w';
import { createFx } from './fx.js?v=20270131w';
import { createGrab } from './grab.js?v=20270131w';
import { createHand } from './hand.js?v=20270131w';
import { createTacKeRoom } from './room.js?v=20270131w';
import { cardName, t } from './text/index.js?v=20270131w';

const PICK = ['doi', 'bon', 'bao'];
const SVG = { back: '<path d="M14 5 7 12l7 7" />', help: '<path d="M8.5 9a3.5 3.5 0 1 1 5.2 3c-1.2.7-1.7 1.3-1.7 2.6M12 18.2v.1" />', sort: '<path d="M4 7h9M4 12h6M4 17h3M17 5v13M13.5 14.5 17 18l3.5-3.5" />' };
export const glyph = (n) => `<svg viewBox="0 0 24 24" aria-hidden="true">${SVG[n]}</svg>`;

export function createTacKeTable({ state, send, render, sfx, seatFace, plate = () => '', leave, openGuide, waitBox, dock, sheets, room = {} }) {
  const renderRoom = createTacKeRoom({ state, seatFace, plate, ...room });
  const hand = createHand();
  /** lift: lá đang nhô. ask: đang chọn màu, người, hay lá tặng cho lá nào. sent: lá vừa gửi, chờ máy chủ. */
  const ui = { lift: null, ask: null, sent: null, note: '', noteAt: 0, askAt: 0, round: null };
  const game = () => state.room?.game;
  const me = (g = game()) => g?.players.find((p) => p.id === state.room.youId) || null;
  const mine = (g = game()) => Boolean(me(g) && g.phase === 'play' && g.turnPlayerId === state.room.youId);
  const free = () => Boolean(game()?.phase === 'play' && !ui.sent && (!state.room.wait || state.room.wait.id === state.room.youId) && !state.room.held && !state.room.paused);
  const orderKey = () => `${state.room.roomCode}:${game().roundNumber}`;
  const cards = (g = game()) => hand.arrange((g.hand || []).filter((c) => c.uid !== ui.sent), orderKey());
  const nameOf = (id) => game().players.find((p) => p.id === id)?.name || '';

  let noteTimer = null;
  function say(text, ms = 2300) { Object.assign(ui, { note: text, noteAt: Date.now() }); clearTimeout(noteTimer); noteTimer = setTimeout(() => { ui.note = ''; if (game()?.kind === 'tac_ke') render(); }, ms); render(); }
  const fx = createFx({ state, sfx, say, render: () => game()?.kind === 'tac_ke' && render(), showRound: (e) => { ui.round = { ...e, until: Date.now() + 8000 }; setTimeout(() => { ui.round = null; if (game()?.kind === 'tac_ke') render(); }, 8000); render(); } });

  /* ---------- Đánh một lá ---------- */
  function whyNot(c, g) {
    if (!mine(g)) return t('no.turn');
    if (g.drawn && g.drawn !== c.uid) return t('no.drawn');
    if (g.debt) return t('no.debt');
    return t('no.color', { color: t(`color.${g.color}`) });
  }
  /** Trả về true nếu lá đã gửi đi. `held`: đang kéo bằng tay, lá tự bay từ chỗ thả. */
  function play(uid, extra = {}, held = false) {
    const g = game(); const c = g?.hand?.find((x) => x.uid === uid);
    if (!c || !free()) { if (c && held) say(whyNot(c, g)); return false; }
    if (!c.ok && !c.jump) { sfx('ui_deny', 'ui_tap'); say(whyNot(c, g)); if (!held) nudge(uid); return false; }
    const others = g.hand.length > 1; ui.lift = uid;
    if (PICK.includes(c.k) && !extra.color) { ui.ask = { uid, need: 'color' }; ui.askAt = Date.now(); render(); return false; }
    const target = c.k === 'qua' || (c.k === '7' && g.options.doi === 'bat');
    if (target && others && !extra.targetId) {
      const foes = g.players.filter((p) => p.id !== state.room.youId);
      if (foes.length > 1) { ui.ask = { uid, need: 'target', k: c.k }; ui.askAt = Date.now(); render(); return false; }
      extra = { ...extra, targetId: foes[0].id };
    }
    if (c.k === 'qua' && others && !extra.gift) { ui.ask = { uid, need: 'gift', targetId: extra.targetId }; render(); return false; }
    if (!held) grab.launch(uid);
    Object.assign(ui, { sent: uid, ask: null, lift: null });
    sfx('tac_play', 'play_confirm');
    send({ type: 'tk_play', uid, ...extra });
    render();
    return true;
  }
  const nudge = (uid) => document.querySelector(`[data-tac-card="${CSS.escape(uid)}"]`)?.animate([{ translate: '0' }, { translate: '-5px' }, { translate: '5px' }, { translate: '0' }], 220);
  /** Bảng hỏi mở đúng dưới ngón tay thì cú chạm vừa rồi không được tính là đã chọn. */
  const settled = () => Date.now() - ui.askAt > 260;
  const tell = (type) => { if (!free()) return; sfx('ui_tap'); Object.assign(ui, { lift: null, ask: null }); send({ type }); };

  /* ---------- Cầm bài: xem grab.js ---------- */
  /** Lá này làm gì, viết theo đúng luật của bàn đang chơi. */
  function mean(c, g) {
    if (/^\d$/.test(c.k)) {
      const more = g.options.doi === 'bat' && (c.k === '7' || c.k === '0') ? ` ${t(`mean.${c.k}`)}` : '';
      return t('mean.so', { n: c.k, color: t(`color.${c.c}`) }) + more;
    }
    if (c.k === 'quay' && g.players.length === 2) return t('mean.quay2');
    return t(`mean.${c.k}`) + ((c.k === 'hai' || c.k === 'bon') && g.options.don === 'bat' ? ` ${t('mean.don')}` : '');
  }
  const aims = (c, g) => (c.k === 'qua' || (c.k === '7' && g.options.doi === 'bat')) && g.hand.length > 1;
  const grab = createGrab({
    info(uid) {
      const g = game(); const c = g?.kind === 'tac_ke' && g.hand?.find((x) => x.uid === uid); if (!c || uid === ui.sent) return null;
      const no = ui.ask?.need === 'gift' || c.ok || c.jump ? '' : whyNot(c, g);
      return { src: cardUrl(c), name: cardName(c), mean: mean(c, g), no, seats: !no && aims(c, g) ? g.players.filter((p) => p.id !== state.room.youId).map((p) => p.id) : [] };
    },
    words: () => ({ drag: t('hold.drag'), drop: t('hold.drop'), aim: t('hold.aim'), again: t('hold.again'), click: t('hold.click'), seat: (id) => t('hold.seat', { name: nameOf(id) }) }),
    can: () => Boolean(game()?.kind === 'tac_ke' && game().hand && !ui.ask && !ui.sent && !state.room.paused),
    drop: (uid, targetId) => play(uid, targetId ? { targetId } : {}, true),
    sort(uid, to) { hand.move(game().hand, orderKey(), uid, to); sfx('ui_tap'); render(); },
    tap(uid, touch) {
      if (ui.ask?.need === 'gift') { if (uid !== ui.ask.uid) play(ui.ask.uid, { targetId: ui.ask.targetId, gift: uid }); return; }
      if (!touch || ui.lift === uid) { grab.hide(); return void play(uid); }
      ui.lift = uid; sfx('ui_tap'); render(); grab.show(uid);
    },
  });
  document.addEventListener('keydown', (e) => { const el = e.target.closest?.('[data-tac-card]'); if (el && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); play(el.dataset.tacCard); } });
  document.addEventListener('dragstart', (e) => { if (cardEl(e)) e.preventDefault(); });
  document.addEventListener('contextmenu', (e) => { if (cardEl(e)) e.preventDefault(); }); // giữ lâu trên điện thoại không bật bảng lưu ảnh

  delegate('tac', {
    leave, guide: openGuide,
    draw: () => mine() && tell('tk_draw'), keep: () => tell('tk_pass'), doubt: () => tell('tk_doubt'),
    call: () => { sfx('tac_call', 'turn_start'); send({ type: 'tk_call' }); },
    catch: (el) => send({ type: 'tk_catch', targetId: el.dataset.id }),
    color: (el) => settled() && play(ui.ask.uid, { color: el.dataset.id }),
    target: (el) => ui.ask && settled() && play(ui.ask.uid, { targetId: el.dataset.id }),
    cancel: () => { Object.assign(ui, { ask: null, lift: null }); render(); },
    sort: () => { sfx('ui_tap'); hand.cycle(game().hand, orderKey()); say(t(`sort.${hand.mode()}`), 1500); },
    close: () => { ui.round = null; render(); },
    again: () => { sfx('ui_tap'); send({ type: 'rematch' }); },
    back: () => send({ type: 'back_to_room' }),
  });

  /* ---------- Đồng hồ ---------- */
  setInterval(() => {
    const r = state.room;
    if (document.hidden || r?.game?.kind !== 'tac_ke') return;
    for (const el of document.querySelectorAll('.tac-time')) {
      const ms = r.turnDeadlineAt ? Math.max(0, r.turnDeadlineAt - Date.now()) : 0; const all = (r.roomSettings?.turnTimeoutSec || 20) * 1000;
      el.style.setProperty('--left', r.turnDeadlineAt ? Math.min(1, ms / all) : 0);
      el.classList.toggle('is-low', Boolean(r.turnDeadlineAt) && ms <= 5000);
    }
  }, 200);

  /* ---------- Vẽ ---------- */
  const TIME = '<i class="tac-time" data-key="time" aria-hidden="true"></i>';
  function seat(p, r, g, at) {
    const rp = r.players.find((x) => x.id === p.id); const turn = g.turnPlayerId === p.id;
    const off = rp && !rp.isBot && rp.link !== 'here' ? t(rp.link === 'lost' ? 'seat.lost' : 'seat.away') : '';
    const pick = ui.ask?.need === 'target' && p.id !== r.youId;
    const score = g.options.dich !== 'van' ? t('seat.points', { n: p.score }) : '';
    return `
      <button type="button" class="tac-seat ${turn ? 'is-turn' : ''} ${pick ? 'is-pick' : ''} ${p.count === 1 ? 'is-one' : ''} ${g.uncalled === p.id ? 'is-slip' : ''} ${p.id === r.youId ? 'is-me' : ''}" data-key="seat-${esc(p.id)}" data-tac-seat="${esc(p.id)}" data-voice-id="${esc(p.id)}" ${attrs(pick ? { 'data-tac': 'target', 'data-id': p.id } : rp && !p.isBot ? { 'data-inspect-room-player': p.id } : {})} ${attrs({ style: `${at};${(rp && plate(rp)) || ''}`, 'aria-label': `${p.name}, ${t('seat.cards', { n: p.count })}` })}>
        <span class="tac-face">${seatFace(rp || p)}</span>
        <span class="tac-count" aria-hidden="true"><img src="${BACK}" alt="" /><b>${p.count}</b></span>
        <span class="tac-who"><b>${esc(p.id === r.youId ? t('seat.you') : p.name)}${vipTag(p.userId || p.id, { small: true })}</b>${off || score ? `<small class="${off ? 'is-off' : ''}">${off || score}</small>` : ''}</span>${turn ? TIME : ''}
      </button>`;
  }
  /**
   * Vòng ngồi: mình ở dưới cùng, người đánh kế tiếp ngồi bên trái mình, cứ thế theo chiều kim đồng hồ. Đang xem thì người đầu danh sách ở dưới.
   * --x, --y là chỗ trên vòng (cos, sin); theme.css nhân với bề rộng và bề cao thật của khung nên vòng tự thành bầu dục.
   */
  function ring(r, g) {
    const at = Math.max(0, g.players.findIndex((p) => p.id === r.youId)); const list = [...g.players.slice(at), ...g.players.slice(0, at)]; const n = list.length;
    const spot = (i) => { const a = (Math.PI / 2) + (Math.PI * 2 * i) / n; return `--x:${Math.cos(a).toFixed(3)};--y:${Math.sin(a).toFixed(3)}`; };
    const now = list.findIndex((p) => p.id === g.turnPlayerId); const live = now < 0 || g.phase !== 'play' ? -1 : g.dir > 0 ? now : (now - 1 + n) % n;
    const arrows = list.map((p, i) => `<i class="tac-arrow ${i === live ? 'is-live' : ''}" data-key="ar-${i}" style="${spot(i + 0.5)};--i:${i}" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="m7 4 9 8-9 8" /></svg></i>`).join('');
    return `<div class="tac-ring ${g.dir < 0 ? 'is-back' : ''}" data-key="ring" data-n="${n}">${middle(r, g)}${arrows}${list.map((p, i) => seat(p, r, g, spot(i))).join('')}</div>`;
  }

  function middle(r, g) {
    const turn = mine(g) && free() && !g.debt && !g.drawn; const none = turn && !g.hand.some((c) => c.ok);
    const mood = g.phase === 'finished' ? '' : g.debt?.kind === 'bon' ? 'bite' : '';
    const tilt = (u) => ((parseInt(u.slice(1), 10) * 47) % 26) - 13;
    return `
        <div class="tac-met" data-key="met">
          <i class="tac-way ${g.dir < 0 ? 'is-back' : ''}" data-key="way" aria-hidden="true"><svg viewBox="0 0 200 200"><path d="M100 14a86 86 0 0 1 78 50M100 186a86 86 0 0 1-78-50" /><path class="is-head" d="m183 40-3 27-24-11M17 160l3-27 24 11" /></svg></i>
          <button type="button" class="tac-deck ${none ? 'is-hint' : ''}" data-key="deck" data-tac="draw" ${turn ? '' : 'disabled'} aria-label="${esc(`${t('act.draw')}. ${t('turn.deck', { n: g.deck })}`)}"><img src="${BACK}" alt="" /><img src="${BACK}" alt="" /><b>${g.deck}</b></button>
          <div class="tac-pile" data-key="pile">${[...g.under, g.top].map((c, i, all) => `<img class="${i === all.length - 1 ? 'is-top' : ''}" data-key="p-${c.uid}-${g.roundNumber}" src="${cardUrl(c)}" alt="${i === all.length - 1 ? esc(cardName(c)) : ''}" style="--r:${tilt(c.uid)}deg" />`).join('')}</div>
          <img class="tac-con" data-key="con-${g.color || 'any'}-${mood}" src="${lizardUrl(g.color, mood)}" alt="" />
        </div>
<p class="tac-now" data-key="now" aria-live="polite">${ui.note ? `<span class="is-note">${esc(ui.note)}</span>` : g.color ? `<img src="${suitUrl(g.color)}" alt="" />${esc(t('turn.now', { color: t(`color.${g.color}`) }))}` : esc(t('turn.any'))}</p>`;
  }

  const btn = (name, label, { id = '', kind = 'tre', off = false, cls = '' } = {}) => `<button type="button" class="tac-btn is-${kind} ${cls}" data-key="b-${name}" ${attrs({ 'data-tac': name, 'data-id': id || false, disabled: off })}><span>${label}</span></button>`;
  function acts(r, g) {
    const my = me(g); const turn = mine(g);
    const list = [];
    if (g.uncalled && g.uncalled !== r.youId && my) list.push(btn('catch', esc(t('act.catch', { name: nameOf(g.uncalled) })), { id: g.uncalled, kind: 'ot' }));
    if (g.canCall) list.push(btn('call', esc(t('act.call')), { kind: 'xoai', cls: 'is-call' }));
    if (turn && g.debt) { if (g.debt.canDoubt) list.push(btn('doubt', esc(t('act.doubt')), { off: !free() })); list.push(btn('draw', esc(t('act.pay', { n: g.debt.n })), { kind: 'ot', off: !free() })); }
    else if (turn && g.drawn) list.push(btn('keep', esc(t('act.keep')), { off: !free() }));
    else if (turn) list.push(btn('draw', esc(t('act.draw')), { kind: g.hand.some((c) => c.ok) ? 'tre' : 'la', off: !free() }));
    const word = !my ? t('turn.watch') : turn ? (g.debt ? t('turn.mine_debt', { n: g.debt.n }) : g.drawn ? t('turn.drawn') : t('turn.mine')) : t('turn.other', { name: nameOf(g.turnPlayerId) });
    return `<div class="tac-acts ${turn ? 'is-mine' : ''}" data-key="acts">
      <p class="tac-word"><b>${esc(word)}</b>${my && g.options.dich !== 'van' ? `<small>${esc(t('seat.points', { n: my.score }))}</small>` : ''}${turn ? TIME : ''}</p><div class="tac-btns" data-key="btns">${list.join('')}</div></div>`;
  }

  /** Bài trên tay. Bài nhiều thì chồng khít lại, chật quá thì thành hai hàng, để góc trái mỗi lá luôn đọc được. */
  function tray(g) {
    if (!g.hand) return '';
    const list = cards(g); const wide = Math.min(innerWidth, innerWidth >= 1000 ? 1080 : 760) - 24; const step = innerWidth < 600 ? 30 : 38;
    const fit = Math.max(6, Math.floor((wide - 84) / step) + 1); const rows = list.length > fit ? 2 : 1; const per = Math.ceil(list.length / rows);
    const turn = mine(g); const gift = ui.ask?.need === 'gift';
    return `<div class="tac-hand" data-key="hand" data-rows="${rows}" style="--per:${per}" role="group">${list.map((c, i) => {
      const live = gift ? c.uid !== ui.ask.uid : (turn && c.ok) || c.jump;
      return `<div class="tac-card ${live ? 'is-ok' : turn || gift ? 'is-no' : ''} ${c.jump ? 'is-jump' : ''} ${ui.lift === c.uid ? 'is-up' : ''} ${g.drawn === c.uid ? 'is-drawn' : ''} ${grab.held() === c.uid ? 'is-held' : ''}" data-key="c-${c.uid}-${g.roundNumber}" data-tac-card="${esc(c.uid)}" tabindex="0" role="button" aria-label="${esc(cardName(c))}" style="--i:${i % per};--row:${Math.floor(i / per)};--in:${Math.floor(i / per) ? list.length - per : per};--a:${Math.min(1.4, 9 / per).toFixed(2)}"><img src="${cardUrl(c)}" alt="" draggable="false" /></div>`;
    }).join('')}</div>`;
  }

  function ask() {
    if (!ui.ask) return '';
    const { need, k, targetId } = ui.ask; const g = game();
    const title = need === 'color' ? t('ask.color') : need === 'target' ? t(k === 'qua' ? 'ask.target_qua' : 'ask.target_7') : t('ask.gift', { name: nameOf(targetId) });
    const count = (c) => g.hand.filter((x) => x.c === c && x.uid !== ui.ask.uid).length;
    return `<div class="tac-ask is-${need}" data-key="ask" role="dialog" aria-label="${esc(title)}"><h2>${esc(title)}</h2>${need === 'color' ? `<div class="tac-colors">${COLORS.map((c) => `<button type="button" class="is-${c}" data-tac="color" data-id="${c}"><img src="${suitUrl(c)}" alt="" /><b>${esc(t(`color.${c}`))}</b><small>${esc(t('seat.cards', { n: count(c) }))}</small></button>`).join('')}</div>` : ''}${btn('cancel', esc(t('act.cancel')))}</div>`;
  }

  const minis = (list) => `<span class="tac-minis">${list.slice(0, 9).map((c) => `<img src="${cardUrl(c)}" alt="${esc(cardName(c))}" />`).join('')}${list.length > 9 ? `<i>+${list.length - 9}</i>` : ''}</span>`;
  /** Hết một ván khi chơi tới điểm: bài còn lại và điểm của từng người, hiện trong lúc ván mới đang chia. */
  function roundSheet() {
    const x = ui.round; if (!x || game().phase === 'finished') return '';
    const name = x.result.find((p) => p.id === x.winnerId)?.name || '';
    return `<div class="tac-sheet" data-key="round" role="status"><h2>${esc(x.winnerId === state.room.youId ? t('round.mine', { n: x.round }) : t('round.won', { name, n: x.round }))}</h2><p>${esc(t('round.gain', { n: x.gain }))}</p>${ranks([...x.result].sort((a, b) => b.score - a.score), x.winnerId, false)}<small>${esc(t('round.next'))}</small><div class="tac-btns">${btn('close', esc(t('round.close')))}</div></div>`;
  }
  const ranks = (list, winnerId, places) => `<ol class="tac-ranks">${list.map((p, i) => `<li class="${p.id === winnerId ? 'is-first' : ''} ${p.id === state.room.youId ? 'is-me' : ''}"><i>${places ? p.place : i + 1}</i><b>${esc(p.name)}</b>${p.hand.length ? minis(p.hand) : '<span></span>'}<em>${esc(places && game().options.dich === 'van' ? (p.id === winnerId ? t('round.gain', { n: p.score }) : t('end.left', { n: p.left })) : t('seat.points', { n: p.score }))}</em></li>`).join('')}</ol>`;
  function result(r, g) {
    const my = me(g); const won = my && g.winner.playerId === my.id; const got = r.reward; const place = (id) => g.players.find((p) => p.id === id)?.place;
    const list = g.lastRound.result.map((p) => ({ ...p, place: place(p.id) })).sort((a, b) => a.place - b.place);
    const chips = got ? [got.elo !== null && got.elo !== undefined ? `<li class="${got.elo < 0 ? 'is-down' : ''}">${icon('rank', 22)}${esc(t('end.elo', { n: `${got.elo >= 0 ? '+' : ''}${got.elo}` }))}</li>` : '', got.coins ? `<li>${icon('coin', 22)}${esc(t('end.coins', { n: got.coins }))}</li>` : '', got.xp ? `<li>${icon('play', 22)}${esc(t('end.xp', { n: got.xp }))}</li>` : ''].join('') : '';
    return `<div class="tac-sheet is-end ${won ? 'is-won' : ''}" data-key="end" role="status">
      <img class="tac-end-con" src="${lizardUrl(null, won ? '' : my ? 'sleep' : '')}" alt="" />
      <h2>${esc(won ? t('end.won') : t('end.lost', { name: nameOf(g.winner.playerId) }))}</h2>${g.winner.reason === 'stuck' ? `<p>${esc(t('end.stuck'))}</p>` : my && !won ? `<p>${esc(t('end.place', { n: place(my.id) }))}</p>` : ''}
      ${chips ? `<ul class="tac-got">${chips}</ul>` : my && got ? `<p>${esc(t('end.short'))}</p>` : ''}
      ${ranks(list, g.winner.playerId, true)}
      ${my ? `<div class="tac-btns">${btn('back', esc(t('end.back')))}${r.hostId === r.youId ? btn('again', esc(t('end.again')), { kind: 'la' }) : ''}</div>${r.hostId === r.youId ? '' : `<small>${esc(t('end.wait'))}</small>`}` : ''}</div>`;
  }

  function renderTable() {
    const r = state.room; const g = r.game; const goal = g.options.dich;
    const sub = [t(`bar.set.${g.options.set}`), goal !== 'van' ? `${t('bar.round', { n: g.roundNumber })}, ${t('bar.goal', { n: goal })}` : ''].filter(Boolean).join(' · ');
    return `
      <div class="tac-table ${mine(g) ? 'is-my-turn' : ''} ${me(g) ? '' : 'is-watch'} ${ui.ask ? 'is-asking' : ''}" data-key="tacke" data-color="${g.color || 'any'}">
        <header class="tac-bar"><button type="button" class="tac-ico" data-tac="leave" aria-label="${esc(t('bar.back'))}" title="${esc(t('bar.back'))}">${glyph('back')}</button><h1>${esc(t('name'))}<small>${esc(sub)}</small></h1><button type="button" class="tac-ico" data-tac="guide" aria-label="${esc(t('bar.guide'))}" title="${esc(t('bar.guide'))}">${glyph('help')}</button></header>
        ${ring(r, g)}${acts(r, g)}${tray(g)}
        <div class="tac-dock" data-key="dock">${g.hand ? `<button type="button" class="lobby-px-btn tac-sort" data-tac="sort" aria-label="${esc(t(`sort.${hand.mode()}`))}. ${esc(t('sort.hint'))}" title="${esc(t('sort.hint'))}">${glyph('sort')}<b>${esc(t(`sort.${hand.mode()}`))}</b></button>` : ''}${dock()}</div>
        ${waitBox(r)}${ask()}${g.phase === 'finished' ? result(r, g) : roundSheet()}
        ${sheets()}
      </div>`;
  }

  /** Trạng thái mới từ máy chủ. */
  function receive(prev, next) {
    const g = next.game; const was = prev?.kind === 'tac_ke' ? prev : null;
    ui.sent = null;
    if (!was || g.phase === 'finished') grab.stop();
    if (!was || g.phase === 'finished' || g.roundNumber !== was.roundNumber) Object.assign(ui, { ask: null, lift: null });
    if (!was) ui.round = null;
    const held = (uid) => g.hand?.some((c) => c.uid === uid && (c.ok || c.jump));
    if (ui.ask && !held(ui.ask.uid)) ui.ask = null;
    if (ui.lift && !g.hand?.some((c) => c.uid === ui.lift)) ui.lift = null;
    if (g.turnPlayerId === next.youId && was?.turnPlayerId !== next.youId && g.phase === 'play') { sfx('turn_start'); navigator.vibrate?.(30); }
    fx(was, g, next.roomCode);
  }
  /** Máy chủ từ chối nước vừa gửi: lá quay về tay. */
  const reject = () => { if (!ui.sent) return; ui.sent = null; render(); };
  return { renderTable, renderRoom, receive, reject, settle() {} };
}
