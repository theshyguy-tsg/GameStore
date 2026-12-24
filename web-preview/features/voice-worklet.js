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
