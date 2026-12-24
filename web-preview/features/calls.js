/**
 * Gọi thoại trong tin riêng, nhóm và hội.
 *
 * Tiếng do voice.js lo, y như thoại ở bàn chơi. Mỗi lúc chỉ có một kênh thoại: đang gọi thì nghe cuộc gọi, gác máy thì về lại bàn đang ngồi.
 * Thanh gọi nhỏ nằm ngoài khung vẽ của app nên đi theo mọi màn: sảnh, phòng chờ, trong trận.
 *   data-call="start|leave|open|accept|decline"  data-channel="dm:<người> | group:<id> | clan:<id>"
 * Máy chủ: server/src/social/calls.js. Kiểu dáng: themes/social.css
 */
import { attrs, delegate, esc, icon } from './page-kit.js?v=20270128a';

const RING_MS = 40_000;
const WHY = { missed: 'Chưa ai bắt máy.', declined: 'Người kia đang bận.', moved: 'Cuộc gọi đã chuyển sang máy khác của bạn.', left: '' };

export function createCalls({ state, send, voice, render, notify, sfx, alertUser, avatarSrc, meId, titleOf, openChat, isGuest, openAuth }) {
  const live = new Map(); // kênh -> { people, by, startedAt, answeredAt, code }
  let mine = null; // { channel, code }: cuộc gọi mình đang ở trong
  let asking = null; // kênh vừa bấm gọi, chờ máy chủ
  let ring = null; // { channel, by, until }
  const quiet = new Set(); // mã cuộc gọi đã bấm Để sau
  let bell = null;

  const timeOf = (call) => { const s = Math.max(0, Math.floor((Date.now() - call.answeredAt) / 1000)); return `${s >= 3600 ? `${Math.floor(s / 3600)}:` : ''}${String(Math.floor(s / 60) % 60).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; };
  const statusOf = (call) => (call.answeredAt ? `<time data-call-time="${call.answeredAt}">${timeOf(call)}</time>` : 'Đang gọi…');
  const faces = (people, max = 4) => `<span class="cl-faces">${people.slice(0, max).map((p) => `<i class="${p.lost ? 'is-lost' : ''}" data-voice-id="${esc(p.id)}" title="${esc(p.displayName)}"><img src="${esc(avatarSrc(p.avatarId))}" alt="${esc(p.displayName)}" /></i>`).join('')}${people.length > max ? `<b>+${people.length - max}</b>` : ''}</span>`;
  const knobs = `<button type="button" class="cl-knob v-btn" data-voice="on" aria-label="Tai nghe">${icon('hp_on', 26)}${icon('hp_off', 26)}</button><button type="button" class="cl-knob v-btn" data-voice="mic" aria-label="Mic">${icon('mic_on', 26)}${icon('mic_off', 26)}</button>`;

  /** Thoại đang thuộc về đâu: cuộc gọi trước, rồi tới bàn đang ngồi. Mọi nơi vào ra bàn đều gọi hàm này. */
  function tune() {
    if (mine) voice().enter(mine.code, meId());
    else voice().enter(state.room?.roomCode || null, state.room?.youId);
  }

  /* ---------- Thanh gọi và chuông ---------- */
  const bar = Object.assign(document.createElement('div'), { id: 'call-bar', hidden: true });
  const card = Object.assign(document.createElement('div'), { id: 'call-ring', hidden: true });
  document.body.append(bar, card);
  let drawn = '';
  function paint() {
    // Thanh gọi đứng ở đâu: sảnh, phòng chờ hay bàn chơi. Chỗ hẹp thì chỉ còn mặt người, mic và nút gác máy
    document.documentElement.dataset.callAt = state.room && !state.roomMinimized ? (state.room.game ? 'match' : 'wait') : 'hub';
    const call = mine && live.get(mine.channel);
    const html = call ? `
      <button type="button" class="cl-open" ${attrs({ 'data-call': 'open', 'data-channel': mine.channel, 'aria-label': 'Mở khung chat của cuộc gọi' })}>${faces(call.people, 3)}<span><b>${esc(titleOf(mine.channel))}</b><small>${statusOf(call)}</small></span></button>
      ${knobs}<button type="button" class="cl-end" data-call="leave" aria-label="Gác máy">Gác máy</button>` : '';
    const from = ring && live.get(ring.channel);
    const caller = from?.people.find((p) => p.id === ring.by) || from?.people[0];
    const isDm = ring?.channel.startsWith('dm:');
    const ringHtml = caller ? `
      <span class="cl-pulse"><img src="${esc(avatarSrc(caller.avatarId))}" alt="" /></span>
      <span class="cl-who"><b>${esc(isDm ? caller.displayName : titleOf(ring.channel))}</b><small>${isDm ? 'đang gọi cho bạn' : `${esc(caller.displayName)} mở cuộc gọi nhóm`}</small></span>
      <button type="button" class="pg-btn is-main" ${attrs({ 'data-call': 'accept', 'data-channel': ring.channel })}>${isDm ? 'Nghe' : 'Vào'}</button>
      <button type="button" class="pg-btn" ${attrs({ 'data-call': 'decline', 'data-channel': ring.channel })}>${isDm ? 'Từ chối' : 'Để sau'}</button>` : '';
    const next = html + ringHtml;
    if (next.replace(/<time.*?<\/time>/g, '') !== drawn) {
      drawn = next.replace(/<time.*?<\/time>/g, '');
      bar.innerHTML = html;
      card.innerHTML = ringHtml;
      bar.hidden = !html;
      card.hidden = !ringHtml;
      voice()?.paint();
    }
  }
  setInterval(() => { for (const el of document.querySelectorAll('[data-call-time]')) el.textContent = timeOf({ answeredAt: Number(el.dataset.callTime) }); }, 1000);

  function hush() { ring = null; clearInterval(bell); bell = null; paint(); }
  function startRing(channel, by) {
    if (ring || mine) return;
    ring = { channel, by, until: Date.now() + RING_MS };
    const ding = () => { if (!ring || Date.now() > ring.until || !live.has(ring.channel)) return hush(); sfx('notice'); };
    clearInterval(bell);
    bell = setInterval(ding, 2400);
    ding();
    const who = live.get(channel).people.find((p) => p.id === by)?.displayName || titleOf(channel);
    alertUser?.(`${who} đang gọi`, channel.startsWith('dm:') ? 'Mở Tụ Bàn để nghe máy.' : `Cuộc gọi nhóm ${titleOf(channel)}.`);
    paint();
  }

  /* ---------- Việc người chơi bấm ---------- */
  function start(channel) {
    if (isGuest()) return openAuth();
    if (mine?.channel === channel) return;
    asking = channel;
    send({ type: 'call_join', channel });
    if (ring) hush();
  }
  const leave = () => { asking = null; send({ type: 'call_leave' }); };
  delegate('call', {
    start: (el) => start(el.dataset.channel),
    accept: (el) => { const { channel } = el.dataset; start(channel); if (!state.room?.game) openChat(channel); },
    decline: (el) => { quiet.add(live.get(el.dataset.channel)?.code); send({ type: 'call_decline', channel: el.dataset.channel }); hush(); },
    open: (el) => openChat(el.dataset.channel),
    leave,
  });

  /* ---------- Tin từ máy chủ ---------- */
  function receive(msg) {
    if (msg.type === 'call_state') {
      const before = live.get(msg.channel);
      if (msg.people.length) live.set(msg.channel, msg); else { live.delete(msg.channel); quiet.delete(msg.code); }
      const inside = msg.people.some((p) => p.id === meId());
      if (ring?.channel === msg.channel && (!msg.people.length || inside)) hush();
      // Hội đông người nên không đổ chuông, chỉ hiện dấu đang gọi trong danh sách
      if (!before && msg.people.length && !inside && msg.by !== meId() && !msg.channel.startsWith('clan:') && !quiet.has(msg.code) && Date.now() - msg.startedAt < RING_MS + 60_000) startRing(msg.channel, msg.by);
      paint();
      if (state.dockPanel === 'chat') render();
      return;
    }
    if (msg.type === 'call_joined') {
      const again = mine?.code === msg.code;
      asking = null;
      mine = { channel: msg.channel, code: msg.code };
      tune();
      if (!again) voice().talk(); // vào cuộc gọi là để nói, nên mở mic luôn
    } else if (msg.type === 'call_left') {
      if (msg.why === 'refused' || !mine || msg.channel === mine.channel) {
        if (msg.message || WHY[msg.why]) notify(msg.message || WHY[msg.why]);
        if (msg.why !== 'refused' || asking) { mine = msg.why === 'refused' ? mine : null; asking = null; tune(); }
      }
    }
    paint();
    render();
  }

  /** Dải cuộc gọi ở đầu khung chat của kênh: ai đang ở trong, vào hoặc gác máy. */
  function strip(channel) {
    const call = live.get(channel);
    if (!call) return '';
    const inside = mine?.channel === channel;
    return `<div class="cl-strip ${inside ? 'is-in' : ''}">${faces(call.people, 5)}<p><b>${inside ? 'Đang trong cuộc gọi' : call.people.length > 1 ? `${call.people.length} người đang nói chuyện` : `${esc(call.people[0].displayName)} đang gọi`}</b><small>${statusOf(call)}</small></p>
      ${inside ? `${knobs}<button type="button" class="cl-end" data-call="leave">Gác máy</button>` : `<button type="button" class="pg-btn is-main" ${attrs({ 'data-call': 'start', 'data-channel': channel })}>Vào</button>`}</div>`;
  }
  /** Nút gọi ở đầu khung chat. Kênh đang có cuộc gọi thì dải bên dưới đã có nút Vào. */
  const callButton = (channel, off = '') => (live.has(channel) ? '' : `<button type="button" class="pg-btn is-chip cl-start" ${attrs({ 'data-call': 'start', 'data-channel': channel, disabled: Boolean(off), title: off || 'Gọi thoại' })}>${icon('phone', 24)}<span>Gọi</span></button>`);

  return {
    receive, tune, strip, callButton, paint,
    countIn: (channel) => live.get(channel)?.people.length || 0,
    /** Vừa nối lại máy chủ: vào lại đúng cuộc gọi đang dở. */
    relink() { live.clear(); if (mine) send({ type: 'call_join', channel: mine.channel }); paint(); },
    reset() { live.clear(); mine = null; asking = null; hush(); },
  };
}
