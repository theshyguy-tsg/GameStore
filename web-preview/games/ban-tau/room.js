/**
 * Phòng chờ Bắn Tàu: hai thuyền trưởng neo hai bên mặt biển, giữa là vùng biển sẽ đánh. Nút dùng lại id và data-* của phòng chờ chung (app.js). Kiểu dáng: phần bw- trong theme.css.
 */
import { vipTag } from '../../features/vip-tag.js?v=20270131w';
import { attrs, esc } from '../../features/page-kit.js?v=20270131w';
import { shipUrl } from './art.js?v=20270131w';
import { board } from './board.js?v=20270131w';
import { t } from './text/index.js?v=20270131w';

const SVG = { back: '<path d="M14 5 7 12l7 7" />', help: '<path d="M8.5 9a3.5 3.5 0 1 1 5.2 3c-1.2.7-1.7 1.3-1.7 2.6M12 18.2v.1" />', copy: '<path d="M9 9h10v11H9zM15 6V4H5v11h2" />', lock: '<path d="M6 11h12v8.500H6zM8.500 11V8a3.5 3.5 0 0 1 7 0v3" />', open: '<path d="M6 11h12v8.500H6zM8.500 11V8a3.5 3.5 0 0 1 6.600-1.600" />', key: '<circle cx="8" cy="15.500" r="4" /><path d="m11 12.500 8-8M16 7.500l2.800 2.800M13.5 10l2 2" />', tick: '<path d="m5 12.500 4.500 4.500L19 7" />' };
const pen = (n) => `<svg viewBox="0 0 24 24" class="bt-gl" aria-hidden="true">${SVG[n]}</svg>`;
/** Hai vùng biển mẫu, dùng chính bộ vẽ của bàn chơi. */
const SAMPLE = {
  thuyen_truong: { modeId: 'thuyen_truong', size: 9, reefs: [[2, 2], [6, 2], [2, 6], [6, 6]], beacons: [[4, 1], [4, 7]], ships: [['soai_ham', 0, 0, 0], ['thuyen_rong', 5, 4, 0], ['phao_thuyen', 0, 4, 1], ['thuyen_buom', 6, 7, 0], ['thuyen_thung', 2, 5, 0]] },
  co_dien: { modeId: 'co_dien', size: 10, reefs: [], beacons: [], ships: [['chien_ham', 1, 1, 0], ['khu_truc', 8, 3, 1], ['tuan_duong', 1, 4, 0], ['thuyen_ngam', 3, 7, 0], ['thuyen_nho', 5, 5, 0]] },
};

export function createBanTauRoom({ state, seatFace, plate = () => '', chat, chatBadge, voice, icons, friends, pop }) {
  const settings = () => state.room.roomSettings || {};
  const isHost = () => state.room.hostId === state.room.youId;
  const btn = (text, on, kind = 'go', cls = '') => `<button type="button" class="bt-btn is-${kind} ${cls}" ${attrs(on)}><span>${text}</span></button>`;

  function seat(p, side) {
    const r = state.room; if (!p) return `<section class="bt-seat is-${side} is-empty" data-key="seat-empty"><p><b>${esc(t('room.empty'))}</b></p></section>`;
    const host = p.id === r.hostId; const ready = host || p.isBot || p.ready; const off = !p.isBot && p.link !== 'here';
    const sub = off ? t(p.link === 'lost' ? 'seat.lost' : 'seat.away') : host ? t('room.host') : p.isBot ? t('room.bot') : p.viewing ? t('room.viewing') : t(p.ready ? 'room.ready' : 'room.not_ready');
    return `<section class="bt-seat is-${side} ${ready && !off ? 'is-ready' : ''}" data-key="seat-${esc(p.id)}" data-voice-id="${esc(p.id)}" ${attrs({ style: plate(p) || false })}><button type="button" class="bt-face" ${attrs(p.isBot ? { disabled: true } : { 'data-inspect-room-player': p.id })} aria-label="${esc(t('seat.profile', { name: p.name }))}">${seatFace(p)}</button><p><b>${esc(p.name)}${vipTag(p.userId || p.id, { small: true })}</b><small class="${off ? 'is-off' : ''}">${esc(sub)}</small></p>${host ? `<i class="bw-mark is-key">${pen('key')}</i>` : ready && !off ? `<i class="bw-mark">${pen('tick')}</i>` : ''}</section>`;
  }
  function code() {
    const r = state.room; const shut = settings().isPrivate; const word = `${pen(shut ? 'lock' : 'open')}<span>${esc(t(shut ? 'room.private' : 'room.public'))}</span>`;
    return `<div class="bw-code" data-key="code"><button type="button" id="btn-copy-code" aria-label="${esc(t('room.copy', { code: r.roomCode }))}"><b>${esc(r.roomCode)}</b>${pen('copy')}</button>${isHost() ? `<button type="button" class="bw-lock" id="btn-toggle-privacy" title="${esc(t('room.privacy'))}">${word}</button>` : `<span class="bw-lock">${word}</span>`}</div>`;
  }
  function picks() {
    const now = settings().game || {}; const bots = state.room.players.some((p) => p.isBot); const opt = (key, id, inner, cls) => `<button type="button" class="${cls}" ${attrs({ 'data-rs': 'opt', 'data-key-id': key, 'data-id': id, role: 'radio', 'aria-checked': String(now[key] === id), disabled: !isHost() })}>${inner}</button>`;
    return `<section class="bw-rules" data-key="rules"><div class="bw-modes" role="radiogroup" aria-label="${esc(t('room.mode'))}">${['thuyen_truong', 'co_dien'].map((id) => opt('mode', id, `<b>${esc(t(`mode.${id}`))}</b><small>${esc(t(`mode.${id}.note`))}</small>`, 'bw-mode')).join('')}</div>${bots ? `<div class="bw-line"><b>${esc(t('level'))}</b><div class="bw-seg" role="radiogroup" aria-label="${esc(t('level'))}">${['de', 'vua', 'kho'].map((id) => opt('level', id, esc(t(`level.${id}`)), '')).join('')}</div></div>` : ''}</section>`;
  }
  function panel(me, foe) {
    const r = state.room; const of = (id) => r.players.find((p) => p.id === id); const seated = Boolean(of(r.youId));
    const ask = (text, no, yes) => `<div class="bt-panel" data-key="ask"><p class="bt-word">${esc(text)}</p><div class="bt-acts">${no}${yes}</div></div>`;
    if (isHost() && of(state.keyAsk)) return ask(t('room.give_ask', { name: of(state.keyAsk).name }), btn(esc(t('room.no')), { 'data-key-ask': '' }), btn(esc(t('room.give')), { 'data-key-give': state.keyAsk }, 'son'));
    if (isHost() && of(state.kickAsk)) return ask(t('room.kick_ask', { name: of(state.kickAsk).name }), btn(esc(t('room.no')), { 'data-kick-no': '' }), btn(esc(t('room.kick')), { 'data-kick-yes': state.kickAsk }, 'son'));
    const wait = !foe ? t('room.need') : !foe.isBot && !foe.ready ? t('room.wait_for', { name: foe.name }) : ''; const say = !seated ? t('room.watching') : isHost() ? wait || t('room.all_set') : t(me.ready ? 'room.wait_host' : 'room.press_ready');
    const row = !foe ? `${btn(esc(t('room.invite')), { 'data-open-invite-friends': '1' })}${isHost() ? btn(esc(t('room.add_bot')), { 'data-add-bot': '' }) : ''}` : isHost() ? btn(esc(t('room.kick')), { 'data-remove-bot': foe.id }) : '';
    const main = !seated ? '' : isHost() ? btn(esc(t('room.start')), { id: 'btn-start-game', disabled: Boolean(wait) }, 'son', 'is-big') : btn(esc(t(me.ready ? 'room.unready' : 'room.ready')), { id: 'btn-toggle-ready' }, me.ready ? 'go' : 'son', 'is-big');
    return `<div class="bt-panel" data-key="go"><p class="bt-word" aria-live="polite">${esc(say)}</p>${row ? `<div class="bt-acts">${row}</div>` : ''}${main}</div>`;
  }
  function dock() {
    const r = state.room; const news = friends(); const b = (inner, on, name) => `<button type="button" class="lobby-px-btn" ${attrs({ ...on, 'aria-label': name, title: name })}>${inner}</button>`;
    return `${b(`${icons.menu || '<svg viewBox="0 0 24 24" class="bt-gl" aria-hidden="true"><path d="M5 7h14M5 12h14M5 17h14" /></svg>'}${news ? `<em class="mt-badge">${news}</em>` : ''}`, { id: 'btn-lobby-menu' }, t('room.menu'))}${b(`${icons.eye}${r.spectators?.length ? `<em class="mt-badge">${r.spectators.length}</em>` : ''}`, { 'data-lbpop': 'players' }, t('room.people'))}${voice()}${b(icons.gear, { 'data-rs': 'open' }, t('room.settings'))}${b(`${icons.chat}${chatBadge()}`, { id: 'btn-tool-chat', 'aria-pressed': String(state.lobbyChatOpen) }, t('room.chat'))}`;
  }

  return function renderRoom() {
    const r = state.room; const me = r.players.find((p) => p.id === r.youId) || r.players[0]; const foe = r.players.find((p) => p.id !== me.id); const w = r.series || {}; const s = SAMPLE[settings().game?.mode] || SAMPLE.thuyen_truong;
    const ships = s.ships.map(([id, x, y, rot]) => ({ id, x, y, rot }));
    return `
      <div class="bt-table bw-room ${state.lobbyChatOpen ? 'has-chat' : ''}" data-key="bantau-room">
        <header class="bt-bar"><button type="button" class="bt-ico" id="btn-leave-room" aria-label="${esc(t('bar.back'))}" title="${esc(t('bar.back'))}">${pen('back')}</button><h1>${esc(t('name'))}<small>${esc(t('room.sub'))}</small></h1><div class="bt-dock" data-key="dock">${dock()}</div><button type="button" class="bt-ico" id="btn-room-guide" aria-label="${esc(t('bar.guide'))}" title="${esc(t('bar.guide'))}">${pen('help')}</button></header>
        <div class="bt-vs" data-key="vs">${seat(me, 'own')}<div class="bt-mid" data-key="mid"><strong aria-label="${esc(t('room.score'))}">${w[me.id] || 0}<i>:</i>${(foe && w[foe.id]) || 0}</strong></div>${seat(foe, 'foe')}</div>
        <div class="bt-stage is-room" data-key="room"><div class="bt-main" data-key="main">${board({ ...s, ships: undefined }, { side: 'own', ships: ships.map((x) => ({ ...x, cells: [[0, 0]] })), title: t(`mode.${s.modeId}`) })}</div><div class="bw-side" data-key="side">${code()}${picks()}${panel(me, foe)}</div></div>
        ${chat()}${pop()}
      </div>`;
  };
}
export const sampleFleet = () => SAMPLE.thuyen_truong.ships.map(([id]) => shipUrl(id));
