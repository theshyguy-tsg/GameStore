/**
 * Phòng chờ Tắc Kè: mọi người ngồi quanh mẹt tre, bên cạnh là cách chơi. Chọn bộ bài bằng hai xấp bài thật, luật thêm là công tắc.
 * Nút dùng lại id và data-* của phòng chờ chung, xử lý ở app.js. Kiểu dáng: phần tw- trong themes/games/tac-ke/theme.css.
 */
import { vipTag } from '../../features/vip-tag.js?v=20270131w';
import { attrs, esc } from '../../features/page-kit.js?v=20270131w';
import { cardUrl, lizardUrl } from './art.js?v=20270131w';
import { t } from './text/index.js?v=20270131w';

const SVG = {
  back: '<path d="M14 5 7 12l7 7" />', help: '<path d="M8.5 9a3.5 3.5 0 1 1 5.2 3c-1.2.7-1.7 1.3-1.7 2.6M12 18.2v.1" />', copy: '<path d="M9 9h10v11H9zM15 6V4H5v11h2" />',
  lock: '<path d="M6 11h12v8.500H6zM8.500 11V8a3.5 3.5 0 0 1 7 0v3" />', open: '<path d="M6 11h12v8.500H6zM8.500 11V8a3.5 3.5 0 0 1 6.600-1.600" />', plus: '<path d="M12 5v14M5 12h14" />', key: '<circle cx="8" cy="15.500" r="4" /><path d="m11 12.500 8-8M16 7.500l2.800 2.800M13.5 10l2 2" />', tick: '<path d="m5 12.500 4.500 4.500L19 7" />', x: '<path d="m6.500 6.500 11 11M17.500 6.500l-11 11" />',
};
const pen = (n) => `<svg viewBox="0 0 24 24" class="tac-pen" aria-hidden="true">${SVG[n]}</svg>`;
/** Xấp bài minh họa của hai bản. */
const FAN = { goc: [{ c: 'ot', k: '7' }, { c: 'la', k: 'quay' }, { k: 'doi' }], bao: [{ c: 'nuoc', k: 'mua' }, { k: 'bao' }, { k: 'khien' }] };
const SWITCH = { don: ['tat', 'bat'], doi: ['tat', 'bat'], chen: ['tat', 'bat'], rut: ['mot', 'den'] };

export function createTacKeRoom({ state, seatFace, plate = () => '', chat, chatBadge, voice, icons, friends, pop }) {
  const settings = () => state.room.roomSettings || {};
  const isHost = () => state.room.hostId === state.room.youId;
  const btn = (text, on, kind = 'tre', cls = '') => `<button type="button" class="tac-btn is-${kind} ${cls}" ${attrs(on)}><span>${text}</span></button>`;

  function seat(p) {
    const r = state.room;
    const host = p.id === r.hostId; const ready = host || p.isBot || p.ready; const off = !p.isBot && p.link !== 'here';
    const sub = off ? t(p.link === 'lost' ? 'seat.lost' : 'seat.away') : host ? t('room.host') : p.isBot ? t('room.bot') : p.viewing ? t('room.viewing') : t(p.ready ? 'room.ready' : 'room.not_ready');
    return `
      <div class="tw-seat ${ready && !off ? 'is-ready' : ''} ${off ? 'is-off' : ''}" data-key="seat-${esc(p.id)}" data-voice-id="${esc(p.id)}" ${attrs({ style: plate(p) || false })}>
        <button type="button" class="tac-face" ${attrs(p.isBot ? { disabled: true } : { 'data-inspect-room-player': p.id })} aria-label="${esc(t('seat.profile', { name: p.name }))}">${seatFace(p)}</button>
        ${host ? `<i class="tw-mark is-key">${pen('key')}</i>` : ready && !off ? `<i class="tw-mark">${pen('tick')}</i>` : ''}
        <b>${esc(p.name)}${vipTag(p.userId || p.id, { small: true })}</b><small>${esc(sub)}</small>
        ${isHost() && !host ? `<button type="button" class="tw-x" data-remove-bot="${esc(p.id)}" aria-label="${esc(t('room.seat_menu', { name: p.name }))}">${pen('x')}</button>` : ''}
      </div>`;
  }

  function seats() {
    const r = state.room; const max = r.maxPlayers || 8; const empty = max - r.players.length;
    const spare = Array.from({ length: Math.min(empty, 8) }, (_, i) => (i === 0 && isHost()
      ? `<button type="button" class="tw-seat is-empty" data-key="add" data-add-bot><span class="tac-face">${pen('plus')}</span><b>${esc(t('room.add_bot'))}</b></button>`
      : i === (isHost() ? 1 : 0) ? `<button type="button" class="tw-seat is-empty" data-key="invite" data-open-invite-friends="1"><span class="tac-face">${pen('plus')}</span><b>${esc(t('room.invite'))}</b></button>`
        : `<span class="tw-seat is-empty is-blank" data-key="blank-${i}"><span class="tac-face"></span></span>`)).join('');
    return `<section class="tw-table" data-key="table"><img class="tac-con" src="${lizardUrl(null)}" alt="" /><div class="tw-seats" data-key="seats">${r.players.map(seat).join('')}${spare}</div></section>`;
  }

  const code = () => {
    const r = state.room; const shut = settings().isPrivate; const word = `${pen(shut ? 'lock' : 'open')}<span>${esc(t(shut ? 'room.private' : 'room.public'))}</span>`;
    return `<div class="tw-code" data-key="code"><button type="button" id="btn-copy-code" aria-label="${esc(t('room.copy', { code: r.roomCode }))}"><b>${esc(r.roomCode)}</b>${pen('copy')}</button>${isHost() ? `<button type="button" class="tw-lock" id="btn-toggle-privacy" title="${esc(t('room.privacy'))}">${word}</button>` : `<span class="tw-lock">${word}</span>`}</div>`;
  };

  function rules() {
    const r = state.room; const now = settings().game || {}; const bots = r.players.some((p) => p.isBot); const lock = !isHost();
    const on = (key, id, more = {}) => attrs({ 'data-rs': 'opt', 'data-key-id': key, 'data-id': id, disabled: lock, ...more });
    const seg = (key, ids) => `<div class="tw-line" data-key="o-${key}"><b>${esc(t(`opt.${key}`))}</b><div class="tw-seg" role="radiogroup" aria-label="${esc(t(`opt.${key}`))}">${ids.map((id) => `<button type="button" ${on(key, id, { role: 'radio', 'aria-checked': String(now[key] === id) })}>${esc(t(`opt.${key}.${id}`))}</button>`).join('')}</div></div>`;
    return `<section class="tw-rules ${lock ? 'is-lock' : ''}" data-key="rules">
      <div class="tw-packs" role="radiogroup" aria-label="${esc(t('room.rules'))}">${['goc', 'bao'].map((id) => `<button type="button" class="tw-pack" ${on('set', id, { role: 'radio', 'aria-checked': String(now.set === id) })}><span class="tw-fan">${FAN[id].map((c) => `<img src="${cardUrl(c)}" alt="" />`).join('')}</span><b>${esc(t(`bar.set.${id}`))}</b><small>${esc(t(`opt.set.${id}`))}</small></button>`).join('')}</div>
      ${seg('dich', ['van', '200', '500'])}
      <h3>${esc(t('room.extra'))}</h3>
      <div class="tw-switches">${Object.entries(SWITCH).map(([key, [no, yes]]) => { const live = now[key] === yes; return `<button type="button" class="tw-switch" data-key="s-${key}" ${on(key, live ? no : yes, { role: 'switch', 'aria-checked': String(live) })}><span><b>${esc(t(`opt.${key}`))}</b><small>${esc(t(`opt.${key}.note`))}</small></span><i aria-hidden="true"></i></button>`; }).join('')}</div>
      ${bots ? seg('level', ['de', 'vua', 'kho']) : ''}
    </section>`;
  }

  function panel() {
    const r = state.room; const seatOf = (id) => r.players.find((p) => p.id === id); const mine = seatOf(r.youId);
    const ask = (text, no, yes) => `<div class="tw-go is-ask" data-key="ask"><p>${esc(text)}</p><div class="tac-btns">${no}${yes}</div></div>`;
    if (isHost() && seatOf(state.keyAsk)) return ask(t('room.give_ask', { name: seatOf(state.keyAsk).name }), btn(esc(t('room.no')), { 'data-key-ask': '' }), btn(esc(t('room.give')), { 'data-key-give': state.keyAsk }, 'la'));
    if (isHost() && seatOf(state.kickAsk)) return ask(t('room.kick_ask', { name: seatOf(state.kickAsk).name }), btn(esc(t('room.no')), { 'data-kick-no': '' }), btn(esc(t('room.kick')), { 'data-kick-yes': state.kickAsk }, 'ot'));
    const slow = r.players.filter((p) => p.id !== r.hostId && !p.isBot && !p.ready);
    const wait = r.players.length < 2 ? t('room.need') : slow.length === 1 ? t('room.wait_for', { name: slow[0].name }) : slow.length ? t('room.wait_many', { n: slow.length }) : '';
    const say = !mine ? t('room.watching') : isHost() ? wait || t('room.all_set') : t(mine.ready ? 'room.wait_host' : 'room.press_ready');
    const main = !mine ? '' : isHost() ? btn(esc(t('room.start')), { id: 'btn-start-game', disabled: Boolean(wait) }, 'la', 'is-big') : btn(esc(t(mine.ready ? 'room.unready' : 'room.ready')), { id: 'btn-toggle-ready' }, mine.ready ? 'tre' : 'la', 'is-big');
    return `<div class="tw-go" data-key="go"><p aria-live="polite">${esc(say)}</p>${main}</div>`;
  }

  function dock() {
    const r = state.room; const news = friends(); const b = (inner, on, name) => `<button type="button" class="lobby-px-btn" ${attrs({ ...on, 'aria-label': name, title: name })}>${inner}</button>`;
    return `${b(`${icons.menu || '<svg viewBox="0 0 24 24" class="tac-pen" aria-hidden="true"><path d="M5 7h14M5 12h14M5 17h14" /></svg>'}${news ? `<em class="mt-badge">${news}</em>` : ''}`, { id: 'btn-lobby-menu' }, t('room.menu'))}${b(`${icons.eye}${r.spectators?.length ? `<em class="mt-badge">${r.spectators.length}</em>` : ''}`, { 'data-lbpop': 'players' }, t('room.people'))}${voice()}${b(icons.gear, { 'data-rs': 'open' }, t('room.settings'))}${b(`${icons.chat}${chatBadge()}`, { id: 'btn-tool-chat', 'aria-pressed': String(state.lobbyChatOpen) }, t('room.chat'))}`;
  }

  return function renderRoom() {
    const r = state.room;
    return `
      <div class="tac-table tw-room ${state.lobbyChatOpen ? 'has-chat' : ''}" data-key="tacke-room">
        <header class="tac-bar"><button type="button" class="tac-ico" id="btn-leave-room" aria-label="${esc(t('bar.back'))}" title="${esc(t('bar.back'))}">${pen('back')}</button><h1>${esc(t('name'))}<small>${esc(t('room.sub'))}, ${esc(t('room.seats', { n: r.players.length, max: r.maxPlayers || 8 }))}</small></h1><button type="button" class="tac-ico" id="btn-room-guide" aria-label="${esc(t('bar.guide'))}" title="${esc(t('bar.guide'))}">${pen('help')}</button></header>
        ${code()}<div class="tw-body" data-key="body">${seats()}${rules()}</div>${panel()}
        <div class="tac-dock" data-key="dock">${dock()}</div>
        ${chat()}${pop()}
      </div>`;
  };
}
