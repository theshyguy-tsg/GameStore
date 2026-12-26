/** Chạy trong luồng âm thanh: `lb-take` lấy tiếng mic thành khối 40 ms ở 48 kHz, `lb-play` phát tiếng của một người qua bộ đệm chống giật. */
const RATE = 48000;
const BLOCK = 1920;

registerProcessor('lb-take', class extends AudioWorkletProcessor {
  constructor() {
    super();
    this.buf = new Float32Array(BLOCK);
    this.n = 0;
    this.step = sampleRate / RATE;
    this.at = 0; // vị trí đọc trong khối vào, khi máy không chạy 48 kHz
    this.last = 0;
  }
  put(v) {
    this.buf[this.n] = v;
    this.n += 1;
    if (this.n < BLOCK) return;
    this.port.postMessage(this.buf, [this.buf.buffer]);
    this.buf = new Float32Array(BLOCK);
    this.n = 0;
  }
  process([input]) {
    const x = input[0];
    if (!x) return true;
    if (this.step === 1) { for (let i = 0; i < x.length; i += 1) this.put(x[i]); return true; }
    while (this.at < x.length) {
      const i = Math.floor(this.at);
      const a = i ? x[i - 1] : this.last;
      this.put(a + (x[i] - a) * (this.at - i));
      this.at += this.step;
    }
    this.at -= x.length;
    this.last = x[x.length - 1];
    return true;
  }
});

registerProcessor('lb-play', class extends AudioWorkletProcessor {
  constructor() {
    super();
    this.queue = [];
    this.queued = 0;
    this.off = 0;
    this.goal = RATE * 0.12; // chờ có chừng này tiếng rồi mới phát; mạng giật thì tự tăng, êm thì giảm dần
    this.run = false;
    this.done = false;
    this.gain = 0;
    this.held = 0;
    this.calm = 0;
    this.sum = 0;
    this.count = 0;
    this.port.onmessage = ({ data }) => {
      if (data === 'stop') { this.dead = true; return; }
      if (data === 'end') { this.done = true; return; }
      this.done = false;
      // Trễ dồn lại sau một cơn giật: bỏ bớt khối nhỏ tiếng trước, quá trễ thì bỏ hẳn
      const late = this.queued - this.goal;
      if (late > RATE * 0.2) {
        let e = 0;
        for (let i = 0; i < data.length; i += 8) e += data[i] * data[i];
        if (late > RATE * 0.6 || Math.sqrt(e / (data.length / 8)) < 0.006) { this.gain = 0; return; }
      }
      this.queue.push(data);
      this.queued += data.length;
    };
  }
  process(_, [output]) {
    if (this.dead) return false;
    const o = output[0];
    if (!this.run && this.queued && (this.queued >= this.goal || this.done)) this.run = true;
    for (let i = 0; i < o.length; i += 1) {
      let v = 0;
      if (this.run) {
        const cur = this.queue[0];
        if (!cur) {
          this.run = false;
          if (!this.done) this.goal = Math.min(RATE * 0.45, this.goal * 1.35);
          this.calm = 0;
        } else {
          v = cur[this.off];
          this.off += 1;
          this.queued -= 1;
          if (this.off >= cur.length) { this.queue.shift(); this.off = 0; }
        }
      }
      // Vào ra êm trong vài mili giây, không nghe tiếng lách tách
      this.gain += ((this.run ? 1 : 0) - this.gain) * 0.02;
      if (this.run) this.held = v; else this.held *= 0.98;
      o[i] = this.held * this.gain;
      this.sum += o[i] * o[i];
    }
    for (let c = 1; c < output.length; c += 1) output[c].set(o);
    if (this.run && (this.calm += o.length) > RATE * 4) { this.calm = 0; this.goal = Math.max(RATE * 0.08, this.goal * 0.92); }
    if ((this.count += o.length) >= 4800) {
      this.port.postMessage({ level: Math.sqrt(this.sum / this.count), wait: Math.round((this.queued / RATE) * 1000) });
      this.sum = 0;
      this.count = 0;
    }
    return true;
  }
});

/* ---------- Xử lý giọng nói ---------- */
/** Bộ lọc hai cực (công thức RBJ). */
const biquad = (type, f, q, db = 0) => {
  const w = (2 * Math.PI * f) / sampleRate; const c = Math.cos(w); const s = Math.sin(w); const a = s / (2 * q); const A = 10 ** (db / 40); let b;
  if (type === 'hp') b = [(1 + c) / 2, -(1 + c), (1 + c) / 2, 1 + a, -2 * c, 1 - a];
  else if (type === 'peak') b = [1 + a * A, -2 * c, 1 - a * A, 1 + a / A, -2 * c, 1 - a / A];
  else { const r = 2 * Math.sqrt(A) * a; b = [A * (A + 1 + (A - 1) * c + r), -2 * A * (A - 1 + (A + 1) * c), A * (A + 1 + (A - 1) * c - r), A + 1 - (A - 1) * c + r, 2 * (A - 1 - (A + 1) * c), A + 1 - (A - 1) * c - r]; } // kệ cao
  const [b0, b1, b2, a0, a1, a2] = b; let x1 = 0; let x2 = 0; let y1 = 0; let y2 = 0;
  return (x) => { const y = (b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2) / a0; x2 = x1; x1 = x; y2 = y1; y1 = Math.abs(y) < 1e-20 ? 0 : y; return y; };
};
const per = (ms) => 1 - Math.exp(-1 / ((ms / 1000) * sampleRate)); // hệ số bám theo trong chừng này mili giây

/* ---------- Lọc ồn ---------- */
/** Biến đổi Fourier nhanh tại chỗ, cỡ là lũy thừa của 2. */
class Fft {
  constructor(n) {
    this.n = n; this.cos = new Float32Array(n / 2); this.sin = new Float32Array(n / 2); this.rev = new Uint16Array(n); const bits = Math.log2(n);
    for (let i = 0; i < n / 2; i += 1) { this.cos[i] = Math.cos((2 * Math.PI * i) / n); this.sin[i] = Math.sin((2 * Math.PI * i) / n); }
    for (let i = 0; i < n; i += 1) { let r = 0; for (let b = 0; b < bits; b += 1) if (i & (1 << b)) r |= 1 << (bits - 1 - b); this.rev[i] = r; }
  }
  run(re, im, back = false) {
    const { n, cos, sin, rev } = this;
    for (let i = 0; i < n; i += 1) { const r = rev[i]; if (r > i) { let x = re[i]; re[i] = re[r]; re[r] = x; x = im[i]; im[i] = im[r]; im[r] = x; } }
    for (let size = 2; size <= n; size *= 2) {
      const half = size / 2; const step = n / size;
      for (let at = 0; at < n; at += size) for (let j = 0, k = 0; j < half; j += 1, k += step) {
        const wr = cos[k]; const wi = back ? sin[k] : -sin[k]; const a = at + j; const b = a + half; const xr = re[b] * wr - im[b] * wi; const xi = re[b] * wi + im[b] * wr;
        re[b] = re[a] - xr; im[b] = im[a] - xi; re[a] += xr; im[a] += xi;
      }
    }
    if (back) for (let i = 0; i < n; i += 1) { re[i] /= n; im[i] /= n; }
  }
}
/** Tích phân mũ E1, bản xấp xỉ đủ dùng cho công thức Ephraim và Malah. */
const e1 = (v) => (v < 1 ? -Math.log(v) - 0.57721566 + v * (0.99999193 + v * (-0.24991055 + v * (0.05519968 + v * (-0.00976004 + v * 0.00107857)))) : (Math.exp(-v) / v) * ((v * (v + 2.334733) + 0.250621) / (v * (v + 3.330657) + 1.681534)));

/**
 * Tách giọng khỏi tiếng ồn, ngay trên máy người nói. Mỗi 5 mili giây nhìn lại một khung 21 mili giây:
 *   1. đoán tiếng nền ở từng dải tần (theo mức thấp nhất gần đây, nên quạt vừa bật hay tắt đều bám kịp trong khoảng hai giây);
 *   2. giữ lại phần giống giọng, giảm phần giống nền, theo ước lượng OM-LSA nên không để lại tiếng lạo xạo;
 *   3. nhận ra giọng người bằng độ cao của giọng. Tiếng gõ phím, đập bàn không có độ cao đó và rất ngắn, nên cổng vẫn đóng.
 * `amount` 0 tới 1: càng cao càng sạch. Trễ thêm khoảng 32 mili giây.
 */
class Denoise {
  constructor() {
    const N = 1024; this.N = N; this.H = 256; this.K = N / 2 + 1; const f = () => new Float32Array(this.K);
    this.fft = new Fft(N); this.win = Float32Array.from({ length: N }, (_, i) => Math.sqrt(0.5 - 0.5 * Math.cos((2 * Math.PI * i) / N)));
    this.inBuf = new Float32Array(N); this.outBuf = new Float32Array(N); this.re = new Float32Array(N); this.im = new Float32Array(N);
    this.noise = f().fill(1e-9); this.smooth = f(); this.low = f().fill(1e9); this.lowNext = f().fill(1e9); this.pres = f(); this.prev = f(); this.zeta = f().fill(0.03); this.gain = f().fill(1); this.pow = f();
    this.cumul = new Float32Array(this.K + 1); this.frame = 0; this.mine = -70; this.amount = 0.7; this.talk = 0; this.open = 0; this.run = 0; this.voiced = 0;
    this.fifoIn = new Float32Array(this.H); this.nIn = 0; this.wait = []; this.ready = new Float32Array(this.H); this.nOut = 0; this.deci = new Float32Array(N / 4); this.sum = new Float64Array(N / 4 + 1);
    const bin = (hz) => Math.round((hz * N) / sampleRate); this.b = { lo: bin(250), hi: bin(3800), hum: bin(70), top: bin(7000) };
  }
  /** Độ giống giọng có thanh: đỉnh tự tương quan trong khoảng độ cao giọng người, 0 tới 1. */
  pitch() {
    const { deci, inBuf } = this; const n = deci.length; const { sum } = this; let mean = 0; for (let i = 0; i < n; i += 1) { deci[i] = inBuf[i * 4] + inBuf[i * 4 + 1] + inBuf[i * 4 + 2] + inBuf[i * 4 + 3]; mean += deci[i]; } mean /= n;
    let e = 0; for (let i = 0; i < n; i += 1) { deci[i] -= mean; e += deci[i] * deci[i]; sum[i + 1] = e; } if (e < 1e-9) return 0; // sum: năng lượng cộng dồn, khỏi tính lại ở từng độ lệch
    const from = Math.floor(sampleRate / 4 / 420); const to = Math.min(n - 60, Math.ceil(sampleRate / 4 / 78)); let best = 0; let dip = 1;
    // Giọng người lặp lại theo chu kỳ: độ giống phải tụt xuống rồi mới vọt lên. Tiếng ù của xe, gió thì giống nhau suốt và chỉ giảm dần, nên không tính
    for (let lag = 6; lag <= to; lag += lag < from ? 2 : 1) { let r = 0; for (let i = lag; i < n; i += 1) r += deci[i] * deci[i - lag]; const a = e - sum[lag]; const b = sum[n - lag]; const v = r / Math.sqrt(a * b + 1e-12); if (v < dip) dip = v; else if (lag >= from && v > best && v - dip > 0.4) best = v; }
    return best;
  }
  hop() {
    const { N, H, K, re, im, win, noise, smooth, low, lowNext, pres, prev, zeta, gain, pow, cumul, b } = this;
    this.inBuf.copyWithin(0, H); this.inBuf.set(this.fifoIn, N - H);
    for (let i = 0; i < N; i += 1) { re[i] = this.inBuf[i] * win[i]; im[i] = 0; }
    this.fft.run(re, im); this.frame += 1; const s = this.amount;
    for (let k = 0; k < K; k += 1) pow[k] = re[k] * re[k] + im[k] * im[k] + 1e-12;
    // 1. Tiếng nền
    const start = this.frame <= 14; const turn = this.frame % 280 === 0; // cửa sổ tìm mức thấp nhất: khoảng 1,5 giây
    for (let k = 0; k < K; k += 1) {
      const p = 0.25 * pow[Math.max(0, k - 1)] + 0.5 * pow[k] + 0.25 * pow[Math.min(K - 1, k + 1)]; smooth[k] = this.frame === 1 ? p : 0.86 * smooth[k] + 0.14 * p;
      if (turn) { low[k] = Math.min(lowNext[k], smooth[k]); lowNext[k] = smooth[k]; } else { if (smooth[k] < low[k]) low[k] = smooth[k]; if (smooth[k] < lowNext[k]) lowNext[k] = smooth[k]; }
      pres[k] = 0.8 * pres[k] + (smooth[k] > 3 * low[k] ? 0.2 : 0); const a = start ? 0.7 : 0.94 + 0.06 * pres[k]; noise[k] = a * noise[k] + (1 - a) * pow[k];
    }
    // 2. Tỉ lệ giọng trên nền và khả năng đang có giọng ở từng dải
    const over = 1 + 0.2 * s; const floor = 10 ** ((-6 - 16 * s) / 20); cumul[0] = 0;
    for (let k = 0; k < K; k += 1) { const post = Math.min(1000, pow[k] / (noise[k] * over)); const prio = Math.max(0.0032, 0.96 * prev[k] + 0.04 * Math.max(0, post - 1)); zeta[k] = 0.7 * zeta[k] + 0.3 * prio; cumul[k + 1] = cumul[k] + zeta[k]; }
    const avg = (k, w) => { const l = Math.max(0, k - w); const r = Math.min(K, k + w + 1); return (cumul[r] - cumul[l]) / (r - l); }; const soft = (z) => (z <= 0.1 ? 0 : z >= 0.32 ? 1 : Math.log(z / 0.1) / 1.163);
    const whole = soft((cumul[b.hi] - cumul[b.lo]) / (b.hi - b.lo)); let near = 0;
    for (let k = 0; k < K; k += 1) {
      const post = Math.min(1000, pow[k] / (noise[k] * over)); const prio = Math.max(0.0032, 0.96 * prev[k] + 0.04 * Math.max(0, post - 1)); const v = Math.max(1e-4, (prio * post) / (1 + prio));
      const g1 = Math.min(1, (prio / (1 + prio)) * Math.exp(0.5 * e1(v))); const q = Math.min(0.88, 1 - soft(avg(k, 1)) * soft(avg(k, 14)) * whole); const p = 1 / (1 + (q / (1 - q)) * (1 + prio) * Math.exp(-Math.min(50, v)));
      if (k >= b.lo && k < b.hi) near += p; prev[k] = g1 * g1 * post; let g = g1 ** p * floor ** (1 - p); if (k < b.hum) g *= 0.3; gain[k] = g;
    }
    near /= b.hi - b.lo;
    // 3. Có phải đang nói không
    const tone = near > 0.08 ? this.pitch() : 0; this.voiced = tone > 0.56 ? Math.min(8, this.voiced + 1) : Math.max(0, this.voiced - 2); this.run = near > 0.34 ? this.run + 1 : 0;
    // Kéo dài mà không có độ cao giọng thì là ồn: máy đã lọc trước một lần hay để lọt từng cụm ồn, ngưỡng dễ hơn 0,55 là mic tự mở. Chỉ mức lọc nhẹ mới cho qua, để người nói thì thầm vẫn nghe được
    let speaking = this.voiced >= 3 || (this.run >= 9 && tone > 0.55) || (s < 0.5 && this.run >= 26);
    // Ngưỡng mic: nhỏ hơn giọng quen thuộc của chính người này 30 dB (mức cao nhất: 24 dB) thì không mở. Mốc tự hạ dần nên nói nhỏ lại vẫn được nghe
    if (speaking) { let loud = 0; for (let i = N - H; i < N; i += 1) loud += this.inBuf[i] * this.inBuf[i]; const lev = 10 * Math.log10(loud / H + 1e-12); if (lev < Math.max(-68, this.mine - 30 + 6 * Math.max(0, s - 0.7) / 0.3)) { speaking = false; this.mine -= 0.016; } else this.mine += (lev - this.mine) * (lev > this.mine ? 0.05 : 0.004); }
    this.talk = speaking ? 62 : Math.max(0, this.talk - 1); // giữ thêm khoảng 0,33 giây để không cụt cuối câu
    for (let k = 0; k < K; k += 1) { re[k] *= gain[k]; im[k] *= gain[k]; if (k && k < N / 2) { re[N - k] = re[k]; im[N - k] = -im[k]; } }
    this.fft.run(re, im, true); for (let i = 0; i < N; i += 1) this.outBuf[i] += re[i] * win[i] * 0.5;
    const out = this.outBuf.slice(0, H); this.outBuf.copyWithin(0, H); this.outBuf.fill(0, N - H);
    this.wait.push(out); if (this.wait.length > 2) this.ready = this.wait.shift(); else this.ready = new Float32Array(H); // nhìn trước hai nhịp nên cổng kịp mở trước tiếng đầu câu
  }
  /** Lọc tại chỗ một khối mẫu. */
  filter(o) {
    const { H } = this; const shut = 10 ** ((-6 - 40 * this.amount) / 20);
    for (let i = 0; i < o.length; i += 1) {
      this.fifoIn[this.nIn] = o[i]; const goal = this.talk > 0 ? 1 : shut; this.open += (goal - this.open) * (goal > this.open ? 0.012 : 0.00035); o[i] = this.ready[this.nIn] * this.open; this.nIn += 1; if (this.nIn === H) { this.nIn = 0; this.hop(); }
    }
  }
}

/**
 * Xử lý giọng trước khi gửi đi. Nhận tin { noise: 0 tới 1, boost: có làm to và rõ không } để đổi ngay lúc đang nói.
 *   lọc ồn (ở trên) · cắt ù dưới 85 Hz · bớt đục 280 Hz · thêm độ rõ quanh 3,4 kHz và độ sáng trên 7 kHz ·
 *   cân âm lượng: nói nhỏ được nâng tới 24 dB, chỉ đo lúc đang nói nên không kéo tiếng ồn lên ·
 *   lúc ngừng nói thì hạ nền xuống · nén nhẹ cho đều · chặn đỉnh có nhìn trước 3 ms nên to mà không rè.
 */
registerProcessor('lb-voice', class extends AudioWorkletProcessor {
  constructor({ processorOptions = {} } = {}) {
    super();
    this.clean = new Denoise(); this.noise = 0; this.boost = true;
    this.eq = [biquad('hp', 85, 0.71), biquad('hp', 85, 0.71), biquad('peak', 280, 0.9, -2.5), biquad('peak', 3400, 0.8, 4), biquad('shelf', 7000, 0.71, 2.5)];
    this.floor = 0.002; this.env = 0; this.lift = 4; this.talk = 0; this.gate = 1; this.comp = 0; this.peak = 0; this.cut = 1; this.load = { spent: 0, n: 0, over: 0 }; this.slow = false;
    this.ring = new Float32Array(Math.round(sampleRate * 0.003)); this.at = 0;
    this.k = { env: per(18), gateUp: per(4), gateDown: per(140), compUp: per(5), compDown: per(95), cutDown: per(1), cutUp: per(70) };
    this.dead = false; this.port.onmessage = ({ data }) => { if (data === 'stop') this.dead = true; else this.tune(data); }; this.tune(processorOptions);
  }
  tune({ noise, boost } = {}) { if (Number.isFinite(noise)) { this.noise = Math.max(0, Math.min(1, noise)); this.clean.amount = this.noise; } if (typeof boost === 'boolean') this.boost = boost; }
  process(input, output) {
    if (this.dead) return false;
    const from = Date.now(); this.work(input[0], output[0]); const { load } = this; load.spent += Date.now() - from; load.n += output[0][0].length;
    // Máy đuối: lọc ồn ăn quá nửa thời gian thì tiếng sẽ rè. Thà bớt lọc mà tiếng liền mạch
    if (load.n >= sampleRate) { load.over = load.spent > 500 ? load.over + 1 : 0; load.spent = 0; load.n = 0; if (load.over >= 2) this.slow = true; }
    return true;
  }
  work(input, output) {
    const x = input[0]; const o = output[0]; if (!x) { o.fill(0); return true; }
    const n = x.length; const { k } = this; const lone = this.noise > 0 && !this.slow; o.set(x); if (lone) this.clean.filter(o);
    if (!this.boost) { for (let c = 1; c < output.length; c += 1) output[c].set(o); return true; }
    let sum = 0; for (let i = 0; i < n; i += 1) { let v = o[i]; for (const f of this.eq) v = f(v); o[i] = v; sum += v * v; }
    const rms = Math.sqrt(sum / n); this.env += (rms - this.env) * (rms > this.env ? 0.5 : 0.08);
    // Đang nói hay không: có lọc ồn thì tin theo nó (nhận ra giọng người), không thì so với tiếng nền của chính mic đó
    const loud = lone ? this.clean.talk > 45 && this.env > 0.0012 : this.env > Math.max(0.0016, this.floor * 3); this.floor += (rms - this.floor) * (rms < this.floor ? 0.2 : 0.0012); this.floor = Math.min(0.02, Math.max(0.00006, this.floor));
    this.talk = loud ? 0.32 : Math.max(0, this.talk - n / sampleRate); // giữ thêm 0,32 giây để không cụt cuối câu
    if (loud) { const want = Math.min(16, Math.max(0.5, 0.15 / this.env)); const s = n / sampleRate; this.lift *= want > this.lift ? Math.min(want / this.lift, 10 ** ((14 * s) / 20)) : Math.max(want / this.lift, 10 ** ((-30 * s) / 20)); }
    const goal = lone ? (this.clean.talk > 0 ? 1 : 1 / Math.max(1, this.lift)) : this.talk > 0 ? 1 : 0.14; const L = this.ring.length; // có lọc ồn thì cổng đã nằm trong đó, ở đây chỉ thôi khuếch đại khi không ai nói
    for (let i = 0; i < n; i += 1) {
      this.gate += (goal - this.gate) * (goal > this.gate ? k.gateUp : k.gateDown);
      let v = o[i] * this.lift * this.gate;
      const a = Math.abs(v); this.comp += (a - this.comp) * (a > this.comp ? k.compUp : k.compDown);
      if (this.comp > 0.2) v *= (this.comp / 0.2) ** -0.62; // nén khoảng 2,6:1 từ -14 dB
      v *= 1.25; const past = this.ring[this.at]; this.ring[this.at] = v; this.at = (this.at + 1) % L;
      const top = Math.abs(v); this.peak = top > this.peak ? top : this.peak * 0.9994; const need = this.peak > 0.84 ? 0.84 / this.peak : 1;
      this.cut += (need - this.cut) * (need < this.cut ? k.cutDown * 3 : k.cutUp);
      const y = past * this.cut; o[i] = y > 0.95 ? 0.95 : y < -0.95 ? -0.95 : y;
    }
    for (let c = 1; c < output.length; c += 1) output[c].set(o);
    return true;
  }
});
