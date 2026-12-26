/**
 * Kênh thoại trong bàn và trong cuộc gọi (features/calls.js): tai nghe (nghe cả kênh) và mic (nói cho cả kênh).
 *
 * Tiếng đi thẳng giữa các máy bằng WebRTC. Máy chủ (server/src/voice.js) giữ danh sách ai đang nghe, ai mở mic
 * và chuyển lời chào kết nối. Hai máy chỉ nối với nhau khi ít nhất một bên mở mic.
 *
 * Giữ tiếng tốt trên mọi máy:
 *  - Tắt mic là trả hẳn micro cho máy, nên tai nghe Bluetooth và điện thoại quay lại chất lượng nghe bình thường.
 *  - Mỗi kết nối có sẵn một đường tiếng hai chiều, bật tắt mic chỉ thay nguồn, không phải nối lại.
 *  - Khử vọng, khử ồn, tự cân âm lượng của máy; Giọng được làm to đều và rõ trước khi gửi (voice-polish.js). Opus 64 kbps có dự phòng gói rơi và nghỉ khi im lặng.
 *  - Mạng đổi (Wi-Fi sang 4G) hay micro bị rút ra thì tự nối lại.
 *  - Không nối thẳng được trong hơn một giây (WARP, 4G, mạng công ty) thì nghe qua máy chủ (voice-relay.js), nối thẳng được lại thì về đường thẳng.
 */
import { addWorklet, createEar, createListener, createTalker, relaySkill, rmsOf } from './voice-relay.js?v=20270131w';
import { createPolish } from './voice-polish.js?v=20270131w';
import { createVoiceWave } from './voice-wave.js?v=20270131w';

const PREF = 'tb_voice_on';
const CHECK_MS = 140;
const GRACE_MS = 800; // chờ nối thẳng chừng này rồi mới đi vòng
const STALE_MS = 3000; // nối rồi mà chừng này không có gói tiếng nào thì coi như hỏng
const VIRTUAL = /sonar|virtual|cable|voicemeeter|stereo mix|hands-free/i;

/** Yêu cầu bên kia mã hóa tiếng nói: một kênh, có bù gói rơi, im lặng thì gần như không gửi gì. */
export const tuneOpus = (sdp) => {
  const pt = /a=rtpmap:(\d+) opus\/48000/i.exec(sdp)?.[1];
  if (!pt) return sdp;
  const want = { minptime: 10, useinbandfec: 1, usedtx: 1, stereo: 0, maxplaybackrate: 48000, maxaveragebitrate: 64000 };
  const line = new RegExp(`a=fmtp:${pt} ([^\\r\\n]*)`);
  const now = Object.fromEntries((line.exec(sdp)?.[1] || '').split(';').map((x) => x.trim().split('=')).filter((x) => x[0]));
  const out = `a=fmtp:${pt} ${Object.entries({ ...now, ...want }).map(([k, v]) => `${k}=${v}`).join(';')}`;
  return line.test(sdp) ? sdp.replace(line, out) : sdp.replace(new RegExp(`(a=rtpmap:${pt} [^\\r\\n]*)`), `$1\r\n${out}`);
};

/** iPhone không cho trang web đổi âm lượng, chỉ tắt tiếng được. */
const canLoud = (() => { const a = new Audio(); a.volume = 0.5; return a.volume === 0.5; })();
const V = new URL(import.meta.url).searchParams.get('v') || '';
const face = (name) => `<img class="pg-ico" src="/assets/platform/icons/${name}.png?v=${V}" width="24" height="24" alt="" />`;
/** Hai nút nghe và mic. Hình tai nghe: tools/packs/speaker.mjs. Trạng thái do `paint()` cập nhật tại chỗ. */
export const voiceButtons = (cls = '') => [['on', 'hp', 'Tai nghe'], ['mic', 'mic', 'Mic']].map(([what, ico, label]) => `
  <button type="button" class="${cls} v-btn" data-voice="${what}" aria-pressed="false" aria-label="${label}">${face(`${ico}_on`)}${face(`${ico}_off`)}</button>`).join('');

export function createVoice({ api, send, sendSound = () => {}, notify, setting, onDevices = () => {}, nameOf = () => 'Một người', personOf = (id) => id, styleOf, onChange, onMic }) {
  const me = { on: localStorage.getItem(PREF) !== '0', mic: false, busy: false };
  let room = null; // { code, youId }
  let rights = { hear: true, speak: true };
  let members = new Map(); // id -> { sid, mic }
  const peers = new Map(); // id -> Peer
  const muted = new Set(); // người mình tự tắt tiếng
  /** Âm lượng riêng của từng người, 0 tới 100, chỉ trên máy này. Nhớ theo người chứ không theo ghế nên ván sau vẫn giữ. */
  const own = (() => { try { return JSON.parse(localStorage.getItem('tb_voice_people')) || {}; } catch { return {}; } })();
  const loudOf = (id) => own[personOf(id)] ?? 100;
  function setLoud(id, v) {
    const n = Math.max(0, Math.min(100, Math.round(v / 10) * 10)); const who = personOf(id);
    delete own[who]; if (n !== 100) own[who] = n; // mới chỉnh thì nằm cuối, đầy thì bỏ người cũ nhất
    for (const k of Object.keys(own).slice(0, -80)) delete own[k];
    try { localStorage.setItem('tb_voice_people', JSON.stringify(own)); } catch { /* chặn lưu trữ thì chỉ giữ trong trang này */ }
    peers.get(id)?.tune(); tuneOut(); paint();
  }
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
  /** Mức lọc ồn và làm rõ giọng đang chọn, đúng dạng bộ xử lý giọng cần. */
  const tone = () => ({ noise: (Number(setting('noiseLevel')) || 0) / 100, boost: setting('micPolish') !== 'off' });
  const wants = (plain = false) => {
    const clean = !plain && tone().noise > 0;
    const id = setting('micDeviceId');
    return { channelCount: 1, echoCancellation: true, autoGainControl: true, noiseSuppression: clean, sampleRate: { ideal: 48000 }, sampleSize: { ideal: 16 }, ...(clean ? { voiceIsolation: true } : {}), ...(id && id !== 'default' ? { deviceId: { exact: id } } : {}) };
  };
  const MIC_ERROR = {
    NotAllowedError: 'Trình duyệt đang chặn micro. Hãy cho phép micro ở biểu tượng cạnh địa chỉ trang.',
    NotFoundError: 'Không tìm thấy micro trên máy này.',
    NotReadableError: 'Micro đang được ứng dụng khác dùng.',
  };

  /** Mic đang chọn không mở được (rút ra, Bluetooth bận) thì thử mic mặc định, rồi tới từng mic còn lại, mic thật trước mic ảo. */
  async function grabMic({ plain = false } = {}) {
    if (!navigator.mediaDevices?.getUserMedia) throw Object.assign(new Error(), { name: 'Insecure' });
    const base = wants(plain); // plain: chưa lọc gì, để thu thử rồi so
    const get = (deviceId) => navigator.mediaDevices.getUserMedia({ audio: { ...base, deviceId }, video: false });
    let first;
    // Vừa rời bàn đã gọi riêng: máy cần một nhịp mới nhả mic cũ, nên bận thì chờ rồi thử lại, đừng bỏ cuộc ngay
    for (const wait of [0, 250, 500, 900]) {
      if (wait) await new Promise((r) => setTimeout(r, wait));
      try { return await get(base.deviceId); } catch (err) { first = err; }
      if (!['NotReadableError', 'AbortError', 'TrackStartError'].includes(first.name)) break;
    }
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

  let muteTold = 0;
  let polish = null; // bộ xử lý giọng của mic đang mở
  /**
   * Chuyển từ bàn sang cuộc gọi: giữ micro thêm vài giây thay vì trả rồi xin lại ngay, vì mỗi lần như vậy tai nghe Bluetooth phải đổi chế độ, dễ rớt.
   * Trong lúc giữ thì mic bị khóa tiếng và không nối với ai (`outTrack` rỗng). Không dùng tới thì trả hẳn cho máy.
   */
  let parked = null;
  function park() { for (const t of mic.getTracks()) t.enabled = false; clearTimeout(parked); parked = setTimeout(() => { parked = null; if (!me.mic && !me.busy) { closeMic(); route(); paint(); } }, 3000); }
  function unpark() {
    if (!parked || !mic) return false; clearTimeout(parked); parked = null; const t = mic.getAudioTracks()[0];
    if (t.readyState !== 'live' || t.muted || micAsk !== JSON.stringify(wants())) return false;
    t.enabled = true; for (const p of peers.values()) p.send(outTrack()); takeSound(); return true;
  }
  let micAsk = ''; let homeMic = ''; // mic đang mở được xin thế nào; mic mặc định của máy lúc đó là mic nào
  const homeNow = async () => (await navigator.mediaDevices.enumerateDevices().catch(() => [])).find((d) => d.kind === 'audioinput' && d.deviceId === 'default')?.groupId || '';
  const outTrack = () => (mic && !parked ? polish?.track || mic.getAudioTracks()[0] : null);
  async function openMic() {
    if (unpark()) return;
    const ask = JSON.stringify(wants());
    const stream = await grabMic();
    closeMic();
    mic = stream; micAsk = ask; homeNow().then((id) => { homeMic = id; });
    const track = stream.getAudioTracks()[0];
    track.contentHint = 'speech';
    track.addEventListener('ended', micEnded); // rút tai nghe, có cuộc gọi đến
    for (const name of ['mute', 'unmute']) track.addEventListener(name, () => { if (mic === stream) onChange?.(); }); // máy tạm giữ mic lúc trang ở nền
    // Điện thoại hay giữ mic một nhịp rồi trả lại (có thông báo, đổi loa). Chỉ báo khi mất hẳn, và không báo lại trong một phút
    track.addEventListener('mute', () => setTimeout(() => { if (mic !== stream || !track.muted || document.hidden || !me.mic || Date.now() - muteTold < 60_000) return; muteTold = Date.now(); notify('Máy đang tạm giữ mic. Nếu bên kia không nghe thấy, hãy tắt rồi bật lại mic.'); }, 3000));
    try {
      polish = createPolish(stream, { tune: tone, onSwap: (t) => { if (mic === stream) for (const p of peers.values()) p.send(t); } });
      const { ctx, source } = polish;
      const node = ctx.createAnalyser();
      node.fftSize = 4096;
      source.connect(node);
      const own = ctx.createAnalyser(); own.fftSize = 4096; // tiếng đã lọc, đúng thứ người khác nghe: sóng của mình chỉ nhảy khi mình nói
      meter = { ctx, node, own, source, buf: new Float32Array(4096), since: performance.now(), peak: 0 };
      await Promise.race([polish.ready, new Promise((r) => setTimeout(r, 700))]);
      wire(meter);
      takeSound();
    } catch { meter = null; }
    for (const p of peers.values()) p.send(outTrack());
  }
  const micEnded = () => reopenMic({ ended: true });
  function closeMic() {
    clearTimeout(parked); parked = null;
    if (!mic) return;
    for (const t of mic.getTracks()) { t.removeEventListener('ended', micEnded); t.stop(); }
    mic = null;
    polish?.close();
    polish = null;
    if (meter && meter.ctx.state !== 'closed') meter.ctx.close().catch(() => {});
    meter = null;
    talker.reset();
    for (const p of peers.values()) p.send(null);
  }
  /** Nối phần đo và phần gửi qua máy chủ vào tiếng đang gửi đi: đã xử lý, hoặc tiếng gốc khi người chơi tắt cả hai mục. */
  function wire(m) {
    const from = polish?.tap || m.source;
    for (const to of [m.own, m.takeNode]) if (to && to.lbFrom !== from) { to.lbFrom?.disconnect(to); from.connect(to); to.lbFrom = from; }
  }
  /** Chỉ lấy tiếng khi đang có người cần nghe qua máy chủ. */
  async function takeSound() {
    const m = meter;
    if (!m || m.take || !talker.wanted) return;
    m.take = true;
    try {
      await addWorklet(m.ctx);
      await polish?.ready;
      if (meter !== m) return;
      const node = new AudioWorkletNode(m.ctx, 'lb-take', { numberOfOutputs: 0, channelCount: 1, channelCountMode: 'explicit' });
      node.port.onmessage = ({ data }) => { m.flow = performance.now(); if (me.mic && meter === m) talker.push(data); };
      m.takeNode = node;
      wire(m);
    } catch { m.take = false; }
  }
  /**
   * Mic có thật sự hỏng không. Im không có nghĩa là hỏng: người ta chưa nói, và bộ lọc ồn trả về im tuyệt đối khi không có giọng.
   * Vì vậy chỉ xét trên máy tính (điện thoại không có mic ảo hay công tắc rời), chỉ khi có người đang nghe, và chỉ kết luận khi tiếng gốc
   * chưa lọc là số 0 tròn trĩnh suốt ba giây: mic thật luôn có tiếng nền. Mic nào từng có tiếng thì thôi hẳn. Mỗi mic nhắc nhiều nhất một lần.
   */
  const MIC_OK = 'tb_mic_ok';
  const okMics = new Set((localStorage.getItem(MIC_OK) || '').split('|').filter(Boolean));
  const toldMics = new Set();
  const micKey = () => micName().replace(/\|/g, ' ') || 'mic';
  function heardMic() { const k = micKey(); if (okMics.has(k)) return; okMics.add(k); localStorage.setItem(MIC_OK, [...okMics].slice(-8).join('|')); }
  async function checkSilent(m) {
    const k = micKey(); const phone = document.documentElement.dataset.device === 'mobile' || navigator.maxTouchPoints > 1;
    if (phone || okMics.has(k) || toldMics.has(k) || ![...members.keys()].some((id) => id !== room?.youId)) return;
    const id = mic?.getAudioTracks()[0]?.getSettings().deviceId; let peak = 0; let raw = null;
    try {
      raw = await navigator.mediaDevices.getUserMedia({ audio: { deviceId: { exact: id }, echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
      const node = m.ctx.createAnalyser(); node.fftSize = 2048; m.ctx.createMediaStreamSource(raw).connect(node); const buf = new Float32Array(2048);
      for (let i = 0; i < 38 && peak === 0; i += 1) { await new Promise((r) => setTimeout(r, 80)); node.getFloatTimeDomainData(buf); for (const x of buf) peak = Math.max(peak, Math.abs(x)); }
    } catch { return; } finally { raw?.getTracks().forEach((t) => t.stop()); }
    if (meter !== m || !me.mic || m.peak > 0.0006) return;
    if (peak > 0) return void heardMic();
    toldMics.add(k);
    notify(`${micName() || 'Mic này'} chưa có tiếng. Xem lại công tắc mic, hoặc chọn mic khác trong Cài đặt.`);
  }
  /** Mic đang bật mà tiếng không chảy nữa (máy giữ mic lúc thoát ra ngoài, có cuộc gọi tới, tai nghe đang đổi chế độ): mở lại mic. Tai nghe Bluetooth cần vài giây mới xong, nên đừng vội. */
  let stuckAt = 0; let clock = { t: -1, at: 0 };
  function checkFlow(now) {
    const t = mic?.getAudioTracks()[0]; if (!me.mic || !t || document.hidden || me.busy || reopening) { stuckAt = 0; return; }
    if (meter.ctx.currentTime !== clock.t) clock = { t: meter.ctx.currentTime, at: now }; // đồng hồ đứng yên là phần xử lý bị treo, dù vẫn báo đang chạy
    const dry = t.muted || now - clock.at > 1500 || t.readyState !== 'live' || meter.ctx.state !== 'running' || (meter.takeNode && talker.wanted && now - (meter.flow || meter.since) > 2500);
    if (!dry) { stuckAt = 0; return; }
    stuckAt ||= now; if (now - stuckAt < (t.muted ? 5000 : 2000)) return;
    stuckAt = 0; reopenMic();
  }
  let reopening = false; let opened = []; // các lần tự mở lại trong một phút qua
  /** Tự mở lại mic. Mở mic làm tai nghe Bluetooth đổi chế độ, đổi chế độ lại sinh ra lý do mở mic: nên càng nhiều lần thì càng giãn ra. */
  async function reopenMic({ now = false, ended = false } = {}) {
    if (!me.mic || reopening) return;
    reopening = true;
    opened = opened.filter((at) => Date.now() - at < 60_000); const wait = now ? 0 : [400, 1500, 5000, 12_000][Math.min(3, opened.length)]; if (wait) await new Promise((r) => setTimeout(r, wait));
    const t = mic?.getAudioTracks()[0]; if (!me.mic || (ended && t?.readyState === 'live' && !t.muted)) { reopening = false; return; } // trong lúc chờ người chơi đã tắt mic, hoặc mic đã tự khỏe lại
    opened.push(Date.now());
    try { await openMic(); } catch (err) { micOff(MIC_ERROR[err.name] || 'Micro vừa bị ngắt.'); }
    reopening = false;
    paint();
  }
  /** Nơi nào người chơi đang mở mic mà bị ngắt không phải do họ bấm: quay lại thì tự mở lại, trong vòng mười phút. */
  const wish = new Map(); let lostMic = false;
  async function restore() {
    const at = room && wish.get(room.code); if (!at || me.mic || me.busy || document.hidden || relinking) return;
    wish.delete(room.code); lostMic = false; if (Date.now() - at > 600_000) return;
    if (!me.on) { me.on = true; localStorage.setItem(PREF, '1'); announce(); }
    await toggleMic(); if (me.mic) notify('Mic của bạn đã bật lại.');
  }
  /** Tạm ngưng vì máy hay thanh thông báo, không phải người chơi tắt trong trang. */
  function hold() { if (me.mic && room) { wish.set(room.code, Date.now()); lostMic = true; } }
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
      this.audio.addEventListener('pause', () => setTimeout(() => this.wake(), 400)); // tai nghe rớt thì điện thoại tự dừng tiếng, mình thì chỉ tắt tiếng chứ không dừng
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
        this.send(outTrack());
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
          await this.send(outTrack());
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
        Object.assign(p.encodings[0], { maxBitrate: peers.size > 4 ? 40_000 : 64_000, priority: 'high', networkPriority: 'high' });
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
      this.audio.volume = Math.max(0, Math.min(1, ((Number.isFinite(rawVol) ? rawVol : 100) / 100) * (loudOf(this.id) / 100)));
      const out = outNow();
      if (this.audio.setSinkId && (this.audio.sinkId || 'default') !== out) this.audio.setSinkId(out === 'default' ? '' : out).catch(() => { this.audio.setSinkId('').catch(() => {}); sinkLost(); });
    }
    wake() { if (peers.get(this.id) === this && this.audio.paused && this.audio.srcObject) play(this.audio); }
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
  let sinkTold = false; let sinks = null; // các loa máy đang có, biết sau lần cắm rút đầu tiên
  /** Loa nên dùng lúc này: loa đã chọn nếu còn cắm, không thì loa của máy. Cắm lại thì tự về loa đã chọn. */
  const outNow = () => { const want = setting('speakerDeviceId') || 'default'; return want !== 'default' && sinks && !sinks.has(want) ? 'default' : want; };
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
    for (const [id, m] of members) listener.setLine(m.sid, loudOf(id) / 100);
    const out = outNow();
    listener.setSink(out === 'default' ? '' : out).catch(() => { listener.setSink('').catch(() => {}); sinkLost(); });
  }
  const volume = () => { const v = Number(setting('voiceVolume')); return Math.max(0, Math.min(1, (Number.isFinite(v) ? v : 100) / 100)); };

  const talkingNow = new Set();
  /** Độ to lúc này của một người, chỉ tính khi họ thật sự đang nói. */
  function levelNow(id) {
    if (!talkingNow.has(id)) return 0;
    if (id !== room?.youId) return viaServer(id) ? listener.level(members.get(id)?.sid) : peers.get(id)?.level() || 0;
    if (!meter) return 0;
    meter.own.getFloatTimeDomainData(meter.buf);
    return rmsOf(meter.buf.subarray(-1400));
  }
  const wave = createVoiceWave({ level: levelNow, styleOf });
  const lastLoud = new Map();
  const ears = new Map();
  const earOf = (id) => ears.get(id) || ears.set(id, createEar()).get(id);
  function meterTick() {
    const now = performance.now();
    const mark = (id, level) => { if (earOf(id)(level)) lastLoud.set(id, now); };
    for (const [id, m] of members) if (m.mic && id !== room?.youId) mark(id, viaServer(id) ? listener.level(m.sid) : peers.get(id)?.level() || 0);
    routeSound(now);
    listener.check(now);
    if (meter && room) {
      if (meter.ctx.state !== 'running') polish?.revive();
      checkFlow(now);
      meter.node.getFloatTimeDomainData(meter.buf);
      meter.level = rmsOf(meter.buf);
      meter.peak = Math.max(meter.peak, meter.level);
      meter.own.getFloatTimeDomainData(meter.buf);
      meter.level = rmsOf(meter.buf);
      mark(room.youId, meter.level);
      if (meter.peak > 0.002 && !meter.fine) { meter.fine = true; heardMic(); }
      if (!meter.checked && meter.ctx.state === 'running' && now - meter.since > 8000) { meter.checked = true; if (meter.peak < 0.0006) checkSilent(meter); }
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
    for (const el of document.querySelectorAll('.ear[data-ear]')) paintPerson(el);
    for (const el of document.querySelectorAll('[data-voice-id]')) {
      const m = members.get(el.dataset.voiceId);
      el.classList.toggle('v-on', Boolean(m)); // đang mở loa nghe
      el.classList.toggle('v-mic', Boolean(m?.mic));
      el.classList.toggle('v-talk', Boolean(m?.mic) && talkingNow.has(el.dataset.voiceId));
      el.classList.toggle('v-mute', muted.has(el.dataset.voiceId));
      el.classList.toggle('v-wait', ['wait', 'old'].includes(linkOf(el.dataset.voiceId)));
    }
    wave.sync([...members].filter(([, m]) => m.mic).map(([id]) => ({ id, tone: muted.has(id) ? 'mute' : ['wait', 'old'].includes(linkOf(id)) ? 'wait' : 'talk' })));
  }

  const EARS = { mic: 'Đang mở mic', on: 'Chỉ nghe, không mở mic', off: 'Đang tắt loa' };
  const earsOf = (id) => { const m = members.get(id); return m ? (m.mic ? 'mic' : 'on') : 'off'; };
  /** Một dòng chỉnh tiếng của một người: đang mở gì, tắt tiếng, âm lượng. `src`: ảnh, bỏ trống thì không vẽ. */
  function personRow(id, name, src = '') {
    const safe = String(id).replace(/[^\w-]/g, ''); const n = loudOf(id); const off = muted.has(id); const e = earsOf(id); const text = String(name).replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
    const bar = canLoud ? `<span class="st-vol" role="group" aria-label="Âm lượng của ${text}"><button type="button" data-ear-by="-10" aria-label="Nhỏ lại">−</button><button type="button" class="st-meter" data-ear-bar aria-label="Âm lượng ${text}">${Array.from({ length: 10 }, (_, i) => `<i class="${i < n / 10 ? 'is-on' : ''}"></i>`).join('')}</button><button type="button" data-ear-by="10" aria-label="To lên">+</button><output>${n}%</output></span>` : '';
    return `<div class="ear ${off ? 'is-off' : ''}" data-ear="${safe}" data-key="ear-${safe}" data-ears="${e}">${src ? `<img src="${src.replace(/"/g, '')}" alt="" />` : ''}<span class="ear-who"><b>${src ? text : 'Âm lượng'}</b><small>${EARS[e]}</small></span><button type="button" class="ear-mute ${off ? 'is-on' : ''}" data-voice-mute="${safe}" title="Chỉ tắt trên máy của bạn">${face(off ? 'mic_off' : 'mic_on')}<span data-mute-text>${muteLabel(id)}</span></button>${bar}</div>`;
  }
  /** Cập nhật dòng đang hiện mà không phải vẽ lại cả bảng. */
  function paintPerson(el) {
    const id = el.dataset.ear; const n = loudOf(id); const e = earsOf(id); const off = muted.has(id);
    el.dataset.ears = e; el.classList.toggle('is-off', off); el.querySelector('.ear-who small').textContent = EARS[e];
    const btn = el.querySelector('.ear-mute'); btn.classList.toggle('is-on', off); btn.querySelector('[data-mute-text]').textContent = muteLabel(id); const img = btn.querySelector('img'); const want = img.src.replace(/mic_(on|off)/, off ? 'mic_off' : 'mic_on'); if (img.src !== want) img.src = want;
    el.querySelectorAll('.st-meter i').forEach((x, i) => x.classList.toggle('is-on', i < n / 10)); const out = el.querySelector('output'); if (out) out.textContent = `${n}%`;
  }
  document.addEventListener('click', (e) => {
    const row = e.target.closest?.('[data-ear]'); if (!row) return; const id = row.dataset.ear;
    const by = e.target.closest('[data-ear-by]'); if (by) return void setLoud(id, loudOf(id) + Number(by.dataset.earBy));
    const bar = e.target.closest('[data-ear-bar]'); if (bar && e.detail) { const r = bar.getBoundingClientRect(); setLoud(id, Math.max(10, Math.ceil(((e.clientX - r.left) / r.width) * 10) * 10)); }
  });

  async function toggleOn() {
    asked = true;
    if (!supported && !skill) return notify('Trình duyệt này không có thoại.');
    if (blocked) return unblock();
    me.on = !me.on;
    localStorage.setItem(PREF, me.on ? '1' : '0');
    if (!me.on && me.mic) { wish.delete(room?.code); return micOff(); }
    announce();
    paint();
  }
  /** Bật hay tắt nghe từ bên ngoài trang (thanh thông báo, màn khóa). Tắt nghe là tắt luôn mic. */
  function setOn(yes) {
    if (me.on === yes) return;
    me.on = yes;
    localStorage.setItem(PREF, yes ? '1' : '0');
    if (!yes && (me.mic || mic)) return micOff();
    announce();
    sync();
  }
  /** Tắt mở mic mà không trả micro cho máy: trang đang ở nền thì điện thoại không cho mở lại micro. */
  function softMic(yes) {
    const track = mic?.getAudioTracks()[0];
    if (!track || me.mic === yes) return;
    track.enabled = yes;
    me.mic = yes;
    announce();
    paint();
  }
  /** Quay lại trang: mic đã tắt từ thông báo thì giờ mới trả hẳn micro. */
  function settleMic() { if (!me.mic && mic && !me.busy && !parked) { closeMic(); route(); paint(); } }
  async function toggleMic() {
    if (me.busy) return;
    asked = true;
    if (me.mic) { wish.delete(room?.code); return micOff(); } // tự tay tắt thì không tự bật lại
    if (!supported && !skill) return notify('Trình duyệt này không có thoại.');
    me.busy = true;
    paint();
    const code = room?.code;
    try {
      await openMic();
      if (room?.code !== code) closeMic(); // rời bàn trong lúc chờ cho phép
      else { me.on = true; me.mic = true; localStorage.setItem(PREF, '1'); route(); announce(); onMic?.(); }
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
    polish?.revive(); listener.resume(); restore();
    if (me.mic && (mic?.getAudioTracks()[0]?.readyState !== 'live' || mic.getAudioTracks()[0].muted)) reopenMic({ now: true });
    for (const p of peers.values()) if (p.audio.paused && p.audio.srcObject) play(p.audio);
  });
  /* Cắm, rút tai nghe: danh sách trong Cài đặt đổi theo, mic đang "theo máy" thì chuyển sang mic mới của máy. */
  let plugged = null;
  navigator.mediaDevices?.addEventListener?.('devicechange', () => {
    clearTimeout(plugged);
    plugged = setTimeout(afterPlug, 700);
    clearTimeout(settled); settled = setTimeout(afterPlug, 3500); // Bluetooth mất vài giây mới đổi xong, xem lại lần nữa
  });
  let settled = null;
  async function afterPlug() {
    onDevices();
    const all = await navigator.mediaDevices.enumerateDevices().catch(() => []);
    const outs = all.filter((d) => d.kind === 'audiooutput'); if (outs.length) sinks = new Set(outs.map((d) => d.deviceId));
    sinkTold = false; wake();
    if (!me.mic || !mic) return;
    const pick = setting('micDeviceId') || 'default'; const has = mic.getAudioTracks()[0]?.getSettings();
    if (pick !== 'default') { if (has?.deviceId !== pick && all.some((d) => d.kind === 'audioinput' && d.deviceId === pick)) reopenMic(); return; } // mic đã chọn vừa cắm lại
    const home = all.find((d) => d.kind === 'audioinput' && d.deviceId === 'default')?.groupId;
    if (home && homeMic && home !== homeMic) { homeMic = home; reopenMic(); } // máy vừa đổi mic mặc định. So với lần trước chứ không so với mic đang mở, nếu không sẽ mở đi mở lại mãi
  }
  /** Phát lại mọi đường tiếng đang bị máy dừng, và đưa về đúng loa. */
  function wake() { listener.resume(); tuneOut(); polish?.revive(); for (const p of peers.values()) { p.tune(); p.wake(); } }
  globalThis.addEventListener('online', () => { for (const p of peers.values()) { p.tries = 0; p.reconnect(); } });

  let relinking = false; // đã nối lại máy chủ, chưa được trả lại bàn
  let giveUp = null;
  let loading = null;
  async function loadIce() {
    loading ??= Promise.all([api('/api/voice/config').then((r) => { ice = r.iceServers || []; }, () => { ice = []; }), relaySkill().then((s) => { skill = s; })]);
    await loading;
  }

  return {
    paint, setOn, softMic, settleMic, hold, restore, wake,
    /** Có đang thật sự ở trong thoại không, để giữ trang chạy nền. `stuck`: máy đang tạm giữ mic. */
    live() {
      const inside = Boolean(room && members.has(room.youId)) || relinking;
      const others = [...members].filter(([id]) => id !== room?.youId);
      const track = mic?.getAudioTracks()[0];
      return { live: Boolean(room && me.on && inside && (me.mic || others.length || relinking)), on: me.on, mic: me.mic, canMic: Boolean(track), stuck: Boolean(me.mic && track?.muted), others: others.map(([id]) => id) };
    },
    supported,
    /** Mic theo đúng lựa chọn trong Cài đặt, cho phần ghi âm (voice-note.js). Ai mở thì người đó đóng. */
    openMic: grabMic,
    micError: (err) => MIC_ERROR[err?.name] || (err?.name === 'Insecure' ? 'Mic chỉ dùng được khi mở trang bằng https.' : 'Chưa mở được micro.'),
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
        if (me.mic) { wish.set(room?.code, Date.now()); lostMic = true; micOff(document.hidden ? '' : 'Mất kết nối nên mic tạm tắt. Có mạng lại sẽ tự bật.'); }
      }, document.hidden ? 60_000 : 20_000);
    },
    /** Vào bàn, đổi bàn, rời bàn (null). Đang mở mic ở bàn mà sang cuộc gọi rồi quay lại đúng bàn đó thì mic mở lại như cũ. */
    enter(code, youId) {
      if (!relinking && room?.code === code && room?.youId === youId) return;
      relinking = false;
      clearTimeout(giveUp);
      const moved = room?.code !== code;
      if (moved && room) { if (me.mic) wish.set(room.code, Date.now()); else if (!lostMic) wish.delete(room.code); }
      room = code ? { code, youId } : null;
      members = new Map();
      want = '';
      need.clear();
      talker.setFeed(null);
      if (moved) { listener.close(); known.clear(); talkingNow.clear(); }
      if (moved && me.mic) { me.mic = false; if (code) park(); else { closeMic(); route(); } }
      sync();
      if (room) loadIce().then(() => { announce(); sync(); restore(); });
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
    tone,
    /** Đổi mức lọc ồn lúc đang nói: chỉnh ngay trong bộ xử lý. Chỉ khi bật hoặc tắt hẳn mới phải mở lại mic, vì phần lọc của máy đi theo. */
    retone() {
      if (!mic) return; // So với lần xin mic chứ không so với máy trả lời: có tai nghe không lọc ồn được, so kiểu kia là cứ chỉnh một nấc lại mở mic một lần
      if (micAsk !== JSON.stringify(wants()) && me.mic) return void reopenMic({ now: true });
      polish?.retune(); if (meter) wire(meter);
    },
    retune(reopen = false) {
      sinkTold = false;
      for (const p of peers.values()) p.tune();
      tuneOut();
      if (reopen && me.mic) reopenMic({ now: true });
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
    personRow, loudOf,
    /** Chạy các ô xem thử sóng trong cửa hàng. */
    demoWaves: () => wave.demo(),
    stats: () => [...members].filter(([id]) => id !== room?.youId).map(([id, m]) => ({ id, mic: m.mic, link: linkOf(id), state: peers.get(id)?.pc.connectionState || '', level: viaServer(id) ? listener.level(m.sid) : peers.get(id)?.level() || 0, wait: viaServer(id) ? listener.wait(m.sid) : 0 })),
    /** Cho phần kiểm tra loa và mic (voice-check.js). */
    grabMic, micName, listener, state: () => ({ ...me, name: micName(), level: meter?.level || 0, room: Boolean(room), blocked }), config: async () => { await loadIce(); return { ice, skill }; },
  };
}
