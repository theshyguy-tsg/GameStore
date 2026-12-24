/**
 * Kênh thoại trong bàn và trong cuộc gọi (features/calls.js): tai nghe (nghe cả kênh) và mic (nói cho cả kênh).
 *
 * Tiếng đi thẳng giữa các máy bằng WebRTC. Máy chủ (server/src/voice.js) giữ danh sách ai đang nghe, ai mở mic
 * và chuyển lời chào kết nối. Hai máy chỉ nối với nhau khi ít nhất một bên mở mic.
 *
 * Giữ tiếng tốt trên mọi máy:
 *  - Tắt mic là trả hẳn micro cho máy, nên tai nghe Bluetooth và điện thoại quay lại chất lượng nghe bình thường.
 *  - Mỗi kết nối có sẵn một đường tiếng hai chiều, bật tắt mic chỉ thay nguồn, không phải nối lại.
 *  - Khử vọng, khử ồn, tự cân âm lượng của máy; Opus 32 kbps có dự phòng gói rơi và nghỉ khi im lặng.
 *  - Mạng đổi (Wi-Fi sang 4G) hay micro bị rút ra thì tự nối lại.
 *  - Không nối thẳng được trong hơn một giây (WARP, 4G, mạng công ty) thì nghe qua máy chủ (voice-relay.js), nối thẳng được lại thì về đường thẳng.
 */
import { addWorklet, createEar, createListener, createTalker, relaySkill, rmsOf } from './voice-relay.js?v=20270128a';
import { createVoiceWave } from './voice-wave.js?v=20270128a';

const PREF = 'tb_voice_on';
const CHECK_MS = 140;
const GRACE_MS = 800; // chờ nối thẳng chừng này rồi mới đi vòng
const STALE_MS = 3000; // nối rồi mà chừng này không có gói tiếng nào thì coi như hỏng
const VIRTUAL = /sonar|virtual|cable|voicemeeter|stereo mix|hands-free/i;

/** Yêu cầu bên kia mã hóa tiếng nói: một kênh, có bù gói rơi, im lặng thì gần như không gửi gì. */
export const tuneOpus = (sdp) => {
  const pt = /a=rtpmap:(\d+) opus\/48000/i.exec(sdp)?.[1];
  if (!pt) return sdp;
  const want = { minptime: 10, useinbandfec: 1, usedtx: 1, stereo: 0, maxaveragebitrate: 32000 };
  const line = new RegExp(`a=fmtp:${pt} ([^\\r\\n]*)`);
  const now = Object.fromEntries((line.exec(sdp)?.[1] || '').split(';').map((x) => x.trim().split('=')).filter((x) => x[0]));
  const out = `a=fmtp:${pt} ${Object.entries({ ...now, ...want }).map(([k, v]) => `${k}=${v}`).join(';')}`;
  return line.test(sdp) ? sdp.replace(line, out) : sdp.replace(new RegExp(`(a=rtpmap:${pt} [^\\r\\n]*)`), `$1\r\n${out}`);
};

const face = (name) => `<img class="pg-ico" src="/assets/platform/icons/${name}.png" width="24" height="24" alt="" />`;
/** Hai nút tai nghe và mic. Trạng thái do `paint()` cập nhật tại chỗ. */
export const voiceButtons = (cls = '') => [['on', 'hp', 'Tai nghe'], ['mic', 'mic', 'Mic']].map(([what, ico, label]) => `
  <button type="button" class="${cls} v-btn" data-voice="${what}" aria-pressed="false" aria-label="${label}">${face(`${ico}_on`)}${face(`${ico}_off`)}</button>`).join('');

export function createVoice({ api, send, sendSound = () => {}, notify, setting, onDevices = () => {}, nameOf = () => 'Một người', onChange }) {
  const me = { on: localStorage.getItem(PREF) !== '0', mic: false, busy: false };
  let room = null; // { code, youId }
  let rights = { hear: true, speak: true };
  let members = new Map(); // id -> { sid, mic }
  const peers = new Map(); // id -> Peer
  const muted = new Set(); // người mình tự tắt tiếng
  let mic = null; // MediaStream đang mở
  let meter = null; // đo tiếng của chính mình
  let ice = null;
  let timer = null;
  let asked = false; // người chơi vừa tự bấm, nên phải trả lời nếu bị từ chối
  let blocked = false; // trình duyệt chưa cho phát tiếng, chờ một chạm

  const muteLabel = (id) => (muted.has(id) ? 'Nghe lại' : 'Tắt tiếng');
  const supported = 'RTCPeerConnection' in globalThis;
  let skill = null; // đi vòng qua máy chủ được không: 'opus' | 'ulaw' | null
  const talker = createTalker({ send: sendSound });
  const listener = createListener({ onBlocked: () => { blocked = true; paint(); } });
  const need = new Map(); // id -> lúc bắt đầu không nghe được đường thẳng
  let want = ''; // danh sách đang xin nghe qua máy chủ, dạng chữ để so
  const viaServer = (id) => want.split(' ').includes(id);
  const announce = () => room && send({ type: 'voice_state', on: me.on && (supported || Boolean(skill)), mic: me.mic, can: skill });

  /* ---------- Micro ---------- */
  const wants = () => {
    const clean = setting('noiseSuppression') !== 'off';
    const id = setting('micDeviceId');
    return { channelCount: 1, echoCancellation: true, autoGainControl: true, noiseSuppression: clean, ...(clean ? { voiceIsolation: true } : {}), ...(id && id !== 'default' ? { deviceId: { exact: id } } : {}) };
  };
  const MIC_ERROR = {
    NotAllowedError: 'Trình duyệt đang chặn micro. Hãy cho phép micro ở biểu tượng cạnh địa chỉ trang.',
    NotFoundError: 'Không tìm thấy micro trên máy này.',
    NotReadableError: 'Micro đang được ứng dụng khác dùng.',
  };

  /** Mic đang chọn không mở được (rút ra, Bluetooth bận) thì thử mic mặc định, rồi tới từng mic còn lại, mic thật trước mic ảo. */
  async function grabMic() {
    if (!navigator.mediaDevices?.getUserMedia) throw Object.assign(new Error(), { name: 'Insecure' });
    const base = wants();
    const get = (deviceId) => navigator.mediaDevices.getUserMedia({ audio: { ...base, deviceId }, video: false });
    let first;
    try { return await get(base.deviceId); } catch (err) { first = err; }
    if (['NotAllowedError', 'SecurityError'].includes(first.name)) throw first;
    const rest = (await navigator.mediaDevices.enumerateDevices().catch(() => [])).filter((d) => d.kind === 'audioinput' && d.deviceId && d.deviceId !== 'communications' && d.deviceId !== base.deviceId?.exact);
    rest.sort((a, b) => VIRTUAL.test(a.label) - VIRTUAL.test(b.label));
    for (const d of rest) {
      try {
        const stream = await get({ exact: d.deviceId });
        notify(`Mic đang chọn không mở được, đang dùng ${micName(stream)}.`);
        return stream;
      } catch { /* thử mic kế */ }
    }
    throw first;
  }
  /** Tên mic, bỏ chữ "Mặc định - " trình duyệt thêm vào đầu và mã phần cứng ở cuối. */
  const micName = (stream = mic) => {
    const track = stream?.getAudioTracks()[0];
    const label = track?.label || '';
    const byDefault = ['default', 'communications'].includes(track?.getSettings().deviceId);
    return (byDefault ? label.replace(/^[^-]{2,24} - /, '') : label).replace(/ \([0-9a-f]{4}:[0-9a-f]{4}\)$/, '');
  };

  async function openMic() {
    const stream = await grabMic();
    closeMic();
    mic = stream;
    const track = stream.getAudioTracks()[0];
    track.contentHint = 'speech';
    track.addEventListener('ended', reopenMic); // rút tai nghe, có cuộc gọi đến
    track.addEventListener('mute', () => { if (mic === stream && !document.hidden) notify('Mic vừa bị tắt tiếng ở máy hoặc trên tai nghe.'); });
    try {
      const ctx = new (globalThis.AudioContext || globalThis.webkitAudioContext)();
      const node = ctx.createAnalyser();
      node.fftSize = 4096;
      const source = ctx.createMediaStreamSource(stream);
      source.connect(node);
      meter = { ctx, node, source, buf: new Float32Array(4096), since: performance.now(), peak: 0 };
      takeSound();
    } catch { meter = null; }
    for (const p of peers.values()) p.send(track);
  }
  function closeMic() {
    if (!mic) return;
    for (const t of mic.getTracks()) { t.removeEventListener('ended', reopenMic); t.stop(); }
    mic = null;
    meter?.ctx.close().catch(() => {});
    meter = null;
    talker.reset();
    for (const p of peers.values()) p.send(null);
  }
  /** Chỉ lấy tiếng thô khi đang có người cần nghe qua máy chủ. */
  async function takeSound() {
    const m = meter;
    if (!m || m.take || !talker.wanted) return;
    m.take = true;
    try {
      await addWorklet(m.ctx);
      if (meter !== m) return;
      const node = new AudioWorkletNode(m.ctx, 'lb-take', { numberOfOutputs: 0, channelCount: 1, channelCountMode: 'explicit' });
      node.port.onmessage = ({ data }) => { if (me.mic && meter === m) talker.push(data); };
      m.source.connect(node);
      m.takeNode = node;
    } catch { m.take = false; }
  }
  /** Mic mở được nhưng im tuyệt đối (mic ảo không có nguồn, công tắc trên tai nghe): nghe thử tiếng gốc chưa lọc rồi mới kết luận. */
  async function checkSilent(m) {
    const id = mic?.getAudioTracks()[0]?.getSettings().deviceId;
    const name = micName();
    let peak = 0;
    try {
      const raw = await navigator.mediaDevices.getUserMedia({ audio: { deviceId: { exact: id }, echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
      const node = m.ctx.createAnalyser();
      node.fftSize = 2048;
      m.ctx.createMediaStreamSource(raw).connect(node);
      const buf = new Float32Array(2048);
      for (let i = 0; i < 12; i += 1) { await new Promise((r) => setTimeout(r, 80)); node.getFloatTimeDomainData(buf); peak = Math.max(peak, rmsOf(buf)); }
      raw.getTracks().forEach((t) => t.stop());
    } catch { return; }
    if (meter === m && peak < 0.0002) notify(`${name || 'Mic này'} đang im hoàn toàn. Hãy bật công tắc mic trên tai nghe, hoặc chọn mic khác ở Cài đặt, mục Thoại.`);
  }
  let reopening = false;
  async function reopenMic() {
    if (!me.mic || reopening) return;
    reopening = true;
    try { await openMic(); } catch (err) { micOff(MIC_ERROR[err.name] || 'Micro vừa bị ngắt.'); }
    reopening = false;
    paint();
  }
  function micOff(why = '') {
    me.mic = false;
    closeMic();
    route();
    announce();
    if (why) notify(why);
    paint();
  }
  /** iPhone: mở mic thì dùng đường tiếng cuộc gọi, tắt mic thì trả về đường nghe thường. */
  function route() {
    if ('audioSession' in navigator) navigator.audioSession.type = me.mic ? 'play-and-record' : 'auto';
  }

  /* ---------- Từng kết nối ---------- */
  class Peer {
    constructor(id, sid) {
      this.id = id;
      this.sid = sid;
      this.leads = room.youId < id; // một bên gọi, bên kia chỉ trả lời, nên không bao giờ gọi trùng
      this.waiting = [];
      this.pc = new RTCPeerConnection({ iceServers: ice, bundlePolicy: 'max-bundle' });
      this.audio = new Audio();
      this.audio.autoplay = true;
      this.audio.playsInline = true;
      this.audio.hidden = true;
      document.body?.appendChild(this.audio);
      this.pc.onicecandidate = (e) => e.candidate && this.say({ candidate: e.candidate.toJSON() });
      this.pc.ontrack = (e) => {
        this.receiver = e.receiver;
        this.audio.srcObject = new MediaStream([e.track]);
        this.tune();
        play(this.audio);
      };
      this.pc.onconnectionstatechange = () => {
        clearTimeout(this.retry);
        const s = this.pc.connectionState;
        if (s === 'failed') this.reconnect();
        else if (s === 'disconnected') this.retry = setTimeout(() => this.reconnect(), 3000);
        else if (s === 'connected') { this.tries = 0; this.heard = performance.now(); }
        paint();
      };
      if (this.leads) {
        this.lane = this.pc.addTransceiver('audio', { direction: 'sendrecv' });
        this.send(mic?.getAudioTracks()[0] || null);
        this.offer();
      }
    }
    say(data) { send({ type: 'voice_signal', to: this.id, data }); }
    async offer(options) {
      await this.pc.setLocalDescription(await this.pc.createOffer(options));
      this.say({ description: this.pc.localDescription.toJSON() });
    }
    async hear({ description, candidate, again }) {
      if (again && this.leads) return this.offer({ iceRestart: true });
      if (description) {
        await this.pc.setRemoteDescription({ type: description.type, sdp: tuneOpus(description.sdp) });
        if (description.type === 'offer') {
          this.lane ??= this.pc.getTransceivers()[0];
          this.lane.direction = 'sendrecv';
          await this.send(mic?.getAudioTracks()[0] || null);
          await this.pc.setLocalDescription(await this.pc.createAnswer());
          this.say({ description: this.pc.localDescription.toJSON() });
        }
        for (const c of this.waiting.splice(0)) await this.pc.addIceCandidate(c).catch(() => {});
      } else if (candidate) {
        if (this.pc.remoteDescription) await this.pc.addIceCandidate(candidate).catch(() => {});
        else this.waiting.push(candidate);
      }
    }
    async send(track) {
      if (!this.lane) return;
      await this.lane.sender.replaceTrack(track).catch(() => {});
      const p = this.lane.sender.getParameters();
      if (track && p.encodings?.length) {
        Object.assign(p.encodings[0], { maxBitrate: 32_000, priority: 'high', networkPriority: 'high' });
        await this.lane.sender.setParameters(p).catch(() => {});
      }
    }
    reconnect() {
      this.tries = (this.tries || 0) + 1;
      if (this.tries > 4 || peers.get(this.id) !== this) return;
      if (this.leads) this.offer({ iceRestart: true }).catch(() => {});
      else this.say({ again: true });
    }
    tune() {
      const talking = members.get(this.id)?.mic;
      this.audio.muted = !me.on || !talking || muted.has(this.id) || viaServer(this.id);
      const rawVol = Number(setting('voiceVolume'));
      this.audio.volume = Math.max(0, Math.min(1, (Number.isFinite(rawVol) ? rawVol : 100) / 100));
      const out = setting('speakerDeviceId') || 'default';
      if (this.audio.setSinkId && (this.audio.sinkId || 'default') !== out) this.audio.setSinkId(out === 'default' ? '' : out).catch(sinkLost);
    }
    level() { return this.audio.muted ? 0 : this.receiver?.getSynchronizationSources?.()[0]?.audioLevel || 0; }
    /** Đang thật sự nhận được tiếng: đã nối và gói vẫn tới. Người nói im lặng vẫn có gói nhỏ mỗi 0,4 giây. */
    alive(now) {
      if (this.pc.connectionState !== 'connected') return false;
      if (!this.receiver?.getSynchronizationSources) return true;
      const stamp = this.receiver.getSynchronizationSources()[0]?.timestamp || 0;
      if (stamp !== this.stamp) { this.stamp = stamp; this.heard = now; }
      return now - (this.heard || 0) < STALE_MS;
    }
    close() {
      clearTimeout(this.retry);
      this.pc.onconnectionstatechange = null;
      this.pc.close();
      this.audio.srcObject = null;
      this.audio.remove();
    }
  }

  /** Loa đang chọn đã bị rút: về loa của máy, chỉ báo một lần. */
  let sinkTold = false;
  function sinkLost() {
    if (sinkTold) return;
    sinkTold = true;
    notify('Không dùng được loa đã chọn, đang phát ra loa của máy.');
  }

  /** Trình duyệt chỉ cho phát tiếng sau khi người chơi chạm vào trang. */
  function play(audio) {
    audio.play().catch((err) => {
      if (err.name !== 'NotAllowedError' || blocked) return;
      blocked = true;
      paint();
    });
  }
  function unblock() {
    if (!blocked) return;
    blocked = false;
    listener.resume();
    for (const p of peers.values()) play(p.audio);
    paint();
  }
  document.addEventListener('pointerdown', unblock);
  document.addEventListener('keydown', unblock);

  /** So danh sách của máy chủ với các kết nối đang có: thiếu thì nối, thừa thì bỏ. */
  function sync() {
    const inside = room && members.has(room.youId);
    for (const [id, p] of peers) if (!inside || members.get(id)?.sid !== p.sid) { p.close(); peers.delete(id); }
    for (const sid of known) if (![...members.values()].some((m) => m.sid === sid)) { listener.drop(sid); known.delete(sid); }
    if (inside && ice && supported) {
      for (const [id, m] of members) {
        if (id === room.youId || peers.has(id) || !(m.mic || members.get(room.youId).mic)) continue;
        if (room.youId < id) peers.set(id, new Peer(id, m.sid)); // bên kia tự dựng khi nhận lời gọi
      }
      for (const p of peers.values()) p.tune();
    }
    if (inside && (peers.size || mic || [...members.values()].some((m) => m.mic))) timer ??= setInterval(meterTick, CHECK_MS);
    else { clearInterval(timer); timer = null; }
    routeSound();
    paint();
  }

  const known = new Set(); // mã người nói đã từng nghe qua máy chủ
  /** Ai mở mic mà mình chưa nghe được đường thẳng thì xin nghe qua máy chủ. Đường thẳng êm lại một lúc mới bỏ đường vòng. */
  function routeSound(now = performance.now()) {
    const next = [];
    for (const [id, m] of members) {
      if (id === room?.youId || !m.mic || !me.on || muted.has(id)) { need.delete(id); continue; }
      const p = peers.get(id);
      if (!m.relay || !skill) { warnOld(id, m, p, now); continue; }
      const on = viaServer(id);
      if (p?.alive(now)) {
        need.delete(id);
        p.good ??= now;
        if (on && now - p.good < 1500) next.push(id);
      } else {
        if (p) p.good = null;
        if (!need.has(id)) need.set(id, now);
        if (on || p?.lost || now - need.get(id) > GRACE_MS) { next.push(id); if (p) p.lost = true; }
      }
    }
    const key = next.sort().join(' ');
    if (key === want) return;
    want = key;
    send({ type: 'voice_relay', want: next });
    tuneOut();
    for (const p of peers.values()) p.tune();
  }
  /** Người kia còn mở trang bản cũ nên không có đường dự phòng: nói rõ một lần để nhắc họ tải lại. */
  const oldTold = new Set();
  function warnOld(id, m, p, now) {
    if (p?.alive(now)) return void need.delete(id);
    if (!need.has(id)) need.set(id, now);
    if (m.relay || oldTold.has(m.sid) || now - need.get(id) < 5000) return;
    oldTold.add(m.sid);
    notify(`Chưa nghe được ${nameOf(id)} vì họ đang mở bản cũ. Hãy nhắc họ tải lại trang.`);
  }
  function tuneOut() {
    listener.setVolume(volume());
    const out = setting('speakerDeviceId') || 'default';
    listener.setSink(out === 'default' ? '' : out).catch(() => { listener.setSink('').catch(() => {}); sinkLost(); });
  }
  const volume = () => { const v = Number(setting('voiceVolume')); return Math.max(0, Math.min(1, (Number.isFinite(v) ? v : 100) / 100)); };

  const talkingNow = new Set();
  /** Độ to lúc này của một người, chỉ tính khi họ thật sự đang nói. */
  function levelNow(id) {
    if (!talkingNow.has(id)) return 0;
    if (id !== room?.youId) return viaServer(id) ? listener.level(members.get(id)?.sid) : peers.get(id)?.level() || 0;
    if (!meter) return 0;
    meter.node.getFloatTimeDomainData(meter.buf);
    return rmsOf(meter.buf.subarray(-1400));
  }
  const wave = createVoiceWave({ level: levelNow });
  const lastLoud = new Map();
  const ears = new Map();
  const earOf = (id) => ears.get(id) || ears.set(id, createEar()).get(id);
  function meterTick() {
    const now = performance.now();
    const mark = (id, level) => { if (earOf(id)(level)) lastLoud.set(id, now); };
    for (const [id, m] of members) if (m.mic && id !== room?.youId) mark(id, viaServer(id) ? listener.level(m.sid) : peers.get(id)?.level() || 0);
    routeSound(now);
    if (meter && room) {
      if (meter.ctx.state === 'suspended') meter.ctx.resume().catch(() => {});
      meter.node.getFloatTimeDomainData(meter.buf);
      meter.level = rmsOf(meter.buf);
      meter.peak = Math.max(meter.peak, meter.level);
      mark(room.youId, meter.level);
      if (!meter.checked && meter.ctx.state === 'running' && now - meter.since > 3000) { meter.checked = true; if (meter.peak < 0.0006) checkSilent(meter); }
    }
    let changed = false;
    for (const id of members.keys()) {
      const on = now - (lastLoud.get(id) ?? -1e9) < 400;
      if (on !== talkingNow.has(id)) { talkingNow[on ? 'add' : 'delete'](id); changed = true; }
    }
    if (changed) paint();
  }

  /** Đang nghe một người bằng đường nào: direct | server | wait (chưa nghe được) | old (bên kia còn bản cũ) | '' (không cần nối). */
  function linkOf(id) {
    const m = members.get(id);
    if (!m?.mic || !me.on || id === room?.youId || !members.has(room?.youId)) return '';
    if (viaServer(id)) return 'server';
    if (peers.get(id)?.alive(performance.now())) return 'direct';
    return m.relay ? 'wait' : 'old';
  }

  /* ---------- Hiện lên giao diện ---------- */
  /** Cập nhật tại chỗ, không vẽ lại bàn: nút có data-voice, ghế có data-voice-id. */
  const here = () => (room?.code.startsWith('call:') ? 'mọi người trong cuộc gọi' : 'cả bàn');
  function paint() {
    onChange?.(); // mic vừa mở hay tắt thì nhạc nền đổi theo ngay
    const inside = Boolean(room && members.has(room.youId));
    for (const el of document.querySelectorAll('[data-voice="on"]')) {
      el.setAttribute('aria-pressed', String(me.on && inside));
      el.classList.toggle('needs-tap', blocked);
      el.title = !supported ? 'Trình duyệt này không có thoại' : blocked ? 'Chạm để nghe tiếng' : me.on ? `Đang nghe ${here()}, bấm để tắt` : `Bấm để nghe ${here()}`;
    }
    for (const el of document.querySelectorAll('[data-voice="mic"]')) {
      el.setAttribute('aria-pressed', String(me.mic));
      el.setAttribute('aria-busy', String(me.busy));
      el.hidden = !rights.speak;
      el.classList.toggle('is-talking', Boolean(room) && talkingNow.has(room.youId));
      el.title = me.mic ? 'Mic đang bật, bấm để tắt' : `Bấm để nói với ${here()}`;
    }
    for (const el of document.querySelectorAll('[data-voice-id]')) {
      const m = members.get(el.dataset.voiceId);
      el.classList.toggle('v-mic', Boolean(m?.mic));
      el.classList.toggle('v-talk', Boolean(m?.mic) && talkingNow.has(el.dataset.voiceId));
      el.classList.toggle('v-mute', muted.has(el.dataset.voiceId));
      el.classList.toggle('v-wait', ['wait', 'old'].includes(linkOf(el.dataset.voiceId)));
    }
    wave.sync([...members].filter(([, m]) => m.mic).map(([id]) => ({ id, tone: muted.has(id) ? 'mute' : ['wait', 'old'].includes(linkOf(id)) ? 'wait' : 'talk' })));
  }

  async function toggleOn() {
    asked = true;
    if (!supported && !skill) return notify('Trình duyệt này không có thoại.');
    if (blocked) return unblock();
    me.on = !me.on;
    localStorage.setItem(PREF, me.on ? '1' : '0');
    if (!me.on && me.mic) return micOff();
    announce();
    paint();
  }
  async function toggleMic() {
    if (me.busy) return;
    asked = true;
    if (me.mic) return micOff();
    if (!supported && !skill) return notify('Trình duyệt này không có thoại.');
    me.busy = true;
    paint();
    const code = room?.code;
    try {
      await openMic();
      if (room?.code !== code) closeMic(); // rời bàn trong lúc chờ cho phép
      else { me.on = true; me.mic = true; localStorage.setItem(PREF, '1'); route(); announce(); }
    } catch (err) {
      notify(MIC_ERROR[err.name] || (err.name === 'Insecure' ? 'Mic chỉ dùng được khi mở trang bằng https.' : 'Chưa mở được micro.'));
    }
    me.busy = false;
    paint();
  }

  document.addEventListener('click', (e) => {
    const quiet = e.target.closest?.('[data-voice-mute]');
    if (quiet) {
      const id = quiet.dataset.voiceMute;
      muted[muted.has(id) ? 'delete' : 'add'](id);
      routeSound();
      peers.get(id)?.tune();
      (quiet.querySelector('[data-mute-text]') || quiet).textContent = muteLabel(id);
      quiet.classList.toggle('is-on', muted.has(id));
      return paint();
    }
    const what = e.target.closest?.('[data-voice]')?.dataset.voice;
    if (what === 'on') toggleOn();
    if (what === 'mic') toggleMic();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) return;
    if (me.mic && (mic?.getAudioTracks()[0]?.readyState !== 'live' || mic.getAudioTracks()[0].muted)) reopenMic();
    for (const p of peers.values()) if (p.audio.paused && p.audio.srcObject) play(p.audio);
  });
  /* Cắm, rút tai nghe: danh sách trong Cài đặt đổi theo, mic đang "theo máy" thì chuyển sang mic mới của máy. */
  let plugged = null;
  navigator.mediaDevices?.addEventListener?.('devicechange', () => {
    clearTimeout(plugged);
    plugged = setTimeout(async () => {
      onDevices();
      sinkTold = false;
      for (const p of peers.values()) p.tune();
      if (!me.mic || (setting('micDeviceId') || 'default') !== 'default') return;
      const now = (await navigator.mediaDevices.enumerateDevices().catch(() => [])).find((d) => d.kind === 'audioinput' && d.deviceId === 'default');
      if (now?.groupId && now.groupId !== mic?.getAudioTracks()[0]?.getSettings().groupId) reopenMic();
    }, 700);
  });
  globalThis.addEventListener('online', () => { for (const p of peers.values()) { p.tries = 0; p.reconnect(); } });

  let relinking = false; // đã nối lại máy chủ, chưa được trả lại bàn
  let giveUp = null;
  let loading = null;
  async function loadIce() {
    loading ??= Promise.all([api('/api/voice/config').then((r) => { ice = r.iceServers || []; }, () => { ice = []; }), relaySkill().then((s) => { skill = s; })]);
    await loading;
  }

  return {
    paint,
    supported,
    /**
     * Vừa nối lại máy chủ (chớp mạng, máy chủ khởi động lại). Mic đang mở thì giữ nguyên, chờ máy chủ trả lại bàn rồi nói tiếp.
     * Quá lâu mà không có bàn thì mới tắt, và báo cho người chơi biết.
     */
    relink() {
      if (!room) return;
      relinking = true;
      members = new Map(); // mã kênh cũ không còn dùng được, danh sách mới tới ngay sau khi vào lại
      want = '';
      need.clear();
      talker.setFeed(null);
      sync();
      clearTimeout(giveUp);
      giveUp = setTimeout(() => {
        if (!relinking) return;
        relinking = false;
        if (me.mic) micOff('Mất kết nối nên mic đã tắt. Vào lại rồi bật mic nhé.');
      }, 12_000);
    },
    /** Vào bàn, đổi bàn, rời bàn (null). */
    enter(code, youId) {
      if (!relinking && room?.code === code && room?.youId === youId) return;
      relinking = false;
      clearTimeout(giveUp);
      const moved = room?.code !== code;
      room = code ? { code, youId } : null;
      members = new Map();
      want = '';
      need.clear();
      talker.setFeed(null);
      if (moved) { listener.close(); known.clear(); talkingNow.clear(); }
      if (moved && me.mic) { me.mic = false; closeMic(); route(); }
      sync();
      if (room) loadIce().then(() => { announce(); sync(); });
    },
    async receive(msg) {
      if (msg.type === 'voice_refused') {
        if (msg.what === 'mic' && me.mic) { me.mic = false; closeMic(); route(); }
        if (msg.what === 'on') { members = new Map(); if (me.mic) { me.mic = false; closeMic(); route(); } }
        if (asked) notify(msg.message);
        return sync();
      }
      if (!room || (msg.roomCode && msg.roomCode !== room.code)) return;
      if (msg.type === 'voice_members') {
        rights = msg.rights;
        members = new Map(msg.members.map((m) => [m.id, m]));
        if (me.mic && !rights.speak) { me.mic = false; closeMic(); route(); notify('Chủ phòng đã tắt mic của người xem.'); }
        return sync();
      }
      if (msg.type === 'voice_feed') { talker.setFeed(msg); return takeSound(); }
      if (msg.type !== 'voice_signal' || !supported) return;
      await loadIce();
      let p = peers.get(msg.from);
      if (p && p.sid !== msg.sid) { p.close(); peers.delete(msg.from); p = null; }
      if (!p) {
        if (!msg.data.description && !msg.data.candidate) return;
        p = new Peer(msg.from, msg.sid);
        peers.set(msg.from, p);
        timer ??= setInterval(meterTick, CHECK_MS);
      }
      p.queue = (p.queue || Promise.resolve()).then(() => p.hear(msg.data)).catch(() => p.reconnect());
    },
    /** Cài đặt vừa đổi: đổi âm lượng và loa ngay; đổi micro hay khử ồn thì mở lại micro. */
    retune(reopen = false) {
      sinkTold = false;
      for (const p of peers.values()) p.tune();
      tuneOut();
      if (reopen && me.mic) reopenMic();
    },
    /** Gói tiếng đi vòng qua máy chủ. */
    receiveSound(buf) { if (want && me.on) { const sid = listener.take(buf); if (sid) known.add(sid); } },
    /** Mở mic nếu đang tắt. Dùng khi vừa vào cuộc gọi. */
    talk: async () => { await loadIce(); if (room && !me.mic) await toggleMic(); },
    /** `art`: HTML của hình, để vẽ thành ô có hình và chữ. */
    muteButton: (id, { cls = 'pg-btn', art = '' } = {}) => `<button type="button" class="${cls} ${muted.has(id) ? 'is-on' : ''}" data-voice-mute="${String(id).replace(/[^\w-]/g, '')}">${art}<span data-mute-text>${muteLabel(id)}</span></button>`,
    /** Danh sách micro hoặc loa. Trình duyệt chỉ cho biết tên sau khi đã cho phép micro. */
    async devices(kind) {
      const all = await navigator.mediaDevices?.enumerateDevices?.().catch(() => []) || [];
      return all.filter((d) => d.kind === kind && d.label && d.deviceId !== 'default' && d.deviceId !== 'communications').map((d) => [d.deviceId, d.label]);
    },
    stats: () => [...members].filter(([id]) => id !== room?.youId).map(([id, m]) => ({ id, mic: m.mic, link: linkOf(id), state: peers.get(id)?.pc.connectionState || '', level: viaServer(id) ? listener.level(m.sid) : peers.get(id)?.level() || 0, wait: viaServer(id) ? listener.wait(m.sid) : 0 })),
    /** Cho phần kiểm tra loa và mic (voice-check.js). */
    grabMic, micName, listener, state: () => ({ ...me, name: micName(), level: meter?.level || 0, room: Boolean(room), blocked }), config: async () => { await loadIce(); return { ice, skill }; },
  };
}
