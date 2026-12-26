/**
 * Đường tiếng dự phòng: khi hai máy không nối thẳng được (WARP, 4G, mạng công ty), tiếng đi qua máy chủ game.
 *
 * Người nói cắt tiếng thành gói 40 ms, nén Opus (WebCodecs) hoặc μ-law 16 kHz cho máy không có bộ nén, chỉ gửi lúc đang nói.
 * Máy chủ (server/src/voice.js) chuyển đúng tới những ai cần. Người nghe giải nén rồi phát qua bộ đệm chống giật.
 * Gói đi: [0xA1][cờ][số thứ tự 2 byte] tiếng. Gói về: [0xA1][cờ][mã người nói 4 byte][số thứ tự 2 byte] tiếng.
 */
const MARK = 0xa1;
const OPUS = 1;
const END = 2;
const RATE = 48000;
const BLOCK = 1920;
const TAIL = 20; // im thêm chừng này khối (0,8 giây) mới coi là ngừng nói
const OPUS_CONFIG = { codec: 'opus', sampleRate: RATE, numberOfChannels: 1 };

export const rmsOf = (x) => { let s = 0; for (let i = 0; i < x.length; i += 1) s += x[i] * x[i]; return Math.sqrt(s / (x.length || 1)); };

/** Nhận ra giọng nói so với tiếng nền của chính mic đó, nên mic nhỏ tiếng vẫn nháy và quạt kêu đều thì không. */
export function createEar({ least = 0.0035, times = 2.6 } = {}) {
  let floor = 0.002;
  return (level) => {
    const talk = level > Math.max(least, floor * times);
    floor += (level - floor) * (level < floor ? 0.25 : 0.004);
    floor = Math.min(0.012, Math.max(0.0002, floor));
    return talk;
  };
}

/* ---------- μ-law 16 kHz ---------- */
const toUlaw = (x) => {
  const out = new Uint8Array(Math.floor(x.length / 3));
  for (let i = 0; i < out.length; i += 1) {
    const s = Math.max(-1, Math.min(1, (x[i * 3] + x[i * 3 + 1] + x[i * 3 + 2]) / 3));
    const m = Math.round((Math.log1p(255 * Math.abs(s)) / Math.log(256)) * 127);
    out[i] = s < 0 ? 127 - m : 128 + m;
  }
  return out;
};
const ULAW = Float32Array.from({ length: 256 }, (_, b) => {
  const m = (b < 128 ? 127 - b : b - 128) / 127;
  return ((b < 128 ? -1 : 1) * (256 ** m - 1)) / 255;
});
const fromUlaw = (bytes, prev) => {
  const out = new Float32Array(bytes.length * 3);
  let a = prev;
  for (let i = 0; i < bytes.length; i += 1) {
    const b = ULAW[bytes[i]];
    for (let k = 0; k < 3; k += 1) out[i * 3 + k] = a + ((b - a) * (k + 1)) / 3;
    a = b;
  }
  return out;
};

const WORKLET = '/features/voice-worklet.js?v=20270131w';
export const addWorklet = (ctx) => (ctx.lbReady ??= ctx.audioWorklet.addModule(WORKLET));

/** Máy này đi đường dự phòng được không, và nén kiểu gì. */
export async function relaySkill() {
  if (!('AudioWorkletNode' in globalThis)) return null;
  try {
    const [e, d] = await Promise.all([AudioEncoder.isConfigSupported({ ...OPUS_CONFIG, bitrate: 48_000 }), AudioDecoder.isConfigSupported(OPUS_CONFIG)]);
    if (e.supported && d.supported) return 'opus';
  } catch { /* chưa có WebCodecs */ }
  return 'ulaw';
}

/** Phía nói. `push(khối)` nhận tiếng từ mic; `feed` cho biết đang có ai cần nghe đường này và cần kiểu nén nào. */
export function createTalker({ send }) {
  let feed = { opus: false, ulaw: false };
  let encoder = null;
  let clock = 0;
  let seq = 0;
  let quiet = TAIL + 1;
  let ear = createEar();
  let before = []; // giữ hai khối ngay trước khi cất tiếng để không mất đầu câu

  function frame(flags, bytes) {
    const out = new Uint8Array(4 + (bytes?.length || 0));
    out[0] = MARK;
    out[1] = flags;
    out[2] = seq >> 8;
    out[3] = seq & 255;
    seq = (seq + 1) & 0xffff;
    if (bytes) out.set(bytes, 4);
    send(out);
  }
  function openEncoder() {
    encoder = new AudioEncoder({
      output: (chunk) => { const b = new Uint8Array(chunk.byteLength); chunk.copyTo(b); frame(OPUS, b); },
      error: () => { encoder = null; },
    });
    encoder.configure({ ...OPUS_CONFIG, bitrate: 48_000, opus: { frameDuration: 40_000, application: 'voip' } });
  }
  function ship(pcm) {
    if (feed.opus) {
      if (!encoder || encoder.state === 'closed') openEncoder();
      const data = new AudioData({ format: 'f32-planar', sampleRate: RATE, numberOfFrames: pcm.length, numberOfChannels: 1, timestamp: clock, data: pcm });
      clock += Math.round((pcm.length / RATE) * 1e6);
      encoder.encode(data);
      data.close();
    }
    if (feed.ulaw) frame(0, toUlaw(pcm));
  }
  return {
    get wanted() { return feed.opus || feed.ulaw; },
    setFeed(next) { feed = { opus: Boolean(next?.opus), ulaw: Boolean(next?.ulaw) }; quiet = TAIL + 1; before = []; },
    push(pcm) {
      const talk = ear(rmsOf(pcm));
      if (!feed.opus && !feed.ulaw) return;
      if (talk) {
        if (quiet >= TAIL) before.forEach(ship);
        quiet = 0;
      } else if (quiet < TAIL) quiet += 1;
      if (quiet < TAIL) { ship(pcm); before = []; return; }
      if (quiet === TAIL) {
        quiet += 1;
        encoder?.flush?.().catch(() => {}).then(() => { if (feed.opus) frame(OPUS | END); });
        if (feed.ulaw) frame(END);
      }
      before = [...before.slice(-1), pcm];
    },
    reset() { try { encoder?.close(); } catch { /* đã đóng */ } encoder = null; before = []; quiet = TAIL + 1; ear = createEar(); },
  };
}

/** Phía nghe. Mỗi người nói một đường riêng, cùng đổ ra một loa. */
export function createListener({ onBlocked }) {
  let ctx = null;
  let volume = null;
  let sink = '';
  let gain = 1;
  let still = null; // lần cuối thấy đồng hồ của phần phát nhích
  const lines = new Map(); // mã người nói -> đường tiếng
  const loud = new Map(); // mã người nói -> âm lượng riêng 0 tới 1

  async function open() {
    if (!ctx) {
      ctx = new (globalThis.AudioContext || globalThis.webkitAudioContext)({ sampleRate: RATE, latencyHint: 'interactive' });
      volume = ctx.createGain();
      volume.gain.value = gain;
      volume.connect(ctx.destination);
      if (sink) setSink(sink);
    }
    await addWorklet(ctx);
    if (ctx.state === 'suspended') { // chưa ai chạm vào trang thì trình duyệt không cho phát
      ctx.resume().catch(() => {});
      setTimeout(() => ctx?.state === 'suspended' && onBlocked(), 300);
    }
    return ctx;
  }
  async function setSink(id) {
    sink = id;
    if (ctx?.setSinkId && (ctx.sinkId || '') !== id) await ctx.setSinkId(id);
  }
  function line(sid) {
    let l = lines.get(sid);
    if (l) return l;
    l = { level: 0, at: 0, wait: 0, prev: 0, node: null, early: [], decoder: null };
    lines.set(sid, l);
    open().then(() => {
      if (lines.get(sid) !== l) return;
      l.node = new AudioWorkletNode(ctx, 'lb-play', { numberOfInputs: 0, outputChannelCount: [1] });
      l.node.port.onmessage = ({ data }) => { l.level = data.level; l.wait = data.wait; };
      l.gain = ctx.createGain(); l.gain.gain.value = loud.get(sid) ?? 1; l.node.connect(l.gain); l.gain.connect(volume);
      l.early.splice(0).forEach((x) => l.node.port.postMessage(x));
    }).catch(() => {});
    return l;
  }
  const play = (l, x) => (l.node ? l.node.port.postMessage(x) : l.early.length < 50 && l.early.push(x));
  function decode(l, bytes, seq) {
    if (!l.decoder || l.decoder.state === 'closed') {
      l.decoder = new AudioDecoder({
        output: (data) => {
          const pcm = new Float32Array(data.numberOfFrames);
          data.copyTo(pcm, { planeIndex: 0, format: 'f32-planar' });
          data.close();
          play(l, pcm);
        },
        error: () => { l.decoder = null; },
      });
      l.decoder.configure(OPUS_CONFIG);
    }
    l.decoder.decode(new EncodedAudioChunk({ type: 'key', timestamp: seq * 40_000, data: bytes }));
  }
  return {
    /** Một gói tiếng từ máy chủ. Trả về mã người nói. */
    take(buffer) {
      const b = new Uint8Array(buffer);
      if (b[0] !== MARK || b.length < 8) return 0;
      const sid = new DataView(buffer).getUint32(2);
      const l = line(sid);
      l.at = performance.now();
      const body = b.subarray(8);
      if (body.length) {
        if (b[1] & OPUS) decode(l, body, (b[6] << 8) | b[7]);
        else { const pcm = fromUlaw(body, l.prev); l.prev = pcm[pcm.length - 1]; play(l, pcm); }
      }
      if (b[1] & END) {
        if (l.decoder?.state === 'configured') l.decoder.flush().catch(() => {}).then(() => play(l, 'end'));
        else play(l, 'end');
      }
      return sid;
    },
    drop(sid) {
      const l = lines.get(sid);
      if (!l) return;
      lines.delete(sid);
      l.node?.port.postMessage('stop');
      l.node?.disconnect(); l.gain?.disconnect();
      try { l.decoder?.close(); } catch { /* đã đóng */ }
    },
    level: (sid) => lines.get(sid)?.level || 0,
    wait: (sid) => lines.get(sid)?.wait || 0,
    setVolume(v) { gain = v; if (volume) volume.gain.value = v; },
    /** Âm lượng riêng của một người nói. */
    setLine(sid, v) { loud.set(sid, v); const g = lines.get(sid)?.gain; if (g) g.gain.value = v; },
    setSink,
    /** Loa hay tai nghe vừa đổi mà phần phát đứng hình (máy vẫn báo đang chạy): bỏ đi dựng lại, gói tiếng kế tiếp tự mở đường mới. */
    check(now) {
      if (!ctx || !lines.size) { still = null; return; }
      if (ctx.state !== 'running') { if (ctx.state !== 'closed') ctx.resume().catch(() => {}); still = null; return; }
      if (!still || still.t !== ctx.currentTime) { still = { t: ctx.currentTime, at: now }; return; }
      if (now - still.at > 1500) { still = null; this.close(); }
    },
    resume: () => ctx?.resume().catch(() => {}),
    open,
    get out() { return volume; },
    close() { for (const sid of [...lines.keys()]) this.drop(sid); if (ctx) { ctx.close().catch(() => {}); ctx = null; volume = null; } },
  };
}
