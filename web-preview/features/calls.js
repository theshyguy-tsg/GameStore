/**
 * Gọi thoại trong tin riêng, nhóm và hội.
 *
 * Tiếng do voice.js lo, y như thoại ở bàn chơi. Mỗi lúc chỉ có một kênh thoại: đang gọi thì nghe cuộc gọi, gác máy thì về lại bàn đang ngồi.
 * Thanh gọi nhỏ nằm ngoài khung vẽ của app nên đi theo mọi màn: sảnh, phòng chờ, trong trận.
 * Ngoài trận thì cuộc gọi mở thành phòng gọi toàn màn hình (`#call-room`), thu nhỏ lại là về thanh gọi. Trong trận chỉ có thanh gọi.
 *   data-call="start|leave|open|chat|small|accept|decline"  data-channel="dm:<người> | group:<id> | clan:<id>"
 * Máy chủ: server/src/social/calls.js. Kiểu dáng: themes/social.css
 */
import { glyph } from './call-glyphs.js?v=20270131w';
import { attrs, delegate, esc } from './page-kit.js?v=20270131w';
import { createRinger } from './ringer.js?v=20270131w';

const RING_MS = 40_000;
const WHY = { missed: 'Chưa ai bắt máy.', declined: 'Người kia đang bận.', moved: 'Cuộc gọi đã chuyển sang máy khác của bạn.', left: '' };

export function createCalls({ state, send, voice, render, notify, sfx, alertUser, avatarSrc, meId, titleOf, openChat, isGuest, openAuth, backToTable, tableName, pairTone, faceIdOf = () => '', ringVolume, ringVibrate }) {
  const live = new Map(); // kênh -> { people, by, startedAt, answeredAt, code }
  let mine = null; // { channel, code }: cuộc gọi mình đang ở trong
  let asking = null; // kênh vừa bấm gọi, chờ máy chủ
  let ring = null; // { channel, by, until }
  const quiet = new Set(); // mã cuộc gọi đã bấm Để sau
  let bell = null;
  const ringer = createRinger({ volume: ringVolume, vibrate: ringVibrate });
  let big = false; // đang mở phòng gọi toàn màn hình
  let answer = null; // { channel, until }: bấm Nghe từ thông báo, chờ máy chủ báo cuộc gọi

  const timeOf = (call) => { const s = Math.max(0, Math.floor((Date.now() - call.answeredAt) / 1000)); return `${s >= 3600 ? `${Math.floor(s / 3600)}:` : ''}${String(Math.floor(s / 60) % 60).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; };
  const statusOf = (call) => (call.answeredAt ? `<time data-call-time="${call.answeredAt}">${timeOf(call)}</time>` : 'Đang gọi…');
  const faces = (people, max = 4) => `<span class="cl-faces">${people.slice(0, max).map((p) => `<i class="${p.lost ? 'is-lost' : ''}" data-voice-id="${esc(p.id)}" title="${esc(p.displayName)}"><img src="${esc(avatarSrc(p.avatarId))}" alt="${esc(p.displayName)}" /></i>`).join('')}${people.length > max ? `<b>+${people.length - max}</b>` : ''}</span>`;
  const knobOn = `<button type="button" class="cl-knob v-btn" data-voice="on" aria-label="Tai nghe">${glyph('ear')}${glyph('ear_off')}</button>`;
  const knobMic = `<button type="button" class="cl-knob v-btn" data-voice="mic" aria-label="Mic">${glyph('mic')}${glyph('mic_off')}</button>`;
  const knobs = knobOn + knobMic;

  /** Thoại đang thuộc về đâu: cuộc gọi trước, rồi tới bàn đang ngồi. Mọi nơi vào ra bàn đều gọi hàm này. */
  function tune() {
    if (mine) voice().enter(mine.code, meId());
    else voice().enter(state.room?.roomCode || null, state.room?.youId);
  }

  /* ---------- Thanh gọi và chuông ---------- */
  const bar = Object.assign(document.createElement('div'), { id: 'call-bar', hidden: true });
  const card = Object.assign(document.createElement('div'), { id: 'call-ring', hidden: true });
  const hall = Object.assign(document.createElement('div'), { id: 'call-room', hidden: true });
  document.body.append(hall, bar, card);
  let drawn = '';
  /** Ra sảnh mà vẫn giữ ghế: thoại của bàn chạy tiếp, nút tai nghe và mic nằm ở thanh này. */
  function tableBar() {
    const r = state.room;
    if (mine || !r || !state.roomMinimized) return '';
    const people = r.players.filter((p) => !p.isBot && p.id !== r.youId).map((p) => ({ id: p.id, displayName: p.name, avatarId: p.avatarId, lost: p.link === 'lost' }));
    const { on, mic, others } = voice()?.live() || { others: [] };
    const say = !people.length ? 'Chưa có ai khác' : !on ? 'Đang tắt tiếng' : !others.length ? 'Chưa ai mở loa' : mic ? `Đang nói với ${others.length} người` : `${others.length} người đang nghe`;
    return `
      <button type="button" class="cl-open" data-call="table" aria-label="Về bàn">${people.length ? faces(people, 3) : ''}<span><b>Bàn ${esc(tableName(r.gameId))}</b><small>${say}</small></span></button>
      ${knobs}<button type="button" class="cl-back" data-call="table">Về bàn</button>`;
  }
  /** Phòng gọi: mặt người to giữa màn, các nút trong tầm ngón cái. */
  function callRoom(call) {
    if (!call || !big || (state.room?.game && !state.roomMinimized)) return '';
    const dm = mine.channel.startsWith('dm:');
    const others = call.people.filter((p) => p.id !== meId());
    const tone = pairTone?.(mine.channel) || '';
    const peer = dm ? others[0] || { id: mine.channel.slice(3), displayName: titleOf(mine.channel), avatarId: faceIdOf(mine.channel.slice(3)) } : null;
    const list = dm ? [peer] : call.people;
    return `
      <div class="cv-in ${tone ? `is-${tone}` : ''} ${call.answeredAt ? 'is-live' : 'is-ringing'}" role="dialog" aria-label="Phòng gọi ${esc(titleOf(mine.channel))}">
        <button type="button" class="cv-small" data-call="small" aria-label="Thu nhỏ cuộc gọi"></button>
        <div class="cv-faces" data-n="${Math.min(9, list.length)}">${list.map((p) => `<figure class="${p.lost ? 'is-lost' : ''}"><span data-voice-id="${esc(p.id)}"><img src="${esc(avatarSrc(p.avatarId))}" alt="" /></span>${dm ? '' : `<figcaption>${esc(p.id === meId() ? 'Bạn' : p.displayName)}</figcaption>`}</figure>`).join('')}</div>
        <div class="cv-who"><b>${esc(titleOf(mine.channel))}</b><small>${call.answeredAt ? statusOf(call) : dm ? 'Đang đổ chuông…' : 'Chờ mọi người vào…'}</small></div>
        <div class="cv-acts"><span>${knobOn}<small>Nghe</small></span><span>${knobMic}<small>Mic</small></span><span><button type="button" class="cl-knob" ${attrs({ 'data-call': 'chat', 'data-channel': mine.channel, 'aria-label': 'Nhắn tin' })}>${glyph('chat')}</button><small>Nhắn tin</small></span><span><button type="button" class="cl-knob cv-end" data-call="leave" aria-label="Gác máy">${glyph('down')}</button><small>Gác máy</small></span></div>
      </div>`;
  }
  let hallDrawn = '';
  function paint() {
    // Thanh gọi đứng ở đâu: sảnh, phòng chờ hay bàn chơi. Chỗ hẹp thì chỉ còn mặt người, mic và nút gác máy
    document.documentElement.dataset.callAt = state.room && !state.roomMinimized ? (state.room.game ? 'match' : 'wait') : 'hub';
    const call = mine && live.get(mine.channel);
    const html = call ? `
      <button type="button" class="cl-open" ${attrs({ 'data-call': 'open', 'data-channel': mine.channel, 'aria-label': 'Mở phòng gọi' })}>${faces(call.people, 3)}<span><b>${esc(titleOf(mine.channel))}</b><small>${statusOf(call)}</small></span></button>
      ${knobs}<button type="button" class="cl-end" data-call="leave" aria-label="Gác máy">${glyph('down')}<span>Gác máy</span></button>` : tableBar();
    const room = callRoom(call);
    const bare = room.replace(/<time.*?<\/time>/g, '');
    if (bare !== hallDrawn) { hallDrawn = bare; hall.innerHTML = room; hall.hidden = !room; voice()?.paint(); }
    const from = ring && live.get(ring.channel);
    const caller = from?.people.find((p) => p.id === ring.by) || from?.people[0];
    const isDm = ring?.channel.startsWith('dm:');
    card.className = isDm ? `is-dm ${pairTone?.(ring.channel) ? `is-${pairTone(ring.channel)}` : ''}` : '';
    const ringHtml = caller ? `
      <span class="cl-pulse"><img src="${esc(avatarSrc(caller.avatarId))}" alt="" /></span>
      <span class="cl-who"><b>${esc(isDm ? caller.displayName : titleOf(ring.channel))}</b><small>${isDm ? 'đang gọi cho bạn' : `${esc(caller.displayName)} mở cuộc gọi nhóm`}</small></span>
      <button type="button" class="pg-btn is-main" ${attrs({ 'data-call': 'accept', 'data-channel': ring.channel })}>${glyph('phone')}<span>${isDm ? 'Nghe' : 'Vào'}</span></button>
      <button type="button" class="pg-btn" ${attrs({ 'data-call': 'decline', 'data-channel': ring.channel })}>${glyph('down')}<span>${isDm ? 'Từ chối' : 'Để sau'}</span></button>` : '';
    // Chuông: có người gọi tới, hay mình đang chờ bên kia bắt máy (chỉ tin riêng; gọi nhóm thì mọi người vào dần)
    ringer.set(caller ? 'in' : call && !call.answeredAt && mine.channel.startsWith('dm:') ? 'out' : '');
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
    const ding = () => { if (!ring || Date.now() > ring.until || !live.has(ring.channel)) return hush(); };
    clearInterval(bell);
    bell = setInterval(ding, 1000);
    const who = live.get(channel).people.find((p) => p.id === by)?.displayName || titleOf(channel);
    alertUser?.(`${who} đang gọi`, channel.startsWith('dm:') ? 'Chạm để nghe máy' : `Cuộc gọi nhóm ${titleOf(channel)}.`, { tag: `call:${by}`, channel });
    paint();
  }

  /* ---------- Việc người chơi bấm ---------- */
  function start(channel) {
    if (isGuest()) return openAuth();
    if (mine?.channel === channel) return;
    asking = channel;
    big = true;
    send({ type: 'call_join', channel });
    if (ring) hush();
  }
  const leave = () => { asking = null; send({ type: 'call_leave' }); };
  delegate('call', {
    start: (el) => start(el.dataset.channel),
    accept: (el) => { const { channel } = el.dataset; start(channel); },
    decline: (el) => { quiet.add(live.get(el.dataset.channel)?.code); send({ type: 'call_decline', channel: el.dataset.channel }); hush(); },
    open: () => { if (state.room?.game && !state.roomMinimized) return openChat(mine.channel); big = true; return paint(); },
    chat: (el) => { big = false; openChat(el.dataset.channel); paint(); },
    small: () => { big = false; paint(); },
    table: () => backToTable(),
    leave,
  });

  /* ---------- Tin từ máy chủ ---------- */
  function receive(msg) {
    if (msg.type === 'call_state') {
      const before = live.get(msg.channel);
      if (before && !before.answeredAt && msg.answeredAt && mine?.channel === msg.channel) ringer.joined();
      if (msg.people.length) live.set(msg.channel, msg); else { live.delete(msg.channel); quiet.delete(msg.code); }
      const inside = msg.people.some((p) => p.id === meId());
      if (ring?.channel === msg.channel && (!msg.people.length || inside)) hush();
      if (answer?.channel === msg.channel && msg.people.length && !inside && Date.now() < answer.until) { answer = null; start(msg.channel); return paint(); }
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
      if (mine && msg.channel === mine.channel && msg.why !== 'moved') ringer.ended();
      if (msg.why === 'refused' || !mine || msg.channel === mine.channel) {
        if (msg.message || WHY[msg.why]) notify(msg.message || WHY[msg.why]);
        if (msg.why !== 'refused' || asking) { mine = msg.why === 'refused' ? mine : null; asking = null; if (!mine) big = false; tune(); }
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
  const callButton = (channel, off = '') => (live.has(channel) ? '' : `<button type="button" class="pg-btn is-chip cl-start cl-call" ${attrs({ 'data-call': 'start', 'data-channel': channel, disabled: Boolean(off), title: off || 'Gọi thoại' })}>${glyph('phone')}<span>Gọi</span></button>`);

  return {
    receive, tune, strip, callButton, paint,
    /** Đang nói chuyện ở đâu, với ai: cho thông báo lúc trang ở nền. */
    where() {
      const call = mine && live.get(mine.channel);
      const others = voice()?.live().others || [];
      if (call) return { title: `Cuộc gọi ${titleOf(mine.channel)}`, names: call.people.filter((p) => p.id !== meId()).map((p) => p.displayName) };
      const r = state.room;
      return { title: r ? `Bàn ${tableName(r.gameId)}` : 'Tụ Bàn', names: (r?.players || []).filter((p) => others.includes(p.id)).map((p) => p.name) };
    },
    /** Bấm Nghe trên thông báo: vào cuộc gọi ngay khi máy chủ báo nó còn đổ chuông. */
    answerSoon(channel) { answer = { channel, until: Date.now() + 20_000 }; if (live.has(channel)) { answer = null; start(channel); } },
    countIn: (channel) => live.get(channel)?.people.length || 0,
    /** Vừa nối lại máy chủ: vào lại đúng cuộc gọi đang dở. */
    relink() { live.clear(); if (mine) send({ type: 'call_join', channel: mine.channel }); paint(); },
    reset() { live.clear(); mine = null; asking = null; hush(); },
  };
}
